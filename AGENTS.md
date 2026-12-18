# Project guidance

## Purpose and architecture

Holzwerkskunst.de is a German-language catalog of handmade wood and paper products.
Visitors browse products and categories and contact the maker with inquiries.

This repository builds a static website with Node.js, TypeScript, Sharp, YAML, and
Handlebars. Despite the directory name and Angular remnants in `tsconfig.json`,
the current application does not use Angular. Templates have a `.mustache`
extension, but `mustache.ts` renders them with Handlebars.

## Source map

- `products/<folder>/spec.yaml`: product metadata (`id`, `name`, `description`,
  `date`, and `tags`). Images live alongside the specification.
- `products/<folder>/<image-stem>.yaml`: optional image sidecar containing only `description`.
  `image-descriptions.ts` validates these files; missing/invalid descriptions warn and fall back
  to the product name. `transform` carries them into cards, galleries and social image alt text.
- `scripts/generate-image-descriptions.ts`: separate, optional OpenAI image-analysis command.
  `npm run describe:images` is a free preview; only `--generate` makes paid requests with a
  locally supplied `OPENAI_API_KEY`. Never read `.env.image` or publish credentials. Keep
  retries off, the API origin fixed, errors sanitized and existing sidecars untouched.
- `transform.ts`: reads product folders, resizes images, and writes product data
  and images into `dist/bootstrap/produkt/`.
- `mustache.ts`: reads generated product data, registers template partials, builds
  page models and Open Graph metadata, and writes static HTML.
- `seo.ts`: canonical catalog origin, concise metadata, safe JSON-LD serialization,
  page/list/breadcrumb structured data, photo-specific share URLs and the XML image sitemap.
- `src/index.html.mustache`: shared page shell, navigation, contact dialog, and footer.
- `src/site.css`: responsive design, typography, colors, and layout; uses local serif headlines
  and system sans-serif body fonts.
- `src/site.js`: progressive enhancements for navigation, contact, category filtering and sorting,
  the product gallery, and sharing. No frontend framework or CDN assets are required.
- `src/home.html.mustache`, `src/category.html.mustache`, and
  `src/preview.html.mustache`: catalog listings and reusable product cards.
- `src/hero.html.mustache`, `src/personalization.html.mustache`: split text/photo hero and
  sage-colored three-step personalization section.
  `mustache.ts` uses Sharp to generate responsive WebP hero variants from
  `src/assets/werkstatt.png` and a separate 1440px JPEG for social previews;
  keep the template's `sizes` aligned with the CSS layout.
- `src/catalog.html.mustache`: compact catalog heading, sorting and product grid.
- `src/category-nav.html.mustache`: all real product tags as clickable category icons.
- `src/assets/icons/lucide/`: selected official category SVGs with a pinned upstream commit and license.
  `mustache.ts` embeds them via `categoryIcon` and publishes the license at `assets/licenses/lucide.txt`.
- `src/header.html.mustache`, `src/footer.html.mustache`, `src/brand.html.mustache`: shared navigation and branding.
- `src/assets/logo.png`: shared original brand logo for all pages, the about placeholder and image studio.
  Page and studio builds generate 144px logos and 48px PNG favicons with content-versioned URLs.
- `src/about.html.mustache`, `src/about-photo.html.mustache`: about page and replaceable photo placeholder.
  Optional `src/about-photo.jpg` is converted to WebP (maximum 1440px wide) by the page generator.
- `src/faq.html.mustache`: German FAQ page at `/faq.html`, linked in desktop/mobile
  navigation and the footer. Native details/summary elements work without JavaScript.
  Keep answers grounded in known product and inquiry information; do not invent
  prices, production times, shipping or payment policies.
- `scripts/check-site.mjs`: generated catalog audit for source preservation, links and images.
- `scripts/measure-cls.mjs`: optional real-Chrome CLS/geometry/accessibility check (`check:cls`),
  including cold loads, delayed assets and disabled JavaScript. Requires local Chrome or CHROME_PATH;
  writes local reports/screenshots to ignored `tmp/`. These are browser metrics, not Lighthouse scores.
- `scripts/cls.test.mjs`: DOM regressions for reserved enhancement slots and intrinsic dimensions.
- `scripts/check-branding.mjs`: checks every generated HTML page, including image studio, for current logos and favicons.
- `scripts/check-seo.mjs`: checks canonical/indexing consistency, unique metadata,
  structured data, relevant category lists and full image-sitemap coverage after both builds.
- `src/product.html.mustache`: product details, images, and sharing behavior.
- Other `src/*.mustache` files: legal and 404 pages.
- `src/robots.txt`: copied into the generated site.
- `check.ts`: checks product images for a 4:3 aspect ratio.
- `.github/workflows/deploy.yaml`: generation and GitHub Pages deployment.
- `dist/`, `node_modules/`, and `.angular/cache/`: ignored generated content.
- `image-studio/`: static browser app for image analysis and generation; see
  `image-studio/README.md`. Its `public/` assets run without a Node.js backend.
  `npm run build:image` bundles the official `openai` and `octokit` SDKs with esbuild and copies a public-file allowlist to
  `dist/bootstrap/image/`, deployed with the catalog at `/image/`.
  `npm run start:image` provides an optional local static preview.

## Local workflow

Run commands from the repository root with Node.js 22 or newer. Deployment uses Node.js 22.
The jsdom regression tests require Node.js 22.22.2+, 24.15.0+, or 26+.

```sh
npm ci
npm run check
npm run transform
npm run mustache
npm start
```

- `check` validates source image dimensions; it is not a general test suite.
- `transform` generates 400x300 and 1024x768 WebP images at quality 85 with Sharp, plus `products.json`.
  It checks all source image dimensions first and reports all invalid images together.
  Only after a successful check does it delete and recreate `dist/bootstrap/produkt/`, so keep original assets in
  `products/` and make source changes outside the generated directory.
- `mustache` requires the generated `products.json` and product directories.
  It also copies `src/site.css` and `src/site.js` to `dist/bootstrap/assets/`.
- `start` serves `dist/bootstrap/` at `http://localhost:4200`; it does not build
  or watch source files. Rerun generation after edits.
- `npm test` runs SEO, description/transform, website, and image-studio regression suites.
  Generate products and pages and run `build:image` first for tests against generated output.
  `npm run test:image` runs the image studio tests using mocked OpenAI and GitHub responses,
  with no paid calls or remote writes. There is no general `build` script.
  TypeScript can be checked separately
  with `npx --no-install tsc --noEmit`.
- `npm run check:site` audits generated catalog pages after `transform` and `mustache`.
  It checks product data against YAML sources, all image variants, local links and metadata.
- `npm run check:branding` checks every generated HTML page after `mustache` and `build:image`.
- `npm run check:seo` audits all generated catalog pages and the image studio after
  those same builds. `npm run test:seo` checks SEO helpers; `npm run test:site` runs
  website regression tests against the generated output.

## Product conventions

- Each product folder needs a `spec.yaml` and at least one JPG, JPEG, or PNG image.
- Image YAML sidecars contain only a nonempty `description` string, without hashes or review flags.
  Rename a sidecar with its image. Same-stem image files and `spec.jpg` are ambiguous and rejected.
  Generation skips every existing sidecar; replacing an image requires manually updating or
  removing its YAML. Neither builds nor deployment may start AI generation.
- Keep product IDs unique and suitable for URLs. IDs determine the public
  `/produkt/<id>/` paths; preserve existing IDs unless changing URLs is intended.
- Follow existing YAML specifications; quote dates as `YYYY-MM-DD` strings.
- Source photos must have a 4:3 aspect ratio, with the existing ratio tolerance
  of 0.01. Image processing uses containment rather than cropping.
  Keep originals as JPG/JPEG/PNG and sidecars alongside them. Only generated catalog variants
  use `.webp`; honor EXIF orientation, preserve transparency and keep image ordering unchanged.
  Sharp also generates page and studio logos/favicons as PNG and description-script inputs as JPEG.
  Keep original photo/logo files unchanged; do not add Sharp to the browser runtime.
- Products are displayed alphabetically by name. Numeric filename prefixes such
  as `100__photo.jpg` control image ordering; unnumbered images sort afterward.
- Tags generate navigation entries and `/kategorie/<tag>.html` pages directly.
  Preserve tag spelling and capitalization when assigning existing categories.

## Editing and validation

- Edit templates, product sources, and generator scripts rather than generated
  HTML or JSON in `dist/`.
- Keep user-facing copy in German and preserve UTF-8 characters and umlauts.
- Keep the warm cream surfaces, soft sage accents, sand-colored footer,
  serif headlines and clean sans-serif body typography consistent. Use the palette variables in `src/site.css`
  for component colors and preserve readable text contrast.
  Use the compact sticky header. Product cards contain only the linked image, name and arrow;
  keep tags and full descriptions on detail pages. The homepage order is photo hero, category icons,
  complete catalog, three-step personalization, about section, footer. The hero image source
  (`src/assets/werkstatt.png`) is configured and copied by `mustache.ts`; preserve its native aspect ratio.
  The catalog defaults to alphabetical order and supports category pages and date/name sorting.
  Category icons use native category-page links; never intercept them or encode categories in query parameters.
  Keep search absent and preserve category and inquiry links without JavaScript.
- Follow `.prettierrc`: two-space indentation, single quotes, no bracket spacing,
  a 100-character print width, and LF line endings. Format changed files only;
  `npm run prettier` rewrites the entire repository.
  For `.mustache` templates, pass `--parser html` explicitly to Prettier.
- After product or image changes, run `npm run check`, then regenerate products
  and pages. After template-only changes, regenerate pages; generate products
  first if the required output is missing.
- After generator changes, also run the TypeScript check and exercise the affected
  generation steps. Website and studio DOM regressions use jsdom with simulated canvas,
  image decoding and dialogs; they do not verify native browser rendering or layout.
- For layout-stability changes, run `npm run check:cls` after generation. Keep the early `.js`
  marker and invisible reserved controls until initialization; without JS retain the collapsed
  fallback. Do not override the hero's HTML-derived aspect ratio with plain `auto`.
  SVG width/height attributes are fallbacks; preserve CSS icon sizes. Attribute measured causes
  using counterfactual runs, not just the moved nodes. See `docs/cls-optimierung.md`.
- For image-description changes run `npm run test:descriptions` with mocked API responses;
  verify gallery selection and lightbox alt text as well as HTML escaping and fallback behavior.
- For visible changes, inspect the affected pages locally, including image links,
  category navigation, and mobile layout where relevant. Report checks actually
  performed and any verification limitations.

## Deployment

The GitHub Actions workflow runs on pushes to `main` and manual dispatch. It
installs locked dependencies with `npm ci`, runs `transform`, `mustache`, and `build:image`,
and uploads only `dist/bootstrap/` with `actions/upload-pages-artifact` (one-day retention).
After a successful build, a separate `deploy` job uses `actions/configure-pages` and
`actions/deploy-pages` in the `github-pages` environment, with Pages write and OIDC permissions.
Only `main` may deploy; builds need only contents read permission. The `pages` concurrency
group serializes runs without cancelling an active deployment.
GitHub Settings → Pages must use **GitHub Actions** as the publishing source, with the
custom domain `holzwerkskunst.de` configured there. The `github-pages` environment must
allow deployments from `main`. Generated files are never committed
to `gh-pages`; the old branch and existing Git history are retained until separately cleaned.
Before deployment it runs catalog/link, SEO and branding audits plus SEO, description/transform,
website and image-studio regression tests. Remote APIs are mocked. It does not run a separate
TypeScript check. A push to `main` triggers publication of the website.

Studio publishing merges the active branch through its PR into `main`, triggering the same
deployment. No separate validation workflow is required. GitHub repository protection rules apply.
After a successful merge, the studio deletes the merged source branch. Never delete `main`,
`gh-pages` or a branch whose head has changed since merging. Deletion failures must leave the
successful merge intact and show a separate warning.

Keep this file aligned with architectural and workflow changes. Put human-facing
setup and usage documentation in `README.md`.

## SEO conventions

- The canonical origin is `https://holzwerkskunst.de`, matching the Pages custom domain and
  the existing www redirect. Keep canonicals, Open Graph, inquiry/share URLs,
  structured data and sitemap consistent. Sorting parameters canonicalize to the base page.
- Generate only the matching products on each category page; native category links
  and sorting must still work with this smaller dataset. Never reintroduce hidden
  copies of the entire catalog into every category page.
- Keep full YAML descriptions on product pages. Shorten only metadata; do not add
  hidden keyword content or change visible copy/design for technical SEO.
- JSON-LD must use `serializeJsonLd`, including script-closing-character escaping.
  Mark up only known facts. Do not invent prices, ratings, addresses or dates;
  product-rich-result markup is deferred until its required data is available.
  The conflicting contact/imprint addresses require verification before LocalBusiness markup.
- The sitemap contains every canonical indexable catalog page and all large product
  gallery images. Omit artificial lastmod, priority and changefreq values.
  Keep `/image/` and the 404 page `noindex, follow` and out of the sitemap;
  robots.txt must allow crawlers to read those directives.
- If responsive gallery sources change, update both `src` and `srcset` on every
  selection. Preserve full-resolution lightbox links, keyboard/swipe navigation,
  contact fallback and unchanged product URLs. Keep `sizes` aligned with existing CSS.
- Product image IDs are original filename stems, emitted with the original filename by `transform`.
  Product galleries show every image directly in a multirow grid, with two columns on mobile.
  Image links open a single lightbox and return focus to the selected photo when closed.
  Keep the full grid and real image links without JavaScript or native dialog support;
  retain image order, deep links and swipe controls. Do not add a separate overview dialog.
  Keep gallery selection in the URL fragment (`/produkt/<id>/#10`) using replaceState, without
  scrolling/reloading or adding history entries. Restore valid selections on load/hashchange/popstate;
  invalid or missing IDs fall back to the first image. Match only IDs in that product's gallery.
  Share `/teilen/<product-id>/<image-id>.html` with static Open Graph/Twitter metadata for the
  selected image and its description. `mustache` generates these full product pages as
  `noindex, follow`, canonicalizing to the product and omitting them from the sitemap/JSON-LD.
  Keep `og:url` specific to each share page so preview caches can distinguish images.
  Show the selected photo in the initial HTML; JavaScript replaces the share-page location with
  the normal product URL plus its selected fragment, without navigation or extra history.
  Remove obsolete share HTML on page rebuilds. Keep ordinary product-page SEO metadata independent
  of gallery state. Product-page mailto links must include the product URL with the
  selected image fragment, without separate filename/direct-image lines. Keep spaces percent-encoded
  and never send emails automatically.
- See `docs/seo-massnahmenplan.md` for baseline findings, priorities, implementation
  evidence and remaining account-level hosting/Search Console tasks.

## Image studio

- Users can explicitly save their own API key in browser Local Storage via the UI.
  Send it only in an Authorization header directly to `https://api.openai.com`.
  Validate and snapshot it per request. There are no backend routes or environment
  settings; never read or publish old `.env.image` files. Never embed
  credentials in public assets, URLs, API responses, error messages, or logs.
  Keep password inputs masked and empty after saving, support deletion and storage
  failures, and explain that browser storage is unencrypted and origin-specific.
- Use the official `openai` JavaScript SDK for Responses and image-edit requests.
  Keep `dangerouslyAllowBrowser: true` for the explicitly chosen browser-key flow,
  `maxRetries: 0` to avoid hidden attempts, logging off, and the API origin fixed.
  Pass cancellation signals and retain reported usage on SDK errors. Upload reference
  images as browser `File` objects through `client.images.edit`.
  esbuild bundles the SDK for static hosting without CDN imports or Node runtime
  dependencies. Publish its license alongside the bundle. `start:image` builds first
  and serves `dist/bootstrap/image/`; source `public/` contains a bare SDK import.
- Each image stays in one three-column row on desktop: original, editable product-image
  prompt, and result. Mobile uses independent Original/Prompt/Ergebnis tabs per image,
  at <=700 CSS px or on coarse-pointer screens <=1000 CSS px (including landscape).
  Keep the queries in studio.css, studio.js and image-editor.js aligned. Preserve drafts,
  results and running requests across tab/viewport changes; tab navigation never calls APIs.
  Restore all three visible sections and their ordinary semantics on desktop. GitHub controls
  collapse only on mobile. See docs/image-studio-mobile.md for verification.
  New images get independent rows. The prompt column contains
  image-only analysis, text-only prompt improvement, output size, and generation.
- Prompts can be typed manually without analysis. Image/format changes require
  checking and editing, improving, or regenerating the prompt before generation.
  Both analysis and improvement replace the editable text only after success;
  preserve the previous prompt on errors/cancellation and account for both actions.
- Analysis must not trigger generation automatically. Only the explicit generate
  action sends the reviewed prompt and original image to the image-editing API.
- The result column also supports explicit follow-up edits: send the latest
  generated image and the entered refinement prompt to the same image-editing
  endpoint. Keep its output size and source revision; no fresh analysis is needed.
  Keep the prior result and prompt on failure/cancellation, and account for each
  refinement as a separate paid request in the existing cost history.
- Allow loading a finished JPG/PNG/WebP directly into the result column without OpenAI.
  Use the empty "Platz für etwas Schönes" preview as a keyboard-accessible upload button,
  rather than adding a separate upload button above the preview.
  Preserve its dimensions and original preview/edit source, and prepare a local JPEG download.
  Imports require the existing 10 MB/40 MP limits; catalog uploads accept any 4:3 dimensions.
  Preserve previous results on failed or cancelled imports. Imported results work without a reference
  image or API key; optional follow-up generation uses a supported output size for their orientation.
  Keep imported results in row counts, unload warnings and upload destination validation.
- Generate draft product-image prompts in German, regardless of the input language.
  Preserve names and product inscriptions in their original spelling and language;
  forward the reviewed prompt verbatim to generation.
- Source images and results stay in memory. Adding to the catalog requires the explicit
  GitHub upload action; generation must never commit or publish automatically. Preserve uploads
  and prompts when showing request errors.
- `public/github.mjs` uses bundled Octokit REST calls directly to `https://api.github.com`.
  `public/github-ui.js` owns the PR/product/image dialogs. Keep each image in its existing
  three-column desktop row or mobile tabs; show its selected GitHub target in the result column. Folder selection
  and file browsing belong inside "Zu Produkten hinzufügen", with no sidebar on the main page.
  The upload dialog has a category/product-folder dropdown at the top, followed by small image
  previews captioned with their filenames. Sort exactly like `mustache.ts` sortImages (numeric
  prefixes, then generated small-image filenames in German order); label the first image as title
  image. Load immutable image blobs through Octokit with the PAT only in Authorization headers,
  limit concurrency, and revoke preview URLs/abort reads on folder change, close or disconnect.
  Start the product-folder dropdown empty on every dialog opening. Populate options from the
  existing branch tree without fetching product YAML, thumbnails or an OpenAI description.
  Reload the selected branch catalog after a folder is selected; show loading/errors instead
  of stale previews. Include branch/commit identity in gallery caching. After upload, load the
  confirmed commit tree directly so new files are visible without waiting for branch-ref caches.
  Connecting/selecting branches must not eagerly download every product specification. Load
  only the selected folder's YAML on demand and cache validated specs in memory by blob SHA.
  Load all specifications only when creating a product, for unique IDs and allowed-tag validation.
  Refresh branch/tree metadata to detect changes, but reuse immutable spec contents across branches
  and image-only commits. Clear the spec cache on disconnect; never store tokens or images in it.
  There is no Node.js backend, CDN runtime import or shared server credential.
- Save GitHub PATs only through explicit masked browser settings, separately from OpenAI keys.
  Clear the input after saving; support deletion, storage failures and cross-tab token changes.
  Tokens are unencrypted and origin-specific. Send a snapshotted token only in an Authorization
  header to the fixed GitHub API origin; reject redirects and disable logs and automatic retries.
  Never put real tokens in source, tests, error messages, logs or OpenAI requests.
- Only upload new JPEGs and YAML files under `products/` on the user-selected repository branch.
  List all branches with pagination except `main` and `gh-pages`, and reject those two names in
  saved sessions, selection and writes. Other branch names, including non-image-studio branches,
  are valid. Selecting a branch must reload its catalog and changes without creating a PR.
  Provide a manual refresh button and show commits ahead of main in the merge button.
  Read the actual branch ref and compare its SHA against main after uploads and on refresh;
  delayed PR metadata must not overwrite the uploaded head or block a valid merge.
  Check filenames, existing stems, unique IDs and actual JPEG pixels/4:3 dimensions.
  New products may only use tags already present on committed products in the selected branch,
  with exact spelling and capitalization. Validate both the dialog field and the product creation/
  first-upload paths; pending drafts must not introduce allowed tags themselves.
  New branch names derive from the PR title, with a numeric suffix on collision. Preserve existing
  sessions; never overwrite an existing branch when creating a new one. Existing branches can
  be selected for uploads. Reusing a deleted branch name must create a new PR,
  without attaching to a previously closed or merged PR with the same head name.
  Commit a new product's `spec.yaml` with its first image atomically; pending products stay local
  until then. Image sidecars contain only `description`. Never overwrite existing files
  or force-push. Persist session metadata and drafts, not image bytes or generated prompts.
- Publishing is an explicit separate action: refresh and review PR files, then merge with an
  expected head SHA. Do not gate merging on an Actions validation workflow. Merging includes all
  changes on the selected branch, including existing changes outside products. Reuse an open PR
  targeting main, or create it on upload/merge. Show PR and deployment links/status; missing
  Actions read access or deployment-status failures must not prevent a successful merge.
  Remote writes in tests must be mocked.
- Selecting a product folder or preparing a new product in "Zu Produkten hinzufügen" analyzes
  the result JPEG through OpenAI Responses using
  the description script's German alt-text instructions and `DEFAULT_DESCRIPTION_MODEL`.
  Display the editable draft only in the upload dialog, with no description input below the result; reuse it for the same
  result, retaining it when the target folder changes. Regeneration is explicit and paid. Require a nonempty reviewed description and
  upload its same-stem YAML atomically with the JPEG. Never write to GitHub merely on dialog open.
  Abort analysis on close; retain drafts/results on failures and record every attempt, including
  cancellation and reported failure usage, in existing row/session costs. Mock description calls.
- Result downloads must be real JPEG files with a `.jpg` extension, at the
  generated pixel dimensions. Convert locally at 95% quality with white behind
  transparency. Keep the unmodified image source (PNG for generated results) for previews and subsequent API edits,
  and revoke both preview and download object URLs when replacing/removing results.
- Rotate/crop edits run locally in `public/image-editor.js`. Keep the initial
  upload for restoration and render edits from it. Apply edits to the reference
  used by both image API steps; mark prompts for review when the reference changes while
  retaining prior drafts, results, and costs. Check exported pixels and the
  cancel/reset paths in the browser when changing the editor.
- For API or state changes run `npm run test:image`; for UI changes also inspect
  the horizontal workflow, multiple rows, prompt review, and download in a browser.
- Tests must mock OpenAI rather than make billable calls. Report whether live API
  verification was possible; no API key is required to develop or test the app.
- Request costs are estimates from reported usage and versioned prices in
  `image-studio/public/costs.mjs`, converted with cached ECB rates from the public,
  CORS-enabled Frankfurter API. Send no credentials, prompts, or images to that API.
  Keep missing usage/rates and unsupported model prices visibly unknown. Retain
  known usage on failures; removing rows must not reduce session spending.
  Mock exchange-rate providers in tests and verify price changes against official docs.
