# KANNIVIA Website (`site/`)

Static Astro + TypeScript website for KANNIVIA, hosted in the same repository under `site/`.

## Local Development

```powershell
cd site
npm install
npm run dev
```

Build production output:

```powershell
npm run build
npm run preview
```

## Deploy to Vercel

1. Import this GitHub repository in Vercel.
2. Set **Root Directory** to `site`.
3. Confirm Framework Preset is **Astro** (`buildCommand`: `npm run build`, `outputDirectory`: `dist`).
4. Deploy to get a `*.vercel.app` preview URL before connecting a custom domain.

## Notes

- Keep unpublished drafts, contributor contacts, and `.env` secrets outside `site/` (they stay in the root ops folders).
- Replace the placeholder form in `src/pages/newsletter.astro` with your free newsletter provider embed before launch.
- Add your verified editorial email address in `src/pages/contact.astro` once your domain is cleared.
