<template>
  <section id="weather" class="weather-section">
    <div class="weather-wrap">
      <!-- Weather Summary -->
      <div class="weather-hero">
        <div class="wx-left">
          <div class="wx-emoji">
            <span v-if="weather?.isRain">☔</span>
            <span v-else-if="weather?.isSunny">☀️</span>
            <span v-else>🌤</span>
          </div>
          <div class="wx-meta">
            <h3 class="wx-title">Today in ATL</h3>
            <p class="wx-condition">{{ weather?.condition || 'Loading…' }}</p>
          </div>
        </div>

        <div class="wx-right" v-if="weather">
          <div class="wx-temp">{{ weather.temp }}°F</div>
          <span
            class="wx-chip"
            :class="{
              rain: weather.isRain,
              sun: weather.isSunny,
              mixed: !weather.isRain && !weather.isSunny
            }"
          >
            <template v-if="weather.isRain">Cozy indoor picks</template>
            <template v-else-if="weather.isSunny">Perfect for outdoors</template>
            <template v-else>Mix & match vibes</template>
          </span>
        </div>

        <div class="wx-right" v-else>
          <span class="wx-chip mixed">Fetching weather…</span>
        </div>
      </div>

      <!-- Picks -->
      <div class="picks-header">
        <h4 class="picks-title">Today's Picks</h4>
        <p class="picks-sub">
          Tailored to the weather — <strong>{{ filteredListings.length }}</strong> spots you'll love
        </p>
      </div>

      <div class="weather-picks">
        <button class="scroll-btn round left" @click="scrollLeft" aria-label="Scroll left">‹</button>

        <div class="scroll-viewport">
          <div class="scroll-container" ref="scrollBox">
            <router-link
              v-for="listing in filteredListings"
              :key="listing.id"
              :to="{ name: 'ListingDetails', params: { id: listing.id } }"
              class="scroll-card"
            >
              <div class="img-wrap">
                <img :src="listing.image || placeholderImage" :alt="listing.name" />
              </div>
              <div class="card-info">
                <h4 class="card-name" :title="listing.name">{{ listing.name }}</h4>
                <p class="card-meta">
                  {{ Array.isArray(listing.vibe) ? listing.vibe.join(', ') : listing.vibe }}
                </p>
              </div>
            </router-link>
          </div>

          <div class="edge-mask left"></div>
          <div class="edge-mask right"></div>
        </div>

        <button class="scroll-btn round right" @click="scrollRight" aria-label="Scroll right">›</button>
      </div>
    </div>
  </section>
</template>

<script>
import { supabase } from '../supabase';

export default {
  name: 'WeatherPicks',
  data() {
    return {
      weather: null,
      listings: [],
      placeholderImage: 'public/placeholder-200x120.png',

      // NEW: rotation state so we can reshuffle every minute
      rotationTick: 0,
      rotationTimer: null,
    };
  },

  computed: {
    filteredListings() {
      if (!this.weather || !this.listings.length) return [];

      // 👀 depend on rotationTick so this recomputes every minute
      const _tick = this.rotationTick;

      // ------- Score each listing based on weather -------
      const scored = this.listings.map((it) => {
        const setting = this.settingFor(it); // indoor | outdoor | hybrid | unknown
        let score = 0;

        const sheltered = this.isSheltered(it); // covered patio / roof / canopy etc.
        const hotBoost = it.isHot ? 0.6 : 0;

        if (this.weather.isRain) {
          if (setting === 'indoor') score += 3;
          else if (setting === 'hybrid') score += 2;
          else if (setting === 'outdoor') score += sheltered ? 0.5 : -2;

          if (this.hasAny(it, ['cozy', 'coffee', 'café', 'cafe', 'speakeasy', 'board game', 'arcade'])) {
            score += 0.5;
          }
        } else if (this.weather.isSunny) {
          if (setting === 'outdoor') score += 3;
          else if (setting === 'hybrid') score += 2;
          else if (setting === 'indoor') score += 0.5;
        } else {
          if (setting === 'hybrid') score += 2.5;
          else if (setting === 'outdoor' || setting === 'indoor') score += 1;
        }

        score += hotBoost;

        return { ...it, _score: score, _setting: setting };
      });

      // Sort by score desc, then name for stability
      scored.sort((a, b) => b._score - a._score || a.name.localeCompare(b.name));

      const hasPositive = scored.some((x) => x._score > 0);
      const source = hasPositive ? scored : this.listings;

      // ------- Group by placeType, pick 1 random per type -------
      const byType = {};
      source.forEach((it) => {
        const type = it.placeType || 'Other';
        (byType[type] = byType[type] || []).push(it);
      });

      const types = Object.keys(byType);
      if (!types.length) return [];

      const maxTotal = 12;        
      const selected = [];
      const usedTypes = new Set();

      // simple shuffle helper
      const shuffle = (arr) => arr.slice().sort(() => Math.random() - 0.5);

      // 1️⃣ first pass: one listing per place type
      shuffle(types).forEach((type) => {
        if (selected.length >= maxTotal) return;

        const group = byType[type];
        if (!group || !group.length) return;

        // bias toward the top-scoring few in each type, but choose randomly among them
        const pool = group.slice(0, Math.min(3, group.length)); // top 3 of this type
        const pick = pool[Math.floor(Math.random() * pool.length)];
        if (pick) {
          selected.push(pick);
          usedTypes.add(type);
        }
      });

      // 2️⃣ optional fill: if we still have room AND unused types, pull more unique types
      if (selected.length < Math.min(maxTotal, source.length)) {
        const remaining = source.filter((it) => {
          const type = it.placeType || 'Other';
          return !usedTypes.has(type) && !selected.some((s) => s.id === it.id);
        });

        for (const it of remaining) {
          if (selected.length >= maxTotal) break;
          selected.push(it);
          usedTypes.add(it.placeType || 'Other');
        }
      }

      // result: at most 1 per placeType, shuffled, re-rolled every minute
      return selected;
    },
  },

  async mounted() {
    this.fetchWeather();
    await this.fetchListings();
    this.startRotation(); // NEW: kick off 1-minute reshuffle
  },

  beforeUnmount() {
    if (this.rotationTimer) {
      clearInterval(this.rotationTimer);
      this.rotationTimer = null;
    }
  },

  methods: {
    /* ---------------- Rotation timer ---------------- */
    startRotation() {
      // bump the tick now so first render gets a random mix
      this.rotationTick++;

      // then bump every 60s
      this.rotationTimer = setInterval(() => {
        this.rotationTick++;
      }, 60_000);
    },

    /* ---------------- Fetchers ---------------- */
    async fetchListings() {
      try {
        const { data, error } = await supabase
          .from('atl_locations4')
          .select('*')
          .limit(100);

        if (error) {
          console.error('Error fetching listings:', error.message);
          return;
        }

        this.listings = (data || []).map((item) => ({
          ...item,
          image: this.getImageUrl(item.image),
          vibe: this.fixArray(item.vibe),
          tags: this.fixArray(item.tags),
          placeType: this.normalizeStr(item.placeType || item.place_type || item.category),
          in_or_out: this.normalizeStr(
            item.in_or_out || item.indoor_outdoor || item.setting || item.indoorOutdoor
          ),
          desc: this.normalizeStr(item.description || item.notes || '')
        }));
      } catch (err) {
        console.error('Error in fetchListings:', err);
      }
    },

    fetchWeather() {
      const apiKey = import.meta.env.VITE_WEATHER_API_KEY;
      if (!apiKey) {
        console.warn('VITE_WEATHER_API_KEY is not set; skipping weather fetch.');
        this.weather = { condition: 'Unavailable', temp: '--', isRain: false, isSunny: false };
        return;
      }
      fetch(
        `https://api.weatherapi.com/v1/current.json?key=${apiKey}&q=Atlanta`
      )
        .then((res) => res.json())
        .then((data) => {
          const condition = (data?.current?.condition?.text || '').toLowerCase();
          this.weather = {
            condition: data?.current?.condition?.text || 'Unavailable',
            temp: Math.round(data?.current?.temp_f ?? 0),
            isRain:
              condition.includes('rain') ||
              condition.includes('drizzle') ||
              condition.includes('shower') ||
              condition.includes('thunder'),
            isSunny: condition.includes('sun') || condition.includes('clear')
          };
        })
        .catch((err) => {
          console.error('Weather fetch error:', err);
          this.weather = { condition: 'Unavailable', temp: '--', isRain: false, isSunny: false };
        });
    },

    /* ---------------- Image helpers ---------------- */
    getImageUrl(imageField) {
      if (!imageField) return this.placeholderImage;
      if (typeof imageField === 'string' && /^https?:\/\//i.test(imageField)) return imageField;
      return this.pathToPublicUrl(imageField);
    },
    pathToPublicUrl(path) {
      if (!path) return this.placeholderImage;
      const cleanPath = String(path).replace(/^\/+/, '');
      const { data } = supabase.storage.from('locations_img').getPublicUrl(cleanPath);
      return data?.publicUrl || this.placeholderImage;
    },

    /* ---------------- Normalizers ---------------- */
    normalizeStr(v) {
      if (v == null) return '';
      return String(v).toLowerCase();
    },
    fixArray(field) {
      if (field == null) return [];
      if (Array.isArray(field)) return field.filter((x) => x != null && String(x).trim() !== '');
      if (typeof field === 'string') {
        const trimmed = field.trim();
        if (!trimmed) return [];
        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed)) return parsed.filter(Boolean);
        } catch (_) {}
        if (trimmed.includes(',')) return trimmed.split(',').map((x) => x.trim()).filter(Boolean);
        return [trimmed];
      }
      return [String(field)].filter(Boolean);
    },

    /* ---------------- Weather-aware scoring helpers ---------------- */
    collectText(it) {
      const bits = [
        it.in_or_out,
        it.placeType,
        ...(Array.isArray(it.vibe) ? it.vibe : []),
        ...(Array.isArray(it.tags) ? it.tags : []),
        it.desc,
        it.name
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return bits;
    },

    isSheltered(it) {
      const t = this.collectText(it);
      return (
        /covered|canopy|awning|roof(ed)?|igloo|greenhouse|enclosed\s*patio|indoor\/outdoor|indoor-?outdoor|beer\s*garden/i.test(
          t
        ) || it.in_or_out.includes('hybrid')
      );
    },

    settingFor(it) {
      const v = it.in_or_out;
      if (v.includes('indoor')) return 'indoor';
      if (v.includes('outdoor')) return v.includes('indoor') ? 'hybrid' : 'outdoor';
      if (v.includes('hybrid') || v.includes('both')) return 'hybrid';

      const t = this.collectText(it);

      const isIndoor =
        /(indoor|inside|arcade|museum|gallery|theater|cinema|escape\s*room|bowling|bar|club|lounge|speakeasy|coffee|café|cafe|spa|studio|axe\s*throw|bookstore|board\s*game)/i.test(
          t
        );

      const isOutdoor =
        /(outdoor|patio|rooftop|park|trail|hike|garden|zoo|lake|beach|greenway|picnic|outdoors|open[-\s]?air)/i.test(
          t
        );

      const isHybrid =
        /(indoor\s*\/\s*outdoor|indoor-?outdoor|courtyard|terrace|beer\s*garden|food\s*hall|market)/i.test(
          t
        ) || (isIndoor && isOutdoor);

      if (isHybrid) return 'hybrid';
      if (isIndoor && !isOutdoor) return 'indoor';
      if (isOutdoor && !isIndoor) return 'outdoor';
      return 'unknown';
    },

    hasAny(it, keywords) {
      const t = this.collectText(it);
      return keywords.some((k) => t.includes(String(k).toLowerCase()));
    },

    /* ---------------- Scroll buttons ---------------- */
    scrollLeft() {
      this.$refs.scrollBox?.scrollBy({ left: -280, behavior: 'smooth' });
    },
    scrollRight() {
      this.$refs.scrollBox?.scrollBy({ left: 280, behavior: 'smooth' });
    }
  }
};
</script>


<style scoped>

/* ===== Palette (match Home.vue) ===== */
:root {
  
  
  
  
     /* Jasper */
   /* Tangerine */
    /* Apricot */
  
}

.weather-section {
  background: linear-gradient(135deg, var(--bg1) 0%, var(--bg2) 100%);
  padding: 2.25rem 1.5rem;
  font-family: 'Inter', system-ui, sans-serif;
}

.weather-wrap {
  max-width: 1200px;
  margin: 0 auto;
  border: 1px solid var(--border);
  border-radius: 20px;
  box-shadow: 0 12px 30px rgba(0,0,0,0.06);
  overflow: hidden;
  background: var(--color-white);
  animation: fadeUp .8s ease-out both;
}

/* === Summary hero === */
.weather-hero {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1rem;
  background:
    linear-gradient(180deg, rgba(255,255,255,0.6), rgba(255,255,255,0)),
    radial-gradient(120% 120% at -10% -10%, rgba(200,85,61,0.08), transparent 50%);
  border-bottom: 1px solid var(--border);
}

.wx-left { display: flex; align-items: center; gap: 0.9rem; }
.wx-emoji { font-size: 2.1rem; }
.wx-meta { display: grid; gap: .15rem; }
.wx-title {
  margin: 0;
  font-family: 'TAN Headline', serif;
  font-size: clamp(1.2rem, 2.2vw, 1.6rem);
  color: var(--accent);
}
.wx-condition {
  margin: 0; 
  color: var(--muted); 
  font-family: 'Inter', system-ui, sans-serif;
  font-weight: 500; 
  letter-spacing: .2px;
  font-size: .98rem;
}

.wx-right { display: flex; align-items: center; gap: .6rem; }
.wx-temp {
  font-family: 'Inter', system-ui, sans-serif;
  font-size: clamp(1.1rem, 2vw, 1.35rem);
  font-weight: 700;
  color: var(--accent);
}
.wx-chip {
  display: inline-flex; align-items: center;
  font-family: 'Inter', system-ui, sans-serif;
  font-weight: 600;
  padding: .35rem .6rem;
  border-radius: 999px;
  border: 1px solid var(--border);
  font-size: .9rem;
}
.wx-chip.sun   { background: #fff7f2; color: var(--accent); }
/* Documented exception: rain uses a semantic blue (not a brand token) so the
   weather signal reads at a glance. See DESIGN-TOKENS.md decision #4. */
.wx-chip.rain  { background: #eef6ff; color: #2b6cb0; border-color: #cfe2ff; }
.wx-chip.mixed { background: #f6f6f6; color: #444; }

/* === Picks header === */
.picks-header {
  display: flex; align-items: baseline; justify-content: space-between;
  gap: .75rem; padding: .75rem 1rem 0.25rem;
}
.picks-title {
  margin: 0;
  font-family: 'TAN Headline', serif;
  font-size: 1.05rem;
  font-weight: 800;
  color: var(--accent);
}
.picks-sub {
  margin: 0; 
  color: var(--muted); 
  font-family: 'Inter', system-ui, sans-serif;
  font-size: .95rem;
  font-weight: 400;
}

/* === Carousel === */
.weather-picks {
  position: relative;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  padding: .5rem 0 1rem;
}

.scroll-viewport {
  position: relative;
  overflow: hidden;
}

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

/* Card: peekable width, consistent height */
.scroll-card {
  flex: 0 0 240px;
  scroll-snap-align: center;
  background: var(--color-white);
  border-radius: 16px;
  border: 1px solid var(--border);
  box-shadow: 0 8px 16px rgba(0,0,0,0.06);
  text-decoration: none;
  color: inherit;
  overflow: hidden;
  transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease;
}
.scroll-card:hover {
  transform: translateY(-3px);
  border-color: rgba(200,85,61,0.25);
  box-shadow: 0 12px 22px rgba(0,0,0,0.08);
}

.img-wrap {
  width: 100%; height: 140px; overflow: hidden;
  background: #f6f6f6;
}
.scroll-card img {
  width: 100%; height: 100%; object-fit: cover; display: block;
}

.card-info {
  padding: 0.75rem 0.8rem 0.9rem;
}
.card-name {
  margin: 0 0 .25rem 0;
  font-family: 'Inter', system-ui, sans-serif;
  font-weight: 600;
  font-size: 1rem;
  color: var(--text);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.card-meta {
  margin: 0; 
  font-family: 'Inter', system-ui, sans-serif;
  font-size: .9rem; 
  font-weight: 400;
  color: var(--color-muted);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}

/* Edge masks (soft fade at sides) */
.edge-mask {
  position: absolute; top: 0; bottom: 0; width: 40px; pointer-events: none;
}
.edge-mask.left  { left: 0; background: linear-gradient(90deg, var(--color-white), transparent); }
.edge-mask.right { right: 0; background: linear-gradient(270deg, var(--color-white), transparent); }

/* Arrow buttons */
.scroll-btn.round {
  width: 36px; height: 36px; border-radius: 999px;
  background: var(--color-white);
  border: 1px solid var(--border);
  color: var(--accent);
  box-shadow: 0 6px 14px rgba(0,0,0,0.08);
  cursor: pointer;
  display: grid; place-items: center;
  transition: transform .12s ease, box-shadow .12s ease, background .12s ease;
}
.scroll-btn.round:hover {
  background: var(--apricot);
  transform: translateY(-1px);
  box-shadow: 0 10px 20px rgba(200,85,61,0.18);
}
.scroll-btn.left  { margin-left: .25rem; }
.scroll-btn.right { margin-right: .25rem; }

/* Fade-up entrance */
@keyframes fadeUp {
  from { opacity: 0; transform: translateY(24px); }
  to   { opacity: 1; transform: translateY(0); }
}

/* Responsive tweaks */
@media (max-width: 720px) {
  .weather-hero { grid-template-columns: 1fr; row-gap: .25rem; }
  .wx-right { justify-content: space-between; }
  .scroll-card { flex-basis: 220px; }
  .img-wrap { height: 128px; }
}
</style>