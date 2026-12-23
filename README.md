# Tailmind

Tailmind is a modern admin dashboard template built with Tailwind CSS. It's designed for developers who want a clean, responsive, and easily customizable UI.

## 🚀 Key Features
- ⚡️ Built with Tailwind CSS v4 and Eleventy + Nunjucks
- 🌙 Dark & light mode
- 📱 Fully responsive for desktop & mobile
- 🧩 Modular components: sidebar, navbar, cards, tables, etc.
- 🎨 Re-brand by changing semantic color tokens in one file

## 🛠️ Development

Tailmind is built with [Eleventy](https://www.11ty.dev/) (Nunjucks templates) and [Tailwind CSS v4](https://tailwindcss.com/).

```bash
pnpm install
pnpm dev      # Eleventy dev server + Tailwind watch at http://localhost:8080
pnpm build    # production build to _site/
pnpm preview  # serve the built _site/
```

### Project structure

```
src/
├── _data/
│   ├── site.json            # site name, version, language
│   └── navigation.json      # sidebar menu (sections, links, groups)
├── _includes/
│   ├── layouts/base.njk     # main dashboard layout
│   ├── partials/            # sidebar, nav, header, footer, breadcrumb, theme-toggle
│   └── macros/icon.njk      # {{ icon("name") }} from the SVG sprite
├── assets/
│   ├── css/
│   │   ├── tailwind.css     # entry: imports only (compiled by @tailwindcss/cli)
│   │   ├── theme/           # fonts, font stacks (tokens.css), color tokens (semantic.css)
│   │   ├── base/            # element defaults
│   │   ├── layout/          # dashboard grid, sidebar, header
│   │   └── components/      # dropdown, menu, badge, avatar, theme switcher, …
│   ├── fonts/               # self-hosted Roboto (woff2)
│   ├── icons/icons.svg      # Bootstrap Icons sprite
│   └── js/                  # ES modules (main-module.js → features/, components/, utils/)
├── src.11tydata.json        # default layout for all pages
├── index.njk, 404.njk, …    # pages (one .njk per sidebar link)
public/                      # static files copied to the site root
```

A new page is just a `.njk` file in `src/`. The dashboard layout is applied by default (`src/src.11tydata.json`):

```njk
---
title: About
---
<p>Page content</p>
```

Every sidebar link already has a placeholder page (`{% include "partials/placeholder.njk" %}`): replace that line with the page content. Add or change menu items in `src/_data/navigation.json`.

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

## 📄 License

MIT License
