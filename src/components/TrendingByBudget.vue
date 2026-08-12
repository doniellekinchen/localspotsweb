<template>
  <section class="trend-section">
    <div class="trend-wrap">
      <!-- Summary hero (mirrors the Weather section's hero) -->
      <div class="trend-hero">
        <div class="tr-left">
          <div class="tr-emoji">🔥</div>
          <div class="tr-meta">
            <h3 class="tr-title">Trending now in ATL</h3>
            <p class="tr-condition">Grouped by what you want to spend</p>
          </div>
        </div>

        <div class="tr-right">
          <span class="tr-chip">{{ totalSpots }} {{ totalSpots === 1 ? 'spot' : 'spots' }}</span>
        </div>
      </div>

      <!-- One picks block per non-empty budget tier -->
      <div
        v-for="({ label, items }) in orderedGroups"
        :key="label"
        v-show="items.length"
        class="tier"
      >
        <div class="picks-header">
          <h4 class="picks-title">
            <span class="tier-icon">{{ budgetIcons[label] }}</span>
            {{ formatLabel(label) }}
          </h4>
          <span class="count-badge">{{ items.length }} {{ items.length === 1 ? 'spot' : 'spots' }}</span>
        </div>

        <div class="trend-picks">
          <button class="scroll-btn round left" @click="scrollRow(label, -1)" aria-label="Scroll left">‹</button>

          <div class="scroll-viewport">
            <div class="scroll-container" :ref="el => saveScrollerRef(label, el)">
              <VenueCard
                v-for="item in items"
                :key="item.id ?? item.slug ?? item.name"
                class="scroll-card"
                :venue="item"
                :to="linkTarget(item)"
                :show-type="false"
              />
            </div>

            <div class="edge-mask left"></div>
            <div class="edge-mask right"></div>
          </div>

          <button class="scroll-btn round right" @click="scrollRow(label, 1)" aria-label="Scroll right">›</button>
        </div>
      </div>

      <!-- CTA (Trending-specific) — quiet footer inside the same frame -->
      <div class="trend-cta">
        <h4 class="cta-heading">Not seeing your vibe?</h4>
        <p class="cta-text">
          Take our quick <strong>VibeMatch</strong> quiz for picks tailored to your budget and mood.
        </p>
        <router-link to="/vibematch" class="btn btn-primary">🎯 Start VibeMatch</router-link>
      </div>
    </div>
  </section>
</template>

<script>
import { supabase } from '../supabase';
import VenueCard from './VenueCard.vue';

export default {
  name: 'TrendingByBudget',
  components: { VenueCard },
  props: {
    listings: { type: Array, default: () => [] },
    perGroupLimit: { type: Number, default: 12 },
    linkName: { type: String, default: 'ListingDetails' },
    bucketName: { type: String, default: 'locations_img' },
    placeholder: {
      type: String,
      default: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg'
    }
  },
  data() {
    return {
      scrollers: {},
      randomizedGroups: { '$': [], '$-$$': [], '$$': [], '$$-$$$': [], '$$$': [] }
    };
  },
  computed: {
    budgetIcons() {
      return { '$': '💸', '$$': '💰', '$$$': '💎', '$-$$': '🎯', '$$-$$$': '⚖️' };
    },
    orderedGroups() {
      const order = ['$', '$-$$', '$$', '$$-$$$', '$$$'];
      return order.map(label => ({ label, items: this.randomizedGroups[label] || [] }));
    },
    totalSpots() {
      return this.orderedGroups.reduce((n, g) => n + g.items.length, 0);
    }
  },
  watch: {
    listings: { immediate: true, handler() { this.randomizeNow(); } }
  },
  methods: {
    linkTarget(item) {
      const idOrSlug = item?.id ?? item?.slug;
      return idOrSlug ? { name: this.linkName, params: { id: idOrSlug } } : null;
    },
    formatLabel(label) {
      const map = {
        '$': 'Budget-friendly',
        '$-$$': 'Flexible finds',
        '$$': 'Mid-tier picks',
        '$$-$$$': 'Lux on a budget',
        '$$$': 'High-end spots'
      };
      return map[label] || label;
    },
    saveScrollerRef(label, el) { if (el) this.scrollers[label] = el; },
    scrollRow(label, dir = 1) {
      const el = this.scrollers[label];
      if (!el) return;
      const card = el.querySelector('.scroll-card');
      const gap = parseInt(getComputedStyle(el).columnGap || getComputedStyle(el).gap || 16, 10);
      const delta = card ? (card.clientWidth + gap) : 280;
      el.scrollBy({ left: dir * delta, behavior: 'smooth' });
    },
    extractRawPrice(item) {
      if (!item || typeof item !== 'object') return null;
      const candidates = [
        item.price, item.price_range, item.priceRange, item.price_level, item.priceLevel,
        item.budget, item.budget_range, item.cost, item.pricing
      ].filter(v => v != null);
      for (const c of candidates) {
        if (typeof c === 'string' && c.trim()) return c;
        if (typeof c === 'number') return c;
      }
      return null;
    },
    normalizePrice(rawOrItem) {
      const raw = (typeof rawOrItem === 'object' && rawOrItem !== null)
        ? this.extractRawPrice(rawOrItem)
        : rawOrItem;
      if (raw == null) return '$';
      if (typeof raw === 'number') return raw <= 1 ? '$' : raw === 2 ? '$$' : '$$$';
      const val = String(raw).trim().toUpperCase().replace(/\s+/g, '');
      if (['$', '$$', '$$$', '$-$$', '$$-$$$'].includes(val)) return val;
      const aliases = {
        CHEAP: '$', INEXPENSIVE: '$', LOW: '$',
        MODERATE: '$$', MID: '$$', MEDIUM: '$$',
        EXPENSIVE: '$$$', HIGH: '$$$',
        '1': '$', '2': '$$', '3': '$$$', '1-2': '$-$$', '2-3': '$$-$$$'
      };
      if (aliases[val]) return aliases[val];
      return '$';
    },
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    randomizeNow() {
      const buckets = { '$': [], '$-$$': [], '$$': [], '$$-$$$': [], '$$$': [] };
      for (const it of this.listings) {
        const tag = this.normalizePrice(it);
        if (buckets[tag]) {
          buckets[tag].push({
            id: it.id,
            slug: it.slug,
            name: it.name,
            image: it.image,
            price: it.price,
            vibe: it.vibe,
            placeType: it.placeType
          });
        }
      }
      const limited = {};
      for (const key of Object.keys(buckets)) {
        limited[key] = this.shuffle(buckets[key]).slice(0, this.perGroupLimit);
      }
      this.randomizedGroups = limited;
    }
  }
};
</script>

<style scoped>
/* ===== Section framing (mirrors WeatherPicks.vue) ===== */
.trend-section {
  background: var(--gradient-surface);
  padding: var(--space-6) var(--space-5);
  font-family: var(--font-body);
}

.trend-wrap {
  max-width: 1200px;
  margin: 0 auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  overflow: hidden;
  background: var(--color-white);
  animation: fadeUp 0.8s ease-out both;
}

/* ===== Hero header (mirrors .weather-hero) ===== */
.trend-hero {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-4);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.6), rgba(255, 255, 255, 0)),
    radial-gradient(120% 120% at -10% -10%, rgba(200, 85, 61, 0.08), transparent 50%);
  border-bottom: 1px solid var(--color-border);
}
.tr-left { display: flex; align-items: center; gap: 0.9rem; }
.tr-emoji { font-size: 2.1rem; }
.tr-meta { display: grid; gap: 0.15rem; }
.tr-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.2rem, 2.2vw, 1.6rem);
  color: var(--color-accent);
}
.tr-condition {
  margin: 0;
  color: var(--color-muted);
  font-weight: 500;
  letter-spacing: 0.2px;
  font-size: 0.98rem;
}
.tr-right { display: flex; align-items: center; gap: 0.6rem; }
.tr-chip {
  display: inline-flex;
  align-items: center;
  font-weight: 600;
  padding: 0.35rem 0.6rem;
  border-radius: var(--radius-pill);
  border: 1px solid var(--color-border);
  background: var(--color-chip-bg);
  color: var(--color-accent);
  font-size: 0.9rem;
}

/* ===== Per-tier picks header (mirrors .picks-header) ===== */
.tier + .tier { border-top: 1px solid var(--color-border); }

.picks-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  padding: var(--space-3) var(--space-4) 0.25rem;
}
.picks-title {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-weight: 800;
  color: var(--color-accent);
}
.tier-icon { font-size: 1.05rem; }
.count-badge {
  flex: none;
  font-size: var(--text-sm);
  font-weight: 600;
  background: var(--color-apricot);
  color: var(--color-accent);
  padding: 0.15rem 0.5rem;
  border-radius: var(--radius-pill);
}

/* ===== Carousel (mirrors .weather-picks) ===== */
.trend-picks {
  position: relative;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  padding: 0.5rem 0 1rem;
}
.scroll-viewport { position: relative; overflow: hidden; }
.scroll-container {
  display: flex;
  gap: 0.75rem;
  padding: 0.75rem 1rem 0.5rem;
  overflow-x: auto;
  scroll-behavior: smooth;
  scroll-snap-type: x proximity;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}
.scroll-container::-webkit-scrollbar { display: none; }

/* Peekable fixed-width slide (card is VenueCard) */
.scroll-card {
  flex: 0 0 240px;
  scroll-snap-align: center;
}

/* Edge masks */
.edge-mask {
  position: absolute; top: 0; bottom: 0; width: 40px; pointer-events: none;
}
.edge-mask.left  { left: 0; background: linear-gradient(90deg, var(--color-white), transparent); }
.edge-mask.right { right: 0; background: linear-gradient(270deg, var(--color-white), transparent); }

/* Arrow buttons */
.scroll-btn.round {
  width: 36px; height: 36px; border-radius: var(--radius-pill);
  background: var(--color-white);
  border: 1px solid var(--color-border);
  color: var(--color-accent);
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  display: grid; place-items: center;
  transition: transform 0.12s ease, box-shadow 0.12s ease, background 0.12s ease;
}
.scroll-btn.round:hover {
  background: var(--color-apricot);
  transform: translateY(-1px);
  box-shadow: 0 10px 20px rgba(200, 85, 61, 0.18);
}
.scroll-btn.left  { margin-left: 0.25rem; }
.scroll-btn.right { margin-right: 0.25rem; }

/* ===== CTA footer inside the frame ===== */
.trend-cta {
  text-align: center;
  padding: var(--space-5) var(--space-4);
  border-top: 1px solid var(--color-border);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.6), rgba(255, 255, 255, 0)),
    radial-gradient(120% 120% at 110% 120%, rgba(242, 143, 59, 0.08), transparent 50%);
}
.cta-heading {
  font-family: var(--font-display);
  color: var(--color-accent);
  font-size: var(--text-lg);
  margin: 0 0 0.5rem;
}
.cta-text {
  color: var(--color-muted);
  font-size: var(--text-base);
  max-width: 600px;
  margin: 0 auto var(--space-4);
  line-height: 1.6;
}

@keyframes fadeUp {
  from { opacity: 0; transform: translateY(24px); }
  to   { opacity: 1; transform: translateY(0); }
}
@media (prefers-reduced-motion: reduce) {
  .trend-wrap { animation: none; }
}

/* ===== Responsive (mirrors Weather) ===== */
@media (max-width: 720px) {
  .trend-section { padding: var(--space-5) var(--space-4); }
  .trend-hero { grid-template-columns: 1fr; row-gap: 0.5rem; }
  .tr-right { justify-content: flex-start; }
  .scroll-card { flex-basis: 220px; }
}
</style>
