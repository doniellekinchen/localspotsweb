<template>
  <div class="hub-page">
    <header class="hub-hero" role="banner" aria-labelledby="family-hub-title">
      <div class="pill">🧑‍🤝‍🧑 Family Fun Vibes</div>
      <h1 id="family-hub-title" class="hub-title">
        Explore Atlanta with <span class="grad">your family</span>
      </h1>
      <p class="hub-sub">
        Discover amazing spots perfect for family fun!
      </p>

      <!-- Error Message -->
      <p v-if="err" class="error-message" role="status" aria-live="polite">{{ err }}</p>
    </header>

    <!-- Filters -->
    <section class="block" aria-labelledby="filters-heading">
      <div class="block-head row">
        <div>
          <h2 class="block-title">Family Favorites — Quick Picks</h2>
          <p class="block-sub">Filter by age, indoor/outdoor, or budget to find the right fit fast.</p>
        </div>

        <div class="filters" aria-hidden="false">
          <!-- Age chips -->
          <!-- <div class="chips" role="list" aria-label="Filter by age group">
            <button
              v-for="age in ageOptions"
              :key="age.value"
              class="chip"
              :class="{ active: selectedAges.includes(age.value) }"
              @click="toggleAge(age.value)"
              :aria-pressed="selectedAges.includes(age.value)"
            >
              <span class="chip-emoji">{{ age.emoji }}</span>
              <span class="chip-label">{{ age.label }}</span>
            </button>
            <button class="chip" :class="{ active: !selectedAges.length }" @click="clearAges" aria-pressed="!selectedAges.length">
              All ages
            </button>
          </div> -->

          <!-- Indoor/Outdoor -->
          <div style="margin-top:0.5rem;" role="radiogroup" aria-label="Indoor or outdoor">
            <button
              class="chip"
              :class="{ active: selectedEnvirons === 'any' }"
              @click="selectedEnvirons = 'any'"
              :aria-pressed="selectedEnvirons === 'any'"
            >
              Any
            </button>
            <button
              class="chip"
              :class="{ active: selectedEnvirons === 'indoor' }"
              @click="selectedEnvirons = 'indoor'"
              :aria-pressed="selectedEnvirons === 'indoor'"
            >
              Indoor
            </button>
            <button
              class="chip"
              :class="{ active: selectedEnvirons === 'outdoor' }"
              @click="selectedEnvirons = 'outdoor'"
              :aria-pressed="selectedEnvirons === 'outdoor'"
            >
              Outdoor
            </button>
          </div>
        </div>
      </div>

      <!-- Highlights / Grid -->
      <div class="highlights" role="list" aria-label="Family friendly locations">
        <!-- Skeleton Loader -->
        <template v-if="loading">
          <div class="skeleton-card" v-for="n in 6" :key="'sk-'+n" aria-hidden="true">
            <div class="skeleton-img"></div>
            <div class="skeleton-body">
              <div class="skeleton-line short"></div>
              <div class="skeleton-line"></div>
              <div class="skeleton-line tiny"></div>
            </div>
          </div>
        </template>

        <!-- Filtered cards -->
        <template v-else>
          <router-link
            v-for="card in filteredHighlights"
            :key="cardKey(card)"
            class="highlight-card enhanced"
            :to="detailsLink(card)"
            role="listitem"
            :aria-label="`Open details for ${card.name || 'listing'}`"
          >
            <div
              class="h-img"
              :style="{ backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.12), rgba(0,0,0,0.32)), url(${getImageUrl(card.image)})` }"
              role="img"
              :aria-label="card.name ? `${card.name} image` : 'Listing image'"
              tabindex="-1"
            >
              <span v-if="card.isHot" class="badge hot">Popular</span>
              <span v-else-if="card.kidFriendly" class="badge">Kid-friendly</span>
              <span v-if="card.ageRange" class="age-pill">{{ card.ageRange }}</span>
            </div>

            <div class="h-body">
              <h3 class="h-title">{{ card.name || 'Untitled place' }}</h3>
              <p class="h-meta" v-if="card.shortDesc">{{ card.shortDesc }}</p>
              <p class="h-meta" v-else>
                <span v-if="card.distance">{{ card.distance }} • </span>
                {{ card.duration || '1–2 hrs' }}
              </p>

              <div class="h-cta-row" aria-hidden="false">
                <div class="rating" v-if="card.rating" :aria-label="`Rating ${card.rating} out of 5`">
                  ⭐ {{ card.rating }}
                </div>
                <div class="pill-small" v-if="card.price">{{ card.price }}</div>
                <span class="sr-only"> </span>
                <router-link class="view-btn" :to="detailsLink(card)" aria-label="View details">View</router-link>
              </div>
            </div>
          </router-link>

          <!-- Empty / No results -->
          <div v-if="!filteredHighlights.length" class="empty-enhanced" role="status" aria-live="polite">
            <h3>We couldn't find any matches.</h3>
            <p>Try clearing filters or run VibeMatch for tailored family picks.</p>
            <div class="empty-ctas">
              <router-link class="cta-btn" to="/vibematch">Start VibeMatch →</router-link>
              <button class="secondary" @click="resetFilters">Clear filters</button>
            </div>
          </div>
        </template>
      </div>
    </section>

    <!-- VibeMatch CTA -->
    <section class="cta-wrap" aria-hidden="false">
      <div class="cta" role="region" aria-label="VibeMatch call to action">
        <div class="cta-text">
          <strong>Want laser-accurate picks?</strong><br />
          Run VibeMatch and we’ll tailor results to your mood, budget, and crew.
        </div>
        <router-link class="cta-btn" to="/vibematch">Start VibeMatch →</router-link>
      </div>
    </section>
  </div>
</template>

<script>
import { supabase } from '../../supabase'; // adjust path if needed

export default {
  name: 'FamilyFunHub',
  data() {
    return {
      highlights: [],
      loading: false,
      err: null,
      placeholderImage: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg',
      // filter state
      ageOptions: [
        { label: '0–2', value: '0-2', emoji: '👶' },
        { label: '3–5', value: '3-5', emoji: '🧒' },
        { label: '6–9', value: '6-9', emoji: '🧑' },
        { label: '10+', value: '10+', emoji: '🧑‍🎓' }
      ],
      selectedAges: [],
      selectedEnvirons: 'any', // 'any' | 'indoor' | 'outdoor'
      selectedPrice: 'any' // reserved for future price filtering
    };
  },
  computed: {
    // computed filtered list based on UI filters
    filteredHighlights() {
      if (!this.highlights || !this.highlights.length) return [];

      return this.highlights.filter((item) => {
        // Age filter: if none selected, keep
        if (this.selectedAges.length) {
          const itemAges = (this.parseArrayField(item.ageRange) || []).map((s) => String(s).trim());
          // if item has no ageRange, don't exclude (assume suitable)
          if (itemAges.length && !this.selectedAges.some((age) => itemAges.includes(age))) {
            return false;
          }
        }

        // Environ filter
        if (this.selectedEnvirons !== 'any') {
          const tags = this.parseArrayField(item.tags).map((s) => s.toLowerCase());
          const vibes = this.parseArrayField(item.vibe).map((s) => s.toLowerCase());
          const isOutdoor = tags.concat(vibes).some((t) => t.includes('outdoor') || t.includes('park') || t.includes('trail'));
          const isIndoor = tags.concat(vibes).some((t) => t.includes('indoor') || t.includes('museum') || t.includes('play area') || t.includes('arcade'));
          if (this.selectedEnvirons === 'outdoor' && !isOutdoor) return false;
          if (this.selectedEnvirons === 'indoor' && !isIndoor) return false;
        }

        // price filter - reserved (pass-through for now)
        return true;
      });
    }
  },
  async mounted() {
    await this.loadHub();
  },
  methods: {
    // toggle selected ages
    toggleAge(age) {
      const i = this.selectedAges.indexOf(age);
      if (i === -1) this.selectedAges.push(age);
      else this.selectedAges.splice(i, 1);
    },
    clearAges() {
      this.selectedAges = [];
    },
    resetFilters() {
      this.selectedAges = [];
      this.selectedEnvirons = 'any';
      this.selectedPrice = 'any';
    },

    // Robust parser for array-ish fields: accepts arrays, JSON arrays, CSV strings, or single strings
    parseArrayField(field) {
      if (field == null) return [];
      if (Array.isArray(field)) {
        return field.map((s) => String(s || '').trim()).filter(Boolean);
      }
      const raw = String(field).trim();
      if (!raw) return [];
      // try JSON parse
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.map((s) => String(s || '').trim()).filter(Boolean);
      } catch (e) {
        // not JSON, continue
      }
      // CSV-style
      if (raw.includes(',')) return raw.split(',').map((s) => s.trim()).filter(Boolean);
      // single value
      return [raw];
    },

    // key generator
    cardKey(item) {
      return item?.id || item?.slug || item?.name || ([item?.city, item?.address].filter(Boolean).join('|') || 'card');
    },

    detailsLink(item) {
      const id = item?.id || item?.slug;
      return id ? { name: 'ListingDetails', params: { id } } : { path: '/explore' };
    },

    // safe image url helper (handles public storage paths)
    getImageUrl(imageField) {
      if (!imageField) return this.placeholderImage;

      if (typeof imageField === 'string' && (imageField.startsWith('http://') || imageField.startsWith('https://'))) {
        return imageField;
      }

      // attempt to build public URL from supabase storage path
      try {
        const cleanPath = String(imageField).replace(/^\/+/, '');
        const { data } = supabase.storage.from('locations_img').getPublicUrl(cleanPath);
        if (data?.publicUrl) return data.publicUrl;
      } catch (e) {
        // ignore and fall back
        // console.warn('getImageUrl storage error', e);
      }
      return this.placeholderImage;
    },

    // normalize and annotate DB rows for easy rendering
    normalizeRow(item) {
      const obj = { ...(item || {}) };

      // lightweight derived flags
      const tokens = ['family', 'kid friendly', 'kids', 'children', 'child', 'child-friendly', 'family-friendly'];
      const dateTypes = this.parseArrayField(item.dateType).map((s) => s.toLowerCase());
      const tags = this.parseArrayField(item.tags).map((s) => s.toLowerCase());
      const vibes = this.parseArrayField(item.vibe).map((s) => s.toLowerCase());
      const combined = [...dateTypes, ...tags, ...vibes, (item.description || '').toLowerCase(), (item.name || '').toLowerCase()].join(' ');

      obj.kidFriendly = tokens.some((t) => dateTypes.some((d) => d.includes(t)) || tags.some((d) => d.includes(t)) || vibes.some((d) => d.includes(t)) || combined.includes(t));

      // derive simple ageRange if available
      const ageCandidates = this.parseArrayField(item.ageRange);
      if (ageCandidates.length) obj.ageRange = ageCandidates.join(', ');
      else obj.ageRange = item.ageRangeText || ''; // if you have a freeform field

      // short description
      obj.shortDesc = item.shortDesc || (item.description ? (String(item.description).slice(0, 80).trim() + (item.description.length > 80 ? '…' : '')) : '');

      // rating, price, duration, distance - friendly fallbacks
      obj.rating = item.rating || item.avgRating || null;
      obj.price = item.priceTier || item.price || null;
      obj.duration = item.duration || null;
      obj.distance = item.distance || null;

      // image field left as-is (getImageUrl resolves it)
      obj.image = item.image;

      // hot flag
      obj.isHot = !!item.isHot;

      return obj;
    },

    async loadHub() {
      this.loading = true;
      this.err = null;

      try {
        const { data, error } = await supabase
          .from('atl_locations4')
          .select('*')
          .limit(500);

        if (error) {
          console.error('Supabase fetch error:', error);
          throw error;
        }

        const rows = Array.isArray(data) ? data : [];

        // find family-friendly rows
        const familyPool = rows.filter((item) => {
          // parse fields robustly
          const dateTypes = this.parseArrayField(item.dateType).map((s) => s.toLowerCase());
          const tags = this.parseArrayField(item.tags).map((s) => s.toLowerCase());
          const vibes = this.parseArrayField(item.vibe).map((s) => s.toLowerCase());

          const tokens = ['family', 'kid friendly', 'kid-friendly', 'kids', 'child', 'child friendly', 'child-friendly', 'family friendly', 'family-friendly', 'children'];
          const checkArray = (arr) => arr.some((s) => tokens.some((t) => s.includes(t)));

          if (checkArray(dateTypes)) return true;
          if (checkArray(tags)) return true;
          if (checkArray(vibes)) return true;

          // fallback: search description/name fields
          const big = ((item.description || '') + ' ' + (item.name || '')).toLowerCase();
          if (tokens.some((t) => big.includes(t))) return true;

          return false;
        });

        // normalize and limit highlights
        this.highlights = familyPool.map((r) => this.normalizeRow(r)).slice(0, 24);

        if (!this.highlights.length) {
          this.err = 'No listings found for this category.';
          console.info('No family friendly listings found (checked dateType/tags/vibe/description/name).');
        }
      } catch (e) {
        console.error('FamilyFunHub load error:', e);
        this.err = e.message || 'Failed to load locations.';
      } finally {
        this.loading = false;
      }
    }
  }
};
</script>

<style scoped>
/* Reused base styles (keeps parity with your site) */
.hub-page {
  
  
  
  
  
  
  background: linear-gradient(135deg, var(--bg1) 0%, var(--bg2) 100%);
  min-height: 100vh;
  padding-bottom: 3rem;
  color: var(--ink);
  font-family: 'Inter', system-ui, sans-serif;
}
.hub-hero { text-align:center; padding:2.5rem 1.5rem 1.25rem; max-width:1000px; margin:0 auto; }
.pill { display:inline-block; background: rgba(255,255,255,0.7); border-radius:999px; padding:.35rem .7rem; font-weight:600; box-shadow:0 6px 20px rgba(0,0,0,.06); margin-bottom:.75rem; }
.hub-title { font-family: 'TAN Headline', serif; font-size:clamp(2.1rem,5.5vw,3.6rem); margin:0 0 .5rem 0; font-weight:700; }
.grad { color: var(--brand1); }
.hub-sub { color:#3b7d7d; margin:0 auto 1.25rem; max-width:720px; font-size:0.96rem; }

/* Block head */
.block { max-width:1100px; margin:1.75rem auto 0; padding:0 1.5rem; }
.block-head.row { display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; }
.block-title { font-family:'TAN Headline', serif; color:var(--brand1); font-size:clamp(1.35rem,3vw,2rem); margin:0 0 .2rem 0; font-weight:700; }
.block-sub { margin:0; color:var(--color-teal); font-size:0.95rem; }

/* Chips & filters */
.chips { display:flex; gap:.5rem; flex-wrap:wrap; align-items:center; }
.chip { border:1px solid #ffe1d6; background:var(--color-white); padding:.4rem .7rem; border-radius:999px; cursor:pointer; font-weight:600; color:#834e3f; display:inline-flex; gap:.4rem; align-items:center; font-size:.9rem; }
.chip.active { background:var(--color-apricot); border-color:#ffc7b0; }
.chip-emoji { font-size:1rem; }
.filters { display:flex; flex-direction:column; gap:.5rem; align-items:flex-end; }

/* Highlights grid */
.highlights { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:1rem; margin-top:1rem; align-items:start; }

/* Card */
.highlight-card.enhanced { display:block; background:var(--color-white); border-radius:16px; overflow:hidden; box-shadow:0 8px 25px rgba(0,0,0,.06); text-decoration:none; color:inherit; transition: transform .18s ease, box-shadow .18s ease; border:1px solid rgba(255,235,229,1); outline: none; }
.highlight-card.enhanced:focus { box-shadow: 0 14px 36px rgba(0,0,0,.14); transform: translateY(-4px); }
.highlight-card.enhanced:hover { transform: translateY(-2px); box-shadow:0 12px 30px rgba(0,0,0,.1); }

.h-img { aspect-ratio:16/10; background-size:cover; background-position:center; position:relative; }
.badge { position:absolute; top:.6rem; left:.6rem; font-size:.78rem; background:rgba(255,255,255,0.92); color:var(--brand1); padding:.25rem .5rem; border-radius:8px; font-weight:800; box-shadow:0 4px 12px rgba(0,0,0,0.06); }
.badge.hot { background:linear-gradient(135deg,var(--color-apricot),var(--color-accent-2)); color:var(--color-white); }
.age-pill { position:absolute; bottom:.6rem; right:.6rem; background:rgba(0,0,0,.6); color:var(--color-white); padding:.28rem .5rem; border-radius:999px; font-size:.78rem; font-weight:700; }

.h-body { padding:.9rem 1rem 1rem; }
.h-title { margin:0; font-weight:800; font-size:1.02rem; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
.h-meta { color:#5f6b6b; font-size:.9rem; margin:.4rem 0 0; }

/* CTA row inside card */
.h-cta-row { display:flex; gap:.6rem; align-items:center; margin-top:.7rem; }
.rating { font-weight:700; font-size:.95rem; color:#b36b2f; }
.pill-small { border:1px solid #ffe9e3; background:var(--color-white); padding:.25rem .5rem; border-radius:999px; font-weight:700; color:var(--brand1); font-size:.9rem; }
.view-btn { margin-left:auto; text-decoration:none; color:var(--color-white); background:linear-gradient(135deg,var(--brand2),var(--brand1)); padding:.45rem .7rem; border-radius:999px; font-weight:800; font-size:.85rem; }

/* Skeleton */
.skeleton-card { background:var(--color-white); border-radius:12px; box-shadow:0 6px 18px rgba(0,0,0,.04); overflow:hidden; }
.skeleton-img { height:150px; background: linear-gradient(90deg,#f0f0f0,#f6f6f6,#f0f0f0); }
.skeleton-body { padding:.9rem; }
.skeleton-line { height:12px; background: linear-gradient(90deg,#f0f0f0,#f6f6f6,#f0f0f0); border-radius:6px; margin-bottom:8px; }
.skeleton-line.short { width:45%; }
.skeleton-line.tiny { width:30%; height:10px; }

/* Empty enhanced */
.empty-enhanced { grid-column:1/-1; background:linear-gradient(180deg,var(--color-white),#fffaf7); padding:1rem; text-align:center; border-radius:12px; border:1px solid #ffeae0; color:#6b6b6b; }
.empty-ctas { margin-top:.6rem; display:flex; justify-content:center; gap:.6rem; }

/* CTA block */
.cta-wrap { max-width:1100px; margin:1.25rem auto; padding:0 1.5rem; }
.cta { background:var(--color-white); border:1px solid #ffd9cd; border-radius:16px; padding:1rem 1.2rem; display:flex; align-items:center; justify-content:space-between; gap:1rem; box-shadow:0 8px 25px rgba(0,0,0,.06); }
.cta-text { font-size:0.95rem; line-height:1.5; }
.cta-btn { display:inline-flex; align-items:center; gap:.4rem; padding:.65rem 1rem; border-radius: 999px; text-decoration:none; color:var(--color-white); background:linear-gradient(135deg,var(--brand2),var(--brand1)); font-weight:800; box-shadow:0 10px 25px rgba(242,143,59,.35); font-size:0.95rem; }
.secondary { display:inline-flex; align-items:center; padding:.55rem .8rem; border-radius:999px; border:1px solid #f0f0f0; background:var(--color-white); color:#6b6b6b; cursor:pointer; }

/* Accessibility helpers */
.sr-only { position:absolute; left:-9999px; top:auto; width:1px; height:1px; overflow:hidden; }

/* Responsive tweaks */
@media (max-width: 768px) {
  .filters { align-items:flex-start; }
  .block-head.row { flex-direction:column; gap:.6rem; align-items:flex-start; }
  .h-img { aspect-ratio: 4/3; }
  .skeleton-img { height:120px; }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .highlight-card.enhanced, .highlight-card.enhanced:hover, .highlight-card.enhanced:focus { transition: none; transform: none; box-shadow: none; }
}
</style>
