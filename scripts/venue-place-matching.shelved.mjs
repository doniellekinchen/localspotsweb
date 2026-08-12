#!/usr/bin/env node
/**
 * ============================================================================
 *  SHELVED — DOES NOT RUN. Kept only for the venue -> Google Place matching
 *  logic (textSearch, evaluate, nameSimilarity, haversineMeters).
 *
 *  Why shelved: downloading Google Places photos and storing them in our own
 *  Storage bucket violates the Places photo policy (photos may not be cached/
 *  persisted). Product direction is original photography + branded fallbacks,
 *  so the image-backfill pipeline is not used. The entry point below is
 *  neutralized; runBackfill() is preserved for reference but never invoked.
 * ============================================================================
 *
 * Original purpose — Backfill venue images for WBITC.
 *
 * For every venue missing an image, find its Google Place via Text Search
 * (name + address, biased by lat/long), pull the first photo, upload it to the
 * `venue-images` Supabase Storage bucket, and write the public URL back.
 *
 * SAFETY: dry-run by default. Dry-run only calls Text Search and prints the
 * name -> matched place name mapping for the first N venues. Nothing is
 * downloaded, uploaded, or written until you pass --run.
 *
 * Usage:
 *   node scripts/backfill-venue-images.mjs                 # dry-run, 5 venues
 *   node scripts/backfill-venue-images.mjs --limit=10      # dry-run, 10 venues
 *   node scripts/backfill-venue-images.mjs --run           # LIVE, all missing
 *   node scripts/backfill-venue-images.mjs --run --limit=20
 *   node scripts/backfill-venue-images.mjs --table=atl_locations4
 *
 * Env (never printed):
 *   GOOGLE_PLACES_API_KEY
 *   SUPABASE_URL              (falls back to VITE_SUPABASE_URL)
 *   SUPABASE_SERVICE_ROLE_KEY (required for writes + bucket creation)
 */

import { createClient } from '@supabase/supabase-js';

// Load local, gitignored env files if present (Node >=20.12 built-in), so you
// don't have to export secrets each run. Put GOOGLE_PLACES_API_KEY and
// SUPABASE_SERVICE_ROLE_KEY in `.env` — NOT a VITE_ var, since VITE_ vars get
// bundled into the public frontend. .env.local already supplies the URL. Or
// just export the three vars in your shell instead of using a file.
for (const f of ['.env.local', '.env']) {
  try { process.loadEnvFile(f); } catch { /* optional */ }
}

// ----------------------------- config ---------------------------------------
const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const val = (k, d) => {
  const a = args.find((x) => x.startsWith(`--${k}=`));
  return a ? a.split('=').slice(1).join('=') : d;
};

const LIVE = has('--run');
const DRY = !LIVE;
const TABLE = val('table', 'atl_locations4');
const BUCKET = 'venue-images';
const LIMIT = Number(val('limit', DRY ? 5 : Infinity));
const RATE_MS = Number(val('rate', 250));      // delay between venues
const PHOTO_MAX_WIDTH = 800;

// confidence thresholds — tune if needed
const MIN_NAME_SIM = 0.5;      // token overlap of venue name vs matched name
const STRONG_NAME_SIM = 0.8;   // strong enough to trust even if far away
const MAX_DIST_M = 3000;       // when both have coords, must be within this

const GOOGLE_KEY = process.env.GOOGLE_PLACES_API_KEY;
const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

// ----------------------------- helpers --------------------------------------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function fail(msg) {
  console.error(`\n✖ ${msg}`);
  process.exit(1);
}

function checkEnv() {
  const missing = [];
  if (!GOOGLE_KEY) missing.push('GOOGLE_PLACES_API_KEY');
  if (!SUPABASE_URL) missing.push('SUPABASE_URL (or VITE_SUPABASE_URL)');
  if (!SERVICE_KEY) missing.push('SUPABASE_SERVICE_ROLE_KEY');
  if (missing.length) fail(`Missing env var(s): ${missing.join(', ')}. Set them and re-run (values are never printed).`);
}

const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const oneLine = (s) => String(s || '').replace(/\s+/g, ' ').trim();

// token-overlap similarity: |intersection| / |venue tokens|, plus a substring bonus
function nameSimilarity(venueName, placeName) {
  const a = new Set(norm(venueName).split(' ').filter(Boolean));
  const b = new Set(norm(placeName).split(' ').filter(Boolean));
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  let score = inter / a.size;
  const na = norm(venueName), nb = norm(placeName);
  if (na && nb && (nb.includes(na) || na.includes(nb))) score = Math.max(score, 0.9);
  return score;
}

function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

// --------------------------- google places ----------------------------------
async function textSearch(venue) {
  const query = oneLine(`${venue.name} ${venue.address || venue.city || ''}`);
  const u = new URL('https://maps.googleapis.com/maps/api/place/textsearch/json');
  u.searchParams.set('query', query);
  u.searchParams.set('key', GOOGLE_KEY);
  const lat = num(venue.latitude), lon = num(venue.longitude);
  if (lat !== null && lon !== null) {
    u.searchParams.set('location', `${lat},${lon}`);
    u.searchParams.set('radius', '50000'); // bias, not restrict
  }
  const res = await fetch(u);
  const json = await res.json();
  if (json.status && !['OK', 'ZERO_RESULTS'].includes(json.status)) {
    throw new Error(`TextSearch ${json.status}: ${json.error_message || ''}`);
  }
  return json.results || [];
}

// Pick the best candidate + decide confidence. Returns {decision, place, sim, dist}
function evaluate(venue, results) {
  if (!results.length) return { decision: 'skip', reason: 'no results' };
  const lat = num(venue.latitude), lon = num(venue.longitude);

  const scored = results.slice(0, 5).map((p) => {
    const sim = nameSimilarity(venue.name, p.name);
    let dist = null;
    const plat = p.geometry?.location?.lat, plon = p.geometry?.location?.lng;
    if (lat !== null && lon !== null && Number.isFinite(plat) && Number.isFinite(plon)) {
      dist = haversineMeters(lat, lon, plat, plon);
    }
    return { place: p, sim, dist };
  });
  // prefer highest name similarity; break ties by nearest
  scored.sort((a, b) => (b.sim - a.sim) || ((a.dist ?? 9e9) - (b.dist ?? 9e9)));
  const best = scored[0];

  const nameOk = best.sim >= MIN_NAME_SIM;
  const distOk = best.dist === null || best.dist <= MAX_DIST_M;
  const confident = (best.sim >= STRONG_NAME_SIM) || (nameOk && distOk);

  if (!confident) {
    const why = !nameOk ? `low name match (${best.sim.toFixed(2)})`
      : `too far (${Math.round(best.dist)}m)`;
    return { decision: 'review', reason: why, ...best };
  }
  return { decision: 'match', ...best };
}

async function firstPhotoReference(placeId) {
  const u = new URL('https://maps.googleapis.com/maps/api/place/details/json');
  u.searchParams.set('place_id', placeId);
  u.searchParams.set('fields', 'name,photos');
  u.searchParams.set('key', GOOGLE_KEY);
  const res = await fetch(u);
  const json = await res.json();
  if (json.status !== 'OK') throw new Error(`Details ${json.status}: ${json.error_message || ''}`);
  return json.result?.photos?.[0]?.photo_reference || null;
}

async function downloadPhoto(photoRef) {
  const u = new URL('https://maps.googleapis.com/maps/api/place/photo');
  u.searchParams.set('maxwidth', String(PHOTO_MAX_WIDTH));
  u.searchParams.set('photoreference', photoRef);
  u.searchParams.set('key', GOOGLE_KEY);
  const res = await fetch(u); // follows the 302 to the real image
  if (!res.ok) throw new Error(`Photo download HTTP ${res.status}`);
  const contentType = res.headers.get('content-type') || 'image/jpeg';
  const buf = Buffer.from(await res.arrayBuffer());
  const ext = contentType.includes('png') ? 'png'
    : contentType.includes('webp') ? 'webp'
    : 'jpg';
  return { buf, contentType, ext };
}

// ----------------------------- supabase --------------------------------------
async function ensureBucket(supabase) {
  const { data, error } = await supabase.storage.createBucket(BUCKET, {
    public: true,
  });
  if (error && !/exists/i.test(error.message)) {
    throw new Error(`createBucket: ${error.message}`);
  }
  return data;
}

async function fetchMissing(supabase) {
  // Small table: fetch and filter in JS to reliably catch null/empty/whitespace.
  const { data, error } = await supabase
    .from(TABLE)
    .select('id,name,city,address,latitude,longitude,image')
    .order('id', { ascending: true });
  if (error) throw new Error(`select ${TABLE}: ${error.message}`);
  return (data || []).filter((r) => !r.image || !String(r.image).trim());
}

// ------------------------------- main ----------------------------------------
// Preserved for reference only — never invoked (see shelved banner + entry point).
async function runBackfill() {
  checkEnv();
  const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false },
  });

  console.log(`\nWBITC image backfill — ${LIVE ? 'LIVE RUN' : 'DRY RUN (no writes)'}`);
  console.log(`Table: ${TABLE} | Bucket: ${BUCKET} | Limit: ${LIMIT} | Rate: ${RATE_MS}ms\n`);

  const missing = await fetchMissing(supabase);
  console.log(`Found ${missing.length} venue(s) with no image.`);
  const batch = missing.slice(0, LIMIT);
  console.log(`Processing ${batch.length} this run.\n`);

  if (LIVE) await ensureBucket(supabase);

  const summary = { succeeded: [], skipped: [], review: [] };

  for (const v of batch) {
    const tag = `#${v.id} ${v.name}`;
    try {
      const results = await textSearch(v);
      await sleep(RATE_MS);
      const ev = evaluate(v, results);

      if (ev.decision === 'skip') {
        console.log(`⏭  ${tag} — no Google match (skip)`);
        summary.skipped.push({ id: v.id, name: v.name, reason: ev.reason });
        continue;
      }
      if (ev.decision === 'review') {
        console.log(`⚠  ${tag} → "${ev.place.name}" — ${ev.reason} (needs manual review, not guessing)`);
        summary.review.push({ id: v.id, name: v.name, matched: ev.place.name, reason: ev.reason });
        continue;
      }

      // confident match
      const distStr = ev.dist === null ? 'no-coords' : `${Math.round(ev.dist)}m`;
      console.log(`✓  ${tag} → "${ev.place.name}" (sim ${ev.sim.toFixed(2)}, ${distStr})`);

      if (DRY) {
        // Dry-run stops at the mapping — no Details / photo / upload / write.
        summary.succeeded.push({ id: v.id, name: v.name, matched: ev.place.name });
        continue;
      }

      // ---- LIVE pipeline ----
      const photoRef = await firstPhotoReference(ev.place.place_id);
      await sleep(RATE_MS);
      if (!photoRef) {
        console.log(`   … matched but has no photo — needs manual review`);
        summary.review.push({ id: v.id, name: v.name, matched: ev.place.name, reason: 'no photo' });
        continue;
      }

      const { buf, contentType, ext } = await downloadPhoto(photoRef);
      await sleep(RATE_MS);

      const path = `${v.id}.${ext}`;
      const up = await supabase.storage
        .from(BUCKET)
        .upload(path, buf, { contentType, upsert: true });
      if (up.error) throw new Error(`upload: ${up.error.message}`);

      const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(path);
      const publicUrl = pub?.publicUrl;
      if (!publicUrl) throw new Error('no public URL');

      const wr = await supabase.from(TABLE).update({ image: publicUrl }).eq('id', v.id);
      if (wr.error) throw new Error(`update image: ${wr.error.message}`);

      console.log(`   ↳ uploaded ${path} and wrote image URL`);
      summary.succeeded.push({ id: v.id, name: v.name, matched: ev.place.name, url: publicUrl });
    } catch (err) {
      console.log(`✖  ${tag} — error: ${err.message} (needs manual review)`);
      summary.review.push({ id: v.id, name: v.name, reason: err.message });
    }
    await sleep(RATE_MS);
  }

  // ------------------------------ summary ------------------------------------
  console.log('\n──────────── SUMMARY ────────────');
  console.log(`Succeeded${DRY ? ' (would match)' : ''}: ${summary.succeeded.length}`);
  console.log(`Skipped (no match):    ${summary.skipped.length}`);
  console.log(`Needs manual review:   ${summary.review.length}`);

  if (DRY) {
    console.log('\nname → matched place name:');
    for (const s of summary.succeeded) console.log(`   ${s.name}  →  ${s.matched}`);
  }
  if (summary.review.length) {
    console.log('\nNeeds manual review:');
    for (const r of summary.review) console.log(`   #${r.id} ${r.name} — ${r.reason}${r.matched ? ` (saw "${r.matched}")` : ''}`);
  }
  if (summary.skipped.length) {
    console.log('\nSkipped:');
    for (const s of summary.skipped) console.log(`   #${s.id} ${s.name} — ${s.reason}`);
  }

  if (DRY) {
    console.log('\nDry run only. Review the mapping above, then run the full batch:');
    console.log('   node scripts/backfill-venue-images.mjs --run\n');
  } else {
    console.log('\nLive run complete.\n');
  }
}

// Neutralized entry point: this script is shelved and must not run the pipeline
// (see banner). It only prints why and exits. runBackfill() above is kept for
// reference; the reusable matching logic is textSearch/evaluate/nameSimilarity/
// haversineMeters. `void runBackfill` keeps it referenced (no unused warning).
void runBackfill;
console.log(
  '\nSHELVED: venue image backfill is disabled (Google Places photo policy;\n' +
  'product direction is original photography + branded fallbacks). Kept only\n' +
  'for the venue→place matching logic. Nothing was run.\n'
);
process.exit(0);
