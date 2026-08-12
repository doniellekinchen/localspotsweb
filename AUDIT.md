# WBITC Codebase Audit

**Project:** We Be In The City (WBITC) — Atlanta lifestyle discovery app
**Audit date:** 2026-07-21
**Scope:** Read-only reconnaissance. No code was changed.
**Audited path:** `wbitc-website/` (the actual app lives here, not at repo root)

---

## ⚠️ Read this first: the framework premise is wrong

The build plan assumes **Next.js** (app/pages router, server components, API routes, RPC). None of that exists.

**This is a Vue 3 + Vite single-page app.** There is no server layer at all — no SSR, no API routes, no server components, no RPC. Every data call is a client-side Supabase query made directly from the browser using the public anon key. Any part of the plan that says "Next.js", "server component", "API route", or "middleware" does not map onto this codebase. Plan around a Vue SPA or a rebuild.

Two secondary structural facts:

- The repo folder is named `wbitc-nuxt` but there is **no Nuxt** either. Just Vite + `vue-router`.
- The app is one level down in `wbitc-website/`. There is also a stale `wbitc-website.backup/` folder and a stray root-level `.vite/` — both cruft.

---

## 1. Stack and structure

### Framework & key dependencies
From `wbitc-website/package.json`:

| Package | Version | Notes |
|---|---|---|
| `vue` | ^3.5.20 | Vue 3, Options API throughout |
| `vue-router` | ^4.5.1 | `createWebHistory` (HTML5 history mode) |
| `vite` | ^7.1.3 | Build tool. **Requires Node 20.19+/22.12+** |
| `@vitejs/plugin-vue` | ^6.0.1 | |
| `@supabase/supabase-js` | ^2.49.8 | Client-side data access |
| `mapbox-gl` | ^3.12.0 | Maps on results + listing pages |
| `@mapbox/mapbox-sdk` | ^0.16.1 | Forward geocoding |
| `html2canvas` | ^1.4.1 | Screenshot/share feature (also loaded a 2nd time via CDN) |
| `swiper` | ^11.2.8 | Photo carousel on listing detail |

- **Router type:** SPA client-side router. Not app/pages (that's a Next.js concept). Routes are declared in `src/router/index.js`.
- There is **no state management library** (no Pinia/Vuex). Cross-component state is passed by props or read straight from Supabase in each view.

### Route / page map
Defined in `src/router/index.js`. All routes resolve to a Vue view.

| Path | Name | Component | State |
|---|---|---|---|
| `/` | Home | `views/Home.vue` | **Finished** — landing page, hero video, stats, weather, trending, category tiles |
| `/about` | About | `views/About.vue` | **Finished** — static marketing page |
| `/contact` | Contact | `views/Contact.vue` | **Partial** — form has NO submit handler; "Send" does nothing (native submit → reload). Only the `mailto:` works |
| `/explore` | Explore | `views/Explore.vue` | **Finished** — hardcoded taxonomy browser; routes into CategoryDirectory |
| `/vibematch` | VibeMatch | `views/VibeMatch.vue` → `components/VibeMatchQuiz.vue` | **Finished** — the 4-step quiz |
| `/vibematch-results` | VibeMatchResults | `views/VibeMatchResults.vue` | **Finished** — the matcher + map + share |
| `/category-directory` | CategoryDirectory | `views/CategoryDirectory.vue` | **Finished** — grouped listings by `?filter=&value=` |
| `/listing/:id` | ListingDetails | `views/ListingDetails.vue` | **Finished** — single venue page, map, share |
| `/favorites` | Favorites | `views/Favorites.vue` | **Partial / orphaned** — reads `localStorage.favorites`, but nothing reachable writes it (see §4) |
| `/privacypolicy` | PrivacyPolicy | `views/PrivacyPolicy.vue` | **Finished** — static, `v-html` legal blob |
| `/termsofservice` | TermsOfService | `views/TermsOfService.vue` | **Finished** — static, `v-html` legal blob |
| `/date-types/date-night` | DateNightHub | `views/date-types/DateNightHub.vue` | **Finished** |
| `/date-types/solo-vibes` | SoloVibesHub | `views/date-types/SoloVibesHub.vue` | **Finished** — but shows dev-facing empty-state copy ("Add 'Solo' to your dateType or tags in Supabase") |
| `/date-types/friends-hangout` | FriendsHangoutHub | `views/date-types/FriendsHangoutHub.vue` | **Finished** — dev-facing empty-state copy |
| `/date-types/family-friendly` | FamilyFunHub | `views/date-types/FamilyFunHub.vue` | **Partial** — age filter + price filter are commented out / stubbed |

**No 404 / catch-all route.** An unknown path renders a blank `<router-view>`. The comment `// Optional: 404` is above the privacy route but no wildcard exists.

### Component inventory

| Component | Used by | Notes |
|---|---|---|
| `NavBar.vue` | `App.vue` (global) | Floating hamburger drawer. Favorites link commented out |
| `AppFooter.vue` | `App.vue` (global) | Internal links use `<a target="_blank">` not `<router-link>` → full reload + new tab. Typo email `hellow@...` |
| `VibeMatchQuiz.vue` | VibeMatch view | The quiz |
| `TrendingByBudget.vue` | Home | Budget-grouped carousels (data via prop) |
| `WeatherPicks.vue` | Home | **Hardcoded WeatherAPI key in client code** |
| `ExploreCard.vue` | **nobody** | Dead |
| `CategoryCard.vue` | **nobody** | Dead (Home reimplements the look inline) |

### Styling
- **Plain scoped CSS in every `.vue` file** + one global `src/style.css` + a design-token block in `App.vue`. **No Tailwind, no CSS modules, no preprocessor.**
- Design tokens (`--accent`, `--bg1`, etc.) are **redeclared in almost every file** rather than shared — lots of duplication.
- **Mobile-first? No — it's desktop-first with `max-width` media queries** walking down (`768px`, `640px`, `480px`, `430px`, `360px`). It is responsive and does adapt to phones, but the base styles target desktop. Individual quiz/results screens do use `100svh` and `env(safe-area-inset-bottom)` in spots.

---

## 2. Data layer

### Supabase usage pattern
- One client, created in `src/supabase.js` from `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`.
- **All queries are client-side**, fired from Vue `created()`/`mounted()` hooks or component methods. No server components, no API routes, no RPC, no Postgres functions. Everything is `supabase.from('atl_locations4').select(...)` plus `supabase.storage.from('locations_img').getPublicUrl(...)`.
- The matcher **fetches the entire table (`select('*')`) and filters in the browser** (see §3). Date-type hubs fetch `select('*').limit(500)`; Home/Weather fetch `.limit(50)`/`.limit(100)`.

### Tables referenced in code
Only **one** table is used: **`atl_locations4`**. (Plus Supabase Storage bucket **`locations_img`** for images.) No `profiles`, `users`, `saved_items`, or auth tables exist anywhere in code.

### Location data model
The intended schema is visible in `src/data/listings.json` (a 43-row seed file — see §7; note this file is **not** loaded by the app, but it mirrors the `atl_locations4` shape). Columns the code reads:

| Field | Type as used | Read by | Notes |
|---|---|---|---|
| `id` | int | everywhere | primary key |
| `name` | text | everywhere | |
| `city` | text | matcher, cards | |
| `address` | text (multiline) | listing, matcher, geocode | |
| `phone` | text | (not rendered anywhere) | collected but unused |
| `latitude` / `longitude` | number | matcher "near me", both maps | **empty in the seed data (0/43)** — critical, see below |
| `price` | text `"$"/"$$"/"$$$"` | matcher budget filter, cards | |
| `vibe` | text OR text[] (code handles both) | matcher, cards | inconsistent shape; code defensively normalizes |
| `in or out` | text `"in"/"out"` | date hubs env filter | column name literally has spaces |
| `placeType` | text | **the 7-category grouping**, matcher | |
| `isHot` | bool | Home "trending" count/featured | true on 1/43 rows |
| `dateType` | text CSV OR text[] | matcher "who with", hubs | e.g. `"solo, friends, family"` |
| `description` | text | cards, listing, fake AI tags | |
| `image` | text/path/JSON | resolved to Storage URL | **empty in seed data (0/43)** |
| `tags` | text CSV / text[] | listing, matcher area-match | |
| `hours` | JSON string | listing "Things to Know" | **empty in seed data (0/43)** |
| `website`, `instagram`, `tiktok` | text | listing links | |
| `notes` | text | (not rendered) | collected but unused |

**Fields the code expects but data may not fill** (from the seed snapshot, non-empty count / 43):
- `latitude` **0/43**, `longitude` **0/43** → "Near me" matching and every map marker silently fail. `ListingDetails` will geocode the address at runtime as a fallback, but the results-page map and distance sort get nothing.
- `image` **0/43** → every card falls back to a placeholder (and the placeholder URL is a dead domain — see §5/§7).
- `hours` **0/43** → the "Hours" block on the listing page never renders.
- `phone` 19/43, `description` 17/43, `notes` 13/43, `tiktok` 3/43 — thin.
- Well-populated: `name`, `city`, `in or out`, `placeType`, `vibe`, `dateType`, `price`, `address`, `tags`.

> Caveat: these counts are from the local seed file, which the app does **not** use. The live `atl_locations4` table could be more (or less) complete — it can't be inspected from the code alone. But the seed is the only schema-of-record present, and if it reflects production, the hard-data fields (coords, images, hours) are effectively unpopulated.

### Seed / migration / import tooling
- **`src/data/listings.json`** — 43 records, full schema. **Imported by nothing** (dead). Likely an early local data source replaced by Supabase.
- **`src/services/venues.js`** — a clean, paginated `getVenues()` query builder against `atl_locations4`. **Imported by nothing** (dead). It even contains notes-to-self about column array-ness (`vibeIsArray: true`).
- **No migration files, no SQL, no seed script, no import tooling.** The Supabase schema lives only in the dashboard.

### Env vars expected (names only)
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_MAPBOX_TOKEN` — referenced optionally in `ListingDetails.vue`, but falls back to a **hardcoded** token, so it's not required.

`.env.example` lists the two Supabase vars. `.env.local` exists on disk with the two Supabase values; it is **not** git-tracked (`.gitignore` excludes `.env*`). Good.

---

## 3. Vibe Match feature

### Where the logic lives
- **Input collection:** `components/VibeMatchQuiz.vue` (a 4-step wizard).
- **Matching logic:** `views/VibeMatchResults.vue`, in the `created()` hook (lines ~173–387). This is the whole matcher.

### How it works
The quiz collects 4 answers, pushes them onto the URL as query params, and navigates to `/vibematch-results`. The results view then:
1. `supabase.from('atl_locations4').select('*')` — **pulls the whole table**.
2. Resolves image paths to Storage URLs.
3. Filters **sequentially** (each stage narrows the set) in this order: **Location → DateType → Vibe → Budget**.
4. Sorts by distance (if coords exist) else alphabetically.
5. Groups by `placeType` and **caps each group to 1** for display.

There is **no scoring or ranking** — it's pure boolean filtering. "AI tags" (`generateAITags`) are keyword string-matching on the description with a 🧠 emoji; there is no AI involved.

### The four inputs — end-to-end wiring

| Input | Collected in UI | Used in matcher? | Verdict |
|---|---|---|---|
| **Location** (near me / Atlanta metro areas / other city) | Yes, step 0 | Yes — geocoords → 15-mi radius; or area name substring match; or free-text city fallback | **Wired.** But "Near me" and the radius depend on `latitude`/`longitude`, which are empty in the data → radius filter matches nothing, so it can silently return zero results in "Near me" mode |
| **Who you're with** (`dateType`) | Yes, step 1 (single select) | Yes — substring match against `item.dateType` | **Wired** |
| **Vibe** | Yes, step 2 (multi-select) | Yes — OR match: keep row if any selected vibe is in `item.vibe` | **Wired** |
| **Budget** | Yes, step 3 (multi-select) | Yes — `budgetArray.includes(item.price)` | **Wired but subtly broken.** It's an *exact string* match. The quiz offers combined options **`"$-$$"` and `"$$-$$$"`**, but venues are priced `"$"`/`"$$"`/`"$$$"`. Selecting a range matches **zero** rows unless a venue's price is literally stored as `"$-$$"`. Ranges don't expand. |

So all four inputs are wired, but **budget ranges don't work** and **location "near me" is undermined by missing coordinates**.

Additional matcher gotchas:
- It's strict AND across all four stages. With sparse data and multi-select vibes/budgets, it's easy to filter down to nothing → "No matches found."
- `MAPBOX_TOKEN` inside the quiz (`VibeMatchQuiz.vue` line 166) is set to `''`, so the "Other city" geocoder is **disabled** — an other-city entry becomes a plain text `placeName` with no coordinates, so it only matches via name/address substring.

### Per-category result cap — where the tier gate goes
- **The cap is hardcoded** in `VibeMatchResults.vue`, computed `limitedGroupedResults` (~line 414):
  ```js
  const maxPerType = 1; // ← set to 1 to show one location per place type
  result[type] = items.slice(0, maxPerType);
  ```
- **This is the single enforcement point.** Free tier (1) is already the hardcoded behavior. A paid tier of 3 would set `maxPerType = 3` here, gated on the user's plan. **There is no plan, no account, and no gate today** — it's a constant. Everything upstream (the full sorted list) is already computed, so both tiers are trivially available; only this slice enforces the limit.
- The "7 content categories" are the distinct `placeType` values. Grouping/emoji map recognizes: restaurant, park, spa, cafe, museum, bar, art gallery (7).

### Hardcoded / mock / placeholder data
- Placeholder images point at **`https://via.placeholder.com/...`** (VibeMatchResults, ListingDetails) and **Pexels/Unsplash URLs** (Home, Favorites, hubs). `via.placeholder.com` is a **defunct domain** — those images will fail to load.
- Mapbox token hardcoded in 3 files (`VibeMatchResults.vue`, `ListingDetails.vue`, `utils/mapbox.js`).
- The whole location taxonomy in `Explore.vue` (vibes/date-types/place-types) is hardcoded.
- `Home.vue` "Atlanta by the Numbers" `newThisWeek` is hardcoded to `0`.

---

## 4. Auth and accounts

- **Authentication: NONE.** `src/supabase.js` only calls `createClient`. There is no `signIn`, `signUp`, `signOut`, `auth.getUser`, session handling, route guard, or login/signup view anywhere. Supabase Auth is **not** used.
- **No user/profile/saved-items tables** are referenced in code. The only table is `atl_locations4`.
- **Guest usage is the only mode.** Everyone is anonymous. All reads go through the public anon key.
- **"Saved" = `localStorage` only**, and it's broken end-to-end:
  - `views/Favorites.vue` reads `localStorage.favorites` and fetches those IDs from Supabase.
  - `composables/useFavorites.js` (a proper add/remove/toggle composable) is **imported by nobody**.
  - `views/ListingCard.vue` has a working favorite heart that writes `localStorage.favorites` — but ListingCard is only used by `CategoryPage.vue`, which is **not in the router** (dead).
  - `ListingDetails.vue` **removed** its favorite button (replaced with Save/Share).
  - **Net result:** no reachable screen writes a favorite, so `/favorites` is always empty. The Favorites link is also commented out in both `NavBar.vue` and `AppFooter.vue`, so users can only reach it by typing the URL.

---

## 5. Screenshot / share feature

### Where it is
Three implementations, all using **`html2canvas`**:
- `VibeMatchResults.vue` → `saveShareImage()` renders a hidden `.share-card` of the matches. Plus a "More options" flyout with **Download .txt / .csv / Copy to clipboard** fallbacks.
- `ListingDetails.vue` → `saveShareImage()` renders a hidden single-listing `.share-card`, same txt/csv/copy flyout.
- `Favorites.vue` → `saveAsImage()` captures the live favorites grid.

Flow: render hidden node → `html2canvas` → `canvas.toBlob` → if `navigator.canShare({files})` use the Web Share API, else trigger a download.

### How it's loaded (this is part of the fragility)
`html2canvas` is loaded **twice and inconsistently**:
- Via **CDN `<script>` in `index.html`** (`window.html2canvas`) — this is what `Favorites.vue` calls (`window.html2canvas(...)`).
- Via **dynamic `import('html2canvas')`** — this is what `VibeMatchResults` and `ListingDetails` call.

So the npm dependency and a CDN copy both ship.

### What's broken / fragile
- **CDN dependency.** `Favorites.saveAsImage` relies on `window.html2canvas` from `cdn.jsdelivr.net`. Offline / CSP-restricted / PWA-standalone contexts can break it, and it's a blocking external `<script>` in the document head.
- **Tainted-canvas risk.** Share cards embed Supabase Storage / external placeholder images. `html2canvas` uses `useCORS: true`, but if any image host doesn't send permissive CORS headers, `toBlob()` throws a SecurityError and the capture fails.
- **Dead placeholder domain.** Share cards reference `via.placeholder.com`, which no longer resolves → broken images baked into (or breaking) the render.
- **Wrong share URL.** The results share card footer prints `{origin}/results`, which is not a real route (the route is `/vibematch-results`).
- **Heavy, main-thread.** `html2canvas` at `scale: 2` on a 1080px card is slow and janky on phones.

### Cleanest way to disable behind a flag (without deleting)
Add one build-time flag and gate the UI + handlers:

1. In `.env`: `VITE_ENABLE_SHARE=false`.
2. In each of the three components, read it once: `const SHARE_ENABLED = import.meta.env.VITE_ENABLE_SHARE === 'true'` (expose via `data()`), then wrap the share/More-options markup in `v-if="shareEnabled"` and early-`return` from `saveShareImage`/`saveAsImage`/`downloadTxt`/etc. when disabled.
3. Remove the CDN `<script src="...html2canvas...">` from `index.html` so it isn't fetched when off (the npm dynamic imports stay dormant because the buttons never call them).

This keeps all code intact and flips the whole feature off from one env var. No file deletion needed.

---

## 6. PWA readiness

**The app is not a PWA in any form.**

- **`manifest.json` / `manifest.ts`: none.** No web app manifest exists anywhere (`public/`, `index.html`, or config).
- **Service worker: none.** No `sw.js`, no `vite-plugin-pwa`/`workbox`, no `registerSW`.
- **Install prompt handling: none.** No `beforeinstallprompt` listener.
- **Icons:** the favicon is the default `vite.svg`. No app icons, no maskable icons, no `apple-touch-icon`.
- Positives that exist already: `<title>We Be In The City</title>` and `<meta name="viewport" ... viewport-fit=cover>` are set in `index.html`.

**App entry vs landing:** Everything is one SPA under `App.vue` (global NavBar + `<router-view>` + Footer). The **landing page is `/` (Home)** and the **app flow is `/vibematch`** — so there *is* a distinct entry route for the core feature, but there is **no separate app shell / standalone entry**; the marketing landing and the app share the same shell and chrome.

**What would break in standalone display mode:**
- **`AppFooter.vue` internal links** are `<a href="/contact" target="_blank">` (and about/privacy/terms) — in standalone these do a **full reload and/or kick out to a browser tab**, breaking the installed-app illusion. Should be `<router-link>`.
- **Autoplaying hero videos** on Home total **~247 MB** (`fun2.mp4` alone is **147 MB** — see §7). On a phone/installed app this is catastrophic for load and data.
- **External links** (venue website/instagram/tiktok, Google Maps) all `target="_blank"` → leave the app.
- **Mapbox** and **WeatherAPI** require network; no offline handling — a service worker would need a caching strategy.
- **Dead `via.placeholder.com`** images fail everywhere there's no real image (which is most cards, given `image` is empty in the data).
- No `<meta name="theme-color">`, no offline fallback page.

---

## 7. Health check

### Build status — **FAILS on the current machine**
`npm run build` **fails**. Verbatim:

```
> wbitc-website@0.0.0 build
> vite build

You are using Node.js 18.20.8. Vite requires Node.js version 20.19+ or 22.12+. Please upgrade your Node.js version.
vite v7.1.3 building for production...
transforming...
✓ 4 modules transformed.
✗ Build failed in 59ms
error during build:
[vite:vue] crypto.hash is not a function
file: /Users/djdonikay/Desktop/wbitc-nuxt/wbitc-website/src/App.vue
    at getHash (.../node_modules/@vitejs/plugin-vue/dist/index.js:140:16)
    ...
```

- **Root cause:** the installed Node is **18.20.8**; Vite 7 / `@vitejs/plugin-vue` needs **Node ≥ 20.19 (or ≥ 22.12)**. `crypto.hash` doesn't exist on Node 18. This is an environment mismatch, not (necessarily) a code error — the build likely succeeds on Node 20/22, but **as configured on this machine it does not build.** Pin a Node version (`.nvmrc` / `engines`) before launch and re-verify a clean production build; it has not been proven to build here.

### Dead code / unused files / abandoned experiments
- **Unreachable views:** `views/CategoryPage.vue` (not routed), `views/ListingCard.vue` (only used by CategoryPage).
- **Unused components:** `components/ExploreCard.vue`, `components/CategoryCard.vue`.
- **Unused modules:** `services/venues.js` (a whole query layer), `composables/useFavorites.js`, `data/listings.json` (43-row seed).
- **Stale directories:** `wbitc-website.backup/` (old `index.html` + `node_modules`), stray root `.vite/`, multiple `.DS_Store` files.
- **Stubbed/commented within live files:** FamilyFunHub age & price filters (commented-out UI + orphaned `toggleAge`/`clearAges`/`selectedAges`); DateNightHub `setScrollerRef()` no-op; Favorites/CategoryDirectory passthrough computeds; commented-out Favorites nav links in NavBar and AppFooter; `SoloVibesHub`/`FriendsHangoutHub` empty-state copy that addresses the *developer* ("add 'Solo' to your dateType or tags in Supabase").

### TODO / FIXME / HACK comments
**None.** A grep for `TODO|FIXME|HACK|XXX` across `src/` returns nothing. (The concerns are in commented-out code and dev-facing copy, not tagged markers.)

### Secrets / things committed that shouldn't be
- **Hardcoded WeatherAPI key** in `components/WeatherPicks.vue` (`key=REDACTED_WEATHER_API_KEY`) — a live secret in client source, in git.
- **Hardcoded Mapbox token** in `utils/mapbox.js`, `views/VibeMatchResults.vue`, `views/ListingDetails.vue` (public `pk.` token — lower risk, but should be an env var and URL-restricted).
- `.env.local` is present on disk but **correctly gitignored** (not tracked). Good.
- **Giant binaries committed to git:** `public/` is **274 MB**. Worst offenders are tracked in the repo:
  - `public/videos/fun2.mp4` — **147 MB**
  - `public/videos/fun4.mp4` — 53 MB
  - `public/videos/fun3.mp4` — 32 MB
  - `public/videos/fun5.mp4` — 10 MB
  - several 4–7 MB hero JPGs (`atlskyline2.jpg`, `softsky.jpg`, `foodie.jpg`, `museum.jpg`, `romantic.jpg`, `winebar.jpg`)

  Only 42 files are tracked, but the repo is huge and slow to clone because of these. These autoplay on the homepage.

### Other bugs / fragility worth flagging
- Several components reference assets as **`background-image: url(public/foo.jpg)`** or `placeholderImage: 'public/placeholder-200x120.png'` (Explore, WeatherPicks) — the `public/` prefix is **wrong for Vite** (should be `/foo.jpg`), so those images 404.
- `AppFooter` contact email typo: `hellow@webeinthecity.com`. Contact/About use `hello@...`; Terms uses `info@...` — three inconsistent addresses.
- `Contact.vue` form submits nowhere.
- Nondeterministic `Math.random()` ordering (and, in a few hubs, `Math.random()` used as a Vue `:key` fallback → unstable re-renders).

---

## v1 Scope Status Summary

| v1 item | Status | Notes |
|---|---|---|
| Landing page (info + install) | **PARTIAL** | Home page exists and is polished, but has **no install/PWA affordance**; hero autoplays ~247 MB of video (147 MB single file) — a launch-blocker on mobile |
| PWA manifest + service worker | **MISSING** | No manifest, no service worker, no install prompt, no app icons. Only `<title>` + viewport tag exist |
| App entry route separate from landing | **DONE** | Landing is `/`, core app flow is `/vibematch`. Distinct routes exist — but they share one SPA shell, not a separate app shell |
| Vibe Match: all 4 inputs wired | **PARTIAL** | All 4 (location, who-with, vibe, budget) reach the matcher. **But budget ranges (`$-$$`, `$$-$$$`) match zero rows (exact-string bug), and "Near me" depends on lat/long that are empty in the data.** Filtering is boolean AND, no scoring |
| Free tier: 1 result per category | **DONE (by accident)** | Hardcoded `maxPerType = 1` in `VibeMatchResults.vue`. It's a constant, not a tier rule — but the behavior is exactly 1 per `placeType` today |
| Premium teaser (3 per category, gated) | **MISSING** | No plan, no gate, no teaser. Enforcement point is a single line (`maxPerType`); the full result set is already computed, so raising to 3 is trivial — but **nothing gates it** because there are no accounts |
| Guest mode | **DONE** | Everything is anonymous/guest. That's the only mode that exists |
| Accounts (Supabase Auth) | **MISSING** | No auth of any kind. `supabase.js` only creates a client. No user/profile tables |
| Saved matches (account benefit) | **MISSING / BROKEN** | Only `localStorage` "favorites", and **no reachable UI writes it** (the writer components are dead/unrouted; ListingDetails removed its heart). `/favorites` is always empty |
| Minimal saved-matches view | **PARTIAL** | `Favorites.vue` exists and renders saved IDs — but it's fed by nothing, its nav links are commented out, and it needs auth to be an "account benefit" |
| Screenshot feature disabled/flagged | **NEEDS REMOVAL / flag** | Fully present and fragile (dual CDN+npm load, tainted-canvas risk, dead placeholder domain, wrong `/results` URL). No flag exists. §5 gives a clean env-flag disable path |
| Mobile styling + in-app navigation | **PARTIAL** | Responsive (desktop-first with max-width queries), drawer nav works. **But AppFooter uses `<a target="_blank">` for internal links → full reloads / new tabs, which breaks in-app nav (and standalone PWA mode)** |
| Location DB: hard data fields populated | **MISSING / thin** | In the only visible dataset: `latitude`/`longitude` **0/43**, `image` **0/43**, `hours` **0/43**; `phone`/`description` ~40%. Coords/images/hours are the fields the maps, cards, and detail page most depend on. (Live table may differ but can't be verified from code) |
| Location DB: vibe/category enrichment | **PARTIAL** | `vibe`, `dateType`, `placeType`, `tags`, `price`, `in or out` are reasonably populated (~40/43). Enough to filter on; shape is inconsistent (text vs array vs CSV) and the code compensates defensively |

---

### Bottom line for the freeze decision
The app is a **client-only Vue SPA**, not the Next.js app the plan assumes. The Vibe Match flow works and already does 1-per-category, but there is **no auth, no real saved-matches, no premium gate, and no PWA layer at all** — those four v1 pillars are greenfield. The most urgent pre-launch blockers are: **the build isn't proven to pass (Node version)**, **committed 147 MB video + 274 MB `public/`**, **exposed API keys**, **the budget-range matching bug**, and **empty coordinate/image data** undermining the map and cards.
