<template>
  <div class="category-page">
    <h1 class="page-title">{{ title }}</h1>

    <div v-if="Object.keys(groupedListings).length">
      <section
        v-for="(group, type) in groupedListings"
        :key="type"
        class="group-section"
      >
        <h2 class="group-title">
          {{ formatPlaceType(type) }}
        </h2>

        <div class="listing-grid">
          <ListingCard
            v-for="listing in group"
            :key="listing.id"
            :listing="listing"
          />
        </div>
      </section>
    </div>

    <div v-else class="no-results">
      <p>No listings found for this category.</p>
    </div>
  </div>
</template>

<script>
import ListingCard from '../views/ListingCard.vue';
import { supabase } from '../supabase';

export default {
  name: 'CategoryPage',
  components: {
    ListingCard
  },
  data() {
    return {
      listings: [],
      title: ''
    };
  },
  computed: {
    groupedListings() {
      const groups = {};
      this.listings.forEach(item => {
        const rawType = Array.isArray(item.placeType)
          ? (item.placeType[0] || 'Other')
          : (item.placeType || 'Other');

        const type = rawType || 'Other';
        if (!groups[type]) groups[type] = [];
        groups[type].push(item);
      });
      return groups;
    }
  },
  async created() {
    const rawCategory = this.$route.params.name || '';
    this.title = this.prettyLabel(rawCategory);

    const needle = rawCategory.trim().toLowerCase();

    // Be forgiving about how "vibe" is stored (string, array, JSON, CSV)
    const { data, error } = await supabase
      .from('atl_locations4')
      .select('id,name,price,vibe,"placeType",city,image,description')
      .order('name', { ascending: true });

    if (error) {
      console.error('Failed to fetch listings:', error.message);
      return;
    }

    const normalized = (data || []).map(item => {
      return {
        ...item,
        vibe: this.fixArray(item.vibe),
        placeType: this.fixArray(item.placeType)
      };
    });

    // Filter by vibe, case-insensitive match
    const filtered = needle
      ? normalized.filter(item =>
          item.vibe.some(v => String(v).trim().toLowerCase() === needle)
        )
      : normalized;

    this.listings = filtered;
  },
  methods: {
    prettyLabel(slug) {
      if (!slug) return 'Results';
      // turn "hidden-gem" or "hidden gem" into "Hidden Gem"
      return slug
        .toString()
        .replace(/[-_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/\b\w/g, c => c.toUpperCase());
    },
    fixArray(field) {
      if (field == null) return [];
      if (Array.isArray(field)) return field.filter(x => x != null && String(x).trim() !== '');

      const trimmed = String(field).trim();
      if (!trimmed) return [];

      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed.filter(Boolean);
      } catch (_) {
        // not JSON, fall through
      }

      if (trimmed.includes(',')) {
        return trimmed
          .split(',')
          .map(x => x.trim())
          .filter(Boolean);
      }

      return [trimmed];
    },
    formatPlaceType(type) {
      const icons = {
        restaurant: '🍽',
        bar: '🍹',
        cafe: '☕',
        'art gallery': '🖼️',
        spa: '💆‍♀️',
        museum: '🏛️',
        park: '🏞️'
      };
      const t = String(type || 'Other');
      return `${icons[t.toLowerCase()] || '📍'} ${t}`;
    }
  }
};
</script>

<style scoped>


.category-page {
  --bg1: #FFF9F6;
  --bg2: #FFEFE7;
  --accent: #C8553D;
  --border: rgba(200, 85, 61, 0.14);

  min-height: 100vh;
  padding: 2.5rem 1.5rem 3rem;
  background: linear-gradient(135deg, var(--bg1) 0%, var(--bg2) 100%);
  color: #333;
  font-family: 'Inter', system-ui, sans-serif;
}

/* Page title */
.page-title {
  font-family: 'TAN Headline', serif;
  font-size: clamp(2rem, 5vw, 2.8rem);
  color: var(--accent);
  text-align: center;
  margin: 0 0 2.3rem;
  font-weight: 700;
}

/* Group sections */
.group-section {
  max-width: 1200px;
  margin: 0 auto 3rem;
}

.group-title {
  font-family: 'TAN Headline', serif;
  font-size: 1.5rem;
  font-weight: 700;
  margin: 0 0 1rem;
  color: var(--accent);
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

/* Listing grid */
.listing-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.2rem;
}

/* No results */
.no-results {
  font-style: italic;
  margin-top: 2.5rem;
  color: #666;
  text-align: center;
  font-size: 0.98rem;
}

/* Responsive tweaks */
@media (max-width: 768px) {
  .category-page {
    padding: 2rem 1rem 2.5rem;
  }
  .group-section {
    margin-bottom: 2.5rem;
  }
  .listing-grid {
    grid-template-columns: 1fr;
    gap: 1rem;
  }
}

@media (max-width: 480px) {
  .category-page {
    padding: 1.75rem 0.85rem 2.25rem;
  }
}
</style>
