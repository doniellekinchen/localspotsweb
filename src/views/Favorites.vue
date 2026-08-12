<template>
  <section class="favorites-page">
    <header class="fav-header">
      <div class="header-left">
        <h1 class="title">
          <span class="title-icon">💖</span>
          Saved
        </h1>
        <p class="subtitle" v-if="user && !loading">
          {{ listings.length }} saved {{ listings.length === 1 ? 'place' : 'places' }}
        </p>
      </div>
      <div class="header-actions" v-if="user">
        <button
          v-if="shareEnabled"
          class="btn btn-primary"
          @click="saveAsImage"
          :disabled="!listings.length"
        >
          Save as image
        </button>
      </div>
    </header>

    <!-- Signed out -->
    <EmptyState
      v-if="!user"
      emoji="🔖"
      title="Sign in to save your spots"
      message="Create a free account to keep your favorite matches in one place."
      action-label="Sign in or create account"
      :action-to="{ name: 'Auth', query: { redirect: '/favorites' } }"
    />

    <!-- Loading -->
    <div v-else-if="loading" class="loading">
      <div class="spinner" role="status" aria-label="Loading"></div>
      <p>Gathering your saved places…</p>
    </div>

    <!-- Signed in -->
    <div v-else>
      <div v-if="listings.length" ref="captureArea" class="cards-wrap">
        <div class="result-grid">
          <VenueCard
            v-for="item in listings"
            :key="item.id"
            :venue="item"
            :to="{ name: 'ListingDetails', params: { id: item.id } }"
            show-save
            show-description
            :saved="true"
            @save="removeItem"
          />
        </div>
      </div>

      <EmptyState
        v-else
        emoji="💛"
        title="No saved spots yet"
        message="Tap the heart on any spot to keep it here."
        action-label="Browse spots"
        action-to="/explore"
      />
    </div>
  </section>
</template>

<script>
import { supabase } from '../supabase';
import { useAuth } from '../composables/useAuth';
import { useSavedMatches } from '../composables/useSavedMatches';
import VenueCard from '../components/VenueCard.vue';
import EmptyState from '../components/EmptyState.vue';

const BUCKET = 'locations_img';

export default {
  name: 'SavedMatches',
  components: { VenueCard, EmptyState },
  setup() {
    const { user } = useAuth();
    const { savedIds, remove } = useSavedMatches();
    return { user, savedIds, removeSaved: remove };
  },
  data() {
    return {
      listings: [],
      loading: true,
      // Screenshot/share feature flag (default off). See AUDIT.md §5.
      shareEnabled: import.meta.env.VITE_ENABLE_SHARE === 'true',
      placeholderImage: '/placeholder.svg',
    };
  },
  watch: {
    savedIds: {
      immediate: true,
      handler() {
        this.loadListings();
      },
    },
    user() {
      this.loadListings();
    },
  },
  methods: {
    storageToUrl(val) {
      if (!val) return '';
      const s = String(val).trim();
      if (/^https?:\/\//i.test(s)) return s;
      const clean = s.replace(/^\/+/, '');
      const { data } = supabase.storage
        .from(BUCKET)
        .getPublicUrl(clean.startsWith(`${BUCKET}/`) ? clean.slice(BUCKET.length + 1) : clean);
      return data?.publicUrl || '';
    },
    fixArray(field) {
      if (field == null) return [];
      if (Array.isArray(field)) return field.filter(Boolean);
      const s = String(field).trim();
      if (!s) return [];
      try {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) return parsed.filter(Boolean);
      } catch (_) { /* not JSON */ }
      if (s.includes(',')) return s.split(',').map((x) => x.trim()).filter(Boolean);
      return [s];
    },
    async loadListings() {
      if (!this.user) {
        this.listings = [];
        this.loading = false;
        return;
      }
      const ids = (this.savedIds || []).slice();
      if (!ids.length) {
        this.listings = [];
        this.loading = false;
        return;
      }
      this.loading = true;
      const { data, error } = await supabase
        .from('atl_locations4')
        .select('*')
        .in('id', ids);
      if (error) {
        console.error('Saved fetch failed:', error.message);
        this.loading = false;
        return;
      }
      const rows = (data || []).map((it) => {
        const urls = this.fixArray(it.image).map((v) => this.storageToUrl(v)).filter(Boolean);
        return {
          ...it,
          vibe: this.fixArray(it.vibe),
          // empty when no real photo → VenueCard shows the branded fallback
          photos: urls,
        };
      });
      // Preserve saved order (most-recent first as returned by the composable).
      const order = new Map(ids.map((id, i) => [String(id), i]));
      rows.sort((a, b) => (order.get(String(a.id)) ?? 0) - (order.get(String(b.id)) ?? 0));
      this.listings = rows;
      this.loading = false;
    },
    async removeItem(id) {
      // optimistic local removal; composable updates savedIds (source of truth)
      this.listings = this.listings.filter((x) => String(x.id) !== String(id));
      await this.removeSaved(id);
    },
    async saveAsImage() {
      if (!this.shareEnabled) return;
      const area = this.$refs.captureArea;
      if (!area) return;
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(area, {
        backgroundColor: null,
        scale: window.devicePixelRatio < 2 ? 2 : 1,
      });
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], 'wbitc-saved.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ files: [file], title: 'My WBITC Saved Spots' });
            return;
          } catch { /* fall through to download */ }
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'wbitc-saved.png';
        a.click();
        URL.revokeObjectURL(url);
      }, 'image/png');
    },
  },
};
</script>

<style scoped>
.favorites-page {
  background: var(--gradient-surface);
  min-height: 100vh;
  padding: var(--space-6) var(--space-5);
  color: var(--color-ink);
}

.fav-header {
  max-width: 1200px;
  margin: 0 auto var(--space-4);
  display: flex;
  gap: var(--space-4);
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
}
.title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: clamp(2rem, 5vw, 3rem);
  color: var(--color-accent);
  margin: 0;
  font-weight: 700;
  font-family: var(--font-display);
}
.title-icon { font-size: 1.1em; }
.subtitle {
  margin: var(--space-1) 0 0 0;
  color: var(--color-teal);
  font-size: var(--text-md);
  font-family: var(--font-body);
}

.header-actions { display: flex; gap: var(--space-2); align-items: center; }

.loading { display: grid; place-items: center; gap: var(--space-4); padding: var(--space-6) 0; }
.spinner {
  width: 42px;
  height: 42px;
  border: 4px solid var(--color-surface-2);
  border-top-color: var(--color-accent);
  border-radius: var(--radius-circle);
  animation: spin 1s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.cards-wrap { max-width: 1200px; margin: 0 auto; padding: var(--space-2); }
.result-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: var(--space-4);
}
</style>
