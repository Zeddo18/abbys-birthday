# Abby's Birthday Website

A mobile-first interactive birthday scrapbook for Abby. Built with Next.js, TypeScript, Tailwind CSS, and Framer Motion.

## Local development

```bash
npm install
npm run dev
```

Edit `src/config/birthday.ts` to personalize the letter, notes, gallery captions, final message, and music title. Add permitted audio at `public/audio/until-i-found-you.mp3` and photos under `public/images/`. Birthday videos are stored under `public/videos/memories/`.

## Cloudflare Pages deployment

This project is configured for Next.js static export. It has no server actions, API routes, or server-side runtime data requirements.

In Cloudflare Dashboard:

1. Open **Workers & Pages → Create → Pages → Connect to Git**.
2. Select the GitHub repository `Zeddo18/abbys-birthday`.
3. Set production branch to `main`.
4. Set build command to `npm run build`.
5. Set build output directory to `out`.
6. Leave environment variables empty unless a future feature explicitly requires one.
7. Save and deploy.

The build output includes the static HTML, JavaScript, CSS, and public audio/image/video assets. The existing Vercel project should remain untouched until the Cloudflare deployment and mobile acceptance tests pass.

## Static export verification

```bash
npm run typecheck
npm run build
npm run test:e2e
```

Playwright serves the generated `out/` directory locally, so browser tests exercise the same static files that Cloudflare Pages will publish.
