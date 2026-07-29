<template>
  <div class="hub-page">
    <!-- Hero -->
    <header class="hub-hero">
      <div class="pill">🧍‍♀️ Solo Vibes</div>
      <h1 class="hub-title">
        Explore Atlanta on your <span class="grad">own time</span>
      </h1>
      <p class="hub-sub">
        Cozy cafés, galleries, chill stroll spots, and places that feel safe to go solo.
      </p>

      <!-- Tabs: Solo + bonus solo-ish -->
      <div class="tabbar">
        <button
          v-for="tab in soloTabs"
          :key="tab"
          class="tab"
          :class="{ active: selectedTab === tab }"
          @click="switchTab(tab)"
        >
          {{ tab }}
        </button>
      </div>

      <!-- Quick solo filters -->
      <div class="chips">
        <button
          v-for="chip in chips"
          :key="chip.key"
          class="chip"
          :class="{ active: activeChip === chip.key }"
          @click="toggleChip(chip.key)"
        >
          <span class="chip-emoji">{{ chip.emoji }}</span>{{ chip.label }}
        </button>
      </div>
    </header>

    <!-- Local Highlights -->
    <section class="block">
      <div class="block-head">
        <h2 class="block-title">Easy Solo Wins</h2>
        <p class="block-sub">Go here when you do not want to think too hard.</p>
      </div>

      <div class="highlights">
        <router-link
          v-for="card in highlights"
          :key="cardKey(card)"
          class="highlight-card"
          :to="detailsLink(card)"
          :aria-label="`Open details for ${card.name}`"
        >
          <div
            class="h-img"
            :style="{ backgroundImage: `url(${card.image || placeholderImage})` }"
          >
            <span class="badge" v-if="cardBudget(card)">{{ cardBudget(card) }}</span>
          </div>
          <div class="h-body">
            <h3 class="h-title" :title="card.name">{{ card.name }}</h3>
          </div>
        </router-link>

        <p v-if="!highlights.length && !loading" class="empty-msg">
          No solo picks match your filters yet. Try switching indoor/outdoor or clearing a filter.
        </p>
      </div>
    </section>

    <!-- Hidden / Quiet / Work-friendly slider -->
    <section class="block">
      <div class="block-head row">
        <div>
          <h2 class="block-title">Quiet, Hidden, or Work-Friendly</h2>
          <p class="block-sub">Good for reading, working, or just being outside.</p>
        </div>

        <div class="arrows">
          <button class="arrow-btn" aria-label="Scroll left" @click="scrollRow('solo-gems', -1)">‹</button>
          <button class="arrow-btn" aria-label="Scroll right" @click="scrollRow('solo-gems', 1)">›</button>
        </div>
      </div>

      <div class="card-row" :ref="el => setScroller('solo-gems', el)">
        <router-link
          v-for="item in hiddenGems"
          :key="cardKey(item)"
          class="mini-card snap"
          :to="detailsLink(item)"
        >
          <div
            class="m-img"
            :style="{ backgroundImage: `url(${item.image || placeholderImage})` }"
          >
            <span class="badge" v-if="cardBudget(item)">{{ cardBudget(item) }}</span>
          </div>
          <div class="m-title" :title="item.name">{{ item.name }}</div>
        </router-link>
      </div>
    </section>

    <!-- VibeMatch CTA -->
    <section class="cta-wrap">
      <div class="cta">
        <div class="cta-text">
          <strong>Want solo-friendly picks for right now?</strong><br />
          Run VibeMatch and we’ll filter by vibe, budget, and indoor/outdoor.
        </div>
        <router-link class="cta-btn" to="/vibematch">Start VibeMatch →</router-link>
      </div>
    </section>

    <!-- More Solo Ideas -->
    <section class="block">
      <div class="block-head">
        <h2 class="block-title">More Solo Ideas</h2>
        <p class="block-sub">A few extra Atlanta spots you can do by yourself.</p>
      </div>

      <div class="ideas-grid">
        <router-link
          v-for="item in moreIdeas"
          :key="cardKey(item)"
          class="idea-card"
          :to="detailsLink(item)"
        >
          <div
            class="i-img"
            :style="{ backgroundImage: `url(${item.image || placeholderImage})` }"
          >
            <span class="badge" v-if="cardBudget(item)">{{ cardBudget(item) }}</span>
          </div>
          <div class="i-body">
            <div class="i-title" :title="item.name">{{ item.name }}</div>
          </div>
        </router-link>

        <p v-if="!moreIdeas.length && !loading" class="empty-msg">
          No extra solo ideas right now — check back soon as we add more spots.
        </p>
      </div>
    </section>
  </div>
</template>

<script>
import { supabase } from '../../supabase';

export default {
  name: 'SoloVibesHub',
  data() {
    return {
      // UI state
      soloTabs: ['Solo', 'Self-Care', 'Quiet / Work'],
      selectedTab: 'Solo',
      chips: [
        { key: 'indoor', label: 'Indoor', emoji: '🏠' },
        { key: 'outdoor', label: 'Outdoors', emoji: '🌿' },
        { key: 'coffee', label: 'Coffee / Cafés', emoji: '☕' },
        { key: 'artsy', label: 'Artsy', emoji: '🎨' },
        { key: 'cheap', label: '$ / budget', emoji: '💸' }
      ],
      activeChip: null,

      // data
      all: [],
      highlights: [],
      hiddenGems: [],
      moreIdeas: [],
      loading: false,
      err: null,
      placeholderImage:
        'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg',

      // scrolling refs
      scrollers: {}
    };
  },
  async mounted() {
    await this.loadHub();
  },
  watch: {
    selectedTab() {
      // rebuild from same pool when user switches Solo / Self-Care
      this.sliceSections();
    },
    activeChip() {
      this.sliceSections();
    }
  },
  methods: {
    async loadHub() {
      this.loading = true;
      this.err = null;
      try {
        const { data, error } = await supabase
          .from('atl_locations4')
          .select('*')
          .limit(500);

        if (error) throw error;

        const normalized = (data || []).map((item) => ({
          ...item,
          image: this.getImageUrl(item.image),
          vibe: this.fixArray(item.vibe),
          dateType: this.fixArray(item.dateType),
          tags: this.fixArray(item.tags),
          placeType: this.fixArray(item.placeType),
          status: item.status ? String(item.status).toLowerCase() : ''
        }));

        const completedOnly = normalized.filter(
          (x) => !x.status || x.status === 'complete' || x.status === 'completed'
        );

        const soloish = completedOnly.filter((x) => this.isSoloish(x));

        this.all = soloish;
        this.sliceSections();
      } catch (e) {
        console.error('SoloVibesHub load error', e);
        this.err = e.message || String(e);
      } finally {
        this.loading = false;
      }
    },

    // figure out which ones are "solo"
    isSoloish(item) {
      const dt = this.fixArray(item.dateType).map((s) => s.toLowerCase());
      if (dt.some((s) => ['solo', 'solo vibes', 'me time', 'self care'].includes(s))) {
        return true;
      }

      const vibes = this.fixArray(item.vibe).map((s) => s.toLowerCase());
      if (vibes.some((s) => s.includes('solo') || s.includes('quiet') || s.includes('chill'))) {
        return true;
      }

      const tags = this.fixArray(item.tags).map((s) => s.toLowerCase());
      if (tags.some((s) => s.includes('solo') || s.includes('independent') || s.includes('self care'))) {
        return true;
      }

      const bigString = (
        (item.description || '') +
        ' ' +
        (this.fixArray(item.placeType).join(' ') || '') +
        ' ' +
        (item.category || '')
      ).toLowerCase();

      return bigString.includes('solo');
    },

    sliceSections() {
      let pool = this.all.slice();

      // filter by tab
      if (this.selectedTab === 'Self-Care') {
        pool = pool.filter((x) =>
          this.containsAny(x, ['spa', 'meditation', 'wellness', 'self care', 'yoga', 'studio'])
        );
      } else if (this.selectedTab === 'Quiet / Work') {
        pool = pool.filter((x) =>
          this.containsAny(x, ['cafe', 'coffee', 'library', 'cowork', 'study', 'quiet'])
        );
      }

      // filter by chip
      if (this.activeChip) {
        pool = this.applyChip(pool, this.activeChip);
      }

      const shuffled = this.shuffle(pool);

      // highlights
      this.highlights = shuffled.slice(0, 3);

      // hidden / quiet
      const highlightIds = new Set(this.highlights.map(this.cardKey));
      const gemsPool = shuffled.filter((x) => !highlightIds.has(this.cardKey(x)));
      this.hiddenGems = gemsPool.slice(0, 12);

      // more ideas
      const used = new Set([
        ...this.highlights.map(this.cardKey),
        ...this.hiddenGems.map(this.cardKey)
      ]);
      this.moreIdeas = shuffled
        .filter((x) => !used.has(this.cardKey(x)))
        .slice(0, 18);
    },

    applyChip(list, key) {
      const lower = (s) => String(s || '').toLowerCase();
      if (key === 'indoor') {
        return list.filter((x) => this.isIndoor(x));
      }
      if (key === 'outdoor') {
        return list.filter((x) => !this.isIndoor(x));
      }
      if (key === 'coffee') {
        return list.filter((x) => this.containsAny(x, ['coffee', 'cafe', 'café']));
      }
      if (key === 'artsy') {
        return list.filter((x) => this.containsAny(x, ['museum', 'gallery', 'art', 'exhibit']));
      }
      if (key === 'cheap') {
        return list.filter((x) => {
          const price = lower(x.price || x.budget || '');
          return price.includes('$') && !price.includes('$$$');
        });
      }
      return list;
    },

    containsAny(item, tokens) {
      const bag =
        [
          ...this.fixArray(item.vibe),
          ...this.fixArray(item.tags),
          ...this.fixArray(item.placeType),
          item.description || '',
          item.category || ''
        ]
          .join(' | ')
          .toLowerCase() || '';
      return tokens.some((t) => bag.includes(t.toLowerCase()));
    },

    isIndoor(item) {
      const locationType = (item.in_or_out || item.inout || '').toString().toLowerCase();
      if (locationType === 'indoor' || locationType === 'in') return true;

      const text = (
        this.fixArray(item.placeType).join(' ') +
        ' ' +
        (item.description || '')
      ).toLowerCase();
      return (
        text.includes('cafe') ||
        text.includes('coffee') ||
        text.includes('museum') ||
        text.includes('studio')
      );
    },

    // UI helpers
    switchTab(tab) {
      this.selectedTab = tab;
    },
    toggleChip(key) {
      this.activeChip = this.activeChip === key ? null : key;
    },
    setScroller(key, el) {
      if (el) this.scrollers[key] = el;
    },
    scrollRow(key, dir = 1) {
      const el = this.scrollers[key];
      if (!el) return;
      const card = el.querySelector('.mini-card');
      const gap = parseInt(
        getComputedStyle(el).columnGap || getComputedStyle(el).gap || 16,
        10
      );
      const delta = card ? card.clientWidth + gap : 280;
      el.scrollBy({ left: dir * delta, behavior: 'smooth' });
    },

    // shared helpers
    getImageUrl(imageField) {
      if (!imageField) return this.placeholderImage;
      const s = String(imageField);
      if (s.startsWith('http://') || s.startsWith('https://')) return s;
      const clean = s.replace(/^\/+/, '');
      const { data } = supabase.storage.from('locations_img').getPublicUrl(clean);
      return data?.publicUrl || this.placeholderImage;
    },
    fixArray(field) {
      if (field == null) return [];
      if (Array.isArray(field)) return field.filter(Boolean);
      const trimmed = String(field).trim();
      if (!trimmed) return [];
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed.filter(Boolean);
      } catch (_) {}
      if (trimmed.includes(',')) {
        return trimmed
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean);
      }
      return [trimmed];
    },
    cardKey(item) {
      return item?.id ?? item?.slug ?? item?.name ?? ([item?.city, item?.address].filter(Boolean).join('|') || 'card');
    },
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    detailsLink(item) {
      const id = item?.id ?? item?.slug;
      return id ? { name: 'ListingDetails', params: { id } } : { path: '/explore' };
    },
    cardBudget(item) {
      const val = String(item?.price ?? '').replace(/\s+/g, '').toUpperCase();
      const direct = ['$', '$$', '$$$', '$-$$', '$$-$$$'];
      if (direct.includes(val)) return val;
      const m = val.match(/\$+/);
      if (m) return m[0];
      return '';
    }
  }
};
</script>

<style scoped>

/* Page shell */
.hub-page {
  
  
  
  
  
  

  background: linear-gradient(135deg, var(--bg1) 0%, var(--bg2) 100%);
  min-height: 100vh;
  padding-bottom: 3rem;
  color: var(--ink);
  font-family: 'Inter', system-ui, sans-serif;
}

/* Hero */
.hub-hero {
  text-align: center;
  padding: 2.5rem 1.5rem 1.25rem;
  max-width: 1000px;
  margin: 0 auto;
}
.pill {
  display: inline-block;
  background: rgba(255,255,255,0.7);
  border: 1px solid rgba(0,0,0,0.02);
  padding: .35rem .7rem;
  border-radius: 999px;
  font-weight: 600;
  margin-bottom: .75rem;
  box-shadow: 0 6px 20px rgba(0,0,0,.06);
}
.hub-title {
  font-family: 'TAN Headline', serif;
  font-size: clamp(2.1rem, 5.5vw, 3.6rem);
  margin: 0 0 .5rem 0;
  font-weight: 700;
}
.grad { color: var(--brand1); }
.hub-sub {
  color: #3b7d7d;
  margin: 0 auto 1.25rem;
  max-width: 720px;
  font-size: 0.96rem;
  line-height: 1.5;
}

/* Tabs */
.tabbar {
  display: inline-flex;
  flex-wrap: wrap;
  gap: .5rem;
  background: rgba(255,255,255,0.7);
  padding: .35rem;
  border-radius: 999px;
  border: 1px solid rgba(247,207,187,0.7);
  margin: .75rem 0 1rem;
}
.tab {
  border: 0;
  background: transparent;
  padding: .5rem .85rem;
  border-radius: 999px;
  font-weight: 700;
  cursor: pointer;
  color: #7b4c41;
  font-size: 0.9rem;
}
.tab.active {
  background: linear-gradient(135deg, var(--color-apricot), #ffe9e1);
  color: #b3462f;
  box-shadow: 0 4px 14px rgba(200,85,61,.18);
}

/* Chips */
.chips {
  display: flex;
  gap: .5rem;
  justify-content: center;
  flex-wrap: wrap;
  margin-top: .35rem;
}
.chip {
  border: 1px solid #ffe1d6;
  background: var(--color-white);
  padding: .4rem .7rem;
  border-radius: 999px;
  cursor: pointer;
  font-weight: 600;
  color: #834e3f;
  display: inline-flex;
  align-items: center;
  gap: .3rem;
  font-size: 0.9rem;
}
.chip.active {
  background: var(--color-apricot);
  border-color: #ffc7b0;
}
.chip-emoji {
  font-size: 1rem;
}

/* Blocks */
.block {
  max-width: 1100px;
  margin: 1.75rem auto 0;
  padding: 0 1.5rem;
}
.block-head {
  text-align: left;
  margin-bottom: .9rem;
}
.block-head.row {
  display:flex;
  align-items:flex-end;
  justify-content:space-between;
  gap: 1rem;
}
.block-title {
  font-family: 'TAN Headline', serif;
  color: var(--brand1);
  font-size: clamp(1.35rem, 3vw, 2rem);
  margin: 0 0 .2rem 0;
  font-weight: 700;
}
.block-sub {
  margin: 0;
  color: var(--color-teal);
  font-size: 0.95rem;
}

/* Highlights */
.highlights {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1rem;
}
.highlight-card {
  display: block;
  background: var(--color-white);
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 8px 25px rgba(0,0,0,.06);
  text-decoration: none;
  color: inherit;
  transition: transform .2s ease, box-shadow .2s ease;
  border: 1px solid rgba(255,235,229,1);
}
.highlight-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 30px rgba(0,0,0,.1);
}
.h-img {
  aspect-ratio: 16 / 10;
  background-size: cover;
  background-position: center;
  position: relative;
}
.h-body { padding: .9rem 1rem 1rem; }
.h-title {
  margin: 0;
  font-weight: 800;
  font-size: 1.02rem;
  /* allow wrapping up to 2 lines instead of hard cutoff */
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Empty state */
.empty-msg {
  grid-column: 1 / -1;
  background: rgba(255,255,255,.6);
  padding: 1rem 1.25rem;
  border-radius: 12px;
  border: 1px solid rgba(255,235,229,1);
  color: #6b6b6b;
  font-size: 0.9rem;
}

/* Slider */
.arrows { display:flex; gap:.4rem; }
.arrow-btn {
  border:none;
  background:var(--color-apricot);
  color:#3a2a23;
  width:2rem;
  height:2rem;
  border-radius:999px;
  cursor:pointer;
  font-size:1.1rem;
}
.card-row {
  display:flex;
  gap:.85rem;
  overflow-x:auto;
  scroll-snap-type:x mandatory;
  -webkit-overflow-scrolling:touch;
  padding-bottom: .3rem;
}
.card-row::-webkit-scrollbar {
  height: 6px;
}
.card-row::-webkit-scrollbar-thumb {
  background: #ecd4c7;
  border-radius: 999px;
}
.snap { scroll-snap-align: start; }

.mini-card {
  min-width: 240px;
  background:var(--color-white);
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 6px 18px rgba(0,0,0,.06);
  text-decoration: none;
  color: inherit;
  border: 1px solid rgba(255,235,229,1);
}
.m-img {
  aspect-ratio: 16/10;
  background-size: cover;
  background-position:center;
  position: relative;
}
.m-title {
  padding: .7rem .8rem .9rem;
  font-weight: 700;
  font-size: 0.98rem;
  /* multi-line clamp instead of nowrap */
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* CTA */
.cta-wrap {
  max-width: 1100px;
  margin: 1.25rem auto;
  padding: 0 1.5rem;
}
.cta {
  background: var(--color-white);
  border: 1px solid #ffd9cd;
  border-radius: 16px;
  padding: 1rem 1.2rem;
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:1rem;
  box-shadow: 0 8px 25px rgba(0,0,0,.06);
}
.cta-text {
  font-size: 0.95rem;
  line-height: 1.5;
}
.cta-btn {
  display:inline-flex;
  align-items:center;
  gap:.4rem;
  padding:.65rem 1rem;
  border-radius: 999px;
  text-decoration: none;
  color:var(--color-white);
  background: linear-gradient(135deg, var(--brand2), var(--brand1));
  font-weight: 800;
  box-shadow: 0 10px 25px rgba(242,143,59,.35);
  font-size: 0.95rem;
}

/* Ideas grid */
.ideas-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px,1fr));
  gap: .9rem;
}
.idea-card {
  display:block;
  text-decoration:none;
  color:inherit;
  background:var(--color-white);
  border-radius:14px;
  overflow:hidden;
  border:1px solid rgba(255,235,229,1);
  box-shadow: 0 6px 18px rgba(0,0,0,.06);
  transition: transform .15s ease, box-shadow .15s ease;
}
.idea-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 26px rgba(0,0,0,.1);
}
.i-img {
  aspect-ratio: 4/3;
  background-size:cover;
  background-position:center;
  position:relative;
}
.i-body {
  padding: .7rem .8rem 1rem;
}
.i-title {
  font-weight: 800;
  font-size: 0.98rem;
  /* same 2-line clamp pattern */
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Badges */
.badge {
  position:absolute;
  top:.5rem;
  left:.5rem;
  font-size:.75rem;
  background: rgba(0,0,0,.7);
  color:var(--color-white);
  padding:.2rem .45rem;
  border-radius:.4rem;
  letter-spacing:.3px;
}

/* Responsive */
@media (max-width: 768px) {
  .hub-hero {
    padding: 1.9rem 1.1rem 1rem;
  }

  .hub-sub {
    font-size: 0.9rem;
  }

  .block,
  .cta-wrap {
    padding: 0 1.1rem;
  }

  .block-head.row {
    align-items: flex-start;
  }

  .mini-card {
    min-width: 210px;
  }

  .cta {
    flex-direction: column;
    align-items: flex-start;
    text-align: left;
  }

  .cta-btn {
    width: 100%;
    justify-content: center;
  }
}

@media (max-width: 480px) {
  .hub-title {
    font-size: 2.1rem;
  }
}
</style>
