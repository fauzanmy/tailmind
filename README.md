# Tailmind

Tailmind is a modern admin dashboard template built with Tailwind CSS. It's designed for developers who want a clean, responsive, and easily customizable UI.

## 🚀 Key Features
- ⚡️ Built with Tailwind CSS v4 and Eleventy + Nunjucks
- 🌙 Dark & light mode
- 📱 Fully responsive for desktop & mobile
- 🧩 Modular components: sidebar, navbar, cards, tables, etc.
- 🎨 Easy to customize with Tailwind configuration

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
├── _data/site.json          # global data (site name, version, menus)
├── _includes/
│   ├── layouts/base.njk     # main dashboard layout
│   ├── partials/            # sidebar, header, footer, breadcrumb, dark-mode
│   └── menus/page.njk       # sidebar page menu
├── assets/
│   ├── css/tailwind.css     # Tailwind entry (compiled by @tailwindcss/cli)
│   └── js/                  # ES modules, copied as-is
└── index.njk                # pages: front matter `layout` + `title`
public/                      # static files copied to the site root
```

A new page is just a `.njk` file in `src/`:

```njk
---
layout: layouts/base.njk
title: About
---
<p>Page content</p>
```

## 📄 License

MIT License
