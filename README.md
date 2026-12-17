# Issaka Hamdan — Portfolio

Personal portfolio site for Issaka Hamdan, Mechanical Engineering student at the
University of Ottawa.

**Stack:** vanilla HTML / CSS / JS — no build step, no framework, no dependencies
beyond Google Fonts.
**Theme:** snow-white page over warm beige bands, with an azure accent
(`--accent: #1A5FD6`) and a deep-ink highlight reserved for achievements.
All accent/text pairs meet WCAG AA on both the white and the beige
surfaces; most reach AAA on white.

---

## Running it locally

It is a static site, so any static server works. Opening `index.html` directly
also works, though `file://` blocks a few things.

```bash
npx serve .
```

A PowerShell preview server is included for local development (it is git-ignored):

```bash
powershell -ExecutionPolicy Bypass -File .claude/serve.ps1
```

Then open <http://localhost:3333>.

---

## Deploying to GitHub Pages

1. Create a repository named `<your-username>.github.io` (serves at the domain
   root) or any other name (serves under `/<repo-name>/`).
2. Push this folder to it.
3. **Settings → Pages → Source: `main` / `/ (root)`**, then save.
4. Wait ~1 minute for the first build.

### After the first deploy — required

`index.html` ships with `https://example.com` as a placeholder. LinkedIn,
Facebook and Slack require an **absolute** URL for link previews; a relative path
is ignored and no preview card is shown. Replace it in these tags:

- `og:url`
- `og:image`
- `twitter:image`

Verify the result with the
[LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) — it also
clears LinkedIn's cache, which otherwise holds a stale preview for weeks.

---

## Contact form

The form has two modes, selected by `data-endpoint` on `<form id="contactForm">`:

| `data-endpoint` | Behaviour |
| --- | --- |
| empty (default) | Opens the visitor's mail client with a pre-filled message |
| a Formspree URL | Posts the message as JSON; nothing else needs changing |

The default depends on the visitor having a mail client configured — a recruiter
on webmail may see nothing happen, which is why the address stays on screen
rather than claiming success. To remove that limitation, create a free form at
[formspree.io](https://formspree.io) and set:

```html
<form class="contact-form" id="contactForm" data-endpoint="https://formspree.io/f/YOUR_ID">
```

---

## Customising

**Colours** — every colour is a CSS variable at the top of `styles.css`.
Changing `--accent`, `--bg-1` and `--ink` re-themes the whole site.

**Contact details** — in `index.html`: `hissa035@uottawa.ca`,
`+1 506-233-8384`, and the LinkedIn URL.

**Rotating hero titles** — the `titles` array in `script.js`.

**Résumé** — replace `assets/Issaka_Hamdan_CV.pdf`, keeping the filename so the
three download links keep working.

---

## Structure

```
.
├── index.html              Every section, in order
├── styles.css              Variables, layout, animations
├── script.js               Loader, canvas, cursor, reveal, form
├── favicon.svg
├── assets/
│   ├── og-cover.png        1200×630 link-preview card
│   ├── Issaka_Hamdan_CV.pdf
│   └── *.jpg, *.png        Project renders, drawings and shop photos
└── .claude/                Local preview server (git-ignored)
```

---

## Browser support

Chrome 90+, Firefox 88+, Safari 14+, Edge 90+.
