# WBITC v1 — manual test checklist

## Before you start
1. **Node**: `nvm use` (reads `.nvmrc` → 22.23.1). Confirm `node -v` ≥ 20.19/22.12.
2. **Env** (`.env.local`, names only — fill your own values):
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_MAPBOX_TOKEN`,
   `VITE_WEATHER_API_KEY`, and optionally `VITE_ENABLE_SHARE=true` (share is OFF by default).
3. **Supabase**: run `SUPABASE-SETUP.md` SQL in the dashboard (profiles + saved_matches + RLS).
   Under Auth → Email, decide whether "Confirm email" is on.
4. **Build**: `npm run build` must finish with only the chunk-size warning. Then `npm run preview`
   and open the printed URL. (The service worker only runs in the built/preview app, not `npm run dev`.)

## 1. Vibe Match — all 4 quiz steps
- [ ] `/vibematch` → **Step 0 Location**: "Atlanta Metro" → pick a neighborhood → Continue.
- [ ] Try **Near me** (allow location) and **Other city** (type a city → Next; geocoding needs `VITE_MAPBOX_TOKEN`).
- [ ] **Step 1 Who** (single select), **Step 2 Vibe** (multi), **Step 3 Budget** (multi) → lands on results.
- [ ] Results group by category with **1 result per category**; map shows markers; no console errors.

## 2. Budget ranges (the fixed bug)
Run the quiz repeatedly, changing only budget:
- [ ] `$` returns only `$` venues; `$$` only `$$`; `$$$` only `$$$`.
- [ ] **`$-$$` returns `$` OR `$$` venues** (previously returned nothing).
- [ ] **`$$-$$$` returns `$$` OR `$$$` venues** (previously returned nothing).

## 3. Near-me with location permission
- [ ] Quiz → Near me → allow permission → results filter to ~15 mi and map centers on you.
- [ ] Deny permission → app still works (falls back to metro/no-coord path), no crash.
- [ ] Note: distance/near-me depends on `latitude`/`longitude` being populated in `atl_locations4`.

## 4. Save / sign-in flow
- [ ] Signed out: tap the **♡** on a result card (or **♡ Save** on a listing) → routed to `/signin` with redirect back.
- [ ] **Create account** tab → sign up. If email-confirm is ON, you get the "check your email" notice; if OFF, you're signed straight in and returned to where you were.
- [ ] Signed in: tap **♡** → turns to **♥**; open **Saved** (nav) → the spot is listed.
- [ ] Remove from **Saved** (✕) → disappears; re-open Saved → still gone (persisted in `saved_matches`).
- [ ] **Sign out** (nav) → returns home; **Saved** now shows the "Sign in to save" panel.
- [ ] Confirm RLS: a second account cannot see the first account's saved spots.

## 5. Installed PWA / standalone behavior
- [ ] Chrome/Android: **Add to your phone** button appears on Home → install → launches at `/vibematch`, standalone (no browser chrome), portrait, WBITC monogram icon, coral theme color.
- [ ] iOS Safari: **Add to your phone** shows the Share → Add to Home Screen instructions sheet.
- [ ] In standalone: in-app links (footer About/Contact/Privacy/Terms, nav) stay **inside** the app (no new tab, no full reload).
- [ ] External links (venue website/Instagram/TikTok, Google Maps, social) **do** open outside — expected.
- [ ] Offline: load the app once online, go offline, reload → app shell still loads (cached); already-viewed images still show.

## 6. Premium teaser
- [ ] On results, a category with more than 1 match shows a **locked teaser** ("N more matches … with Premium") under the single result. N is at most 2.
- [ ] Tap it → **Premium modal** explains "up to 3 matches per category" with a **Join the waitlist** CTA.
- [ ] Until `PREMIUM_WAITLIST_URL` is set (in `VibeMatchResults.vue`), the CTA just closes the modal — supply the URL to make it a link.
- [ ] A category with exactly 1 total match shows **no** teaser.

## 7. Regression sweep
- [ ] Home hero shows the **static poster** (no autoplay video); page loads fast.
- [ ] Broken/missing images fall back to the branded **/placeholder.svg** (not a dead `via.placeholder.com`).
- [ ] Footer emails all read **hello@webeinthecity.com**; no `hellow@` typo.
- [ ] Unknown URL (e.g. `/nope`) shows the branded **404** with Home / VibeMatch links.
- [ ] Contact page shows the **mailto** button only (no dead form).
- [ ] Share buttons are **absent** by default; set `VITE_ENABLE_SHARE=true` and rebuild to confirm they reappear and work.
