# codetheuri.github.io

Personal site and CV of Joseph Theuri, software engineer in Mombasa and founder of Urizon Software.
Live at https://codetheuri.github.io/

Plain HTML, CSS and JavaScript. No build step: edit and push.

## Adding or editing work

Everything about you and your work lives in **`assets/data/profile.js`**. Both the home page and the CV
(`cv.html`) render from it, so a project added there shows up in both places.

```js
{
  slug: "my-project",            // unique id
  name: "My Project",
  category: "system",            // "product" | "system" | "website" | "open-source"
  client: "Client name",
  status: "Live",
  url: "https://example.com/",   // and/or repo: "https://github.com/..."
  image: "assets/imgs/work/my-project.webp",   // optional 1200x750 screenshot
  summary: "One or two sentences on what it does.",
  stack: ["Nuxt", "Go"],
  featured: false,               // big card in "What I'm building"
  cv: true                       // include on the CV
}
```

## CV

`/cv.html` renders the CV live from `profile.js`. Its **Download PDF** button serves a pre-built file,
so after editing `profile.js` rebuild it with:

```sh
./scripts/build-cv-pdf.sh   # needs Chromium or Chrome; writes assets/pdfs/Joseph_Theuri_CV.pdf
```

Printing from the browser also works: the page uses zero `@page` margins, so no browser header or footer
(date, URL) is added.

## Files

- `assets/css/style.css`, `assets/js/script.js`: home page (filters, command menu with `/` or Ctrl/⌘+K, hover previews, theme)
- `assets/js/demo.js`: the "Pull the plug" offline-sync demo (outbox, backoff, idempotent server; state kept in localStorage)
- `assets/css/cv.css`, `assets/js/cv.js`: CV page
- `robots.txt`, `sitemap.xml`, `assets/imgs/og.png`: SEO and link previews
