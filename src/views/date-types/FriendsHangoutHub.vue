<template>
  <div class="hub-page">
    <header class="hub-hero" role="banner" aria-labelledby="friends-hub-title">
      <div class="pill">🧑‍🤝‍🧑 Friends Hangout Vibes</div>
      <h1 id="friends-hub-title" class="hub-title">
        Explore Atlanta with <span class="grad">your friends</span>
      </h1>
      <p class="hub-sub">Discover cozy spots perfect for groups and fun outings.</p>

      <p v-if="err" class="error-message" role="status" aria-live="polite">{{ err }}</p>

      <!-- chips + quick filters -->
      <div class="tabbar" style="margin-top: .75rem;">
        <div class="chips" role="list" aria-label="Quick vibe filters">
          <button
            v-for="chip in chips"
            :key="chip.key"
            class="chip"
            :class="{ active: activeChip === chip.key }"
            @click="toggleChip(chip.key)"
            :aria-pressed="activeChip === chip.key"
            type="button"
          >
            <span class="chip-emoji">{{ chip.emoji }}</span>
            <span class="chip-label">{{ chip.label }}</span>
          </button>

          <button
            class="chip"
            :class="{ active: selectedEnvirons === 'any' }"
            @click="selectedEnvirons = 'any'"
            :aria-pressed="selectedEnvirons === 'any'"
            type="button"
          >
            Any
          </button>
          <button
            class="chip"
            :class="{ active: selectedEnvirons === 'indoors' }"
            @click="selectedEnvirons = 'indoors'"
            :aria-pressed="selectedEnvirons === 'indoors'"
            type="button"
          >
            Indoor
          </button>
          <button
            class="chip"
            :class="{ active: selectedEnvirons === 'outdoors' }"
            @click="selectedEnvirons = 'outdoors'"
            :aria-pressed="selectedEnvirons === 'outdoors'"
            type="button"
          >
            Outdoor
          </button>
        </div>
      </div>
    </header>

    <!-- Highlights -->
    <section class="block" aria-labelledby="friends-highlights">
      <div class="block-head">
        <h2 id="friends-highlights" class="block-title">Quick Picks for Friends</h2>
        <p class="block-sub">Fast, fun ideas — perfect for groups.</p>
      </div>

      <div class="highlights" role="list" aria-live="polite">
        <!-- skeleton -->
        <template v-if="loading">
          <div
            class="skeleton-card"
            v-for="n in 6"
            :key="'sk'+n"
            aria-hidden="true"
          >
            <div class="skeleton-img"></div>
            <div class="skeleton-body">
              <div class="skeleton-line short"></div>
              <div class="skeleton-line"></div>
              <div class="skeleton-line tiny"></div>
            </div>
          </div>
        </template>

        <!-- cards -->
        <template v-else>
          <router-link
            v-for="card in highlights"
            :key="cardKey(card)"
            class="highlight-card enhanced"
            :to="detailsLink(card)"
            role="listitem"
            :aria-label="`Open details for ${card.name || 'listing'}`"
          >
            <div
              class="h-img"
              :style="{
                backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.12), rgba(0,0,0,0.32)), url(${getImageUrl(card.image)})`
              }"
              role="img"
              :aria-label="card.name ? `${card.name} image` : 'Listing image'"
            >
              <span v-if="card.isHot" class="badge hot">Popular</span>
              <span v-else-if="card.groupSize" class="badge">{{ card.groupSize }}</span>
              <span v-if="card.priceDisplay" class="age-pill">{{ card.priceDisplay }}</span>
            </div>

            <div class="h-body">
              <h3 class="h-title" :title="card.name">{{ card.name }}</h3>
              <p class="h-meta">{{ card.shortDesc || card.vibe?.slice(0,1).join(', ') || 'Great for groups' }}</p>

              <div class="h-cta-row">
                <div v-if="card.rating" class="rating" :aria-label="`Rating ${card.rating} out of 5`">⭐ {{ card.rating }}</div>
                <div class="pill-small" v-if="card.priceDisplay">{{ card.priceDisplay }}</div>
                <router-link class="view-btn" :to="detailsLink(card)" aria-label="View details">View</router-link>
              </div>
            </div>
          </router-link>

          <div v-if="!highlights.length" class="empty-enhanced" role="status" aria-live="polite">
            <h3>No results found</h3>
            <p>Try clearing filters or switching indoor/outdoor — more spots are added regularly.</p>
            <div class="empty-ctas">
              <router-link class="cta-btn" to="/vibematch">Start VibeMatch →</router-link>
              <button class="secondary" @click="clearFilters" type="button">Clear filters</button>
            </div>
          </div>
        </template>
      </div>
    </section>

    <!-- Hidden Gems carousel -->
    <section class="block" aria-labelledby="friends-gems">
      <div class="block-head row">
        <div>
          <h2 id="friends-gems" class="block-title">Hidden Gems</h2>
          <p class="block-sub">Underrated spots your crew will love.</p>
        </div>

        <div class="arrows">
          <button class="arrow-btn" aria-label="Scroll left" @click="scrollRow(-1)" type="button">‹</button>
          <button class="arrow-btn" aria-label="Scroll right" @click="scrollRow(1)" type="button">›</button>
        </div>
      </div>

      <div class="card-row" ref="gemsRow" aria-label="Hidden gems carousel">
        <router-link
          v-for="item in hiddenGems"
          :key="cardKey(item)"
          class="mini-card snap"
          :to="detailsLink(item)"
          role="article"
        >
          <div
            class="m-img"
            :style="{ backgroundImage: `url(${getImageUrl(item.image)})` }"
            role="img"
            :aria-label="item.name ? `${item.name} image` : 'Listing image'"
          >
            <span class="badge" v-if="cardBudget(item)">{{ cardBudget(item) }}</span>
          </div>
          <div class="m-title" :title="item.name">{{ item.name }}</div>
        </router-link>
      </div>
    </section>

    <!-- CTA -->
    <section class="cta-wrap">
      <div class="cta" role="region" aria-label="VibeMatch call to action">
        <div class="cta-text">
          <strong>Want laser-accurate picks?</strong><br />
          Run VibeMatch and we’ll tailor results to your mood, budget, and crew.
        </div>
        <router-link class="cta-btn" to="/vibematch">Start VibeMatch →</router-link>
      </div>
    </section>

    <!-- More ideas -->
    <section class="block">
      <div class="block-head">
        <h2 class="block-title">More Ideas</h2>
        <p class="block-sub">Browse a few more to spark plans.</p>
      </div>

      <div class="ideas-grid" role="list">
        <router-link
          v-for="item in moreIdeas"
          :key="cardKey(item)"
          class="idea-card"
          :to="detailsLink(item)"
          role="listitem"
        >
          <div class="i-img" :style="{ backgroundImage: `url(${getImageUrl(item.image)})` }" role="img" :aria-label="item.name ? `${item.name} image` : 'Listing image'">
            <span class="badge" v-if="cardBudget(item)">{{ cardBudget(item) }}</span>
          </div>
          <div class="i-body">
            <div class="i-title" :title="item.name">{{ item.name }}</div>
          </div>
        </router-link>

        <p v-if="!moreIdeas.length && !loading" class="empty-msg">No more ideas right now. Try clearing filters.</p>
      </div>
    </section>
  </div>
</template>

<script>
import { supabase } from '../../supabase';

export default {
  name: 'FriendsHangoutHub',
  data() {
    return {
      chips: [
        { key: 'bar', label: 'Bars', emoji: '🍸' },
        { key: 'brewery', label: 'Breweries', emoji: '🍺' },
        { key: 'games', label: 'Games', emoji: '🎮' },
        { key: 'food', label: 'Food', emoji: '🍔' },
        { key: 'live', label: 'Live music', emoji: '🎶' }
      ],
      activeChip: null,
      selectedEnvirons: 'any', // any | indoors | outdoors

      // data
      all: [],
      highlights: [],
      hiddenGems: [],
      moreIdeas: [],
      placeholderImage: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg',
      loading: false,
      err: null
    };
  },
  mounted() {
    this.loadHub();
  },
  watch: {
    activeChip() {
      this.applyAndSlice();
    },
    selectedEnvirons() {
      this.applyAndSlice();
    }
  },
  methods: {
    toggleChip(key) {
      this.activeChip = this.activeChip === key ? null : key;
    },
    clearFilters() {
      this.activeChip = null;
      this.selectedEnvirons = 'any';
      this.applyAndSlice();
    },

    parseArrayField(field) {
      if (field == null) return [];
      if (Array.isArray(field)) return field.map(String).filter(Boolean);
      const raw = String(field || '').trim();
      if (!raw) return [];
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
      } catch (_) {}
      if (raw.includes(',')) return raw.split(',').map((s) => s.trim()).filter(Boolean);
      return [raw];
    },

    fixArray(field) {
      return this.parseArrayField(field).filter(Boolean);
    },

    getImageUrl(imageField) {
      if (!imageField) return this.placeholderImage;
      try {
        const s = String(imageField);
        if (s.startsWith('http://') || s.startsWith('https://')) return s;
        const cleanPath = s.replace(/^\/+/, '');
        const { data } = supabase.storage.from('locations_img').getPublicUrl(cleanPath);
        return data?.publicUrl || this.placeholderImage;
      } catch (e) {
        return this.placeholderImage;
      }
    },

    cardKey(item) {
      return String(item?.id ?? item?.slug ?? item?.name ?? ([item?.city, item?.address].filter(Boolean).join('|') || 'card'));
    },

    detailsLink(item) {
      const id = item?.id ?? item?.slug;
      return id ? { name: 'ListingDetails', params: { id } } : { path: '/explore' };
    },

    cardBudget(item) {
      const val = String(item?.price || item?.priceDisplay || '').replace(/\s+/g, '').toUpperCase();
      if (!val) return '';
      if (['$', '$$', '$$$'].includes(val)) return val;
      const m = val.match(/\$+/);
      if (m) return m[0].length === 1 ? '$' : m[0].length === 2 ? '$$' : '$$$';
      return '';
    },

    normalizeRow(item) {
      const out = { ...(item || {}) };
      out.tags = this.fixArray(item.tags);
      out.vibe = this.fixArray(item.vibe);
      out.dateType = this.fixArray(item.dateType);
      out.placeType = this.fixArray(item.placeType);
      out.name = item.name || item.title || '';
      out.shortDesc = item.shortDesc || (item.description ? String(item.description).slice(0, 100).trim() + (item.description.length > 100 ? '…' : '') : '');
      out.rating = item.rating || item.avgRating || null;
      out.priceDisplay = this.cardBudget(item) || (item.price || '');
      out.isHot = !!item.isHot;
      out.groupSize = (item.groupSize || item.suitableFor || '') ? String(item.groupSize || item.suitableFor) : '';
      out.image = item.image;
      return out;
    },

    isFriendsListing(item) {
      const tokens = ['friend', 'friends', 'group', 'hangout', 'party', 'crew', 'squad', 'gathering', 'pub crawl', 'bar crawl'];
      const fields = [
        ...this.fixArray(item.dateType),
        ...this.fixArray(item.tags),
        ...this.fixArray(item.vibe),
        String(item.description || ''),
        String(item.name || '')
      ].join(' | ').toLowerCase();
      return tokens.some((t) => fields.includes(t));
    },

    hasGemTag(item) {
      const sack = [...this.fixArray(item.tags), ...this.fixArray(item.vibe), ...this.fixArray(item.placeType), String(item.description || '')].join('|').toLowerCase();
      return sack.includes('hidden') || sack.includes('gem') || sack.includes('underrated') || sack.includes('local favorite');
    },

    async loadHub() {
      this.loading = true;
      this.err = null;
      try {
        const { data, error } = await supabase.from('atl_locations4').select('*').limit(500);
        if (error) throw error;

        const rows = Array.isArray(data) ? data : [];
        const completed = rows.filter((r) => {
          const s = String(r.status || '').toLowerCase();
          return !s || s === 'complete' || s === 'completed';
        });

        const friendsPool = completed.filter((r) => this.isFriendsListing(r));
        this.all = friendsPool.map((r) => this.normalizeRow(r));
        this.applyAndSlice();
      } catch (e) {
        console.error('FriendsHangoutHub load error:', e);
        this.err = e?.message || String(e) || 'Failed to load locations.';
      } finally {
        this.loading = false;
      }
    },

    applyAndSlice() {
      let pool = this.all.slice();

      if (this.activeChip) pool = this.applyChip(pool);

      if (this.selectedEnvirons !== 'any') {
        pool = pool.filter((item) => {
          const fields = [...this.fixArray(item.tags), ...this.fixArray(item.vibe)].join(' | ').toLowerCase();
          const isOut = fields.includes('outdoor') || fields.includes('patio') || fields.includes('park') || fields.includes('rooftop');
          const isIn = fields.includes('indoor') || fields.includes('bar') || fields.includes('restaurant') || fields.includes('arcade') || fields.includes('brewery');
          if (this.selectedEnvirons === 'outdoors') return isOut;
          if (this.selectedEnvirons === 'indoors') return isIn;
          return true;
        });
      }

      const hot = pool.filter((x) => x.isHot);
      const highlights = (hot.length ? hot : this.shuffle(pool)).slice(0, 6);

      const highlightIds = new Set(highlights.map(this.cardKey));
      const gemCandidates = pool.filter((x) => this.hasGemTag(x)) || [];
      const gemsPool = (gemCandidates.length ? gemCandidates : pool).filter((x) => !highlightIds.has(this.cardKey(x)));
      const hiddenGems = this.shuffle(gemsPool).slice(0, 10);

      const used = new Set([...highlightIds, ...hiddenGems.map(this.cardKey)]);
      const remainder = pool.filter((x) => !used.has(this.cardKey(x)));
      const moreIdeas = this.shuffle(remainder).slice(0, 18);

      this.highlights = highlights;
      this.hiddenGems = hiddenGems;
      this.moreIdeas = moreIdeas;
    },

    applyChip(list) {
      if (!this.activeChip) return list;
      const key = this.activeChip;
      const matchers = {
        bar: (x) => this.hasAny(x, ['bar', 'cocktail', 'speakeasy', 'lounge']),
        brewery: (x) => this.hasAny(x, ['brewery', 'taproom', 'beer']),
        games: (x) => this.hasAny(x, ['arcade', 'bowling', 'games', 'escape room', 'bowling alley']),
        food: (x) => this.hasAny(x, ['food', 'restaurant', 'diner', 'tacos', 'pizza', 'bbq']),
        live: (x) => this.hasAny(x, ['live music', 'concert', 'open mic', 'jazz', 'band'])
      };
      const matcher = matchers[key];
      return matcher ? list.filter(matcher) : list;
    },

    hasAny(item, tokens) {
      const fields = [
        ...this.fixArray(item.vibe),
        ...this.fixArray(item.tags),
        ...this.fixArray(item.placeType),
        String(item.category || ''),
        String(item.description || ''),
        String(item.price || '')
      ].join(' | ').toLowerCase();
      return tokens.some((t) => fields.includes(t.toLowerCase()));
    },

    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },

    scrollRow(dir = 1) {
      const el = this.$refs.gemsRow;
      if (!el) return;
      const card = el.querySelector('.mini-card');
      const gapStyle = getComputedStyle(el).gap || getComputedStyle(el).columnGap || '16px';
      const gap = parseInt(gapStyle, 10) || 16;
      const delta = card ? card.clientWidth + gap : 280;
      el.scrollBy({ left: dir * delta, behavior: 'smooth' });
    }
  }
};
</script>

<style scoped>
/* Base page and hero (keeps your visual language) */
.hub-page {      background:linear-gradient(135deg,var(--bg1) 0%,var(--bg2) 100%); min-height:100vh; padding-bottom:3rem; color:var(--ink); font-family:'Inter',system-ui,sans-serif; }
.hub-hero { text-align:center; padding:2.5rem 1.5rem 1.25rem; max-width:1000px; margin:0 auto; }
.pill { display:inline-block; background:rgba(255,255,255,0.6); border-radius:999px; padding:.35rem .7rem; font-weight:600; box-shadow:0 6px 20px rgba(0,0,0,.06); margin-bottom:.75rem; }
.hub-title { font-family:'TAN Headline',serif; font-size:clamp(2.2rem,6vw,3.8rem); margin:0 0 .5rem 0; font-weight:700; }
.grad { color:var(--brand1); }
.hub-sub { color:#3b7d7d; margin:0 auto 1.25rem; max-width:720px; font-size:0.98rem; }

/* Tabs */
.tabbar { display:inline-flex; gap:.5rem; padding:.35rem; border-radius:999px; margin:.75rem 0 1rem; }
.tab { border:0; background:transparent; padding:.5rem .85rem; border-radius:999px; font-weight:700; cursor:pointer; color:#7b4c41; font-size:.92rem; }
.tab.active { background:linear-gradient(135deg,var(--color-apricot),#ffe9e1); color:#b3462f; box-shadow:0 4px 14px rgba(200,85,61,.18); }

/* Chips */
.chips { display:flex; gap:.5rem; justify-content:center; flex-wrap:wrap; margin-top:.35rem; }
.chip { border:1px solid #ffe1d6; background:var(--color-white); padding:.4rem .7rem; border-radius:999px; cursor:pointer; font-weight:600; color:#834e3f; font-size:.9rem; display:inline-flex; gap:.35rem; align-items:center; }
.chip.active { background:var(--color-apricot); border-color:#ffc7b0; }
.chip-emoji { font-size:1rem; }

/* Block head */
.block { max-width:1100px; margin:1.75rem auto 0; padding:0 1.5rem; }
.block-head { text-align:left; margin-bottom:.9rem; }
.block-head.row { display:flex; align-items:flex-end; justify-content:space-between; gap:1rem; }
.block-title { font-family:'TAN Headline', serif; color:var(--brand1); font-size:clamp(1.4rem,3vw,2rem); margin:0 0 .2rem 0; font-weight:700; }
.block-sub { margin:0; color:var(--color-teal); font-size:0.95rem; }

/* Highlights grid */
.highlights { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:1rem; margin-top:1rem; }

/* Card */
.highlight-card.enhanced { display:block; background:var(--color-white); border-radius:16px; overflow:hidden; box-shadow:0 8px 25px rgba(0,0,0,.06); text-decoration:none; color:inherit; transition:transform .18s ease, box-shadow .18s ease; border:1px solid #ffe6dc; outline:none; }
.highlight-card.enhanced:focus { box-shadow:0 14px 36px rgba(0,0,0,.14); transform:translateY(-4px); }
.highlight-card.enhanced:hover { transform:translateY(-2px); box-shadow:0 12px 30px rgba(0,0,0,.1); }
.h-img { aspect-ratio:16/10; background-size:cover; background-position:center; position:relative; }
.badge { position:absolute; top:.6rem; left:.6rem; font-size:.78rem; background:rgba(255,255,255,0.92); color:var(--brand1); padding:.25rem .5rem; border-radius:8px; font-weight:800; box-shadow:0 4px 12px rgba(0,0,0,0.06); }
.badge.hot { background:linear-gradient(135deg,var(--color-apricot),var(--color-accent-2)); color:var(--color-white); }
.price-pill { position:absolute; bottom:.6rem; right:.6rem; background:rgba(0,0,0,.6); color:var(--color-white); padding:.28rem .5rem; border-radius:999px; font-size:.78rem; font-weight:700; }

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
.skeleton-img { height:150px; background:linear-gradient(90deg,#f0f0f0,#f6f6f6,#f0f0f0); }
.skeleton-body { padding:.9rem; }
.skeleton-line { height:12px; background:linear-gradient(90deg,#f0f0f0,#f6f6f6,#f0f0f0); border-radius:6px; margin-bottom:8px; }
.skeleton-line.short { width:45%; }

/* Hidden gems carousel */
.arrows { display:flex; gap:.4rem; }
.arrow-btn { border:none; background:var(--color-apricot); color:#3a2a23; width:2rem; height:2rem; border-radius:999px; cursor:pointer; font-size:1.1rem; }
.card-row { display:flex; gap:.85rem; overflow-x:auto; scroll-snap-type:x mandatory; -webkit-overflow-scrolling:touch; padding-bottom:.3rem; }
.card-row::-webkit-scrollbar { height:6px; }
.card-row::-webkit-scrollbar-thumb { background:#edd4c8; border-radius:999px; }
.snap { scroll-snap-align:start; }
.mini-card { min-width:240px; background:var(--color-white); border-radius:14px; overflow:hidden; box-shadow:0 6px 18px rgba(0,0,0,.06); text-decoration:none; color:inherit; border:1px solid #ffe6dc; }
.m-img { aspect-ratio:16/10; background-size:cover; background-position:center; position:relative; }
.m-title { padding:.7rem .8rem .9rem; font-weight:700; font-size:0.98rem; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }

/* CTA */
.cta-wrap { max-width:1100px; margin:1.25rem auto; padding:0 1.5rem; }
.cta { background:var(--color-white); border:1px solid #ffd9cd; border-radius:16px; padding:1rem 1.2rem; display:flex; align-items:center; justify-content:space-between; gap:1rem; box-shadow:0 8px 25px rgba(0,0,0,.06); }
.cta-text { font-size:0.95rem; line-height:1.5; }
.cta-btn { display:inline-flex; align-items:center; gap:.4rem; padding:.65rem 1rem; border-radius:999px; text-decoration:none; color:var(--color-white); background:linear-gradient(135deg,var(--brand2),var(--brand1)); font-weight:800; box-shadow:0 10px 25px rgba(242,143,59,.35); font-size:0.95rem; }
.secondary { display:inline-flex; align-items:center; padding:.55rem .8rem; border-radius:999px; border:1px solid #f0f0f0; background:var(--color-white); color:#6b6b6b; cursor:pointer; }

/* Ideas grid */
.ideas-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:.9rem; }
.idea-card { display:block; text-decoration:none; color:inherit; background:var(--color-white); border-radius:14px; overflow:hidden; border:1px solid #ffe6dc; box-shadow:0 6px 18px rgba(0,0,0,.06); transition:transform .15s ease, box-shadow .15s ease; }
.idea-card:hover { transform:translateY(-2px); box-shadow:0 12px 26px rgba(0,0,0,.1); }
.i-img { aspect-ratio:4/3; background-size:cover; background-position:center; position:relative; }
.i-body { padding:.7rem .8rem 1rem; }
.i-title { font-weight:800; font-size:0.98rem; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }

/* Utility */
.visually-hidden { position:absolute; left:-9999px; top:auto; width:1px; height:1px; overflow:hidden; }

/* Responsive */
@media (max-width:768px) {
  .block-head.row { flex-direction:column; gap:.6rem; align-items:flex-start; }
  .h-img { aspect-ratio:4/3; }
  .skeleton-img { height:120px; }
  .mini-card { min-width:210px; }
  .cta { flex-direction:column; align-items:flex-start; text-align:left; }
  .cta-btn { width:100%; justify-content:center; }
}
@media (prefers-reduced-motion:reduce) {
  .highlight-card.enhanced, .highlight-card.enhanced:hover, .highlight-card.enhanced:focus { transition:none; transform:none; box-shadow:none; }
}
</style>
