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
          class="btn"
          @click="saveAsImage"
          :disabled="!listings.length"
        >
          Save as image
        </button>
      </div>
    </header>

    <!-- Signed out -->
    <div v-if="!user" class="signed-out">
      <p class="so-emoji">🔖</p>
      <h2 class="so-title">Sign in to save your spots</h2>
      <p class="so-sub">Create a free account to keep your favorite matches in one place.</p>
      <router-link class="btn" :to="{ name: 'Auth', query: { redirect: '/favorites' } }">
        Sign in / Create account
      </router-link>
    </div>

    <!-- Loading -->
    <div v-else-if="loading" class="loading">
      <div class="spinner" role="status" aria-label="Loading"></div>
      <p>Gathering your saved places…</p>
    </div>

    <!-- Signed in -->
    <div v-else>
      <div v-if="listings.length" ref="captureArea" class="cards-wrap">
        <div class="result-grid">
          <div v-for="item in listings" :key="item.id" class="card-wrapper">
            <router-link
              class="card"
              :to="{ name: 'ListingDetails', params: { id: item.id } }"
            >
              <div class="media">
                <img :src="firstPhoto(item)" :alt="item.name || 'Place image'" loading="lazy" decoding="async" />
                <span class="badge price" v-if="item.price">{{ item.price }}</span>
              </div>
              <div class="content">
                <h3 class="name">{{ item.name }}</h3>
                <p class="meta">{{ vibesText(item) }}</p>
                <p class="description">{{ item.description || 'No description available.' }}</p>
              </div>
            </router-link>
            <button class="favorite-btn" @click.stop="removeItem(item.id)" title="Remove">✕</button>
          </div>
        </div>
      </div>

      <div v-else class="empty">
        <p>No saved spots yet.</p>
        <router-link class="btn" to="/explore">Browse spots</router-link>
      </div>
    </div>
  </section>
</template>

<script>
import { supabase } from '../supabase';
import { useAuth } from '../composables/useAuth';
import { useSavedMatches } from '../composables/useSavedMatches';

const BUCKET = 'locations_img';

export default {
  name: 'SavedMatches',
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
          photos: urls.length ? urls : [this.placeholderImage],
        };
      });
      // Preserve saved order (most-recent first as returned by the composable).
      const order = new Map(ids.map((id, i) => [String(id), i]));
      rows.sort((a, b) => (order.get(String(a.id)) ?? 0) - (order.get(String(b.id)) ?? 0));
      this.listings = rows;
      this.loading = false;
    },
    firstPhoto(item) {
      return item.photos?.[0] || this.placeholderImage;
    },
    vibesText(item) {
      const raw = item.vibe ?? item.vibes ?? '';
      const arr = Array.isArray(raw) ? raw : String(raw).split(/[|,]\s*/).filter(Boolean);
      return (arr.length ? arr : ['vibe unknown']).join(', ');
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
/* Tokens to match Home.vue */
.favorites-page {
  --bg1:#FFF9F6; --bg2:#FFEFE7; --text:#333; --muted:#666;
  --accent:#C8553D; --accent2:#F28F3B; --apricot:#FFD5C2;
  --border: rgba(200,85,61,0.14);
  background: linear-gradient(135deg, var(--bg1) 0%, var(--bg2) 100%);
  min-height: 100vh;
  padding: 2.2rem 1.5rem;
  color: var(--text);
}

.fav-header{
  max-width:1200px;margin:0 auto 1rem;display:flex;gap:1rem;
  align-items:flex-end;justify-content:space-between;flex-wrap:wrap;
}
.title{
  display:flex;align-items:center;gap:.5rem;
  font-size: clamp(2rem, 5vw, 3rem); color:var(--accent); margin:0; font-weight:700;
  font-family: "TAN Headline", sans-serif;
}
.title-icon{font-size:1.1em}
.subtitle{margin:.25rem 0 0 0;color:#588B8B;font-size:1.05rem; font-family: "Inter", sans-serif; font-weight: 300;}

.header-actions{display:flex;gap:.6rem;align-items:center}
.btn{
  display:inline-block;
  background: linear-gradient(135deg, var(--accent2), var(--accent));
  color:#fff;border:none;border-radius:999px;padding:.6rem 1rem;
  font-weight:700;cursor:pointer;box-shadow:0 8px 22px rgba(242,143,59,.35);
  transition: transform .15s ease, box-shadow .15s ease, opacity .2s;
  font-family: "Inter", sans-serif; text-decoration:none;
}
.btn:hover{ transform: translateY(-1px); box-shadow:0 12px 28px rgba(242,143,59,.45); }
.btn:disabled{opacity:.6;cursor:not-allowed}

.loading{display:grid;place-items:center;gap:1rem;padding:2rem 0;}
.spinner{
  width:42px;height:42px;border:4px solid #eee;border-top-color:var(--accent);
  border-radius:50%;animation:spin 1s linear infinite;
}
@keyframes spin{to{transform:rotate(360deg)}}

/* Signed-out panel */
.signed-out{ text-align:center; margin:3rem auto; max-width:460px; display:grid; gap:.6rem; justify-items:center; }
.so-emoji{ font-size:2.5rem; margin:0; }
.so-title{ font-family:"TAN Headline", sans-serif; color:var(--accent); margin:0; font-size:1.6rem; }
.so-sub{ color:var(--muted); margin:0 0 .5rem; }

.cards-wrap{max-width:1200px;margin:0 auto;padding: .5rem}
.result-grid{
  display:grid;
  grid-template-columns: repeat( auto-fill, minmax(260px, 1fr) );
  gap: 1rem;
}
.card-wrapper{ position:relative; }
.card{
  display:grid;grid-template-rows:auto 1fr;background:#fff;border-radius:16px;
  overflow:hidden;text-decoration:none;color:inherit;
  border:1px solid var(--border);
  box-shadow:0 6px 18px rgba(0,0,0,.08);
  transition:transform .2s ease, box-shadow .2s ease, border-color .2s ease;
}
.card:hover{ transform: translateY(-3px); box-shadow:0 12px 24px rgba(0,0,0,.12); border-color: rgba(200,85,61,.25); }
.media{ position:relative; aspect-ratio:16/9; background:#f5f5f5; }
.card img{ width:100%; height:100%; object-fit:cover; display:block; }
.badge{ position:absolute; padding:.34rem .6rem; border-radius:999px; font-size:.78rem; font-weight:800; background:#fff; color:var(--accent); border:1px solid var(--border); box-shadow:0 2px 8px rgba(0,0,0,.08);}
.badge.price{ bottom:10px; right:10px; }
.content{ padding:.85rem .95rem 1rem; }
.name{ font-size:1.12rem; margin:0 0 .25rem; font-weight:700; color:var(--text); line-height:1.25; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-family: "TAN Headline", sans-serif;}
.meta{ font-size:.92rem; color:#666; margin:0 0 .45rem; min-height:1.2em; font-family: "Inter", sans-serif;}
.description{ font-size:.92rem;color:#4f4f4f;margin:0; font-family: "Inter", sans-serif; }
.favorite-btn{
  position:absolute; top:.6rem; right:.6rem; width:36px;height:36px;border-radius:999px;
  background:#fff;border:1px solid var(--border); cursor:pointer; display:grid;place-items:center;
  box-shadow:0 2px 8px rgba(0,0,0,.1); font-weight:800; color:#c33;
}
.empty{ text-align:center; margin:3rem 0; display:grid; gap:1rem; }
</style>
