# RAU Studio Website QA

Centralized, reusable Playwright checks for public RAU Studio project previews.

## Websites covered

- Artika Beauty Studio — https://artika-beauty-studio.pages.dev/
- Praktik Dokter Hewan Sekip — https://praktik-dokter-hewan-sekip-live.pages.dev/
- CV Berlian — https://cv-berlian-demo.pages.dev/
- Dharma Mobil — https://dharma-mobil.pages.dev/
- Showroom Libers — https://8bitlanok.github.io/Showroom-libers/

Lapak Sidimpuan is intentionally excluded.

## What is checked

- HTTP response and page availability
- Non-empty document title and visible body
- Uncaught JavaScript page errors
- Image loading
- Mobile horizontal overflow
- Full-page screenshots for desktop and mobile

## Run

1. Open the Actions tab in this repository.
2. Select **Website QA**.
3. Click **Run workflow**.

The workflow also runs on pushes to `main` and every Monday at 02:00 UTC. Screenshots and the HTML report are uploaded as a downloadable workflow artifact and retained for 14 days.

## Local run

```bash
npm install
npx playwright install chromium
npm test
```

## Notes

- This checks public preview URLs; it does not deploy or modify the websites.
- Third-party services can occasionally fail or rate-limit image requests. Review the failed URL before treating an image failure as a website defect.
- GitHub Actions minutes and artifact limits depend on repository visibility and the account's current GitHub plan.
