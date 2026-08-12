<template>
  <div class="listing-details">
    <!-- HERO -->
    <div class="hero" :style="{ backgroundImage: `url(${listing.photos?.[0] || placeholderImage})` }">
      <!-- Save to your account -->
      <button
        class="floating-fav"
        :class="{ saved: isSaved($route.params.id) }"
        :disabled="!listingLoaded"
        @click="onSave"
        :title="isSaved($route.params.id) ? 'Remove from saved' : 'Save this place'"
        :aria-pressed="isSaved($route.params.id) ? 'true' : 'false'"
      >
        {{ isSaved($route.params.id) ? '♥ Saved' : '♡ Save' }}
      </button>

      <!-- Floating Save/Share (replaces favorite) -->
      <div v-if="shareEnabled" class="floating-actions">
        <button
          ref="heroSaveBtn"
          class="floating-share"
          :disabled="!listingLoaded || busy"
          @click="saveShareImage"
          :aria-busy="busy ? 'true' : 'false'"
          title="Save / Share this place"
        >
          📲 Save / Share
        </button>

        <button
          ref="moreBtn"
          class="floating-more"
          :disabled="!listingLoaded"
          @click="toggleMenu"
          aria-haspopup="menu"
          :aria-expanded="menuOpen ? 'true' : 'false'"
          title="More options"
        >
          More
        </button>
      </div>

      <teleport to="body">
        <div
          v-if="menuOpen"
          class="share-menu-fly"
          :style="menuStyle"
          role="menu"
          @keydown.esc.prevent.stop="closeMenu"
        >
          <button role="menuitem" @click="downloadTxt(); closeMenu()" class="menu-item">⬇️ Download .txt</button>
          <button role="menuitem" @click="downloadCsv(); closeMenu()" class="menu-item">⬇️ Download .csv</button>
          <button role="menuitem" @click="copyToClipboard(); closeMenu()" class="menu-item">📋 Copy to clipboard</button>
        </div>
      </teleport>

      <div class="hero-overlay">
        <h1>{{ listing.name }}</h1>
        <p class="hero-price">{{ listing.price || '$$' }}</p>
        <div class="hero-tags">
          <div v-if="listing.address" class="address">
            📍 {{ listing.address }}
          </div>
        </div>
      </div>
    </div>

    <!-- GALLERY -->
    <div v-if="listing.photos && listing.photos.length > 1" class="photo-carousel">
      <swiper
        :slides-per-view="1"
        :space-between="10"
        :pagination="{ clickable: true }"
        :navigation="true"
        class="mySwiper"
      >
        <swiper-slide v-for="(photo, index) in listing.photos" :key="index">
          <img :src="photo" alt="Listing Photo" />
        </swiper-slide>
      </swiper>
    </div>

    <!-- DETAILS + SIDEBAR GRID -->
    <div class="content-grid">
      <!-- LEFT: details -->
      <main class="details-stack">
        <section class="card details-card fade-in">
          <div class="details-grid">
            <div class="info-block">
              <h3 class="block-title">💡 Vibes It Gives</h3>
              <div class="tags">
                <span v-for="tag in (listing.vibe || [])" :key="'v2-'+tag" class="tag">{{ tag }}</span>
              </div>
            </div>

            <div class="info-block">
              <h3 class="block-title">🎯 Perfect For</h3>
              <div class="tags">
                <span v-for="type in (listing.dateType || [])" :key="'t-'+type" class="tag">{{ type }}</span>
              </div>
            </div>

            <div class="info-block span-2">
              <h3 class="block-title">📌 Things to Know</h3>
              <div class="info-grid">
                <!-- Hours -->
                <div v-if="listing.hours" class="info-item">
                  <span class="info-icon">🕐</span>
                  <div class="info-content">
                    <span class="info-label">Hours</span>
                    <div class="hours-display">
                      <div v-for="(hours, day) in formattedHours" :key="day" class="hours-row">
                        <span class="day-name">{{ day }}</span>
                        <span class="day-hours">{{ hours }}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Website -->
                <div v-if="listing.website" class="info-item">
                  <span class="info-icon">🌐</span>
                  <div class="info-content">
                    <span class="info-label">Website</span>
                    <a :href="listing.website" target="_blank" rel="noopener" class="info-link">
                      Visit Site →
                    </a>
                  </div>
                </div>

                <!-- Instagram -->
                <div v-if="listing.instagram" class="info-item">
                  <span class="info-icon">📷</span>
                  <div class="info-content">
                    <span class="info-label">Instagram</span>
                    <a :href="`https://instagram.com/${listing.instagram.replace('@', '')}`" target="_blank" rel="noopener" class="info-link">
                      @{{ listing.instagram.replace('@', '') }}
                    </a>
                  </div>
                </div>

                <!-- TikTok -->
                <div v-if="listing.tiktok" class="info-item">
                  <span class="info-icon">🎵</span>
                  <div class="info-content">
                    <span class="info-label">TikTok</span>
                    <a :href="`https://tiktok.com/@${listing.tiktok.replace('@', '')}`" target="_blank" rel="noopener" class="info-link">
                      @{{ listing.tiktok.replace('@', '') }}
                    </a>
                  </div>
                </div>

                <!-- Tags -->
                <div v-if="listing.tags && listing.tags.length" class="info-item span-full">
                  <span class="info-icon">💡</span>
                  <div class="info-content">
                    <span class="info-label">Good to Know</span>
                    <div class="tags-mini">
                      <span v-for="(tag, i) in listing.tags" :key="'tag-'+i" class="tag-mini">
                        {{ tag }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div> <!-- /span-2 -->
          </div>
        </section>

        <!-- Description -->
        <section class="card description-card fade-in">
          <p class="description" v-if="listing.description">
            {{ listing.description }}
          </p>
          <p class="description muted" v-else>
            No description available.
          </p>
        </section>
      </main>

      <!-- RIGHT: sidebar -->
      <aside class="sidebar">
        <section class="card sidebar-card fade-in">
          <h3 class="block-title sidebar-title">📍 Location</h3>

          <div class="sidebar-map">
            <div id="detail-map" class="detail-map" v-show="mapReady"></div>

            <div v-show="!mapReady" class="sidebar-placeholder">
              <p class="muted">Map coming soon.</p>
              <p v-if="listing.address" class="addr-chip">📍 {{ listing.address }}</p>
              <a
                v-if="listing.address"
                class="open-maps"
                :href="`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(listing.address)}`"
                target="_blank" rel="noopener"
              >
                Open in Google Maps →
              </a>
            </div>
          </div>

          <!-- (Removed "View Favorites") -->
        </section>
      </aside>
    </div>

    <!-- Hidden share card to render PNG (single listing) -->
    <div v-if="shareEnabled" ref="shareCard" class="share-card" aria-hidden="true">
      <div
        class="sc-hero"
        :style="{ backgroundImage: `url(${listing.photos?.[0] || placeholderImage})` }"
      ></div>

      <div class="sc-body">
        <div class="sc-title">{{ listing.name }}</div>
        <div class="sc-sub">
          <span v-if="listing.price">{{ listing.price }}</span>
          <span v-if="listing.placeType"> • {{ listing.placeType }}</span>
        </div>

        <div v-if="listing.address" class="sc-row">📍 {{ listing.address }}</div>

        <div v-if="(listing.vibe && listing.vibe.length)" class="sc-row">
          <strong>Vibes:</strong> {{ (listing.vibe || []).join(', ') }}
        </div>

        <div v-if="(listing.dateType && listing.dateType.length)" class="sc-row">
          <strong>Perfect for:</strong> {{ (listing.dateType || []).join(', ') }}
        </div>
      </div>

      <div class="sc-footer">
        <span>Saved via WBITC</span>
        <span class="sc-url">{{ windowOrigin }}/listing/{{ $route.params.id }}</span>
      </div>
    </div>
  </div>
</template>

<script>
import { supabase } from '../supabase';
import mapboxgl from 'mapbox-gl';
import { Swiper, SwiperSlide } from 'swiper/vue';
import 'swiper/swiper-bundle.css';
import { getCoordinates } from '../utils/mapbox';
import { useSavedMatches } from '../composables/useSavedMatches';

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN;

const BUCKET = 'locations_img';

export default {
  name: 'ListingDetails',
  components: { Swiper, SwiperSlide },

  setup() {
    const { isSaved, toggle } = useSavedMatches();
    return { isSaved, toggleSaved: toggle };
  },

  data() {
    return {
      listing: {},
      listingLoaded: false,
      placeholderImage: '/placeholder.svg',

      // Map state
      mapReady: false,
      _map: null,
      _marker: null,

      // Save/share
      busy: false,
      // Screenshot/share feature flag (default off). See AUDIT.md §5.
      shareEnabled: import.meta.env.VITE_ENABLE_SHARE === 'true',
      windowOrigin: typeof window !== 'undefined' ? window.location.origin : '',

      // Teleported menu
      menuOpen: false,
      menuStyle: { top: '0px', left: '0px', minWidth: '190px' },
    };
  },

  async created() {
  const id = this.$route.params.id;
  const { data, error } = await supabase
    .from('atl_locations4')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Supabase fetch failed:', error.message);
    this.listing = {};
    return;
  }

  const fixArray = (field) => {
    if (field == null) return [];
    if (Array.isArray(field)) return field.filter(Boolean);

    const s = String(field).trim();
    if (!s) return [];

    // Try JSON first
    try {
      const parsed = JSON.parse(s);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    } catch (_) {
      // not JSON, fall through
    }

    // CSV-style "a,b,c"
    if (s.includes(',')) {
      return s.split(',').map(x => x.trim()).filter(Boolean);
    }

    return [s];
  };

  const storageToUrl = (val) => {
    if (!val) return '';
    const s = String(val).trim();

    // Already a full URL
    if (/^https?:\/\//i.test(s)) return s;

    // Supabase storage path -> public URL
    const clean = s.replace(/^\/+/, '');
    const { data } = supabase
      .storage
      .from(BUCKET)
      .getPublicUrl(
        clean.startsWith(`${BUCKET}/`)
          ? clean.slice(BUCKET.length + 1)
          : clean
      );

    return data?.publicUrl || '';
  };

  // Normalize array-ish fields
  data.vibe     = fixArray(data.vibe);
  data.dateType = fixArray(data.dateType);
  data.tags     = fixArray(data.tags);

  // NEW: handle multiple images from Supabase, with placeholder fallback
  const rawPhotos = fixArray(data.image);         // could be [], ['path'], ['path1','path2'], etc.
  const urls = rawPhotos
    .map(storageToUrl)
    .filter(Boolean);

  data.photos = urls.length ? urls : [this.placeholderImage];

  this.listing = data;
  this.listingLoaded = true;

  this.$nextTick(() => this.initMap());
},


 mounted() {
  document.addEventListener('click', this.onDocClick);
  window.addEventListener('resize', this.repositionMenu);
  window.addEventListener('scroll', this.repositionMenu, true);
},
beforeUnmount() {
  document.removeEventListener('click', this.onDocClick);
  window.removeEventListener('resize', this.repositionMenu);
  window.removeEventListener('scroll', this.repositionMenu, true);
},

  computed: {
    formattedHours() {
      if (!this.listing.hours) return {};
      try {
        const src = typeof this.listing.hours === 'string'
          ? JSON.parse(this.listing.hours)
          : this.listing.hours;
        const order = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
        const out = {};
        order.forEach(d => {
          if (src[d]) out[d.slice(0,3)] = String(src[d]).replace(/–/g,'-');
        });
        return out;
      } catch {
        return { Hours: this.listing.hours };
      }
    }
  },

  methods: {
  /* ======= Save to account ======= */
  async onSave() {
    const id = this.$route.params.id;
    const res = await this.toggleSaved(id);
    if (res && res.needsAuth) {
      this.$router.push({ name: 'Auth', query: { redirect: this.$route.fullPath } });
    }
  },

  /* ======= Teleported menu ======= */
  toggleMenu() {
    if (!this.shareEnabled) return;
    if (!this.listingLoaded) return;
    this.menuOpen = !this.menuOpen;
    if (this.menuOpen) this.repositionMenu();
  },
  closeMenu() {
    this.menuOpen = false;
  },
  onDocClick(e) {
    if (!this.menuOpen) return;

    const fly = document.querySelector('.share-menu-fly');
    const anchor = this.$refs.moreBtn || this.$refs.heroSaveBtn;

    const clickedInsideMenu = fly && fly.contains(e.target);
    const clickedAnchor = anchor && anchor.contains(e.target);

    if (!clickedInsideMenu && !clickedAnchor) {
      this.closeMenu();
    }
  },
  repositionMenu() {
    if (!this.menuOpen) return;

    const btn = this.$refs.moreBtn || this.$refs.heroSaveBtn;
    if (!btn) return;

    const r = btn.getBoundingClientRect();
    this.menuStyle = {
      top: `${Math.round(r.bottom + 8)}px`,
      left: `${Math.round(r.left)}px`,
      minWidth: `${Math.max(190, Math.round(r.width))}px`
    };

    this.$nextTick(() => {
      const fly = document.querySelector('.share-menu-fly');
      if (!fly) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const pad = 8;

      const menuW = fly.offsetWidth;
      const menuH = fly.offsetHeight;

      let left = r.left;
      let top = r.bottom + pad;

      if (left + menuW + pad > vw) {
        left = Math.max(pad, vw - menuW - pad);
      } else {
        left = Math.max(pad, left);
      }

      if (top + menuH + pad > vh) {
        top = Math.max(pad, vh - menuH - pad);
      }

      this.menuStyle = {
        top: `${Math.round(top)}px`,
        left: `${Math.round(left)}px`,
        minWidth: `${Math.max(190, Math.round(r.width))}px`
      };
    });
  },

    /* ======= Save/Share single listing as PNG ======= */
    async saveShareImage() {
      if (!this.shareEnabled) return;
      if (!this.listingLoaded) return;
      this.busy = true;
      try {
        const el = this.$refs.shareCard;
        const html2canvas = (await import('html2canvas')).default;

        const canvas = await html2canvas(el, {
          backgroundColor: '#FFF9F6',
          scale: 2,
          useCORS: true
        });

        const blob = await new Promise((res) => canvas.toBlob(res, 'image/png', 1));
        const fileName = `wbitc-${this.slug(this.listing.name)}-${this.timestamp()}.png`;
        if (!blob) throw new Error('PNG render failed');

        const file = new File([blob], fileName, { type: 'image/png' });

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `WBITC – ${this.listing.name}`,
            text: this.listing.address || ''
          });
        } else {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url; a.download = fileName;
          document.body.appendChild(a); a.click(); a.remove();
          URL.revokeObjectURL(url);
          this.toast(`Downloading ${fileName}…`);
        }
      } catch (e) {
        console.error(e);
        this.toast('Could not save image. Try the Download .txt/.csv options.');
      } finally {
        this.busy = false;
      }
    },

    /* ======= Fallbacks: txt/csv/copy ======= */
    downloadTxt() {
      const t = [
        `We Be In The City – ${this.listing.name}`,
        this.listing.price ? `Price: ${this.listing.price}` : '',
        this.listing.placeType ? `Type: ${this.listing.placeType}` : '',
        this.listing.address ? `Address: ${this.listing.address}` : '',
        (this.listing.vibe && this.listing.vibe.length) ? `Vibes: ${(this.listing.vibe || []).join(', ')}` : '',
        (this.listing.dateType && this.listing.dateType.length) ? `Perfect for: ${(this.listing.dateType || []).join(', ')}` : '',
        `${this.windowOrigin}/listing/${this.$route.params.id}`
      ].filter(Boolean).join('\n');
      this.downloadBlob(t, `wbitc-${this.slug(this.listing.name)}-${this.timestamp()}.txt`, 'text/plain;charset=utf-8');
    },
    downloadCsv() {
      const toCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const header = ['name','price','vibes','placeType','address','website','instagram','tiktok','details_url'];
      const row = [
        this.listing.name || '',
        this.listing.price || '',
        (this.listing.vibe || []).join(', '),
        this.listing.placeType || '',
        this.listing.address || '',
        this.listing.website || '',
        this.listing.instagram || '',
        this.listing.tiktok || '',
        `${this.windowOrigin}/listing/${this.$route.params.id}`
      ].map(toCsv).join(',');
      const csv = [header.join(','), row].join('\n');
      this.downloadBlob(csv, `wbitc-${this.slug(this.listing.name)}-${this.timestamp()}.csv`, 'text/csv;charset=utf-8');
    },
    async copyToClipboard() {
      const t = [
        `${this.listing.name}`,
        this.listing.price ? `Price: ${this.listing.price}` : '',
        this.listing.placeType ? `Type: ${this.listing.placeType}` : '',
        this.listing.address ? `Address: ${this.listing.address}` : '',
        (this.listing.vibe && this.listing.vibe.length) ? `Vibes: ${(this.listing.vibe || []).join(', ')}` : '',
        (this.listing.dateType && this.listing.dateType.length) ? `Perfect for: ${(this.listing.dateType || []).join(', ')}` : '',
        `${this.windowOrigin}/listing/${this.$route.params.id}`
      ].filter(Boolean).join('\n');
      try {
        await navigator.clipboard.writeText(t);
        this.toast('Copied listing to clipboard ✅');
      } catch {
        this.toast('Copy failed. Try Download instead.');
      }
    },

    downloadBlob(content, filename, type) {
      const blob = new Blob([content], { type });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
      this.toast(`Downloading ${filename}…`);
    },
    toast(msg) {
      const el = document.createElement('div');
      el.className = 'toast';
      el.textContent = msg;
      document.body.appendChild(el);
      requestAnimationFrame(() => el.classList.add('show'));
      setTimeout(() => {
        el.classList.remove('show');
        setTimeout(() => el.remove(), 300);
      }, 2200);
    },
    timestamp() {
      const d = new Date();
      const pad = (n) => String(n).padStart(2,'0');
      return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}`;
    },
    slug(s='') {
      return String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
    },

    /* ======= Map ======= */
    async initMap() {
      const container = document.getElementById('detail-map');
      if (!container) return;

      this.mapReady = false;
      if (this._marker) { this._marker.remove(); this._marker = null; }
      if (this._map) { this._map.remove(); this._map = null; }

      let lat = Number(this.listing.latitude);
      let lng = Number(this.listing.longitude);

      if ((!Number.isFinite(lat) || !Number.isFinite(lng)) && this.listing.address) {
        try {
          const geo = await getCoordinates(this.listing.address);
          lat = geo.lat; lng = geo.lon;
          this.listing.latitude = lat;
          this.listing.longitude = lng;
        } catch (e) {
          console.warn('Geocoding failed:', e);
        }
      }

      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        this.mapReady = false;
        return;
      }

      this._map = new mapboxgl.Map({
        container: 'detail-map',
        style: 'mapbox://styles/mapbox/streets-v12',
        center: [lng, lat],
        zoom: 14,
        cooperativeGestures: true,
      });
      this._map.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), 'top-right');
      this._marker = new mapboxgl.Marker()
        .setLngLat([lng, lat])
        .setPopup(new mapboxgl.Popup({ offset: 12 }).setText(this.listing.name || 'Location'))
        .addTo(this._map);

      this._map.once('load', () => { setTimeout(() => this._map && this._map.resize(), 50); });
      this.mapReady = true;
    },
  },
};
</script>

<style scoped>
/* ==== Base ==== */
.listing-details {
  min-height: 100svh;
  padding-bottom: env(safe-area-inset-bottom);
  background: linear-gradient(135deg, var(--bg1) 0%, var(--bg2) 100%);
  color: var(--text);
  font-family: "TAN Headline", sans-serif;
}

/* ==== HERO ==== */
.hero {
  position: relative;
  height: clamp(280px, 38vw, 420px);
  margin: 1rem auto 1rem;
  max-width: 1200px;
  border-radius: 20px;
  background-size: cover;
  background-position: center;
  background-image: url("/placeholder.svg");
  overflow: hidden;
  box-shadow: 0 16px 40px rgba(0,0,0,0.18);
}
.hero::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,.25) 0%, rgba(0,0,0,.55) 70%); }
.hero-overlay { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: flex-end; padding: 1.25rem 1.5rem; color: var(--color-white); z-index: 1; }
.hero-overlay h1 { margin: 0; font-size: clamp(2.2rem, 5.5vw, 3.4rem); font-weight: 700; line-height: 1.1; text-shadow: 0 3px 20px rgba(0,0,0,.35); }
.hero-price { margin-top: .25rem; font-size: 1.1rem; font-weight: 600; color: var(--apricot); }
.hero-tags { display: flex; flex-wrap: wrap; gap: .45rem; margin-top: .5rem; }
.hero-tags .address { font-family: "Inter", sans-serif; font-weight: 400; background: rgba(255,255,255,.2); border: 1px solid rgba(255,255,255,.25); padding: .3rem .6rem; border-radius: 999px; font-size: .9rem; backdrop-filter: blur(6px); color: var(--color-white); }

/* Save-to-account button (top-left, always available) */
.floating-fav{
  position:absolute; top:1rem; left:1rem; z-index:3;
  display:inline-flex; align-items:center; gap:.35rem;
  background:var(--color-white); color:var(--accent);
  border:1px solid var(--border); border-radius:999px;
  padding:.55rem .9rem; font-weight:800; font-size:.95rem; cursor:pointer;
  box-shadow:0 10px 24px rgba(0,0,0,.25);
  transition:transform .15s ease, background .15s ease, box-shadow .15s ease;
}
.floating-fav:hover{ transform:translateY(-1px); background:var(--apricot); }
.floating-fav.saved{ background:var(--accent); color:var(--color-white); border-color:var(--accent); }
.floating-fav[disabled]{ opacity:.6; cursor:not-allowed; }

/* Buttons wrapper so they never overlap */
.floating-actions{
  position:absolute;
  top:1rem;
  right:1rem;
  display:flex;
  gap:.6rem;
  align-items:center;
  flex-wrap: wrap;          
  justify-content: flex-end;
  z-index:2;
}

/* Floating actions (Save + More) */
.floating-share,
.floating-more {
  position: static;           /* in the flex row */
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  white-space: nowrap;
  background: var(--color-white);
  border: 1px solid var(--border);
  border-radius: 999px;
  padding: .55rem .9rem;
  font-size: .95rem;
  cursor: pointer;
  box-shadow: 0 10px 24px rgba(0,0,0,.25);
  transition: transform .15s ease, background .15s ease, box-shadow .15s ease, border-color .15s ease;
  font-weight: 800;
  color: var(--accent);
}
.floating-share:hover,
.floating-more:hover {
  background: var(--apricot);
  border-color: rgba(200,85,61,.25);
  transform: translateY(-1px);
  box-shadow: 0 12px 22px rgba(200,85,61,.18);
}
.floating-share[disabled],
.floating-more[disabled] { opacity: .6; cursor: not-allowed; }

/* Teleported flyout (unclippable) */
.share-menu-fly {
  position: fixed;
  background: var(--color-white);
  border: 1px solid var(--border);
  border-radius: 12px;
  box-shadow: 0 12px 22px rgba(0,0,0,.12);
  padding: .4rem;
  z-index: 99999;
  min-width: 190px;
    max-width: min(92vw, 360px);
  max-height: min(70vh, 480px);
  overflow: auto;
}

.menu-item {
  display: block;
  width: 100%;
  text-align: left;
  padding: .55rem .65rem;
  border-radius: 10px;
  border: none;
  background: transparent;
  cursor: pointer;
  font-weight: 600;
}
.menu-item:hover { background: var(--apricot); }

/* ==== GRID LAYOUT ==== */
.content-grid { max-width: 1200px; margin: 0 auto 1.25rem; padding: 0 1.25rem;
  display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 1.25rem; }
@media (max-width: 1024px) { .content-grid { grid-template-columns: 1fr; } .sidebar { order: 2; } }

.details-stack { display: grid; gap: 1rem; }
.card { background: var(--color-white); border-radius: 20px; border: 1px solid var(--border); box-shadow: 0 8px 25px rgba(0,0,0,.06); padding: 1rem 1.25rem; }
.details-card { padding: 1rem 1.1rem; box-shadow: 0 8px 25px rgba(0,0,0,.06), inset 0 1px 0 rgba(255,255,255,.55); }
.details-grid { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); column-gap: 1.1rem; row-gap: .75rem; align-items: start; }
@media (max-width: 760px) { .details-grid { grid-template-columns: 1fr; } }
.info-block { display: grid; gap: .35rem; }
.block-title { color: var(--accent); margin: 0; font-size: 1.12rem; }
.span-2 { grid-column: 1 / -1; padding-top: .85rem; margin-top: .15rem; border-top: 2px solid #FFF5F0; }
.info-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 0.75rem; margin-top: 0.5rem; }
.info-item { display: flex; align-items: flex-start; gap: 0.5rem; padding: 0.5rem 0; }
.info-item.span-full { grid-column: 1 / -1; }
.info-icon { font-size: 1rem; flex-shrink: 0; margin-top: 0.1rem; }
.info-content { display: flex; flex-direction: column; gap: 0.2rem; min-width: 0; }
.info-label { font-family: "Inter", sans-serif; font-size: 0.8rem; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: 0.5px; }
.info-link { font-family: "Inter", sans-serif; font-size: 0.9rem; font-weight: 500; color: var(--accent); text-decoration: none; transition: color 0.2s ease; }
.info-link:hover { color: var(--accent-2); text-decoration: underline; }
.tags-mini { display: flex; flex-wrap: wrap; gap: 0.3rem; }
.tag-mini { background: var(--apricot); color: var(--accent); padding: 0.2rem 0.4rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; border: 1px solid rgba(200,85,61,.18); white-space: nowrap; }

/* Hours */
.hours-display { display: grid; gap: 0.25rem; font-family: "Inter", sans-serif; font-size: 0.85rem; }
.hours-row { display: grid; grid-template-columns: auto 1fr; gap: 0.75rem; align-items: center; }
.day-name { font-weight: 600; color: var(--muted); min-width: 35px; text-transform: uppercase; font-size: 0.75rem; letter-spacing: 0.5px; }
.day-hours { font-weight: 400; color: var(--text); font-size: 0.85rem; }

/* Tags */
.tags { display: flex; flex-wrap: wrap; gap: .45rem; font-family: "Inter", sans-serif; }
.tag { background: var(--apricot); color: var(--accent); padding: .32rem .62rem; border-radius: 999px; font-size: .86rem; font-weight: 700; border: 1px solid rgba(200,85,61,.18); white-space: nowrap; }

/* Description */
.description-card { padding: 0.75rem 1rem; }
.description { font-family: "Inter", sans-serif; font-weight: 400; margin: 0; font-size: 0.975rem; line-height: 1.5; color: #3f3f3f; }
.muted { color: var(--muted); font-style: italic; }

/* Sidebar */
.sidebar { position: relative; display: grid; gap: 1rem; }
.sidebar-card { padding: 0.9rem 1rem; }
.sidebar-title { margin: 0 0 .4rem 0; }
.sidebar-map { border-radius: 12px; overflow: hidden; }
.detail-map { width: 100%; height: 320px; border-radius: 12px; box-shadow: 0 8px 20px rgba(0,0,0,.06); border: 1px solid var(--border);
  background: linear-gradient(180deg, rgba(255,255,255,.6), rgba(255,255,255,0)) padding-box,
              radial-gradient(120% 120% at -10% -10%, rgba(200,85,61,.12), transparent 40%) border-box; }
.sidebar-placeholder { display: grid; gap: .5rem; }
.addr-chip { font-family: "Inter", sans-serif; font-weight: 400; background: #fff7f2; border: 1px solid var(--border); padding: .4rem .6rem; border-radius: 999px; font-size: .9rem; color: var(--accent); width: fit-content; }
.open-maps { display: inline-block; font-weight: 700; color: var(--accent); text-decoration: none; border: 1px solid var(--border); padding: .45rem .65rem; border-radius: 10px; transition: transform .15s ease, box-shadow .15s ease, background .15s ease; }
.open-maps:hover { background: var(--apricot); transform: translateY(-1px); box-shadow: 0 6px 14px rgba(200,85,61,.18); }

/* Gallery */
.photo-carousel { margin: 1.5rem auto; max-width: 1200px; padding: 0 1.25rem; border-radius: 16px; overflow: hidden; box-shadow: 0 8px 20px rgba(0,0,0,0.05); }
.mySwiper { width: 100%; height: 280px; }
.mySwiper img { width: 100%; height: 100%; object-fit: cover; }

/* Hidden share card (single listing) */
.share-card {
  position: absolute; left: -99999px; top: -99999px;
  width: 1080px; border: 1px solid var(--border); border-radius: 24px;
  background: var(--bg1); color: var(--text); font-family: 'Inter', system-ui, sans-serif;
  box-sizing: border-box; overflow: hidden;
}
.sc-hero {
  height: 520px;
  background-size: cover; background-position: center;
  background-image: url("/placeholder.svg");
}
.sc-body { padding: 28px 36px; }
.sc-title { font-family: 'TAN Headline', serif; font-size: 44px; color: var(--accent); line-height: 1.1; }
.sc-sub { margin-top: 6px; color: var(--cyan); font-weight: 700; }
.sc-row { margin-top: 8px; font-size: 16px; color: #4f4f4f; }
.sc-footer { display: flex; justify-content: space-between; align-items: center; padding: 14px 36px 22px; border-top: 1px dashed var(--border); font-size: 14px; color: var(--muted-2); }
.sc-url { font-variant-numeric: tabular-nums; }

/* Toast */
.toast { position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%) translateY(12px); background: #111; color: var(--color-white); padding: .6rem .9rem; font-size: .9rem; border-radius: 10px; opacity: 0; transition: transform .2s ease, opacity .2s ease; z-index: 99999; }
.toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

/* Responsive tweaks */
@media (max-width: 640px) {
  .hero { height: clamp(220px, 48vw, 320px); }
  .mySwiper { height: 220px; }
  .card { padding: .85rem 1rem; }
}
@media (max-width:480px){
  .floating-actions{ gap:.45rem; top:.75rem; right:.75rem; }
  .floating-share, .floating-more{ padding:.5rem .7rem; font-size:.9rem; }
}
</style>
