# Tailmind

Tailmind is a modern admin dashboard template built with Tailwind CSS. It's designed for developers who want a clean, responsive, and easily customizable UI.

**🔗 Live demo: [tailmind.gui.my.id](https://tailmind.gui.my.id/)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="src/assets/images/dashboard-tailmind-dark.webp">
  <img src="src/assets/images/dashboard-tailmind-light.webp" alt="Tailmind dashboard: sidebar, stat cards with sparklines, revenue and order status charts" width="100%">
</picture>

<details>
<summary>Light and dark mode side by side</summary>

| Light | Dark |
|---|---|
| ![Tailmind dashboard in light mode](src/assets/images/dashboard-tailmind-light.webp) | ![Tailmind dashboard in dark mode](src/assets/images/dashboard-tailmind-dark.webp) |

</details>

## 🚀 Key Features
- ⚡️ Built with Tailwind CSS v4 and Eleventy + Nunjucks; plain HTML, CSS and JavaScript, no framework
- 🎨 Role-based color tokens: re-brand an app by changing one file
- 🌙 Light, dark and system theme, with WCAG AA contrast in both
- 🧩 20+ components: buttons, cards, forms, validation, tables, data tables, charts, modals, tabs, media, …
- ⌨️ Keyboard support for menus, tabs, modals and table selection
- 📱 Responsive, with a slide-in sidebar and shared overlay on small screens
- 🐘 Ready for CodeIgniter 4 views (see the Documentation page)

## 🛠️ Development

Tailmind is built with [Eleventy](https://www.11ty.dev/) (Nunjucks templates) and [Tailwind CSS v4](https://tailwindcss.com/).

```bash
pnpm install
pnpm dev      # Eleventy dev server at http://localhost:8080 (rebuilds the CSS on every change)
pnpm build    # production build to _site/
pnpm build:release  # release build to dist/ (opens from file://) + release/tailmind-<version>.zip
pnpm preview  # serve the built _site/
```

Eleventy compiles Tailwind itself (see `eleventy.config.js`) into `_site/assets/css/style.css` (readable) and `style.min.css` (minified, for production), both with the Tailmind header comment (version, author and license from `package.json`). Built pages load `style.min.css`; the dev server loads `style.css`. So `pnpm build` and a plain `npx @11ty/eleventy` give the same output.

`pnpm build:release` (`scripts/release.js`) builds the same pages into `dist/` so they open straight from `file://` with no server: every URL is relative (`/forms/elements/` becomes `../../forms/elements/index.html`), the scripts are bundled and minified by esbuild into one classic `assets/js/main.js` (the module sources are left out), the icon sprite is inlined in each page, and both `style.css` and `style.min.css` are built, with pages loading the readable `style.css`. It then zips `dist/` with `LICENSE` and `README.md` into `release/tailmind-<version>.zip`, ready to attach to a GitHub release.

### Deploy (Cloudflare Pages)

| Setting | Value |
| --- | --- |
| Framework preset | None or Eleventy |
| Build command | `pnpm build` (or `npx @11ty/eleventy`) |
| Build output directory | `_site` |

### Project structure

```
src/
├── _data/
│   ├── site.json            # site name, version, language
│   ├── navigation.json      # sidebar menu (sections, links, groups)
│   ├── components.json      # component list: Documentation table, About count
│   ├── scripts.json         # script list: Documentation table, About count
│   └── license.js           # LICENSE file text, for the License page
├── _includes/
│   ├── layouts/             # base.njk (dashboard), auth.njk (sign-in pages, no sidebar)
│   ├── partials/            # head, sidebar, nav, header, footer, breadcrumb, theme-toggle
│   └── macros/icon.njk      # {{ icon("name") }} from the SVG sprite
├── assets/
│   ├── css/
│   │   ├── tailwind.css     # entry: imports only (compiled by Eleventy into style.css + style.min.css)
│   │   ├── theme/           # fonts, font stacks (tokens.css), color tokens (semantic.css)
│   │   ├── base/            # element defaults
│   │   ├── layout/          # dashboard grid, sidebar, header, page blocks, auth layout
│   │   └── components/      # one file per component (see Components below)
│   ├── fonts/               # self-hosted Roboto (woff2)
│   ├── icons/icons.svg      # Bootstrap Icons sprite
│   ├── images/              # favicon.png and the README screenshots
│   └── js/                  # ES modules (main-module.js → features/, components/, utils/)
├── src.11tydata.json        # default layout for all pages
├── index.njk, 404.njk, …    # pages (one .njk per sidebar link)
```

Vendor files are copied from `node_modules` at build time: Chart.js goes to `_site/assets/vendor/chart.js/` (see `eleventy.config.js`).

### Static files and favicon

There is no `public/` folder. Everything the site serves sits in `src/assets/` and is copied into `_site/assets/` by `eleventy.config.js` (`js`, `fonts`, `icons`, `images`, plus the Chart.js vendor files).

- **Favicon:** `src/assets/images/favicon.png` (512 × 512). `partials/head.njk` links it as the favicon and the Apple touch icon, so every layout gets it. To use your own, replace the file and keep the name.
- **Files at the site root** (for example `robots.txt` or a hosting `CNAME`): put them in `src/` and add a passthrough copy in `eleventy.config.js`, e.g. `eleventyConfig.addPassthroughCopy({ "src/robots.txt": "robots.txt" })`.

A new page is just a `.njk` file in `src/`. The dashboard layout is applied by default (`src/src.11tydata.json`):

```njk
---
title: About
---
<p>Page content</p>
```

Start a new page from `src/blank.njk`. Sign-in style pages use the auth layout instead: add `layout: layouts/auth.njk` to the front matter. Add or change menu items in `src/_data/navigation.json`. `partials/placeholder.njk` is still there for pages you haven't built yet.

## 🎨 Color tokens

Colors are named by **role**, not by hue: `text-muted`, not `gray-500`. Components only use these tokens, so dark mode and re-branding change the token values and never the components. All tokens live in [`src/assets/css/theme/semantic.css`](src/assets/css/theme/semantic.css): `:root` holds the light values, `[data-theme="dark"]` the dark ones.

### Tokens

| Group | Token | Light | Dark | Used for |
|---|---|---|---|---|
| Surface | `bg` | `#F8F8F8` | `#101214` | Page, sidebar, header |
| | `surface` | `#FFFFFF` | `#18191C` | Main panel, cards, tables |
| | `surface-raised` | `#FFFFFF` | `#2F3134` | Dropdowns, popovers, modals |
| | `surface-muted` | `#F1F1F1` | `#141518` | Secondary areas, table headers, inputs |
| Text | `text-primary` | `#2F3134` | `#DBDCDC` | Body text |
| | `text-secondary` | `#4C4D50` | `#BFBFC0` | Icons, supporting text |
| | `text-muted` | `#686A6C` | `#9A9C9E` | Placeholders, captions, labels |
| | `text-disabled` | `#A2A3A4` | `#4C4D50` | Disabled controls |
| Border | `border` | `#DBDCDC` | `#2F3134` | Default border, divider |
| | `border-strong` | `#85878A` | `#6E7073` | Inputs, strong dividers |
| | `focus-ring` | `#405FD0` | `#8DA2F7` | Focus outline |
| Brand | `brand` | `#405FD0` | `#405FD0` | Logo, brand mark |
| | `primary` | `#405FD0` | `#6E8BF2` | Buttons |
| | `primary-hover` | `#3450BA` | `#8AA2F5` | Button hover |
| | `primary-subtle` | `#ECEFFB` | `#1C2442` | Active menu item, selected row |
| | `on-primary` | `#FFFFFF` | `#101214` | Text on a primary button |
| | `link` | `#405FD0` | `#8DA2F7` | Links |
| Accent | `accent` / `on-accent` | `#3BE0F6` / `#0A2A30` | same | Highlights |
| Status | `success` | `#2F9E44` | `#4CC160` | Solid fill |
| | `warning` | `#EAB308` | `#F5C842` | Solid fill |
| | `danger` | `#DC3545` | `#F0686C` | Solid fill |
| | `info` | `#2F6FD0` | `#6BA1F0` | Solid fill |
| Interaction | `hover-overlay` | black 5% | white 6% | Hover on list and menu items |
| | `overlay` | black 50% | black 70% | Modal backdrop |

Each status color also has three variants:

| Variant | Example | Used for |
|---|---|---|
| `<status>-subtle` | `danger-subtle` | Alert or badge background |
| `<status>-text` | `danger-text` | Readable text in that color |
| `on-<status>` | `on-danger` | Text on the solid fill |

The values for every variant are in `semantic.css`.

### Tailwind utilities

| Utility | Gives |
|---|---|
| `bg-bg`, `bg-surface`, `bg-surface-raised`, `bg-surface-muted` | Surfaces |
| `text-primary`, `text-secondary`, `text-muted`, `text-disabled` | Text colors |
| `border` (no color needed), `border-strong`, `divide-border`, `outline-border-strong` | Borders |
| `outline-focus-ring`, `ring-focus-ring` | Focus |
| `bg-primary hover:bg-primary-hover text-on-primary` | Primary button |
| `bg-primary-subtle`, `bg-selected` | Active or selected item |
| `text-link`, `text-brand`, `bg-brand` | Brand color |
| `bg-danger text-on-danger` | Solid status badge or button |
| `bg-danger-subtle text-danger` | Alert (`text-danger` uses the `danger-text` value) |
| `hover:bg-hover-overlay`, `bg-overlay` | Interaction |

Opacity modifiers work as usual, e.g. `bg-bg/69`.

### Rules

- **No `dark:` color pairs.** Write `bg-surface`, not `bg-white dark:bg-gray-900`. The token already switches with `data-theme`.
- **No palette names in components.** Tailwind's default palette still exists, but use it only for one-off content, never in layout or components.
- **`text-primary` is the main text color**, not blue. For brand-blue text use `text-link` or `text-brand`.
- **Pair every solid fill with its `on-` token**: `bg-primary text-on-primary`, `bg-warning text-on-warning`. White text is not readable on every color, and `on-primary` switches to dark text in dark mode.
- **Depth comes from brightness, not shadows.** In dark mode, higher layers are lighter: `bg` → `surface` → `surface-raised`.
- **Avoid pure black and white for text and backgrounds.** Text stays slightly dimmed (`#DBDCDC`) in dark mode.
- **A theme can be scoped.** `data-theme="light"` or `data-theme="dark"` on any element switches the tokens inside it, e.g. a light preview on a dark page.

### Re-branding an app

To use Tailmind in another app, change only the values in `semantic.css` and keep the token names. Every component follows. For example, a teal brand:

```css
:root {
	--brand: oklch(…);          /* #009988 */
	--primary: oklch(…);        /* #00786C */
	--primary-hover: oklch(…);  /* #00675D */
	--primary-subtle: oklch(…); /* #E6F5F3 */
	--link: oklch(…);           /* #00786C */
	--focus-ring: oklch(…);     /* #009988 */
}

[data-theme="dark"] {
	--primary: oklch(…);        /* #2BB3A3, lighter on a dark background */
	--on-primary: oklch(…);     /* #04231F, dark text on a light button */
	/* … */
}
```

Check new values against WCAG AA (contrast ≥ 4.5:1). Check text tokens, `link`, and `on-*` tokens against the surfaces they sit on. All Tailmind defaults pass.

## 🧩 Components

Every component has a demo page with live examples and its markup. Class names use single hyphens and no prefix; they avoid Tailwind's own utility names.

**Adding a component:** add its CSS file to `src/assets/css/tailwind.css` and an entry to [`src/_data/components.json`](src/_data/components.json) (`name`, `classes`, `js`, `url`). The Documentation page table and the component count on the About page are built from that file. Update the table below by hand.

| Component | CSS file | Main classes | Script | Demo |
|---|---|---|---|---|
| Alert | `components/alert.css` | `alert`, `alert-success` … `alert-danger`, `alert-solid`, `alert-close` | `alert-dismiss.js` | `/components/alerts/` |
| Badge | `components/badge.css` | `badge`, `badge-<color>`, `badge-solid`, `badge-dot`, `badge-count` | — | `/components/badges/` |
| Button | `components/button.css` | `btn`, `btn-<color>`, `btn-subtle`, `btn-outline`, `btn-ghost`, `btn-sm`, `btn-lg`, `btn-square`, `btn-spinner` | — | `/components/buttons/` |
| Icon button | `components/icon-button.css` | `icon-btn` | — | header |
| Card | `components/card.css` | `card`, `card-header`, `card-body`, `card-footer`, `card-media`, `card-muted`, `card-raised`, `card-link` | — | `/components/cards/` |
| Dropdown | `components/dropdown.css` | `dropdown`, `dropdown-panel`, `dropdown-box`, `dropdown-menu`, `dropdown-item`, `dropdown-divider` | `toggle.js` | `/components/dropdowns/` |
| Overlay | `components/overlay.css` | `overlay` (one `#overlay` in the layout) | `utils/overlay.js` | `/components/modals/` |
| Modal | `components/modal.css` | `modal`, `modal-header`, `modal-body`, `modal-footer`, `modal-sm`, `modal-lg` | `toggle.js` | `/components/modals/` |
| Tabs | `components/tabs.css` | `tabs`, `tab-list`, `tab`, `tab-panel`, `tabs-pills`, `tabs-boxed`, `tabs-vertical` | `tabs.js` | `/components/tabs/` |
| Accordion | `components/accordion.css` | `accordion`, `accordion-item`, `accordion-trigger`, `accordion-panel` | — (`<details>`) | `/contact/` |
| Form | `components/form.css` | `form-group`, `form-label`, `form-control`, `form-check`, `form-switch`, `form-file`, `input-group`, `input-icon`, `choice-card` | — | `/forms/elements/` |
| Form layout | `components/form.css` | `form-stack`, `form-grid`, `form-horizontal`, `form-inline`, `form-section`, `form-actions` | — | `/forms/layouts/` |
| Validation | `components/form.css` | `form-error`, `form-success`, `form-warning`, `[aria-invalid]`, `[data-valid]` | `form-validation.js` | `/forms/validation/` |
| Table | `components/table.css` | `table-wrap`, `table-striped`, `table-hover`, `table-compact`, `table-bordered`, `table-sticky` | `table-select.js` | `/tables/basic/` |
| Data table | `components/data-table.css` | `data-table`, `data-table-toolbar`, `sort-button`, `data-table-footer` | `data-table.js` | `/tables/data/` |
| Pagination | `components/pagination.css` | `pagination`, `page-link`, `page-gap` | — | `/tables/data/` |
| Chart | `components/chart.css` | `chart`, `chart-sm`, `chart-lg`, `chart-swatch` | `charts.js` (Chart.js) | `/charts/` |
| Progress | `components/progress.css` | `progress`, `progress-bar`, `progress-<color>`, `progress-sm` | — | `/media/` |
| Media | `components/media.css` | `media-grid`, `media-thumb`, `media-object`, `media-embed`, `avatar-initials`, `avatar-group`, `file-list`, `dropzone` | `dropzone.js` | `/media/` |
| Typography | `components/typography.css` | `page-title`, `page-subtitle`, `section-heading`, `doc-content` | — | `/docs/` |
| Page blocks | `layout/page.css` | `page-header`, `page-actions`, `content-split`, `content-aside`, `content-grid`, `content-narrow`, `detail-list`, `timeline` | — | `/layout/` |
| Auth layout | `layout/auth.css` | `auth`, `auth-main`, `auth-card`, `auth-title`, `auth-divider`, `auth-aside` | — | `/auth/login/` |
| Navigation | `components/nav.css` | `nav`, `nav-link`, `nav-group`, `nav-sub`, `nav-sublink` | — | sidebar |

## 🗂️ Pages

| Page | URL | Shows |
|---|---|---|
| Dashboard | `/` | Stat cards with sparklines, revenue and status charts, recent orders, top products, activity |
| All Posts | `/posts/` | Post list with search, status and category filters, sorting, paging, bulk publish / draft / trash |
| Add Post | `/posts/new/` | Editor: title, slug from the title, Markdown toolbar, excerpt, search listing preview, publish settings, categories, tags, featured image |
| Category | `/posts/categories/` | Add form with parent and token color; list with child categories, post counts, bulk delete and a delete confirmation |
| Tag | `/posts/tags/` | Add form; list with an unused filter and merge; tag cloud sized by use |
| Alerts, Badges, Buttons, Cards, Dropdowns, Modals, Tabs | `/components/…/` | Each component with every variant, state and its markup |
| Form Elements | `/forms/elements/` | Inputs, select, textarea, checkboxes, switches, file, range, input groups, states |
| Form Layouts | `/forms/layouts/` | Stacked, grid, horizontal, inline filter bar, settings sections |
| Validation | `/forms/validation/` | Live validation with error summary; server-side errors for CodeIgniter 4 |
| Basic Tables | `/tables/basic/` | Striped, compact, hover, row selection with bulk actions, bordered, sticky header, empty state |
| Data Tables | `/tables/data/` | Search, filters, sorting, paging and selection; server-side paging for CodeIgniter 4 |
| Charts | `/charts/` | Line, bar, stacked, horizontal, doughnut and sparkline charts in the token colors |
| Layouts | `/layout/` | Surface layers, page header, main + aside, card grids, narrow content |
| Media | `/media/` | Gallery, upload dropzone, upload progress, video, avatars, media objects |
| Profile, Settings | `/account/…/` | Profile with tabs and timeline; settings with validation, theme choice, sessions, delete account |
| Login, Register, Forgot Password | `/auth/…/` | Auth layout, password Show/Hide and strength meter, reset flow |
| Blank Page | `/blank/` | Starting point for a new page |
| Documentation, Changelog, About, Contact, License | `/docs/` … | Template docs and the CodeIgniter 4 guide, releases, credits, contact form with FAQ, MIT license |
| 404 | `/404.html` | Not-found page with popular links |

## ⚙️ JavaScript

`src/assets/js/main-module.js` is the only script tag; it loads every module below once the page is ready. A module does nothing on a page without its markup, and each uses one delegated listener per event, so elements added later work too. Remove a line from `main-module.js` to leave a feature out.

**Adding a script:** import it in `main-module.js` and add an entry to [`src/_data/scripts.json`](src/_data/scripts.json) (`file`, `does`). The Documentation page table and the script count on the About page are built from that file.

| Module | Turned on by | Does |
|---|---|---|
| `features/theme-toggles.js` | `.theme-toggle`, `input[data-theme-choice]` | Light, dark or system theme, saved in `localStorage` |
| `features/sidebar-toggle.js` | `.sidebar-toggle` | Collapses the sidebar on large screens, slides it in with the overlay on small ones |
| `components/toggle.js` | `.toggle-button`, `[data-toggle-target]` | Dropdowns and modals: outside click, Escape, menu keys, dialog focus, `data-overlay` |
| `utils/overlay.js` | imported by other modules | Shared `#overlay`: `showOverlay()`, `hideOverlay()`, `onOverlayClick()` |
| `components/alert-dismiss.js` | `.alert-close` | Removes the alert |
| `components/tabs.js` | `[role="tablist"]` | ARIA tabs with arrow keys and Home/End |
| `components/form-validation.js` | `form[data-validate]` | Messages, error summary, `data-match`, server errors, demo success |
| `components/table-select.js` | `[data-select]` | Row checkboxes, select all, Shift+click, bulk action bar |
| `components/data-table.js` | `[data-table]` | Search, filters, sorting and paging of rows in the page |
| `components/charts.js` | `canvas[data-chart]` | Chart.js charts from a JSON spec, in the token colors; loads Chart.js on demand |
| `components/dropzone.js` | `[data-dropzone]` | Drag and drop for a file input, with a file list |
| `components/password-toggle.js` | `[data-password-toggle]` | Show/Hide for a password field |
| `components/password-strength.js` | `[data-password-strength]` | Strength meter in the status colors |
| `components/form-helpers.js` | `[data-char-count]`, `[data-slug-from]`, `[data-mirror]`, `[data-format]` | Character counts, slug from a title, live previews, Markdown buttons |

## 📦 Third-party

| Project | License | Used for |
|---|---|---|
| [Tailwind CSS](https://tailwindcss.com) | MIT | Styles and utilities |
| [Eleventy](https://www.11ty.dev) | MIT | Builds the demo pages (build only) |
| [Chart.js](https://www.chartjs.org) | MIT | Charts, served from `assets/vendor/chart.js/` |
| [Bootstrap Icons](https://icons.getbootstrap.com) | MIT | Icon sprite, and the Tailmind logo: the [wind](https://icons.getbootstrap.com/icons/wind/) icon |
| [Roboto](https://fonts.google.com/specimen/Roboto) | OFL-1.1 | Self-hosted typeface |

The Tailmind logo and `favicon.png` are the Bootstrap Icons [wind](https://icons.getbootstrap.com/icons/wind/) icon (© The Bootstrap Authors, MIT) on the primary color.

## 📄 License

MIT License
