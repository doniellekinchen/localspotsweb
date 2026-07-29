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
        <VenueCard
          v-for="card in highlights"
          :key="cardKey(card)"
          :venue="card"
          :to="detailsLink(card)"
          :show-type="false"
        />

        <EmptyState
          v-if="!highlights.length && !loading"
          emoji="🔍"
          title="No solo picks yet"
          message="Nothing matches these filters. Try switching indoor and outdoor or clearing a filter."
          action-label="Start VibeMatch"
          action-to="/vibematch"
        />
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
        <VenueCard
          v-for="item in hiddenGems"
          :key="cardKey(item)"
          class="mini-card snap"
          :venue="item"
          :to="detailsLink(item)"
          :show-type="false"
        />
      </div>
    </section>

    <!-- VibeMatch CTA -->
    <section class="cta-wrap">
      <div class="cta">
        <div class="cta-text">
          <strong>Want solo-friendly picks for right now?</strong><br />
          Run VibeMatch and we’ll filter by vibe, budget, and indoor/outdoor.
        </div>
        <router-link class="btn btn-primary" to="/vibematch">Start VibeMatch →</router-link>
      </div>
    </section>

    <!-- More Solo Ideas -->
    <section class="block">
      <div class="block-head">
        <h2 class="block-title">More Solo Ideas</h2>
        <p class="block-sub">A few extra Atlanta spots you can do by yourself.</p>
      </div>

      <div class="ideas-grid">
        <VenueCard
          v-for="item in moreIdeas"
          :key="cardKey(item)"
          :venue="item"
          :to="detailsLink(item)"
          :show-type="false"
        />

        <EmptyState
          v-if="!moreIdeas.length && !loading"
          emoji="🔍"
          title="No extra ideas yet"
          message="Check back soon as we add more solo spots."
          action-label="Start VibeMatch"
          action-to="/vibematch"
        />
      </div>
    </section>
  </div>
</template>

<script>
import { supabase } from '../../supabase';
import VenueCard from '../../components/VenueCard.vue';
import EmptyState from '../../components/EmptyState.vue';

export default {
  name: 'SoloVibesHub',
  components: { VenueCard, EmptyState },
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
      if (!imageField) return null;
      const s = String(imageField);
      if (s.startsWith('http://') || s.startsWith('https://')) return s;
      const clean = s.replace(/^\/+/, '');
      const { data } = supabase.storage.from('locations_img').getPublicUrl(clean);
      return data?.publicUrl || null;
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

/* Fixed-width slider items so horizontal scroll works with shared cards */
.mini-card {
  flex: 0 0 240px;
  min-width: 240px;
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

/* Ideas grid */
.ideas-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px,1fr));
  gap: .9rem;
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
    flex-basis: 210px;
    min-width: 210px;
  }

  .cta {
    flex-direction: column;
    align-items: flex-start;
    text-align: left;
  }

  .cta .btn {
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
