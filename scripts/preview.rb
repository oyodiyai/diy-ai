# Run with "bundle exec ruby scripts/preview.rb" to refresh the optional
# double-click preview. Only the generated copy gets file-relative URLs.
require "jekyll"
require "jekyll-paginate"
require "pathname"

Dir.chdir(File.expand_path("..", __dir__)) do
  output = Pathname.new("_preview").expand_path
  marker = output.join(".generated-preview")
  abort "Refusing to replace a symlink." if output.symlink?
  if output.exist? && !marker.file? && !output.children.empty?
    abort "Move the existing _preview folder aside before regenerating the preview."
  end

  config = Jekyll.configuration("baseurl" => "", "url" => "",
                                 "destination" => output.to_s, "disable_disk_cache" => true)
  Jekyll::Site.new(config).process
  marker.write("Generated from the Jekyll source. Changes here will be replaced.\n")
  output.glob("**/*.html").each do |file|
    html = file.read.gsub(%r{(\b(?:href|src|action)=["'])/(?!/)([^"'?#]*)}) do
      attribute, path = Regexp.last_match.captures
      target = output.join(path)
      target = target.join("index.html") if target.directory?
      attribute + target.relative_path_from(file.dirname).to_s
    end
    file.write(html)
  end
  puts "Open _preview/index.html"
end
