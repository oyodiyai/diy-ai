# Publish DIY AI on GitHub Pages

The file `.github/workflows/pages.yml` builds this Jekyll project and deploys the generated site. You can publish from your Mac using Git alone. GitHub installs Ruby, Bundler and the gems for each build.

## 1. Choose the repository

For a new project, [create a repository](https://github.com/new) named `diy-ai` and select **Add a README** so that it has a default branch. The first upload below replaces this starter README with the project guide. On GitHub Free, choose a public repository for Pages.

| Repository | Usual site address |
| --- | --- |
| `diy-ai` under your account | `https://YOUR-USERNAME.github.io/diy-ai/` |
| `YOUR-USERNAME.github.io` under your account | `https://YOUR-USERNAME.github.io/` |

If you already have a repository, keep its history and merge changes there. If it already hosts a website, the first successful deployment will replace that site. Review existing publishing workflows to prevent two workflows from deploying competing copies.

**Review what will be public.** Check the sample articles, author details, About page and images before pushing. Public repositories expose their source, including future posts and the local editor. Drafts in `_drafts/` are ignored by Git by default. Keep private materials outside the repository. Uploaded images in `assets/` can be publicly accessible before an article's publication date.

## 2. Enable Pages once

In your repository on GitHub, open **Settings → Pages**. Under **Build and deployment**, set **Source** to **GitHub Actions**. Skip the suggested templates. This project supplies the workflow. You need permission to manage Pages, and Actions must be enabled for the repository.

The workflow uses GitHub's built-in token. No access key, saved personal token, separate publishing branch or manual upload of generated HTML is needed. The separate deployment job uses the `github-pages` environment. For additional protection you can restrict that environment to your default branch in **Settings → Environments**.

<details>
<summary>Optional GitHub CLI setup for a new repository</summary>

If you already use the authenticated GitHub CLI, you can enable Pages from Terminal in place of the Settings step. This creates a Pages site for an existing repository that has no Pages site yet. Replace the owner and repository name first. Skip this command if you already enabled Pages.

```sh
gh api --hostname github.com --method POST repos/YOUR-USERNAME/diy-ai/pages -f build_type=workflow
```

For an existing Pages site, use Settings to review and change its publishing source.

</details>

## 3. Put the source at the repository root

### New repository with a starter README

1. Unzip the download. In Mac Terminal type `cd`, add a space, drag the extracted folder containing `Gemfile` into Terminal, and press Return. Check that `ls -a` shows `.github`, `.gitignore`, `_config.yml` and `Gemfile`.
2. Run the following commands from that folder. Replace `YOUR-USERNAME` and, if needed, the repository name. They create a separate working copy called `diy-ai-repo` next to the extracted folder. Start with a fresh copy of the ZIP so the source folder has no existing `.git` directory. The copy command includes hidden files.

```sh
git clone https://github.com/YOUR-USERNAME/diy-ai.git ../diy-ai-repo &&
  cp -R . ../diy-ai-repo/ &&
  cd ../diy-ai-repo &&
  git add . &&
  git status --short
```

3. Check the list before committing. It should include `.github/workflows/pages.yml`, `assets/vendor/bootstrap/bootstrap.min.css`, `Gemfile.lock`, `_posts/` and the source templates. The portable preview, generated `_site/` and personal drafts should be absent. Only the empty `_drafts/.gitkeep` belongs in Git under drafts.
4. In the new working copy, commit and push. Use your usual GitHub sign-in for Git. If your repository requires a pull request, push a feature branch and merge it into the default branch.

```sh
git commit -m "Set up DIY AI and GitHub Pages deployment"
git push
```

Make subsequent edits in **diy-ai-repo**, the working copy with the GitHub remote. The extracted folder is a separate copy.

### Existing local checkout

Start with a clean working tree. Preserve custom articles, templates and settings as described in [README.md](README.md). Copy or merge the **contents** of the extracted folder into the repository root. In Finder, press Command+Shift+Period to see hidden files. Merge `.gitignore` and `.github/workflows/pages.yml` as well. The root of the repository should contain `Gemfile` and `_config.yml` directly. Keep the existing `.git` directory.

Stage the intended files, review `git status --short`, commit and push to the default branch or merge through a pull request. If your old ignore rules had `vendor/`, change that line to `/vendor/` so the Bootstrap files are tracked. Check with `git ls-files assets/vendor/bootstrap`. Ignore rules do not remove files already tracked by Git.

## 4. Check the first deployment

Open **Actions → DIY AI Pages** and select the latest run. Expect **Build and check Jekyll** followed by **Deploy to GitHub Pages**. Open the URL in the deployment summary. Check a post, the next page, search and the mobile menu.

If the workflow was pushed before Pages was enabled, complete step 2 and select **Actions → DIY AI Pages → Run workflow**. Choose the repository's default branch and run it. You can also use this control to rebuild after changing the site's address.

## Publish later articles

Use [the writing instructions](README.md#write-an-article) to save your post in `_posts/`. The local `publish` command moves a draft into that folder. To deploy, commit and push the article and any new images from your working copy. For example, if these are the only changes you intend to publish, run the following.

```sh
git add _posts assets/images
git diff --cached --stat
git commit -m "Publish a new DIY AI article"
git push
```

| Event | What happens |
| --- | --- |
| Push or merge to the default branch | Validate posts, build the site, check links and search results, then deploy. |
| Pull request | Build and check under a test project path. Publishing and artifact upload are skipped. |
| Manual run on the default branch | Rebuild and publish the current version. |
| Daily at 12:17 a.m. Pacific time | Rebuild so newly eligible articles appear without a new commit. |

Use a future date in a filename such as `_posts/2027-01-15-comparing-prompts.md` to schedule a post. Jekyll excludes it from the site and search until that date in `America/Los_Angeles`. The daily run is scheduled on the default branch. GitHub can delay scheduled runs and disables them in public repositories after 60 days of inactivity. Use the Actions tab to re-enable the schedule or run manually. If you change the time zone in `_config.yml`, update the schedule's `timezone` in the workflow too. To publish only on push or by hand, remove the `schedule` section.

## How the build works

GitHub runs Ruby 3.3 and uses the Bundler and gem versions in `Gemfile.lock`. The workflow validates the articles with `scripts/blog.rb`. The official Pages configuration action reads the site's address. Then `scripts/pages.rb` separates the origin and project path for Jekyll, keeping local settings unchanged. The site works with a repository prefix, a root URL or a configured custom domain. Leave `url` and `baseurl` empty for local use.

The production build excludes working drafts, unpublished and future articles, local tools, documentation and the portable preview. The checker tests internal page links, anchors, assets, canonical URLs and search records. It does not contact external websites. Only the verified contents of `_site/` are uploaded. An unsuccessful build prevents the deployment step from running.

### Optional local check

After [local setup](README.md#start-jekyll-on-your-mac), use Ruby and Python 3 to reproduce the build checks. Supply your own site address. This only writes local output in `_site/`.

```sh
SITE_URL="https://YOUR-USERNAME.github.io/diy-ai/"
bash scripts/diy check &&
  bash scripts/diy pages "$SITE_URL" &&
  python3 scripts/check_pages.py "$SITE_URL"
```

## If something goes wrong

| Symptom | What to check |
| --- | --- |
| No workflow in Actions | Check that the repository root contains `.github/workflows/pages.yml` on the default branch. Make sure Actions are allowed. |
| Pages URL step fails | Check **Settings → Pages → Source → GitHub Actions**, then run the workflow again. |
| A post or link fails validation | Open the failed step in Actions, correct the file it reports and push the fix. Check capitalization in paths. |
| Website has no styling | Confirm `git ls-files assets/vendor/bootstrap` lists both CSS and JS. Check the address reported by the deployment and any hard-coded URLs in custom templates. |
| Deployment waits for approval | Check the repository's `github-pages` environment rules and authorized reviewers. |
| A scheduled post is missing | Check the date in the filename and the most recent successful run. Start a manual run on the default branch if needed. |
| An unwanted change is live | Revert the corresponding commit or pull request and push or merge the revert to the default branch. This triggers a new deployment. |

## GitHub references

- [Configure the publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [Use custom GitHub Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [Manage Pages through the API](https://docs.github.com/en/rest/pages/pages#create-a-github-pages-site)
- [Run a workflow manually](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow)
- [Scheduled workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)
