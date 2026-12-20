# frozen_string_literal: true

# Use the same build for GitHub Pages and a local rehearsal. The Pages URL
# comes from configure-pages. Never change the tracked development config.
ENV["JEKYLL_ENV"] = "production"
require "jekyll"
require "jekyll-paginate"
require "uri"

abort "Usage: bash scripts/diy pages https://OWNER.github.io/REPOSITORY/" unless ARGV.one?
begin
  target = URI.parse(ARGV.first)
rescue URI::InvalidURIError
  abort "Invalid Pages URL."
end
unless target.is_a?(URI::HTTP) && target.host && !target.userinfo && !target.query && !target.fragment
  abort "Expected an absolute HTTP(S) Pages URL without credentials, query or fragment."
end
path = target.path.sub(%r{/+\z}, "")
abort "Invalid site path." if path.split("/").any? { |s| [".", ".."].include?(s) } || path.include?("//")
target.path = ""

Dir.chdir(File.expand_path("..", __dir__)) do
  abort "Refusing to write through an _site symlink." if File.symlink?("_site")
  settings = Jekyll.configuration(
    "url" => target.to_s, "baseurl" => path, "destination" => "_site",
    "show_drafts" => false, "unpublished" => false, "future" => false,
    "incremental" => false, "strict_front_matter" => true
  )
  puts "Building #{settings.fetch('url')}#{path}/ into _site/"
  Jekyll::Site.new(settings).process
end
