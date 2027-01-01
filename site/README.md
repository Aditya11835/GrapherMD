# Website

Sources for the GrapherMD website on GitHub Pages: `layout.html` wraps every page, `home.html` is the home
page, and the privacy page is made from `PRIVACY.md` in the repository root, so the policy has one source.

- Build it locally with `npm run site`; the result is in `out/site/`.
- `.github/workflows/pages.yml` builds and publishes it when these files or `PRIVACY.md` change on `main`.
- A Google Search Console verification file (`google*.html`) placed in this folder is published as is.
