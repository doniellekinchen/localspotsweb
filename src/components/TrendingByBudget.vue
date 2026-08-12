<template>
  <section class="budget-trending-section">
    <h2 class="section-title">🔥 Trending for your budget</h2>

    <!-- Budget Rows -->
    <div
      v-for="({ label, items }) in orderedGroups"
      :key="label"
      class="budget-group"
      v-show="items.length"
    >
      <div class="budget-label-row">
        <h3 class="budget-label">
          <span class="budget-icon">{{ budgetIcons[label] }}</span>
          {{ formatLabel(label) }}
          <span class="count-badge">{{ items.length }}</span>
        </h3>

        <div class="arrows">
          <button class="arrow-btn" aria-label="Scroll left" @click="scrollRow(label, -1)">‹</button>
          <button class="arrow-btn" aria-label="Scroll right" @click="scrollRow(label, 1)">›</button>
        </div>
      </div>

      <div class="card-row" :ref="el => saveScrollerRef(label, el)">
        <VenueCard
          v-for="item in items"
          :key="item.id ?? item.slug ?? item.name"
          class="snap-card"
          :venue="item"
          :to="linkTarget(item)"
          :show-type="false"
        />
      </div>
    </div>

    <!-- ✨ CTA SECTION -->
    <div class="trending-cta">
      <h3 class="cta-heading">Not seeing your vibe?</h3>
      <p class="cta-text">
        Take our quick <strong>VibeMatch Quiz</strong> and get personalized picks based on your budget and mood.
      </p>
      <router-link to="/vibematch" class="btn btn-primary">
        🎯 Start VibeMatch
      </router-link>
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
        '$': 'Budget-Friendly',
        '$-$$': 'Flexible Finds',
        '$$': 'Mid-Tier Picks',
        '$$-$$$': 'Lux on a Budget',
        '$$$': 'High-End Spots'
      };
      return map[label] || label;
    },
    saveScrollerRef(label, el) { if (el) this.scrollers[label] = el; },
    scrollRow(label, dir = 1) {
      const el = this.scrollers[label];
      if (!el) return;
      const card = el.querySelector('.card-wrapper');
      const gap = parseInt(getComputedStyle(el).columnGap || getComputedStyle(el).gap || 16, 10);
      const delta = card ? (card.clientWidth + gap) : 320;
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
    resolveImage(imageField) {
      if (!imageField) return this.placeholder;
      if (/^https?:\/\//i.test(imageField)) return imageField;
      const { data } = supabase.storage.from(this.bucketName).getPublicUrl(String(imageField).replace(/^\/+/, ''));
      return data?.publicUrl || this.placeholder;
    },
    onImgError(e) {
      if (e?.target && e.target.src !== this.placeholder) e.target.src = this.placeholder;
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
            price: it.price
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
.budget-trending-section {
  padding: var(--space-8) var(--space-4);
  background: var(--color-surface);
}

.section-title {
  font-family: var(--font-display);
  font-size: 2rem;
  color: var(--color-accent);
  margin-bottom: 2rem;
  text-align: center;
}

.budget-group {
  margin-bottom: 2.5rem;
}

.budget-label-row {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:.75rem;
  margin-bottom:.75rem;
}

.budget-label {
  display:flex;
  align-items:center;
  gap:.5rem;
  font-family: var(--font-display);
  font-size:1.25rem;
  color:var(--color-accent-dark); /* accent-2 as text fails AA */
}

.budget-icon {
  font-size:1.25rem;
}

.count-badge {
  margin-left:.5rem;
  font-size:.8rem;
  background:#fde7df;
  color:var(--color-accent);
  padding:.15rem .5rem;
  border-radius:999px;
}

.arrows {
  display:flex;
  gap:.5rem;
}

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
.arrow-btn:hover {
  background:#f6c9b5;
}

.card-row {
  display:flex;
  gap:1rem;
  overflow-x:auto;
  scroll-behavior:smooth;
  scroll-snap-type:x mandatory;
  padding-bottom:.5rem;
  -webkit-overflow-scrolling:touch;
}
.card-row::-webkit-scrollbar { height:8px; }
.card-row::-webkit-scrollbar-thumb { background:#e9d8cf; border-radius:8px; }

/* Fixed-width slides for the horizontal scroller (cards are VenueCard) */
.snap-card {
  min-width: 260px;
  scroll-snap-align: start;
}

/* ✨ CTA Section */
.trending-cta {
  margin-top: 3rem;
  text-align: center;
  background: linear-gradient(135deg, #fff5f0, #ffe8df);
  padding: 2.5rem 1rem;
  border-radius: 20px;
  box-shadow: 0 8px 20px rgba(0,0,0,0.05);
}
.cta-heading {
  font-family: var(--font-display);
  color: var(--color-accent);
  font-size: 1.75rem;
  margin-bottom: .75rem;
}
.cta-text {
  color: #555;
  font-size: 1rem;
  max-width: 600px;
  margin: 0 auto 1.5rem;
  line-height: 1.6;
}
/* 📱 Mobile tweaks */
@media (max-width: 768px) {
  .budget-trending-section {
    padding: 2.25rem 1rem;
  }

  .section-title {
    font-size: 1.7rem;
  }

  .budget-label-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.4rem;
  }

  .arrows {
    align-self: flex-end;
  }

  .card-row {
    gap: 0.75rem;
  }

  .snap-card {
    min-width: 220px;
  }
}

@media (max-width: 480px) {
  .budget-trending-section {
    padding: 2rem 0.75rem;
  }

  .card-wrapper {
    min-width: 200px;
  }

  .cta-heading {
    font-size: 1.5rem;
  }

  .cta-text {
    font-size: 0.95rem;
  }
}
</style>
