# Parking Lot

Out-of-scope items noticed during the v1 freeze engagement. **Not built** — logged here and moved past, per the frozen scope.

## Deferred (explicitly out of scope for v1)
- OAuth providers, magic links, password reset flow (Phase 5 is email+password only).
- Events / Eventbrite, payments / Stripe, real profile pages, push notifications, offline-first, admin dashboard.
- Matcher scoring/ranking (stays boolean filtering).

## Noticed but not addressed (scope frozen)
- **`Explore.vue` heroImageMap uses `public/xxx.jpg` paths** (e.g. `public/romantic.jpg`). Under Vite, `public/` assets are served from the root (`/romantic.jpg`), so these 404 and fall back to a gradient. One-word fix (`public/` → `/`) but not in any listed phase. Blocks the Phase 3 hero-JPG compression from having visible effect until fixed.
- **`WeatherPicks.vue` placeholder `public/placeholder-200x120.png`** — same wrong-`public/`-path issue.
- **`npm audit` reports vulnerabilities in dev dependencies** (from `sharp`/`vite-plugin-pwa` transitive packages). Build-time only, not shipped to users. Not chased under the freeze.
- **Unused framework default assets** `public/vite.svg` and `src/assets/vue.svg` remain (favicon now uses the WBITC monogram). Harmless; not in the Phase 7 delete list.
- **Stray `package-lock.json` (89 bytes) at the repo parent** `/Users/djdonikay/Desktop/wbitc-nuxt/` — outside the git repo, not the app's real lockfile. Left in place.
- **Premium waitlist URL not set** — `PREMIUM_WAITLIST_URL` in `VibeMatchResults.vue` is an empty placeholder; the CTA is a no-op button until you supply the link (by design, per Phase 6).
- **Bundle size warning**: `dist/assets/index-*.js` is ~1.9 MB (542 KB gzip); build warns chunks exceed 500 kB. Driven largely by `mapbox-gl` and `html2canvas` in the main chunk. Fix would be route-level code-splitting / `manualChunks`. Verbatim warning:
  > (!) Some chunks are larger than 500 kB after minification. Consider: Using dynamic import() to code-split the application; Use build.rollupOptions.output.manualChunks to improve chunking; Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
