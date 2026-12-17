# dev/ (not shipped)

Developer-only helpers. Nothing in this folder goes into the Chrome Web Store zip
(`scripts/pack.mjs` copies only manifest.json, popup.*, src/ and icons/).

- `smoke.mjs`: loads the unpacked extension in Chromium (Playwright) to confirm the
  manifest, CSP and module imports load without errors, runs `extractPageSnapshot`
  in a real DOM against `test/fixtures/sample-article.html`, and renders the store
  screenshots from that sample page. Needs `playwright-core` and a Chromium build;
  run `PLAYWRIGHT_CORE=/path/to/playwright-core node dev/smoke.mjs <out-dir>`.
- `harness.html`: renders popup.html with a stubbed `chrome` object so screenshots
  can be taken outside a real toolbar popup. The stub returns the snapshot measured
  from the sample page; it never touches the network.
