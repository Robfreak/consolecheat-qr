# consolecheat-qr

Standalone URL QR-Code-Generator for GitHub Pages.

- Live: later at [https://qr.consolecheat.com](https://qr.consolecheat.com)
- Pages URL: `https://robfreak.github.io/consolecheat-qr/`
- Stack: Vite, React, TypeScript
- QR encoding: local ISO/IEC 18004 via the bundled `qrcode` package

`vite.config.ts` sets `base: './'`, so the same build works on the project Pages path and on the custom domain.

## Local development

```bash
npm ci
npm test
npm run dev
```

## Production build

```bash
npm ci
npm test
npm run build
```

The static output is written to `dist/`.

## GitHub Pages

The workflow in `.github/workflows/pages.yml` installs with `npm ci`, builds, and deploys `dist/` with GitHub Actions Pages.

When the custom domain is ready, add `public/CNAME` containing `qr.consolecheat.com` and configure the domain in the repository Pages settings. No rebuild of asset paths is required.

## Privacy

QR codes are generated entirely in the browser. Language and theme preferences are stored under `consolecheat-qr-v1`. Entered URLs are not saved.
