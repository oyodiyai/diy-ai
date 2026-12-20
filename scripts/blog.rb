#!/usr/bin/env ruby
# frozen_string_literal: true

# A local authoring tool. It only creates and moves Markdown files.
require "date"
require "json"
require "optparse"
require "yaml"

class Blog
  USAGE = <<~HELP
    bundle exec ruby scripts/blog.rb COMMAND
      new "Post title" [--slug short-title] [--category note] [--topics llms,python]
      list
      check [--drafts]
      publish short-title [--date YYYY-MM-DD]
      unpublish short-title

    Edit _drafts/short-title.md before publishing. A future date takes effect
    on the first build on or after that date. No command deploys the website.
  HELP

  SLUG = /\A[a-z0-9]+(?:-[a-z0-9]+)*\z/
  POST = /\A(\d{4}-\d{2}-\d{2})-(.+)\.md\z/

  def initialize
    config = YAML.safe_load_file("_config.yml")
    ENV["TZ"] = config["timezone"] if config["timezone"]
    @today = Date.today
    @categories = YAML.safe_load_file("_data/kinds.yml").keys
    @topics = Dir["_topics/*.md"].map { |f| parse(f).first.fetch("key") }
    @featured = YAML.safe_load_file("_data/featured.yml") || []
    %w[_posts _drafts].each do |dir|
      abort "Refusing to follow a symlink at #{dir}" if File.symlink?(dir)
    end
    @posts = Dir["_posts/*.md"].sort.reverse
    @drafts = Dir["_drafts/*.md"].sort
  end

  def run(args)
    command = args.shift
    return puts USAGE if [nil, "help", "-h", "--help"].include?(command)

    category, topics, slug, date, drafts = "note", [], nil, @today, false
    parser = OptionParser.new do |options|
      options.banner = USAGE
      case command
      when "new"
        options.on("--category KEY") { |key| category = key }
        options.on("--topics KEYS", Array) { |keys| topics = keys.map(&:strip) }
        options.on("--slug SLUG") { |value| slug = value }
      when "publish"
        options.on("--date YYYY-MM-DD") { |value| date = parse_date(value) }
      when "check"
        options.on("--drafts") { drafts = true }
      when "unpublish", "list"
      else abort USAGE
      end
    end
    parser.parse!(args)
    abort USAGE unless args.size == (%w[new publish unpublish].include?(command) ? 1 : 0)
    case command
    when "new"
      title = args.first.strip
      abort "Give your draft a title." if title.empty?
      slug ||= title.downcase.unicode_normalize(:nfkd).gsub(/\p{Mn}/, "").gsub(/['’]/, "")
                    .gsub(/[^a-z0-9]+/, "-").delete_prefix("-").delete_suffix("-")
      check_slug(slug)
      abort "That slug already exists." if (@posts + @drafts).any? { |f| slug_of(f) == slug }
      check_category(category, topics)
      path = "_drafts/#{slug}.md"
      create(path, "---\ntitle: #{title.to_json}\ncategory: #{category}\ntopics: #{topics.to_json}\n---\n\n")
      puts "Edit #{path}, then run bash scripts/diy publish #{slug}"
    when "list"
      (@drafts + @posts).each do |path|
        stamp = stamp_of(path)
        data = parse(path).first
        state = if stamp.nil? then "Draft"
                elsif data["published"] == false then "Hidden"
                elsif data.key?("date") then "Check date"
                elsif stamp > @today then "Scheduled"
                else "Published"
                end
        puts "#{state.ljust(10)} #{stamp.to_s.ljust(10)}  #{slug_of(path)}  #{data['title']}"
      end
    when "check"
      validate(@posts, drafts ? @drafts : [])
      puts "Posts checked: #{@posts.size}#{drafts ? ", drafts checked: #{@drafts.size}" : ""}."
    when "publish"
      slug = check_slug(args.first)
      source = "_drafts/#{slug}.md"
      abort "No draft at #{source}" unless @drafts.include?(source)
      target = "_posts/#{date.iso8601}-#{slug}.md"
      # Validate as if the new post were already in its final location.
      validate(@posts + [target], [], target => source)
      move(source, target)
      puts date > @today ? "Scheduled #{target}. Rebuild on or after #{date}." : "Published locally to #{target}."
    when "unpublish"
      slug = check_slug(args.first)
      matches = @posts.select { |f| slug_of(f) == slug }
      abort "Expected one post for #{slug}, found #{matches.size}." unless matches.one?
      # A missing reference now means the move would break that link.
      validate(@posts - matches, @drafts)
      target = "_drafts/#{slug}.md"
      move(matches.first, target)
      puts "Moved to #{target}"
    end
  end

  private

  def parse_date(value)
    abort "Use a valid date in YYYY-MM-DD format." unless value.match?(/\A\d{4}-\d{2}-\d{2}\z/)
    Date.iso8601(value)
  rescue Date::Error
    abort "Invalid calendar date #{value}"
  end

  def stamp_of(path)
    return nil if path.start_with?("_drafts/")
    parts = POST.match(File.basename(path))
    abort "#{path} must be named YYYY-MM-DD-slug.md" unless parts
    parse_date(parts[1])
  end

  def slug_of(path)
    slug = File.basename(path, ".md")
    path.start_with?("_posts/") ? slug.sub(/\A\d{4}-\d{2}-\d{2}-/, "") : slug
  end

  def check_slug(slug)
    abort "Use a slug such as my-first-post, with lowercase letters, digits and hyphens." unless SLUG.match?(slug)
    slug
  end

  def parse(path)
    abort "Refusing a symlink at #{path}" if File.symlink?(path)
    text = File.read(path, encoding: "UTF-8").gsub("\r\n", "\n")
    parts = text.match(/\A---[ \t]*\n(.*?)^---[ \t]*(?:\n|\z)(.*)\z/m)
    abort "#{path} needs YAML front matter between --- lines." unless parts
    metadata = YAML.safe_load(parts[1], permitted_classes: [Date, Time], filename: path)
    abort "#{path} needs a YAML mapping." unless metadata.is_a?(Hash)
    [metadata, parts[2]]
  end

  def check_category(category, topics, path = "Draft")
    abort "#{path} needs one category from #{@categories.join(', ')}." unless @categories.include?(category)
    unless topics.is_a?(Array) && (topics - @topics).empty? && topics.uniq == topics
      abort "#{path} needs a list of distinct topics from #{@topics.join(', ')}."
    end
  end

  def validate(posts, drafts, sources = {})
    slugs = {}
    refs = {}
    documents = {}
    (posts + drafts).each do |path|
      file = sources.fetch(path, path)
      data, body = parse(file)
      stamp = stamp_of(path)
      slug = check_slug(slug_of(path))
      abort "Duplicate slug #{slug} in #{file} and #{slugs[slug]}" if slugs.key?(slug)
      slugs[slug] = file
      abort "#{file} has a slug that differs from its filename." if data.key?("slug") && data["slug"] != slug
      abort "#{file} needs a title." unless data["title"].is_a?(String) && !data["title"].strip.empty?
      abort "Write some content in #{file} before publishing." if stamp && body.strip.empty?
      # Stage 3 used kind. Also accept Jekyll's plural spelling for a single value.
      categories = data.values_at("category", "categories", "kind").compact.flatten
      check_category(categories.size == 1 ? categories.first : nil, data.fetch("topics", []), file)
      if data.key?("minutes") && !(data["minutes"].is_a?(Integer) && data["minutes"].positive?)
        abort "#{file} needs a positive integer for minutes."
      end
      if data["cover"]
        image = data["cover"].to_s.delete_prefix("/")
        unless image.start_with?("assets/") && !image.split("/").include?("..") && File.file?(image)
          abort "#{file} has a missing or invalid cover image #{image}"
        end
        abort "Describe the image with cover_alt in #{file}." if data["cover_alt"].to_s.strip.empty?
      end
      if stamp
        abort "#{file} uses a date override. Set the date in the filename." if data.key?("date")
        abort "#{file} is marked unpublished. Keep unpublished articles in _drafts/." if data["published"] == false
        refs[File.basename(path, ".md")] = stamp
      end
      documents[file] = [body, stamp]
    end

    Dir["*.md", "*.html", "_includes/**/*.html", "_layouts/**/*.html"].each do |file|
      next if %w[README.md DEPLOYMENT.md].include?(file)
      documents[file] = [File.read(file), @today]
    end
    documents.each do |path, (body, stamp)|
      body.scan(/{%-?\s*post_url\s+([^\s%]+)\s*-?%}/).flatten.each do |name|
        abort "#{path} references a missing post #{name}" unless refs[name]
        if stamp && refs[name] > [stamp, @today].max
          abort "#{path} links to #{name} before its publication date."
        end
      end
    end
    featured = @featured.map { |row| row.fetch("slug") }
    missing = featured - posts.map { |file| slug_of(file) }
    abort "Missing featured posts in _data/featured.yml: #{missing.join(', ')}" unless missing.empty?
  end

  # Exclusive creation also works on external drives without hard-link support.
  # Keep the original until every byte of the new copy has been written.
  def create(path, contents)
    dir = File.dirname(path)
    Dir.mkdir(dir) unless Dir.exist?(dir)
    File.open(path, "wx") do |file|
      file.binmode
      file.write(contents)
      file.flush
      file.fsync
    end
  rescue Errno::EEXIST
    abort "Refusing to overwrite #{path}"
  end

  def move(source, target)
    abort "Refusing a symlink at #{source}" if File.symlink?(source)
    original = File.binread(source)
    create(target, original)
    abort "#{source} changed during the move. Both files remain." unless File.binread(source) == original
    File.delete(source)
  end
end

begin
  Dir.chdir(File.expand_path("..", __dir__)) { Blog.new.run(ARGV) }
rescue OptionParser::ParseError, Psych::Exception, KeyError, SystemCallError, ArgumentError => e
  abort e.message
end
