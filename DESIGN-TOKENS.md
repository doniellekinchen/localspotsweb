# WBITC Design Tokens

> **Status — approved & implemented in D1.** Canonical values live in `src/tokens.css` (imported once
> in `main.js`). Approved decisions (§9): teal kept **large-text only**; `#7A2C21` promoted to
> `--color-accent-dark`; `Special Gothic` dropped (About card → `--font-display`, font link removed);
> WeatherPicks rain-blue kept as a documented exception; contrast failures use the default restriction
> (brand hexes kept; accent-2 / teal / muted-2 for large text only — enforced in D5).
>
> D1 kept a **legacy-alias layer** in `tokens.css` (`--accent → --color-accent`, etc.) so existing
> `var(--old)` references resolve to canonical values without touching every call site. A codemod
> removed 150 per-component token redeclarations and converted 211 hex literals + borders to tokens
> (value-identical → zero visual change; drift snaps to canonical). New code should use the semantic
> `--color-*` names, not the aliases.

---

# Extraction notes (Phase D0)

Read-only inventory of what the app actually uses today. The goal is to formalize the **existing**
voice, not invent one. Values were counted across all `.vue`/`.css` files; "canonical" = the value
that dominates the most-finished screens (Home, VibeMatch quiz, VibeMatchResults). **You have final
say** — the "Decisions I need" section at the bottom lists the genuine forks.

---

## 1. Canonical palette (6 core)

These dominate the finished screens and clearly are the brand.

| Token | Value | Name / role | Evidence |
|---|---|---|---|
| `--color-accent` | `#C8553D` | Jasper — primary brand (headings, primary btn, borders) | 39 uses; App.vue `:root` |
| `--color-accent-2` | `#F28F3B` | Tangerine — CTA gradient partner, highlights | 34 uses |
| `--color-apricot` | `#FFD5C2` | soft peach — chips, badges, hover fills, selected tints | 39 uses |
| `--color-surface` | `#FFF9F6` | warm white — page background (top of gradient) | 30 uses |
| `--color-surface-2` | `#FFEFE7` | peach — page background (bottom of gradient) | 21 uses |
| `--color-ink` | `#333` | primary body text | 16 uses |

The signature background everywhere is `linear-gradient(135deg, #FFF9F6 0%, #FFEFE7 100%)`, and the
signature CTA is `linear-gradient(135deg, #F28F3B, #C8553D)`. Both should become tokens
(`--gradient-surface`, `--gradient-cta`).

## 2. Supporting / functional colors (canonical)

| Token | Value | Role | Evidence |
|---|---|---|---|
| `--color-muted` | `#666` | secondary text | 18 uses |
| `--color-muted-2` | `#8a8a8a` | tertiary/hint text | 4 uses (results, listing) |
| `--color-border` | `rgba(200,85,61,0.14)` | hairline border = accent @14% | 12 uses |
| `--color-white` | `#fff` | card/surface fill | 117 uses of `#fff` |
| `--color-chip-bg` | `#FFF1EC` | AI-tag / chip background | 5 uses |
| `--color-danger` | `#B3261E` | error text (auth) / remove `#c33` | 2 uses |

## 3. Type roles (fonts already exist — no new pairing needed)

The app is **not** on system defaults. Two brand faces are already loaded and dominate:

| Role | Family | Loaded via | Usage |
|---|---|---|---|
| **Display** | `'TAN Headline', serif` | `@font-face` woff2 in `style.css` | 36 uses — page titles, hero, section/step titles, card names |
| **Body** | `'Inter', system-ui, sans-serif` | Google Fonts `<link>` in `index.html` | 60+ uses — everything else |
| **Utility** | Inter, smaller + uppercase + letter-spacing | (same font) | price/category/meta labels (`.info-label`, `.day-name`) |

→ Recommendation: keep **TAN Headline (display) + Inter (body)** as the formal pairing. It's already
the voice; no approval needed unless you disagree. (One rogue third face exists — see drift.)

### Proposed type scale (6 steps + display clamp)
Derived from the most-used sizes (0.78 / 0.9 / 1 / 1.1 / 1.4 / 2 rem):

| Token | Value | Role |
|---|---|---|
| `--text-xs` | `0.78rem` | price badge, chips, uppercase meta |
| `--text-sm` | `0.9rem` | secondary text, descriptions |
| `--text-base` | `1rem` | body |
| `--text-md` | `1.1rem` | lead paragraph, subtitles |
| `--text-lg` | `1.4rem` | card name, step title |
| `--text-xl` | `2rem` | section title |
| `--text-display` | `clamp(2.2rem, 5.5vw, 3.2rem)` | page-title / hero |

## 4. Spacing scale (clean 8px-ish rhythm already present)

Dominant rem values are `.25 / .5 / .75 / 1 / 1.5 / 2 / 3` — a coherent scale hides under the noise.

| Token | Value | px |
|---|---|---|
| `--space-1` | `0.25rem` | 4 |
| `--space-2` | `0.5rem` | 8 |
| `--space-3` | `0.75rem` | 12 |
| `--space-4` | `1rem` | 16 |
| `--space-5` | `1.5rem` | 24 |
| `--space-6` | `2rem` | 32 |
| `--space-7` | `3rem` | 48 (section gaps) |

Snap-to targets (drift): `.35 .4 .45 .55 .6 .65 .7 .8 .85 .9 1.1 1.25 1.75 2.5rem` appear hundreds of
times and should round to the nearest step in D1/D4.

## 5. Radius scale

Dominant: `999px` (84), `12px` (30), `16px` (20), `20px` (12).

| Token | Value | Role |
|---|---|---|
| `--radius-sm` | `8px` | small controls |
| `--radius` | `12px` | inputs, cards, buttons |
| `--radius-md` | `16px` | venue cards, sections |
| `--radius-lg` | `20px` | panels, modals |
| `--radius-pill` | `999px` | chips, buttons, badges |
| `--radius-circle` | `50%` | avatars/dots |

Drift to snap: `6px, 10px, 14px, 18px, 24px, 2px, .4rem`.

## 6. Shadow scale

Dozens of near-duplicate elevations (`0 6px 18px`, `0 8px 20px`, `0 8px 25px` all at `rgba(0,0,0,.06)`).
Collapse to four elevations + one accent glow + one focus ring:

| Token | Value | Role |
|---|---|---|
| `--shadow-sm` | `0 2px 8px rgba(0,0,0,.08)` | badges, small chips |
| `--shadow-card` | `0 8px 25px rgba(0,0,0,.06)` | cards, sections (dominant, 11 uses) |
| `--shadow-md` | `0 12px 26px rgba(0,0,0,.10)` | hover lift |
| `--shadow-lg` | `0 12px 30px rgba(0,0,0,.08)` | modals, drawer |
| `--shadow-cta` | `0 8px 22px rgba(242,143,59,.35)` | primary button glow |
| `--focus-ring` | `0 0 0 2px #fff, 0 0 0 4px #F28F3B` | keyboard focus (already exists in quiz) |

---

## 7. Drift log (every off-value, with its file)

### A. Parallel token vocabularies (same colors, different names)
- **`--brand1 / --brand2`** (= accent / accent-2 renamed): `date-types/DateNightHub.vue`,
  `FamilyFunHub.vue`, `FriendsHangoutHub.vue`, `SoloVibesHub.vue`.
- **`--accent2`** (missing hyphen, vs canonical `--accent-2`): `Favorites.vue`, `TrendingByBudget.vue`.
- **`--ink: #2e2a27`** and **`--text: #3a2a23`** (brown-black, vs canonical `#333`): the 4 date-type hubs.
- **`--muted: #6b6b6b`** (vs canonical `#666`): the 4 date-type hubs, Explore.vue.
- `--cyan` vs `--brand`-style naming inconsistency across files.

### B. Off-brand color outliers
- **Blue palette** `#e9f4ff`, `#2b6cb0`, `#cfe2ff`, `#eef6ff`: `FamilyFunHub.vue`, `SoloVibesHub.vue`
  (a blue `--bg2` — reads as a different app), and `WeatherPicks.vue` `.wx-chip.rain` (blue is at least
  semantically "rain" here — see decision #4).
- **Bootstrap-grey palette** `#2c3e50`, `#bdc3c7`, `#95a5a6`, `#7f8c8d`: `AppFooter.vue` (5 uses) — not
  brand colors.
- **Vue-template leftovers** `#213547` (`style.css` `:root` default text), `#41b883/#35495e` (`vue.svg`).
- Accent hover shades `#B3462F`, `#B36B2F`, `#D9772F`, `#834E3F`, `#7B4C41` — one-off darkenings of
  accent/accent-2 scattered across hubs; should derive from tokens.
- Teal variants `#3B7D7D`, `#5F6B6B` vs canonical `#588B8B`.

### C. Case / whitespace drift (cosmetic, same color)
- `#FFF9F6` vs `#fff9f6`; `rgba(200,85,61,0.14)` vs `rgba(200, 85, 61, 0.14)` vs `rgba(200,85,61,.14)`.

### D. Font drift
- **Third display face**: `'Special Gothic Expanded One'` used once in `About.vue:274` (`.card`), and
  loaded globally in `index.html`. Off-system; recommend snapping to TAN Headline and dropping the font link.
- **Wrong fallback**: many files use `'TAN Headline', sans-serif` instead of the canonical
  `'TAN Headline', serif` (fallback mismatch if the webfont fails).

### E. Token blocks that will be deleted in D1 (each redeclares the palette)
`App.vue`, `Auth.vue`, `NavBar.vue`, `VibeMatchQuiz.vue`, `VibeMatchResults.vue`, `ListingDetails.vue`,
`Favorites.vue`, `CategoryDirectory.vue`, `Explore.vue`, `Contact.vue`, `NotFound.vue`, `About.vue`,
`WeatherPicks.vue`, `TrendingByBudget.vue`, `PrivacyPolicy.vue`, `TermsOfService.vue`, and the 4
date-type hubs. (`style.css` references `--accent`/`--cyan` but does **not** define them — they only
exist because `App.vue`'s non-scoped `:root` block loads globally. This is fragile and D1 fixes it.)

---

## 8. Preliminary contrast watchlist (full audit in D5)

Flagging now because it may affect which values you bless as canonical. Not changing anything.

| Combo | Ratio (approx) | AA normal text? | Note |
|---|---|---|---|
| `--color-accent #C8553D` on white | ~4.7:1 | ✅ pass | good for text |
| `--color-accent-2 #F28F3B` on white | ~2.4:1 | ❌ fail | used for subtitle/link text in places → risk |
| Teal `#588B8B` on white | ~3.4:1 | ❌ fail (normal), ✅ large only | used for `.page-subtitle` |
| `--color-muted-2 #8a8a8a` on white | ~3.5:1 | ❌ fail (normal) | hint text |
| White on `--color-accent #C8553D` | ~4.5:1 | ✅ pass | primary button |
| White on `--color-accent-2 #F28F3B` | ~2.4:1 | ❌ fail | gradient button left edge is borderline |

---

## 9. Decisions I need from you before D1

1. **Teal `#588B8B`** — canonical 7th color (it's the intentional subtitle accent, 12 uses) or drift to
   remove? If kept, it fails AA for small text on white (see #8) — keep for large text only, or darken?
2. **Dark jasper `#7A2C21`** (quiz seg-btn active text on apricot, Auth) — promote to
   `--color-accent-dark` token, or fold into accent?
3. **`Special Gothic Expanded One`** — confirm I drop it (snap that one card to TAN Headline, remove the
   font `<link>`). Recommended: yes.
4. **WeatherPicks rain-chip blue** — the only "semantic" non-brand color (blue = rain). Keep as a scoped
   one-off (allowed exception) or restyle in brand peach? Recommend: keep, documented exception.
5. **Contrast fixes (#8 failures)** — you said you decide these. For D5, my default proposal: keep the
   brand hex values, but only use accent-2 / teal / muted-2 for **large** text (≥18.66px bold / 24px), and
   switch small-text instances to `--color-accent` or `--color-muted`. Approve, or specify.

**Stopping here for your review.** Once you confirm the palette (and answer §9), I'll build D1.

---

## D5 — WCAG AA contrast audit (measured)

Computed on the canonical palette. Thresholds: **normal text ≥ 4.5**, **large text (≥24px, or ≥18.66px bold) & UI ≥ 3.0**. Per the engagement rule, **brand hex values are NOT changed here** — these are flagged for your decision.

| Ratio | Verdict | Combination | Where it's used |
|------:|---------|-------------|-----------------|
| 12.11 | PASS | ink `#333` on surface `#FFF9F6` | body text |
| 12.63 | PASS | ink on white | card body text |
| 7.04 | PASS | accent-dark `#7A2C21` on apricot | footer note, active sub-tab |
| 6.27 | PASS | danger `#B3261E` on surface | error text |
| 5.74 | PASS | muted `#666` on white | card meta |
| 5.50 | PASS | muted `#666` on surface | secondary text |
| 4.35 | ⚠️ large-only | **white on accent `#C8553D`** | primary buttons, selected chips/tiles — just under 4.5 for normal text |
| 4.35 | ⚠️ large-only | accent on white | `.btn-secondary` text, chips |
| 4.17 | ⚠️ large-only | accent on surface | page headings (usually large → OK) |
| 3.95 | ⚠️ large-only | accent on chip-bg `#FFF1EC` | AI/chip labels |
| 3.67 | ⚠️ large-only | teal `#588B8B` on surface | subtitles — **consistent with palette decision #1 (teal = large text only)** |
| 3.31 | ⚠️ large-only | muted-2 `#8a8a8a` on surface | hint text |
| 3.22 | ⚠️ large-only | accent on apricot `#FFD5C2` | placeType chip, tags |
| **2.40** | **FAIL** | **white on accent-2 `#F28F3B`** | the light (tangerine) end of the primary CTA gradient — white text there fails even large-text |
| **2.40** | **FAIL** | **accent-2 `#F28F3B` as text on white/light** | `.page-highlight` ("Vibe" highlight), `.budget-label` |

### Actionable failures (your call — I did not change colors)
1. **White on tangerine (2.40).** The primary CTA gradient runs `accent-2 → accent`; white label over the tangerine end fails. Options: (a) shift the gradient darker so text sits over `--color-accent`, (b) start the gradient at `--color-accent-dark`, or (c) keep as-is and accept the light end is decorative. Recommend (a).
2. **Tangerine as text (2.40).** `--color-accent-2` is used as *text* in `.page-highlight` and `.budget-label`. Recommend switching those text uses to `--color-accent` (4.17, large-only) or `--color-accent-dark` (passes), keeping tangerine for fills/borders/icons only.
3. **White on accent (4.35) & accent on light chips (3.22–4.35).** These pass for large/UI but sit just under normal-text AA. Fine for buttons and ≥18px labels; if any are rendered small (<16px), bump the text size or use `--color-accent-dark`.

### Applied (owner decision, design pass close)
1. **Tangerine text → accent-dark where it fails.** `.page-highlight` (global) and `.budget-label` now use `--color-accent-dark` (passes AA). Tangerine (`--color-accent-2`) is retained for fills, borders, icons, and the CTA gradient only.
2. **CTA gradient reweighted** (`--gradient-cta`): `accent-2 0% → accent 42%`, so the centered white label sits on the jasper end (4.35, large/UI) instead of tangerine (2.40, fail).
3. **Remaining large-only combos accepted** (jasper on light chips/badges, white on jasper) — used only on large text / UI ≥3.0. No further color changes.
