"""Check the public Pages artifact locally, without fetching any external links."""
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.links, self.canonicals, self.ids = [], [], set()
        self.noindex = False
        self.single_post = False
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"):
            self.ids.add(a["id"])
        if tag == "link" and a.get("rel") == "canonical":
            self.canonicals.append(a.get("href"))
        if tag == "meta" and a.get("name") == "robots":
            self.noindex = "noindex" in a.get("content", "")
        if tag == "h1" and "post-title" in (a.get("class") or "").split():
            self.single_post = True
        self.links.extend(a[k] for k in ("href", "src", "poster", "action") if a.get(k))


def require(ok, message):
    if not ok:
        sys.exit("Pages check failed: " + message)


def check(base_url):
    site = Path(__file__).resolve().parents[1] / "_site"
    base = base_url.rstrip("/") + "/"
    origin = urlsplit(base)
    require(origin.scheme in ("http", "https") and origin.netloc, "Supply the full site URL.")
    require(site.is_dir() and not site.is_symlink(), "Build _site first.")
    excluded = {"writer", "scripts", "_preview", "_drafts", "_posts", "_layouts", "_includes",
                "_config.yml", "Gemfile", "Gemfile.lock", "README.md", "DEPLOYMENT.md"}
    files = {}
    for f in site.rglob("*"):
        path = f.relative_to(site)
        require(not f.is_symlink(), f"Unexpected symlink at {path}")
        require(path.parts[0] not in excluded and not any(p.startswith(".") for p in path.parts),
                f"Unexpected source or hidden file at {path}")
        if f.is_file():
            files[path.as_posix()] = f
    for name in ("index.html", "404.html", "archive/index.html", "assets/js/search-index.js"):
        require(name in files and files[name].stat().st_size, f"Missing {name}")

    pages = {name: Page(f.read_text(encoding="utf-8"))
             for name, f in files.items() if name.endswith(".html")}

    def check_link(source, ref):
        target = urlsplit(urljoin(base + source, ref))
        if target.netloc != origin.netloc or target.scheme not in ("http", "https"):
            return
        require(target.path.startswith(origin.path), f"{source} links outside the site at {ref}")
        dest = unquote(target.path[len(origin.path):])
        if not dest or dest.endswith("/"):
            dest += "index.html"
        elif dest not in files and dest + "/index.html" in files:
            dest += "/index.html"
        require(dest in files, f"{source} links to missing {ref}")
        if target.fragment and dest in pages:
            require(unquote(target.fragment) in pages[dest].ids, f"{source} has a broken anchor {ref}")

    articles = set()
    for name, page in pages.items():
        public_path = name[:-len("index.html")] if name.split("/")[-1] == "index.html" else name
        if page.single_post:
            articles.add(public_path)
        if not page.noindex:
            require(page.canonicals == [base + public_path], f"Unexpected canonical URL in {name}")
        for ref in page.links:
            check_link(name, ref)

    for name, f in files.items():
        if name.endswith(".css"):
            css = f.read_text(encoding="utf-8")
            for ref in re.findall(r"""url\(\s*['"]?([^'"\s)]+)""", css):
                if not ref.startswith(("data:", "#")):
                    check_link(name, ref)

    script = files["assets/js/search-index.js"].read_text(encoding="utf-8")
    data = script.partition("window.DIY_AI_POSTS =")[2].strip().rstrip(";")
    records = json.loads(data)
    seen = set()
    for record in records:
        path = record["path"]
        require(path and not path.startswith("/") and not urlsplit(path).scheme,
                f"Expected a relative search result path, got {path}")
        require(path not in seen, f"Duplicate search result for {path}")
        seen.add(path)
        check_link("index.html", path)
    require(seen == articles, f"Search results and published articles differ at {sorted(articles ^ seen)}")
    print(f"Pages checks passed for {base} ({len(pages)} HTML pages, {len(records)} indexed posts).")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: python3 scripts/check_pages.py SITE_URL")
    check(sys.argv[1])
