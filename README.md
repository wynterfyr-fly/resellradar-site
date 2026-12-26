# Resell Radar website

The public site is built for [resellradar.us](https://resellradar.us/). It is plain HTML with one shared stylesheet, local SVG artwork and no client-side JavaScript. It has no package install or build step.

## Edit and preview

Open `index.html` in a browser. Check the scan at 360px and 1440px, tab through the navigation, and expand the FAQ with the keyboard. The scan and alert are illustrative examples. Their prices and times are not live data.

Keep the six HTML filenames and `favicon.svg` stable. The app links to these pages. Keep navigation relative and update the shared header and footer on every page. The self-contained `404.html` uses the full production URLs for navigation because GitHub Pages can serve it under any missing path.

Keep all resources local. Do not add third-party fonts, scripts, images, analytics or trackers. Use `contact@resellradar.us` for support. When adding a public page, update its canonical and Open Graph metadata, `sitemap.xml` and the deployment file list together.

## Before publication

Run the checker from the repository root with Node.js installed.

```sh
node check.mjs
```

The result must be `OK` with no placeholders. The checker verifies link targets, exact filename case, fragment IDs and external resource references. It does not review legal wording. The policy pages still have draft comments. Have them reviewed, including the marked eBay clause in section 5A of the Terms, before publication. Remove the review markers after approval.

## GitHub Pages

The intended publishing source in **Settings → Pages** is **GitHub Actions**. The domain owner should verify `resellradar.us` and configure it as the custom domain in Pages before pointing the apex DNS records at GitHub Pages. Enable HTTPS once the certificate is ready. The checked-in `CNAME` contains only the hostname. It does not configure DNS or the repository settings. See [GitHub’s custom domain instructions](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).

On a push to `main`, [the Pages workflow](.github/workflows/pages.yml) runs `node check.mjs`. A failed check stops deployment. It copies only the six HTML pages, `styles.css`, `favicon.svg`, `CNAME`, `robots.txt`, `sitemap.xml` and `.nojekyll` into `_site`. The workflow configures Pages, uploads that directory and deploys the artifact to the `github-pages` environment. The README, local tools and workflow files stay out of the artifact.

After a deployment, verify the HTTPS home page, each policy link, the early-access email subject, and the home link from a nested missing path such as `/missing/page`.
