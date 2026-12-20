# DIY AI · Stage 5

This is the Stage 4 Jekyll and Bootstrap blog with automated GitHub Pages deployment. It includes all eight sample posts, the local Markdown editor, the draft workflow and a portable preview.

**[Set up GitHub Pages](DEPLOYMENT.md)** to publish the site. The guide covers the first upload, the one-time Pages setting and future updates. GitHub installs Ruby and builds the blog on its own servers. You can publish without installing Ruby on your Mac.

## Open it without installing anything

Extract the ZIP first. Keep the folders together.

| To do this | Open this file in a browser |
| --- | --- |
| Read the blog | `_preview/index.html` |
| Write a post or edit an existing one | `writer/index.html` |

The top-level `index.html` contains Jekyll settings. Open the copy inside `_preview` to see the rendered blog. That copy shows the site as it was when the ZIP was created. Rebuild it after changing the source.

## Try the reader features

- Select **Archive** and combine a category, a topic and a date. Try Projects, AI Agents and November 2026. You should see *An AI Agent for My Reading List*. Select **Reset filters** to restore the full archive.
- Select **Browse categories** in the archive. The three categories describe the kind of article. A post can appear under several of the six subject topics.
- Type `"meeting rooms"` into the header search box, including the quotation marks, to find that phrase. Try `Saturday` to match text inside an older article. Unquoted searches require every term. Results favor title matches, then topics and categories, then article text. Change the sort order to see the newest or oldest matches first.
- Press `/` to focus search. Use **Close search** to return to the current page. With the site running over HTTP, you can copy a filtered URL or use the browser's Back button.
- Use the numbered links below the full posts. A single article links to its older and newer neighbors when available. Below 992 CSS pixels the right column moves into the menu at the top right.
- **Save** stores bookmarks in this browser. Some browsers isolate files opened from disk. Use the local server below for reliable cross-page bookmarks.

## Start Jekyll on your Mac

The included launcher looks for Homebrew Ruby 3.3 on Apple silicon and Intel Macs. It chooses Ruby for that command only and leaves your shell settings and Apple's system Ruby alone. Skip the installation step if you already have Ruby 3.3.

1. If needed, install [Homebrew](https://brew.sh/), follow its Terminal setup instructions and run `brew install ruby@3.3`.
2. In Terminal, type `cd` followed by a space. Drag the extracted folder containing `Gemfile` from Finder into Terminal and press Return. This works for a folder on an external SSD, including names with spaces.
3. Run the setup command once, then start the site.

```sh
bash scripts/diy setup
bash scripts/diy serve
```

Open [the local site](http://127.0.0.1:4000/). Save edits, wait for Jekyll to rebuild and refresh the browser. Press Control+C to stop. Restart after changing `_config.yml`.

If Terminal mentions `/usr/bin/bundle` or Ruby 2.6, use the launcher above from the new project folder. It reads the Bundler version in `Gemfile.lock` and installs that version during setup if necessary. If a native gem reports that it cannot find a compiler, install the Apple command line tools with `xcode-select --install` and retry setup.

For a shell that already uses a compatible development Ruby, the standard commands still work.

```sh
gem install bundler -v 2.5.22 --no-document
bundle install
bundle exec jekyll serve
```

The build was tested on Linux with Ruby 3.3.7, Bundler 2.5.22, Jekyll 4.4.1 and jekyll-paginate 1.1.0. The lockfile includes Apple silicon and Intel Mac platforms. Its dependencies support Ruby 3.2 through 3.4. Ruby 3.3 is the recommended choice.

## Write an article

### Use the local editor

1. Open `writer/index.html`. Choose **Open file** to edit an article from `_posts` or `_drafts`, or start with a title for a new post.
2. Write in Markdown. Select a category and optional topics. The editor creates a URL slug from the title. Keep an existing article's slug to preserve its permalink and bookmarks.
3. **File preview** shows the Markdown and its YAML header. **Download draft** creates `slug.md`. **Download post** creates `YYYY-MM-DD-slug.md`.
4. Move the downloaded file into `_drafts/` or `_posts/` respectively. For edits, review and replace the original using the original filename. Remove any duplicate filename suffix added by the browser. Keep a single file for each slug.
5. Run `bash scripts/diy check --drafts` to validate the files. Run `bash scripts/diy serve --drafts` to see drafts rendered alongside published posts on your computer.

Writer runs locally. It does not autosave, change the original file, or upload anything. Download your work before closing the editor. It supports this project's standard YAML header, including the older `kind` field. It preserves extra metadata such as author and cover details. Use a text editor for custom YAML formats or a date or slug override.

### Use Terminal

Instead of downloading a draft, you can create one directly in the project.

```sh
bash scripts/diy new "Comparing Two Prompts" --category project --topics prompting,evaluation
```

Open `_drafts/comparing-two-prompts.md` in your text editor. Add the article below the second line of three dashes. A finished file might look like this.

```markdown
---
title: "Comparing Two Prompts"
category: project
topics: [prompting, evaluation]
---

Does one example help a model sort reader questions?

### A simple test

Write down ten questions and label them by hand. Try both prompts on the
same questions and count how often each answer agrees with your label.
```

Then run the following commands.

```sh
bash scripts/diy check --drafts
bash scripts/diy publish comparing-two-prompts
bash scripts/diy build
```

**Publish** moves the local draft into `_posts/` with today's date in the configured time zone. Commit and push the post and any images to the default branch to trigger deployment. GitHub also rebuilds daily at 12:17 a.m. Pacific time for future-dated posts.

| Command after `bash scripts/diy` | What it does |
| --- | --- |
| `list` | List articles, dates, slugs and draft or publication status. |
| `new "Title" --slug my-post` | Start a note. Optionally specify `--category` and `--topics`. |
| `check` | Check filenames, required fields, categories, topics, duplicate slugs, cover images, featured posts and Jekyll post links. |
| `check --drafts` | Include drafts in the checks. An empty draft is allowed until publication. |
| `serve --drafts --future` | Preview drafts and scheduled articles locally. Use a normal build for the public site. |
| `publish my-post --date 2027-01-15` | Use a chosen date. The original draft is moved only after validation. |
| `unpublish my-post` | Move the article back to drafts. Remove any featured entry or Jekyll post links that refer to it first. |
| `build` | Generate the public website in `_site/`. |
| `pages https://OWNER.github.io/diy-ai/` | Build for a specific Pages address on your computer without uploading anything. |
| `preview` | Regenerate the portable copy in `_preview/`. This replaces manual edits in that folder. |
| `options` | Refresh the editor menus after changing topics, categories or time zone. |

The launcher also accepts `help`. You can call the authoring commands directly with `bundle exec ruby scripts/blog.rb`. Keep a backup of drafts. The supplied `.gitignore` keeps new Markdown drafts out of Git by default.

## Customize the project

| Location | Purpose |
| --- | --- |
| `_config.yml` | Site title, description, author, time zone, URLs and page sizes. |
| `_posts/` and `_drafts/` | Published or scheduled Markdown articles and working drafts. |
| `_data/kinds.yml` | Category names, descriptions, links and icons. |
| `_topics/` | Each Markdown file defines a topic, menu entry and topic page. |
| `_data/navigation.yml` and `_data/featured.yml` | Main menus and handpicked sidebar articles. |
| `_layouts/` and `_includes/` | Five layouts and reusable page components, including article cards and filters. |
| `assets/css/style.css` | Colors, spacing, 69/31 desktop split, reading styles and responsive layout. |
| `assets/js/search-index.js` | Jekyll generates the full-text index at build time. |
| `assets/js/browse.js` and `assets/js/main.js` | Search, filters, paging, saved posts, mobile drawer and reading controls. |
| `scripts/` and `writer/` | Authoring, build and validation tools, excluded from the public build. |
| `.github/workflows/pages.yml` | Build, check and deploy the site. This folder may be hidden in Finder. |

Each post needs a title and a category (`tutorial`, `project`, or `note`). The available topic keys are `llms`, `retrieval`, `agents`, `prompting`, `python` and `evaluation`. To add a subject, copy `_topics/agents.md` to a new filename, change its key, title, icon and sort order, then run `bash scripts/diy options`. To add a category, add its details to `_data/kinds.yml` and make a matching listing page using `notes.html` as a template.

Use a short first paragraph for the search summary. For a cover, put the image in `assets/images/` and add `cover`, `cover_alt`, `cover_width` and `cover_height` as in the RAG tutorial. Optional fields include `author` and `minutes`. Reading time defaults to 200 words per minute. Link articles with `[text embeddings]({% post_url 2026-11-19-embeddings %})`.

The home feed uses Jekyll pagination. The category, topic and Saved pages use the same `paginate` setting for browser-side paging. The defaults are three full posts per page, twelve archive rows (`archive_page_size`) and five search results (`search_page_size`). The static archive and category pages include every link even if JavaScript is disabled. Search and bookmarks require JavaScript.

## Moving from Stage 4

Keep the previous folder until you have checked your edits. Copy your own articles, drafts and images into their corresponding folders. Merge any customizations to topics, menus, author details, styles or templates. Keep the Stage 5 build settings and hidden files. Existing `kind: tutorial` and similar entries remain supported. Use only one category field per post.

Run `bash scripts/diy check --drafts` to validate your articles. To preview a project path such as `/diy-ai/`, run `bash scripts/diy serve --baseurl /diy-ai` and open [the local project site](http://127.0.0.1:4000/diy-ai/). Leave `url` and `baseurl` empty in the supplied configuration. The workflow obtains them from GitHub on each deployment.

## Included assets

The original sample posts and generated illustrations come from the previous stages. The SVG logo and icons, fonts and Bootstrap assets are bundled. Bootstrap 5.3.8 and Popper include MIT licenses in `assets/vendor/bootstrap/`. Inter and Lora include their SIL Open Font Licenses in `assets/fonts/`.
