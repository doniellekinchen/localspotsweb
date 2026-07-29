<template>
  <section class="results fade-in" aria-labelledby="results-title">
    <header class="header fade-in">
      <div class="header-left">
        <h1 id="results-title" class="page-title">
          Your Matches
        </h1>
      <p class="page-subtitle" v-if="!loading">
  Showing <strong>{{ displayedResultsCount }}</strong>
  place{{ displayedResultsCount !== 1 ? 's' : '' }}
  across <strong>{{ groupCount }}</strong>
  type{{ groupCount !== 1 ? 's' : '' }}.
  We are still updating with different places and vibes! Contact us if you know a place that should be here!
</p>

        <p class="subtitle" v-else>Finding places that match your vibe…</p>
      </div>
    </header>

    <div v-if="loading" class="loading fade-in">
      <div class="spinner" role="status" aria-label="Loading"></div>
      <p>Loading your perfect vibe matches...</p>
    </div>

    <div v-else class="results-body">
      <!-- Sticky Map + Save/Share -->
      <div class="map-col">
        <div id="map" class="mapbox fade-in" aria-label="Map showing matched places"></div>

        <div v-if="shareEnabled" class="share-row fade-in" role="group" aria-label="Save or share matches">
          <button
            class="share-btn"
            :disabled="!filteredResults.length || busy"
            @click="saveShareImage"
            :aria-busy="busy ? 'true' : 'false'"
            :title="filteredResults.length ? 'Save an image of your matches' : 'No matches to save yet'"
          >
            📲 Save / Share These Matches<span v-if="filteredResults.length"> ({{ filteredResults.length }})</span>
          </button>

          <button
            ref="moreBtn"
            class="share-menu-trigger"
            :disabled="!filteredResults.length"
            @click="toggleMenu"
            aria-haspopup="menu"
            :aria-expanded="menuOpen ? 'true' : 'false'"
          >
            More options
          </button>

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
        </div>

        <p class="share-hint" v-if="shareEnabled && !supportsWebShare && filteredResults.length">
          Tip: Your browser may not support native sharing. Use Download or Copy instead.
        </p>

        <!-- Hidden share card for html2canvas -->
        <div v-if="shareEnabled" ref="shareCard" class="share-card" aria-hidden="true">
          <div class="sc-header">
            <div class="sc-title">We Be In The City</div>
            <div class="sc-sub">Your Matches ({{ filteredResults.length }})</div>
          </div>

          <ol class="sc-list">
            <li v-for="(it, idx) in filteredResults.slice(0, 12)" :key="it.id">
              <div class="sc-name">{{ idx+1 }}. {{ it.name }}</div>
              <div class="sc-meta">
                <span v-if="it.price">{{ it.price }}</span>
                <span v-if="typeof it.distance === 'number'"> • ~{{ it.distance.toFixed(1) }} mi</span>
                <span> • {{ it.placeType || 'Other' }}</span>
              </div>
              <div class="sc-vibes">{{ vibesText(it) }}</div>
            </li>
          </ol>

          <div class="sc-footer">
            <span>Saved via WBITC</span>
            <span class="sc-url">{{ windowOrigin }}/results</span>
          </div>
        </div>
      </div>

      <!-- Results -->
      <div class="groups">
        <template v-if="filteredResults.length">
          <section
            v-for="(group, type) in sortedGroupedResults"
            :key="type"
            class="result-section fade-in"
          >
            <h2 class="place-type-heading">
              {{ formatPlaceType(type) }}
              <span class="count-badge">{{ group.length }}</span>
            </h2>

            <div class="result-grid">
              <div v-for="item in group" :key="item.id" class="card-wrapper">
                <router-link class="card" :to="{ name: 'ListingDetails', params: { id: item.id } }">
                  <div class="media">
                    <img :src="item.image || placeholderImage" :alt="item.name || 'Place image'" loading="lazy" decoding="async" />
                    <span class="badge price" v-if="item.price">{{ item.price }}</span>
                  </div>

                  <div class="content">
                    <h3 class="name" :title="item.name">{{ item.name }}</h3>
                    <p class="meta">{{ vibesText(item) }}</p>
                    <p class="description" :title="(item.description || 'No description available.')">
                      {{ item.description || 'No description available.' }}
                    </p>

                    <div class="ai-tags" v-if="(item.aiTags && item.aiTags.length)">
                      <span class="chip" v-for="tag in item.aiTags" :key="tag">🧠 {{ tag }}</span>
                    </div>
                  </div>
                </router-link>
                <button
                  class="save-btn"
                  :class="{ saved: isSaved(item.id) }"
                  @click.stop.prevent="onSave(item.id)"
                  :title="isSaved(item.id) ? 'Remove from saved' : 'Save this spot'"
                  :aria-pressed="isSaved(item.id) ? 'true' : 'false'"
                >
                  {{ isSaved(item.id) ? '♥' : '♡' }}
                </button>
              </div>
            </div>

            <!-- Premium teaser: locked preview of additional matches in this category -->
            <button
              v-if="extraCountFor(type) > 0"
              type="button"
              class="premium-teaser"
              @click="openPremiumModal"
              :aria-label="`See ${extraCountFor(type)} more ${extraCountFor(type) === 1 ? 'match' : 'matches'} with Premium`"
            >
              <div class="pt-skeleton" aria-hidden="true">
                <span class="sk-thumb"></span>
                <span class="sk-lines">
                  <span class="sk-line"></span>
                  <span class="sk-line short"></span>
                </span>
              </div>
              <div class="pt-overlay">
                <span class="pt-lock">🔒</span>
                <span class="pt-text">
                  <strong>{{ extraCountFor(type) }} more {{ extraCountFor(type) === 1 ? 'match' : 'matches' }}</strong>
                  in this category with Premium
                </span>
              </div>
            </button>
          </section>
        </template>

        <div v-else class="no-results fade-in">
          <p>No matches found. Try a different vibe or budget.</p>
        </div>
      </div>
    </div>

    <!-- Premium explainer modal -->
    <teleport to="body">
      <div v-if="premiumModalOpen" class="premium-backdrop" @click="closePremiumModal">
        <div class="premium-modal" role="dialog" aria-modal="true" aria-labelledby="premium-title" @click.stop>
          <button class="pm-close" @click="closePremiumModal" aria-label="Close">×</button>
          <div class="pm-badge">✨</div>
          <h3 id="premium-title" class="pm-title">Unlock more with WBITC Premium</h3>
          <p class="pm-body">
            Free gives you the top match in each category. Premium unlocks
            <strong>up to 3 matches per category</strong> — more options for every vibe, budget, and crew.
          </p>
          <a
            v-if="waitlistUrl"
            :href="waitlistUrl"
            target="_blank"
            rel="noopener"
            class="pm-cta"
          >Join the waitlist →</a>
          <button v-else type="button" class="pm-cta" @click="closePremiumModal">
            Join the waitlist →
          </button>
          <p class="pm-note">No payment now — we'll let you know when Premium launches.</p>
        </div>
      </div>
    </teleport>
  </section>
</template>

<script>
import { supabase } from '../supabase';
import mapboxgl from 'mapbox-gl';
import { useSavedMatches } from '../composables/useSavedMatches';

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN;

const BUCKET = 'locations_img';

// Free tier shows 1 match per category; Premium would show up to PREMIUM_MAX.
const PREMIUM_MAX = 3;
// TODO: supply the Premium waitlist URL. Empty string keeps the CTA as a
// placeholder button (no outbound link) until provided.
const PREMIUM_WAITLIST_URL = '';

export default {
  name: 'VibeMatchResults',
  setup() {
    const { isSaved, toggle } = useSavedMatches();
    return { isSaved, toggleSaved: toggle };
  },
  data() {
    return {
      filteredResults: [],
      placeholderImage: '/placeholder.svg',
      loading: true,
      map: null,
      mapMarkers: [],
      busy: false,
      // Screenshot/share feature flag (default off). See AUDIT.md §5.
      shareEnabled: import.meta.env.VITE_ENABLE_SHARE === 'true',
      windowOrigin: typeof window !== 'undefined' ? window.location.origin : '',

      // share menu
      menuOpen: false,
      menuStyle: { top: '0px', left: '0px', minWidth: '190px' },

      // for centering map when "Near me" is used
      userLat: null,
      userLon: null,

      // premium teaser
      premiumModalOpen: false,
      waitlistUrl: PREMIUM_WAITLIST_URL,
    };
  },

  async created() {
    try {
      // ----- Read quiz answers -----
      const { dateType, vibe, budget, lat, lon, areas, location } = this.$route.query;

      const vibeArray   = this.safeParseJSON(vibe, []);
      const budgetArray = this.safeParseJSON(budget, []);
      const dateTypeKey = String(dateType || '').toLowerCase().trim();

      const qLat  = Number(lat);
      const qLon  = Number(lon);
      this.userLat = Number.isFinite(qLat) ? qLat : null;
      this.userLon = Number.isFinite(qLon) ? qLon : null;

      const areasList = typeof areas === 'string'
        ? areas.split(',').map(s => s.trim()).filter(Boolean)
        : [];

      // ----- Fetch all rows (we’ll filter locally in the required order) -----
      const { data, error } = await supabase.from('atl_locations4').select('*');
      if (error) throw error;

      // parse outside info from query (coming from quiz)
      const includeOutside = !!this.$route.query.outside;
      const outsideCities = this.$route.query.outsideCities
        ? String(this.$route.query.outsideCities).split(',').map(s => s.trim()).filter(Boolean)
        : [];

      // ----- Helpers -----
      const radiusMiles = 15;

      const asciiNormalize = (s) =>
        String(s || '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/gi, ' ')
          .trim();

      const strIncludes = (hay, needle) => {
        const H = asciiNormalize(hay);
        const N = asciiNormalize(needle);
        return !!N && H.includes(N);
      };

      const areaMatch = (item, areaName) => {
        const nbh   = item.neighborhood || item.area || '';
        const city  = item.city || '';
        const addr  = item.address || '';
        const tags  = Array.isArray(item.tags) ? item.tags : [];
        return (
          strIncludes(nbh, areaName) ||
          strIncludes(city, areaName) ||
          strIncludes(addr, areaName) ||
          tags.some(t => asciiNormalize(t) === asciiNormalize(areaName))
        );
      };

      // Normalize "array-ish" fields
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
          // not JSON
        }

        // CSV-style "a,b,c"
        if (s.includes(',')) {
          return s.split(',').map(x => x.trim()).filter(Boolean);
        }

        return [s];
      };

      // Supabase storage path -> public URL
      const storageToUrl = (val) => {
        if (!val) return '';
        const s = String(val).trim();

        // Already a full URL
        if (/^https?:\/\//i.test(s)) return s;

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

      // 🔥 Normalize images once, here
      const withImages = (data || []).map((item) => {
        const rawImages = fixArray(item.image);          // handles string/array/JSON
        const urls = rawImages.map(storageToUrl).filter(Boolean);

        return {
          ...item,
          // for cards
          image: urls[0] || this.placeholderImage,
          // optional: keep all for consistency with other views
          photos: urls.length ? urls : [this.placeholderImage],
        };
      });

      // ===== ORDERED FILTERING =====
      let working = withImages;

      // 1) LOCATION
      working = working.filter((item) => {
        // allow matches for outside cities if specified
        if (includeOutside && outsideCities.length) {
          // match by city / area / address / tags
          const matchOutside = outsideCities.some((c) => {
            if (!c) return false;
            if (strIncludes(item.city || '', c)) return true;
            return areaMatch(item, c);
          });
          if (matchOutside) return true;
        }

        // case A: coordinates (near me or geocoded city)
        if (this.userLat !== null && this.userLon !== null && item.latitude && item.longitude) {
          const itemLat = Number(item.latitude);
          const itemLon = Number(item.longitude);
          if (Number.isFinite(itemLat) && Number.isFinite(itemLon)) {
            const d = this.calculateDistance(this.userLat, this.userLon, itemLat, itemLon);
            item.__dist = d; // stash for later sort
            return d <= radiusMiles;
          }
          return false;
        }

        // case B: Atlanta Metro areas list
        if (areasList.length) {
          return areasList.some((area) => areaMatch(item, area));
        }

        // case C: text-only other city fallback
        if (location && String(location).trim()) {
          const token = String(location).trim();
          return (
            areaMatch(item, token) ||
            strIncludes(item.city || '', token) ||
            strIncludes(item.name || '', token)
          );
        }

        // no location constraint
        return true;
      });

      // 2) DATE TYPE
      if (dateTypeKey) {
        working = working.filter((item) => {
          const raw = Array.isArray(item.dateType)
            ? item.dateType
            : String(item.dateType || '').split(/[|,]/);
          const list = raw.map((x) => asciiNormalize(x));
          return list.some((x) => x.includes(asciiNormalize(dateTypeKey)));
        });
      }

      // 3) VIBE
      if (Array.isArray(vibeArray) && vibeArray.length) {
        const wants = vibeArray.map((v) => asciiNormalize(v));
        working = working.filter((item) => {
          const raw = Array.isArray(item.vibe)
            ? item.vibe
            : String(item.vibe || '').split(/[|,]/);
          const list = raw.map((x) => asciiNormalize(x));
          return wants.some((w) => list.includes(w));
        });
      }

      // 4) BUDGET
      // Quiz offers single tiers ("$","$$","$$$") and ranges ("$-$$","$$-$$$").
      // Expand any range selection into its component tiers before matching,
      // so a range matches venues priced at either endpoint (or in between).
      if (Array.isArray(budgetArray) && budgetArray.length) {
        const TIERS = ['$', '$$', '$$$'];
        const expandBudget = (sel) => {
          const s = String(sel || '').trim();
          if (s.includes('-')) {
            const [lo, hi] = s.split('-').map((x) => x.trim());
            const i = TIERS.indexOf(lo);
            const j = TIERS.indexOf(hi);
            if (i !== -1 && j !== -1) {
              return TIERS.slice(Math.min(i, j), Math.max(i, j) + 1);
            }
          }
          return [s];
        };
        const wanted = new Set(budgetArray.flatMap(expandBudget));
        working = working.filter((item) => wanted.has(String(item.price || '').trim()));
      }

      // Map/UI enrich + sort (nearest first when we have distance)
      const enriched = working
        .map((item) => ({
          ...item,
          aiTags: this.generateAITags(item.description || ''),
          distance: typeof item.__dist === 'number' ? item.__dist : null,
        }))
        .sort((a, b) => {
          if (a.distance !== null && b.distance !== null) return a.distance - b.distance;
          if (a.distance !== null) return -1;
          if (b.distance !== null) return 1;
          return (a.name || '').localeCompare(b.name || '');
        });

      // store the full filtered results for export / share functionalities
      this.filteredResults = enriched;

      // done
      this.loading = false;
      // Init the map only after loading=false has rendered the #map container.
      this.$nextTick(() => this.initMap());
    } catch (err) {
      console.error('🚨 Data load failed:', err);
      this.loading = false;
    }
  },

  mounted() {
    // Map init happens after data loads (see created()); the #map container
    // does not exist while loading is true.
    document.addEventListener('click', this.onDocClick);
    window.addEventListener('resize', this.repositionMenu);
    window.addEventListener('scroll', this.repositionMenu, true);
  },
  beforeUnmount() {
    if (this.map) this.map.remove();
    document.removeEventListener('click', this.onDocClick);
    window.removeEventListener('resize', this.repositionMenu);
    window.removeEventListener('scroll', this.repositionMenu, true);
  },

  computed: {
    // All results grouped by placeType
    groupedResults() {
      const groups = {};
      this.filteredResults.forEach((item) => {
        const type = item.placeType || 'Other';
        (groups[type] = groups[type] || []).push(item);
      });
      return groups;
    },

    // Limit each group to at most 1 location (change maxPerType to adjust)
    limitedGroupedResults() {
      const maxPerType = 1; // ← set to 1 to show one location per place type
      const result = {};
      Object.entries(this.groupedResults).forEach(([type, items]) => {
        // items are already sorted by distance/name earlier; pick the top item for that type.
        result[type] = items.slice(0, maxPerType);
      });
      return result;
    },

    // Sorted groups, using the limited sets
    sortedGroupedResults() {
      const entries = Object.entries(this.limitedGroupedResults);
      // sort alphabetically by place type for predictable UI
      entries.sort((a, b) => a[0].localeCompare(b[0]));
      return Object.fromEntries(entries);
    },

    // How many locations are actually shown in the UI
    displayedResultsCount() {
      return Object.values(this.limitedGroupedResults).reduce(
        (sum, items) => sum + items.length,
        0
      );
    },

    // Flattened list of the displayed items (for map, etc.)
    displayedResults() {
      return Object.values(this.sortedGroupedResults).flat();
    },

    groupCount() {
      // still count distinct place types (even if limited to 1 each)
      return Object.keys(this.limitedGroupedResults).length;
    },

    supportsWebShare() {
      return typeof navigator !== 'undefined' && !!navigator.share;
    },
  },


  methods: {
    /* ======= Premium teaser ======= */
    // How many additional matches Premium would reveal for a category
    // (Premium cap minus the 1 free result already shown), capped at what exists.
    extraCountFor(type) {
      const total = (this.groupedResults[type] || []).length;
      return Math.max(0, Math.min(PREMIUM_MAX - 1, total - 1));
    },
    openPremiumModal() { this.premiumModalOpen = true; },
    closePremiumModal() { this.premiumModalOpen = false; },

    /* ======= Save match ======= */
    async onSave(id) {
      const res = await this.toggleSaved(id);
      if (res && res.needsAuth) {
        this.$router.push({ name: 'Auth', query: { redirect: this.$route.fullPath } });
      }
    },

    /* ======= Menu (teleported) ======= */
    toggleMenu() { if (!this.shareEnabled) return; if (this.filteredResults.length) { this.menuOpen = !this.menuOpen; if (this.menuOpen) this.repositionMenu(); } },
    closeMenu() { this.menuOpen = false; },
    repositionMenu() {
      if (!this.menuOpen) return;
      const btn = this.$refs.moreBtn; if (!btn) return;
      const r = btn.getBoundingClientRect();
      this.menuStyle = { top: `${Math.round(r.bottom + 8)}px`, left: `${Math.round(r.left)}px`, minWidth: `${Math.max(190, Math.round(r.width))}px` };
    },
    onDocClick(e) {
      if (!this.menuOpen) return;
      const btn = this.$refs.moreBtn;
      if (btn && (btn === e.target || btn.contains(e.target))) return;
      const fly = document.querySelector('.share-menu-fly');
      if (fly && fly.contains(e.target)) return;
      this.closeMenu();
    },

    // --- Save/Share as PNG image ---
    async saveShareImage() {
      if (!this.shareEnabled) return;
      if (!this.filteredResults.length) return;
      this.busy = true;
      try {
        const el = this.$refs.shareCard;
        const html2canvas = (await import('html2canvas')).default;
        const canvas = await html2canvas(el, { backgroundColor: '#FFF9F6', scale: 2, useCORS: true });
        const blob = await new Promise((res) => canvas.toBlob(res, 'image/png', 1));
        const fileName = `wbitc-matches-${this.timestamp()}.png`;
        if (!blob) throw new Error('PNG render failed');

        const file = new File([blob], fileName, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: `WBITC – Your ${this.filteredResults.length} Matches`, text: 'Saved from We Be In The City' });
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

    // --- Text/CSV/Copy fallbacks ---
    downloadTxt() {
      const text = this.formatMatchesTxt();
      this.downloadBlob(text, `wbitc-matches-${this.timestamp()}.txt`, 'text/plain;charset=utf-8');
    },
    downloadCsv() {
      const csv = this.formatMatchesCsv();
      this.downloadBlob(csv, `wbitc-matches-${this.timestamp()}.csv`, 'text/csv;charset=utf-8');
    },
    async copyToClipboard() {
      const text = this.formatMatchesTxt();
      try { await navigator.clipboard.writeText(text); this.toast('Copied matches to clipboard ✅'); }
      catch { this.toast('Copy failed. Try Download instead.'); }
    },

    // --- Formatting helpers ---
    formatMatchesTxt() {
      const header = `We Be In The City – Your Matches (${this.filteredResults.length})\n`;
      const lines = this.filteredResults.map((it, i) => {
        const price = it.price ? ` • ${it.price}` : '';
        const vibes = this.vibesText(it);
        const dist = typeof it.distance === 'number' ? ` • ~${it.distance.toFixed(1)} mi` : '';
        const address = it.address ? `\n   ${it.address}` : '';
        const link = `${this.windowOrigin}/listing/${it.id}`;
        return `${i + 1}. ${it.name}${price}${dist}\n   ${vibes}\n   ${link}${address}`;
      });
      return `${header}\n${lines.join('\n\n')}\n\nSaved via WBITC`;
    },
    formatMatchesCsv() {
      const toCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const header = ['name','price','vibes','placeType','distance_mi','address','lat','lon','details_url'];
      const rows = this.filteredResults.map((it) => {
        const url = `${this.windowOrigin}/listing/${it.id}`;
        return [it.name, it.price || '', this.vibesText(it), it.placeType || '', typeof it.distance === 'number' ? it.distance.toFixed(2) : '', it.address || '', it.latitude || '', it.longitude || '', url].map(toCsv).join(',');
      });
      return [header.join(','), ...rows].join('\n');
    },

    downloadBlob(content, filename, type) {
      const blob = new Blob([content], { type });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
      this.toast(`Downloading ${filename}…`);
    },
    toast(msg) {
      const el = document.createElement('div');
      el.className = 'toast'; el.textContent = msg;
      document.body.appendChild(el);
      requestAnimationFrame(() => el.classList.add('show'));
      setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 2200);
    },
    timestamp() { const d = new Date(); const pad = (n) => String(n).padStart(2,'0'); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}`; },

    // --- UI helpers ---
    formatPlaceType(type) {
      const icons = { restaurant: '🍽', park: '🏞', spa: '💆', cafe: '☕', museum: '🏛', bar: '🍹', 'art gallery': '🎨' };
      const key = String(type || 'Other').toLowerCase();
      return `${icons[key] || '📍'} ${type}`;
    },
    calculateDistance(lat1, lon1, lat2, lon2) {
      const R = 3959;
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLon = (lon2 - lon1) * Math.PI / 180;
      const a = Math.sin(dLat/2) ** 2 + Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) * Math.sin(dLon/2) ** 2;
      return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    },
    vibesText(item) {
      const v = Array.isArray(item.vibe) ? item.vibe : (typeof item.vibe === 'string' ? item.vibe.split(/[|,]\s*/).filter(Boolean) : []);
      return (v.length ? v : ['vibe unknown']).map((x) => String(x)).join(', ');
    },

    // --- Map ---
    // True when at least one displayed result has usable coordinates.
    hasResultCoords() {
      return this.displayedResults.some((item) => {
        const lat = parseFloat(item.latitude);
        const lon = parseFloat(item.longitude);
        return Number.isFinite(lat) && Number.isFinite(lon);
      });
    },
    initMap() {
      // Container must be in the DOM (only rendered once loading is false).
      const container = document.getElementById('map');
      if (!container) return;
      // Don't re-create an existing map.
      if (this.map) return;
      // Skip map entirely when no results have coordinates to plot.
      if (!this.hasResultCoords()) return;

      const hasUserCoord = this.userLat !== null && this.userLon !== null;
      const center = hasUserCoord ? [this.userLon, this.userLat] : [-84.388, 33.749];
      const zoom   = hasUserCoord ? 12 : 11;

      this.map = new mapboxgl.Map({
        container,
        style: 'mapbox://styles/mapbox/streets-v11',
        center,
        zoom,
      });

      this.map.on('load', () => this.refreshMapMarkers());
    },
    refreshMapMarkers() {
      if (!this.map) return;
      this.mapMarkers.forEach((m) => m.remove());
      this.mapMarkers = [];
      const bounds = new mapboxgl.LngLatBounds();
      let hasBounds = false;

      // 🔎 only show markers for the items actually displayed (one per place type)
      this.displayedResults.forEach((item) => {
        if (!item.latitude || !item.longitude) return;
        const lng = parseFloat(item.longitude);
        const lat = parseFloat(item.latitude);
        if (Number.isFinite(lng) && Number.isFinite(lat)) {
          const marker = new mapboxgl.Marker({ color: '#e63946' })
            .setLngLat([lng, lat])
            .setPopup(new mapboxgl.Popup({ offset: 16 }).setText(item.name || 'Place'))
            .addTo(this.map);
          this.mapMarkers.push(marker);
          bounds.extend([lng, lat]);
          hasBounds = true;
        }
      });

      const hasUserCoord = this.userLat !== null && this.userLon !== null;
      if (hasBounds) {
        this.map.fitBounds(bounds, { padding: 60, maxZoom: 14, duration: 600 });
      } else if (hasUserCoord) {
        this.map.setCenter([this.userLon, this.userLat]);
        this.map.setZoom(12);
      } else {
        this.map.setCenter([-84.388, 33.749]); // Atlanta default
        this.map.setZoom(11);
      }
    },


    // --- Misc ---
    generateAITags(description) {
      const text = String(description || '').toLowerCase();
      const keywords = {
        romantic: ['wine','candle','date','romantic'],
        active: ['hike','games','play','sports','tournament'],
        artsy: ['art','paint','gallery','studio'],
        chill: ['relax','quiet','cozy','peaceful'],
        social: ['friends','group','bar','outdoor'],
        foodie: ['menu','eat','dish','chef','restaurant','cuisine'],
      };
      const tags = Object.entries(keywords)
        .filter(([, triggers]) => triggers.some((w) => text.includes(w)))
        .map(([tag]) => tag);
      return tags.length ? tags : ['vibe unknown'];
    },
    safeParseJSON(raw, fallback) {
      try { const v = typeof raw === 'string' ? JSON.parse(raw) : raw; return Array.isArray(v) ? v : fallback; }
      catch { return fallback; }
    },
  },
};
</script>

<style scoped>

/* ===== Tokens ===== */
:root {
  --bg1: #FFF9F6; --bg2: #FFEFE7; --text: #333; --muted: #666; --muted-2: #8a8a8a;
  --accent: #C8553D; --accent-2: #F28F3B; --cyan: #588B8B; --apricot: #FFD5C2;
  --chip-bg: #FFF1EC; --border: rgba(200,85,61,0.14);
}

/* ===== Page wrapper ===== */
.results {
  position: relative;
  padding: 2.5rem 2rem;
  background: linear-gradient(135deg, var(--bg1) 0%, var(--bg2) 100%);
  color: var(--text);
  font-family: 'Inter', system-ui, sans-serif;
  overflow: visible;
}
.results::before, .results::after { content: ""; position: absolute; pointer-events: none; filter: blur(12px); }
.results::before { inset: -20% -10% auto auto; width: 340px; height: 340px;
  background: radial-gradient(ellipse at center, rgba(242,143,59,0.12), transparent 60%); }
.results::after { left: -60px; bottom: -120px; width: 420px; height: 420px;
  background: radial-gradient(ellipse at center, rgba(200,85,61,0.10), transparent 60%); filter: blur(14px); }

/* ===== Header ===== */
.header { display: flex; align-items: flex-end; justify-content: center; gap: 1rem; margin-bottom: 1.25rem; position: relative; z-index: 1; }
.title { display: flex; align-items: center; gap: .6rem; font-family: 'TAN Headline', serif; font-size: clamp(2.4rem, 5vw, 3.4rem); color: var(--accent); margin: 0; font-weight: 600; }
.subtitle { font-size: 1.05rem; color: var(--cyan); margin: .35rem 0 0; }

/* ===== Two-column body ===== */
.results-body { display: grid; grid-template-columns: 340px 1fr; gap: 1rem; position: relative; z-index: 1; align-items: start; }
/* smaller map width -> more room for content on wide screens */
@media (max-width: 980px) { .results-body { grid-template-columns: 1fr; } }

/* Map chrome - slightly shorter so right column doesn't force empty space */
.mapbox {
  height: 460px; border-radius: 20px; border: 1px solid var(--border);
  box-shadow: 0 12px 30px rgba(0,0,0,.08); overflow: hidden; position: sticky; top: 1rem;
  background: linear-gradient(180deg, rgba(255,255,255,.6), rgba(255,255,255,0)) padding-box,
              radial-gradient(120% 120% at -10% -10%, rgba(200,85,61,.15), transparent 40%) border-box;
}
@media (max-width: 980px) { .mapbox { position: static; height: 360px; } }

.map-col { display: grid; align-content: start; gap: 0.85rem; }

/* ===== Save/Share row ===== */
.share-row { display: flex; align-items: center; gap: .6rem; }
.share-btn,
.share-menu-trigger {
  display: inline-flex; align-items: center; justify-content: center; gap: .5rem;
  padding: .75rem 1rem; border-radius: 12px; font-family: 'Inter', system-ui, sans-serif;
  font-weight: 700; text-decoration: none; cursor: pointer; background: #fff; color: var(--accent);
  border: 1px solid var(--border); box-shadow: 0 8px 18px rgba(0,0,0,.06);
  transition: transform .15s ease, box-shadow .15s ease, background .15s ease, border-color .15s ease;
}
.share-btn[disabled], .share-menu-trigger[disabled] { opacity: .5; cursor: not-allowed; }
.share-btn:hover:not([disabled]), .share-menu-trigger:hover:not([disabled]) {
  background: var(--apricot); border-color: rgba(200,85,61,.25); transform: translateY(-1px);
  box-shadow: 0 12px 22px rgba(200,85,61,.18);
}

/* ===== Teleported flyout ===== */
.share-menu-fly {
  position: fixed; /* critical: avoids clipping */
  background: #fff; border: 1px solid var(--border); border-radius: 12px;
  box-shadow: 0 12px 22px rgba(0,0,0,.12);
  padding: .4rem; z-index: 99999; /* above everything */
}
.menu-item {
  display: block; width: 100%; text-align: left; padding: .55rem .65rem;
  border-radius: 10px; border: none; background: transparent; cursor: pointer; font-weight: 600;
}
.menu-item:hover { background: var(--apricot); }

.share-hint { font-size: .9rem; color: var(--muted-2); margin-top: -0.25rem; }

/* ===== Hidden share card (for html2canvas) ===== */
.share-card { position: absolute; left: -99999px; top: -99999px; width: 1080px; padding: 40px 44px;
  box-sizing: border-box; background: var(--bg1); color: var(--text); font-family: 'Inter', system-ui, sans-serif;
  border-radius: 24px; border: 1px solid var(--border); }
.sc-header { margin-bottom: 16px; }
.sc-title { font-family: 'TAN Headline', serif; font-size: 44px; color: var(--accent); line-height: 1.1; }
.sc-sub { margin-top: 6px; color: var(--cyan); font-weight: 600; }
.sc-list { list-style: none; padding: 0; margin: 20px 0 24px 0; display: grid; grid-template-columns: 1fr 1fr; gap: 14px 24px; }
.sc-name { font-weight: 800; font-size: 20px; color: var(--text); }
.sc-meta { font-size: 14px; color: var(--muted); margin: 2px 0 4px; }
.sc-vibes { font-size: 14px; color: #4f4f4f; }
.sc-footer { display: flex; justify-content: space-between; align-items: center; padding-top: 16px; border-top: 1px dashed var(--border); font-size: 14px; color: var(--muted-2); }
.sc-url { font-variant-numeric: tabular-nums; }

/* ===== Groups & sections =====
   Layout groups as a responsive grid of sections (tiles). Each section remains its own card,
   but they will flow across the row on large screens to avoid long vertical white space.
*/
.groups {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1rem;
  align-items: start;
}

/* result-section becomes more compact so many show on one row */
.result-section {
  background: #fff;
  border-radius: 16px;
  border: 1px solid var(--border);
  box-shadow: 0 8px 25px rgba(0,0,0,.06);
  padding: 0.85rem;
  transition: transform .18s ease, box-shadow .18s ease;
  display: flex;
  flex-direction: column;
  min-height: 120px;
}
.result-section:hover { transform: translateY(-2px); box-shadow: 0 12px 32px rgba(0,0,0,.09); }

.place-type-heading { display: flex; align-items: center; gap: .5rem; font-family: 'TAN Headline', serif; font-size: 1.05rem; color: var(--accent); margin: 0 0 .6rem 0; }
.count-badge { background: var(--apricot); color: var(--accent); padding: .18rem .5rem; border-radius: 999px; font-size: .78rem; font-weight: 600; }

/* ===== Cards inside each section =====
   Use an auto-fit grid so sections with 1 item show a single full-width card,
   and sections with 2 items show two tighter cards without creating a massive column.
*/
.result-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: .7rem;
  align-items: start;
}

/* Card sizing & visuals (kept similar to original) */
.card-wrapper { position: relative; }
.save-btn {
  position: absolute; top: 8px; left: 8px;
  width: 34px; height: 34px; border-radius: 999px;
  display: grid; place-items: center;
  background: rgba(255,255,255,.92); color: var(--accent);
  border: 1px solid var(--border); box-shadow: 0 2px 8px rgba(0,0,0,.12);
  font-size: 1.1rem; line-height: 1; cursor: pointer; z-index: 2;
  transition: transform .12s ease, background .12s ease;
}
.save-btn:hover { transform: translateY(-1px); background: #fff; }
.save-btn.saved { background: var(--accent); color: #fff; border-color: var(--accent); }
.card {
  display: grid;
  grid-template-rows: auto 1fr;
  background: #fff;
  border-radius: 12px;
  border: 1px solid var(--border);
  box-shadow: 0 6px 18px rgba(0,0,0,.08);
  text-decoration: none;
  color: inherit;
  overflow: hidden;
  transition: transform .22s ease, box-shadow .22s ease, border-color .22s ease;
}
.card:hover { transform: translateY(-4px); box-shadow: 0 12px 28px rgba(0,0,0,.12); border-color: rgba(200,85,61,.25); }

.media { position: relative; height: 150px; background: #f5f5f5; }
.card img { width: 100%; height: 100%; object-fit: cover; display: block; transform: scale(1); transition: transform .35s ease; }
.card:hover img { transform: scale(1.03); }
.media::after { content: ""; position: absolute; inset: 0; background: linear-gradient(transparent 60%, rgba(0,0,0,.75)); opacity: 0; transition: opacity .25s ease; }
.card:hover .media::after { opacity: .18; }

.badge { position: absolute; padding: .32rem .56rem; border-radius: 999px; font-size: .78rem; font-weight: 600; background: #fff; color: var(--accent); border: 1px solid var(--border); box-shadow: 0 2px 8px rgba(0,0,0,.06); }
.badge.price { bottom: 10px; right: 10px; }

.content { padding: .7rem .85rem .9rem; }
.name {
  font-family: 'TAN Headline', system-ui, sans-serif;
  font-size: 1.02rem;
  margin: 0 0 .25rem;
  color: var(--text);
  font-weight: 600;
  line-height: 1.18;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  white-space: normal;
}
.meta { margin: 0 0 .45rem; color: var(--muted); font-size: .92rem; }
.description { margin: 0; color: var(--muted-2); font-size: .92rem; }

/* AI tags */
.ai-tags { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: .5rem; }
.chip { display: inline-flex; align-items: center; gap: .25rem; padding: .25rem .5rem; background: var(--chip-bg); color: var(--accent); border-radius: 999px; font-size: .78rem; font-weight: 500; border: 1px solid var(--border); }

/* ===== Premium teaser card ===== */
.premium-teaser {
  position: relative;
  width: 100%;
  margin-top: .7rem;
  border: 1px dashed rgba(200,85,61,.35);
  border-radius: 12px;
  background: #fff;
  padding: 0;
  overflow: hidden;
  cursor: pointer;
  text-align: left;
  min-height: 96px;
  transition: transform .15s ease, box-shadow .15s ease, border-color .15s ease;
}
.premium-teaser:hover { transform: translateY(-2px); box-shadow: 0 10px 24px rgba(200,85,61,.14); border-color: rgba(200,85,61,.5); }
/* blurred skeleton behind the lock overlay */
.pt-skeleton { display: flex; gap: .7rem; padding: .7rem; filter: blur(3px); opacity: .7; }
.sk-thumb { width: 64px; height: 64px; border-radius: 10px; background: linear-gradient(90deg,#f3e6e0,#f9efe9,#f3e6e0); flex: 0 0 auto; }
.sk-lines { display: grid; gap: .5rem; align-content: center; flex: 1; }
.sk-line { height: 12px; border-radius: 999px; background: linear-gradient(90deg,#f3e6e0,#f9efe9,#f3e6e0); }
.sk-line.short { width: 55%; }
.pt-overlay {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center; gap: .5rem;
  background: linear-gradient(180deg, rgba(255,249,246,.55), rgba(255,239,231,.75));
  color: var(--accent); text-align: center; padding: 0 .8rem;
}
.pt-lock { font-size: 1.1rem; }
.pt-text { font-size: .92rem; line-height: 1.25; }
.pt-text strong { color: var(--accent); }

/* ===== Premium modal ===== */
.premium-backdrop {
  position: fixed; inset: 0; z-index: 100000;
  background: rgba(0,0,0,.45);
  display: grid; place-items: center; padding: 1rem;
}
.premium-modal {
  position: relative;
  width: min(94vw, 420px);
  background: #fff; border-radius: 20px;
  border: 1px solid var(--border);
  box-shadow: 0 20px 50px rgba(0,0,0,.25);
  padding: 1.75rem 1.5rem 1.4rem;
  text-align: center;
  font-family: 'Inter', system-ui, sans-serif;
}
.pm-close {
  position: absolute; top: .6rem; right: .6rem;
  width: 32px; height: 32px; border-radius: 10px;
  border: none; background: #FFF1EC; color: var(--accent);
  font-size: 20px; line-height: 1; cursor: pointer;
}
.pm-badge {
  display: inline-grid; place-items: center;
  width: 48px; height: 48px; border-radius: 999px;
  background: var(--apricot); border: 1px solid var(--border);
  font-size: 1.4rem; margin-bottom: .75rem;
}
.pm-title { font-family: 'TAN Headline', serif; color: var(--accent); margin: 0 0 .6rem; font-size: 1.35rem; }
.pm-body { color: var(--muted); margin: 0 0 1.1rem; line-height: 1.5; }
.pm-cta {
  display: inline-block; width: 100%; box-sizing: border-box;
  padding: .8rem 1rem; border: none; border-radius: 12px;
  font-weight: 700; color: #fff; cursor: pointer; text-decoration: none;
  background: linear-gradient(135deg, var(--accent-2), var(--accent));
  box-shadow: 0 8px 22px rgba(242,143,59,.35);
}
.pm-note { color: var(--muted-2); font-size: .82rem; margin: .8rem 0 0; }

/* Toast */
.toast { position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%) translateY(12px); background: #111; color: #fff; padding: .6rem .9rem; font-size: .9rem; border-radius: 10px; opacity: 0; transition: transform .2s ease, opacity .2s ease; z-index: 9999; }
.toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

/* Empty / Loading */
.no-results { margin-top: 2rem; text-align: center; font-style: italic; color: var(--muted-2); }
.loading { display: grid; place-items: center; gap: 1rem; padding: 2rem 0; }
.spinner { width: 42px; height: 42px; border: 4px solid #eee; border-top-color: var(--accent); border-radius: 50%; animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

/* Animations */
@media (prefers-reduced-motion: no-preference) { .fade-in { animation: rise-in .8s ease-out both; } .header.fade-in { animation-delay: .05s; } .mapbox.fade-in { animation-delay: .1s; } .result-section.fade-in { animation-delay: .15s; } }
@keyframes rise-in { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
@media (prefers-reduced-motion: reduce) { .fade-in { opacity: 1; transform: none; animation: none; } }

/* Responsive */
@media (max-width: 840px) {
  .groups { grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); }
  .result-grid { grid-template-columns: repeat(2, minmax(120px, 1fr)); gap: .6rem; }
  .media { height: 120px; }
}
@media (max-width: 640px) {
  .results { padding: 1.75rem 1rem; }
  .title { font-size: 2rem; }
  .mapbox { height: 320px; }
  .result-grid { grid-template-columns: 1fr; gap: .6rem; }
  .media { height: 160px; }
}
</style>
