# Resell Radar website

Plain HTML and one stylesheet. There is no build step.

## Edit

Edit the `.html` files directly. The header and footer are repeated in each page, so change them everywhere. Colours are at the top of `styles.css`; `404.html` has its own copy because it must work from any path.

Use relative links only (`privacy.html`, not `/privacy.html`), because the site may be served from a subfolder. Do not add external scripts, fonts or images.

To preview, open `index.html` in a browser.

## Before publishing

1. Have the legal pages reviewed, then remove the draft comment at the top of each one.
2. Fill in the missing facts. These become public. Commit first so you can undo it.

   ```
   node fill.mjs --legal-name "..." --contact-email "..." --governing-law "..." --effective-date "..." --deletion-days "..."
   ```

   The governing law value follows the words "the laws of". Deletion days is a whole number.
3. Run `node check.mjs`. It must print `OK`. While facts are still missing, use `node check.mjs --allow-placeholders`.

## Publish

1. Push this folder to the `main` branch of a public GitHub repository.
2. In the repository, open Settings > Pages. Choose "Deploy from a branch", then `main` and `/ (root)`.
3. Open the address GitHub shows and click through every page.

The script in `404.html` sends `USER.github.io/REPO/a/b` to `USER.github.io/REPO/`. It assumes a GitHub Pages project site or a custom domain served from `/`. For a user or organization site at the root of `USER.github.io`, change the script to always link to `/`.
