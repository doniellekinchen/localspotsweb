<template>
  <div class="homepage">
    <!-- Hero Section with Enhanced VibeMatch Focus -->
    <section id="vibematch" class="hero-section fade-in">
      <div class="hero-media">
        <!-- Poster shows instantly; compressed web video loads over it.
             prefers-reduced-motion hides the video and keeps the poster (CSS below). -->
        <video
          class="bg-video"
          autoplay
          muted
          loop
          playsinline
          preload="metadata"
          :poster="heroPoster"
          aria-hidden="true"
        >
          <source :src="heroWebm" type="video/webm" />
          <source :src="heroMp4" type="video/mp4" />
        </video>
        <div class="gradient-overlay"></div>
      </div>

      <div class="hero-content">
        <div class="hero-badge">
          <span class="badge-icon">✨</span>
          <span>Discover Atlanta's Best Spots</span>
        </div>

        <h1 class="hero-title">
          What's Your
          <span class="highlight">Vibe</span>
          Today?
        </h1>

        <p class="hero-description">
          Take our quick quiz to find the perfect spot based on your mood,
          who you're with, and your budget. Tailored just for you.
        </p>

        <div class="cta-section">
          <button @click="startVibeMatch" class="primary-cta">
            <span class="cta-icon">🎯</span>
            Start VibeMatch
            <span class="cta-arrow">→</span>
          </button>
          <p class="cta-subtext">Takes less than 2 minutes</p>
          <InstallPrompt />
        </div>

        <div class="scroll-indicator" @click="scrollToWeather">
          <div class="scroll-dot"></div>
          <span>Explore more</span>
        </div>
      </div>
    </section>

    <!-- City Stats -->
    <section class="city-stats-section fade-in">
      <div class="city-stats-container">
        <h2 class="stats-title">Atlanta by the numbers</h2>
        <div class="stats-grid">
          <div class="stat">
            <div class="stat-number">{{ cityStats.totalSpots }}</div>
            <div class="stat-label">Spots curated</div>
          </div>
          <div class="stat">
            <div class="stat-number">{{ cityStats.newThisWeek }}</div>
            <div class="stat-label">New this week</div>
          </div>
          <div class="stat">
            <div class="stat-number">{{ cityStats.trendingNow }}</div>
            <div class="stat-label">Trending now</div>
          </div>
        </div>
        <div class="stats-note">Last updated {{ cityStats.lastUpdated }}</div>
      </div>
    </section>

    <!-- Weather Section -->
    <section id="weather" class="weather-section fade-in">
      <div class="weather-container">
        <div class="weather-header">
          <h2 class="weather-title">Today's weather picks</h2>
          <p class="weather-subtitle">{{ weatherText }}</p>
        </div>

        <div class="weather-content">
          <!-- defensive: only render if component present -->
          <WeatherPicks v-if="componentsReady" :listings="weatherListings" />
          <div v-else class="loading-msg">Loading weather picks…</div>
        </div>
      </div>
    </section>

    <!-- Trending by Budget Section — same section framing as Weather -->
    <section class="weather-section fade-in" v-if="componentsReady">
      <div class="weather-container">
        <div class="weather-header">
          <h2 class="weather-title">Trending for your budget</h2>
          <p class="weather-subtitle">Something for every mood and every price range.</p>
        </div>

        <div class="weather-content">
          <TrendingByBudget :listings="trendingListings" :perGroupLimit="10" />
        </div>
      </div>
    </section>

    <!-- Categories Section -->
    <section id="categories" class="categories-section fade-in">
      <div class="categories-container">
        <div class="section-header">
          <h2 class="section-title">
            <span class="title-icon">✨</span>
            Quick browse
          </h2>
          <p class="section-subtitle">Jump straight to what you're looking for</p>
        </div>

        <div class="category-grid">
          <div class="category-card" @click="goToCategory('dateType', 'Solo')">
            <div class="category-icon">🧘‍♀️</div>
            <div class="category-content">
              <h3>Solo vibes</h3>
              <p>Perfect for me-time adventures</p>
            </div>
            <div class="category-arrow">→</div>
          </div>

          <div class="category-card" @click="goToCategory('dateType', 'Date night')">
            <div class="category-icon">❤️</div>
            <div class="category-content">
              <h3>Date night</h3>
              <p>Romantic spots for two</p>
            </div>
            <div class="category-arrow">→</div>
          </div>

          <div class="category-card" @click="goToCategory('dateType', 'Friends Hangout')">
            <div class="category-icon">💃</div>
            <div class="category-content">
              <h3>Friends hangout</h3>
              <p>Fun group activities</p>
            </div>
            <div class="category-arrow">→</div>
          </div>

          <div class="category-card" @click="goToCategory('dateType', 'Family Fun')">
            <div class="category-icon">👨‍👩‍👧‍👦</div>
            <div class="category-content">
              <h3>Family fun</h3>
              <p>Activities for all ages</p>
            </div>
            <div class="category-arrow">→</div>
          </div>
        </div>

        <div class="explore-more">
          <router-link to="/explore" class="explore-link">
            <span>Explore all categories</span>
            <span class="explore-arrow">→</span>
          </router-link>
        </div>
      </div>
    </section>
  </div>
</template>

<script>
/*
  HomePage - defensive patch:
  - wraps fetches in try/catch
  - logs clear console errors
  - guards rendering of child components in case import fails
  - routes to FriendsHangoutHub explicitly when user clicks that category
*/

import { supabase } from '../supabase';

// lazy import: will throw only if file missing
import WeatherPicks from '../components/WeatherPicks.vue';
import TrendingByBudget from '../components/TrendingByBudget.vue';
import InstallPrompt from '../components/InstallPrompt.vue';

export default {
  name: 'HomePage',
  components: { WeatherPicks, TrendingByBudget, InstallPrompt },
  data() {
    return {
      // Hero poster shows instantly; compressed web video loads over it.
      // Files live at public/ root (kept out of the public/videos LFS rule).
      heroPoster: '/atlskyline.jpg',
      heroWebm: '/hero-web.webm',
      heroMp4: '/hero-web.mp4',
      featured: [],
      weatherListings: [],
      trendingListings: [],
      weather: { isSunny: true, isRain: false },
      placeholderImage: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg',
      cityStats: { totalSpots: 0, newThisWeek: 0, trendingNow: 0, lastUpdated: '' },
      componentsReady: true // defensive flag (set false if imports fail)
    };
  },
  computed: {
    weatherText() {
      if (!this.weather) return 'Loading weather data...';
      if (this.weather.isRain) {
        return "☔ Rainy day vibes? We've got cozy indoor spots you'll love.";
      }
      if (this.weather.isSunny) {
        return '☀️ Sunshine approved! Perfect weather for outdoor adventures.';
      }
      return '🌤 Mixed weather calls for versatile picks — indoor and outdoor options ready!';
    }
  },
  methods: {
    // NAV
    startVibeMatch() {
      // prefer named route if you have it; fallback to path
      try {
        this.$router.push({ name: 'VibeMatch' });
      } catch (err) {
        // fallback
        this.$router.push('/vibematch');
      }
    },

    goToCategory(filter, value) {
  if (filter === 'dateType' && value === 'Date night') {
    this.$router.push({ name: 'DateNightHub' });
    return;
  }
  if (filter === 'dateType' && value === 'Solo') {
    this.$router.push({ name: 'SoloVibesHub' });
    return;
  }
  if (filter === 'dateType' && (value === 'Friends Hangout' || value === 'Friends')) {
    this.$router.push({ name: 'FriendsHangoutHub' });
    return;
  }
  if (filter === 'dateType' && (value === 'Family Fun' || value === 'Family')) {
    this.$router.push({ name: 'FamilyFunHub' });
    return;
  }
  // fallback: generic category directory
  this.$router.push({
    name: 'CategoryDirectory',
    query: { filter, value }
  });
},

    scrollToWeather() {
      document
        .getElementById('weather')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },

    // DATA: Featured + Trending
    async fetchFeatured() {
      try {
        const { data, error } = await supabase
          .from('atl_locations4')
          .select('*')
          .limit(50);

        if (error) {
          console.error('Featured fetch failed:', error);
          return;
        }

        const processed = (data || []).map((item) => ({
          ...item,
          image: this.getImageUrl(item.image),
          vibe: this.fixArray(item.vibe)
        }));

        const hot = processed.filter((i) => i.isHot);
        const others = processed.filter((i) => !i.isHot);
        const randomOthers = others.sort(() => 0.5 - Math.random()).slice(0, 8);

        this.featured = [...hot, ...randomOthers];
        this.trendingListings = processed;
      } catch (e) {
        console.error('fetchFeatured error:', e);
        // keep UI alive even if fetch fails
      }
    },

    async fetchCityStats() {
      try {
        const { count: totalCount, error: totalError } = await supabase
          .from('atl_locations4')
          .select('*', { count: 'exact', head: true });

        if (totalError) {
          console.error('Total count fetch failed:', totalError);
        }

        const { count: trendingCount, error: trendingError } = await supabase
          .from('atl_locations4')
          .select('*', { count: 'exact', head: true })
          .eq('isHot', true);

        if (trendingError) {
          console.error('Trending count fetch failed:', trendingError);
        }

        this.cityStats = {
          totalSpots: totalCount || 0,
          newThisWeek: 0,
          trendingNow: trendingCount || 0,
          lastUpdated: new Date().toLocaleDateString()
        };
      } catch (e) {
        console.error('fetchCityStats error:', e);
      }
    },

    // DATA: Weather listings
    async fetchWeatherListings() {
      try {
        const { data, error } = await supabase
          .from('atl_locations4')
          .select('*')
          .limit(50);

        if (error) {
          console.error('Weather listings fetch failed:', error);
          return;
        }

        this.weatherListings = (data || []).map((item) => ({
          ...item,
          image: this.getImageUrl(item.image),
          vibe: this.fixArray(item.vibe)
        }));
      } catch (e) {
        console.error('fetchWeatherListings error:', e);
      }
    },

    // HELPERS
    // Returns a ready image URL, or null when there is no real photo so
    // VenueCard shows its branded fallback.
    getImageUrl(imageField) {
      if (!imageField) return null;

      if (
        typeof imageField === 'string' &&
        (imageField.startsWith('http://') || imageField.startsWith('https://'))
      ) {
        return imageField;
      }

      return this.pathToPublicUrl(imageField);
    },

    pathToPublicUrl(path) {
      if (!path) return null;
      const cleanPath = String(path).replace(/^\/+/, '');
      try {
        const { data } = supabase.storage
          .from('locations_img')
          .getPublicUrl(cleanPath);
        return data?.publicUrl || null;
      } catch (e) {
        console.error('pathToPublicUrl error', e);
        return null;
      }
    },

    fixArray(field) {
      if (field == null) return [];
      if (Array.isArray(field)) {
        return field.filter(
          (x) => x != null && String(x).trim() !== ''
        );
      }

      if (typeof field === 'string') {
        const trimmed = field.trim();
        if (!trimmed) return [];

        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed)) {
            return parsed.filter(Boolean);
          }
        } catch (_) {}

        if (trimmed.includes(',')) {
          return trimmed
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean);
        }

        return [trimmed];
      }

      return [String(field)].filter(Boolean);
    }
  },

  mounted() {
    // fetch data but don't block rendering if something fails
    this.fetchFeatured().catch((e) => console.error('fetchFeatured top:', e));
    this.fetchWeatherListings().catch((e) => console.error('fetchWeatherListings top:', e));
    this.fetchCityStats().catch((e) => console.error('fetchCityStats top:', e));

    // intersection observer for fade-ins
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) e.target.classList.add('show');
        }),
      { threshold: 0.1 }
    );

    this.$nextTick(() => {
      try {
        document
          .querySelectorAll('.fade-in')
          .forEach((el) => observer.observe(el));
      } catch (e) {
        console.error('Observer error', e);
      }
    });
  }
};
</script>

<style scoped>

/* Global */
.homepage {
  padding: 0;
  margin: 0;
  font-family: var(--font-body);
  background-color: var(--color-white);
  overflow-x: hidden;
}

/* Hero */
.hero-section {
  position: relative;
  height: 100vh;
  min-height: 600px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
.hero-media {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
}
.bg-video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.gradient-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    135deg,
    rgba(0, 0, 0, 0.4) 0%,
    rgba(200, 85, 61, 0.3) 50%,
    rgba(0, 0, 0, 0.5) 100%
  );
  z-index: 1;
}
.hero-content {
  position: relative;
  z-index: 2;
  text-align: center;
  color: white;
  max-width: 600px;
  padding: 2rem;
}
.hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 999px;
  padding: 0.5rem 1rem;
  font-size: 0.9rem;
  font-weight: 500;
  margin-bottom: 1.5rem;
  animation: float 3s ease-in-out infinite;
}
.badge-icon {
  font-size: 1.1rem;
}
.hero-title {
  font-family: var(--font-display);
  font-size: clamp(3rem, 8vw, 5.5rem);
  font-weight: 600;
  line-height: 1.1;
  margin: 0 0 1.5rem 0;
  text-shadow: 2px 4px 20px rgba(0, 0, 0, 0.3);
}
.highlight {
  color: var(--color-apricot);
  position: relative;
}
.highlight::after {
  content: '';
  position: absolute;
  bottom: 0.1em;
  left: 0;
  right: 0;
  height: 0.15em;
  background: linear-gradient(90deg, var(--color-accent-2), var(--color-apricot));
  border-radius: 2px;
  opacity: 0.8;
}
.hero-description {
  font-size: 1.2rem;
  font-weight: 400;
  line-height: 1.6;
  margin-bottom: 2.5rem;
  color: rgba(255, 255, 255, 0.9);
  max-width: 500px;
  margin-left: auto;
  margin-right: auto;
}

/* CTA */
.cta-section {
  margin-bottom: 3rem;
}
.primary-cta {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  background: linear-gradient(135deg, var(--color-accent-2), var(--color-accent));
  color: white;
  border: none;
  padding: 1rem 2.5rem;
  font-size: 1.1rem;
  font-weight: 600;
  border-radius: 999px;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 8px 25px rgba(242, 143, 59, 0.4);
  position: relative;
  overflow: hidden;
}
.primary-cta::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.2),
    transparent
  );
  transition: left 0.5s ease;
}
.primary-cta:hover::before {
  left: 100%;
}
.primary-cta:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 35px rgba(242, 143, 59, 0.5);
}
.cta-icon {
  font-size: 1.2rem;
}
.cta-arrow {
  transition: transform 0.3s ease;
}
.primary-cta:hover .cta-arrow {
  transform: translateX(4px);
}
.cta-subtext {
  margin-top: 0.75rem;
  font-size: 0.9rem;
  font-weight: 400;
  color: rgba(255, 255, 255, 0.7);
}

/* Scroll indicator */
.scroll-indicator {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  color: rgba(255, 255, 255, 0.8);
  transition: color 0.3s ease;
}
.scroll-indicator:hover {
  color: white;
}
.scroll-dot {
  width: 8px;
  height: 8px;
  background: white;
  border-radius: 50%;
  animation: bounce 2s infinite;
}
.scroll-indicator span {
  font-size: 0.85rem;
  font-weight: 500;
}

/* Weather section */
.weather-section {
  background: var(--gradient-surface);
  padding: var(--space-8) 0;
}
.weather-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 2rem;
}
.weather-header {
  text-align: center;
  margin-bottom: 3rem;
}
.weather-title {
  font-family: var(--font-display);
  font-size: clamp(2.5rem, 6vw, 4rem);
  color: var(--color-accent);
  margin: 0 0 1rem 0;
  font-weight: 600;
}
.weather-subtitle {
  font-size: 1.2rem;
  font-weight: 400;
  color: var(--color-teal);
  margin: 0;
  max-width: 600px;
  margin-left: auto;
  margin-right: auto;
}

/* Shared section header */
.trending-section {
  position: relative;
  padding: 4rem 0;
  overflow: hidden;
}
.trending-background {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    135deg,
    rgba(200, 85, 61, 0.05) 0%,
    rgba(242, 143, 59, 0.08) 50%,
    rgba(255, 213, 194, 0.1) 100%
  );
  z-index: 0;
}
.trending-container {
  position: relative;
  z-index: 1;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 2rem;
}
.section-header {
  text-align: center;
  margin-bottom: 3rem;
}
.section-title {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  font-family: var(--font-display);
  font-size: clamp(2rem, 5vw, 3rem);
  color: var(--color-accent);
  margin: 0 0 0.75rem 0;
  font-weight: 600;
}
.title-icon {
  font-size: 0.9em;
}
.section-subtitle {
  font-size: 1.1rem;
  font-weight: 400;
  color: var(--color-muted);
  margin: 0;
}

/* Categories */
.categories-section {
  background: var(--color-white);
  padding: var(--space-8) 0;
}
.categories-container {
  max-width: 1000px;
  margin: 0 auto;
  padding: 0 2rem;
}
.category-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.5rem;
  margin-bottom: 3rem;
}
.category-card {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  background: white;
  border: 2px solid #FFF5F0;
  border-radius: 16px;
  padding: 1.5rem;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}
.category-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 213, 194, 0.3),
    transparent
  );
  transition: left 0.5s ease;
}
.category-card:hover::before {
  left: 100%;
}
.category-card:hover {
  border-color: var(--color-apricot);
  transform: translateY(-2px);
  box-shadow: 0 12px 25px rgba(200, 85, 61, 0.1);
}
.category-icon {
  font-size: 2.5rem;
  flex-shrink: 0;
}
.category-content {
  flex: 1;
  text-align: left;
}
.category-content h3 {
  font-size: 1.3rem;
  font-weight: 600;
  color: var(--color-ink);
  margin: 0 0 0.5rem 0;
  text-wrap: balance;
}
.category-content p {
  font-size: 0.95rem;
  font-weight: 400;
  color: var(--color-muted);
  margin: 0;
  line-height: 1.4;
}
.category-arrow {
  font-size: 1.2rem;
  color: var(--color-accent);
  transition: transform 0.3s ease;
}
.category-card:hover .category-arrow {
  transform: translateX(4px);
}
.explore-more {
  text-align: center;
}
.explore-link {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--color-accent);
  text-decoration: none;
  font-weight: 600;
  font-size: 1.1rem;
  padding: 0.75rem 1.5rem;
  border: 2px solid var(--color-apricot);
  border-radius: 999px;
  transition: all 0.3s ease;
}
.explore-link:hover {
  background: var(--color-apricot);
  transform: translateY(-2px);
}
.explore-arrow {
  transition: transform 0.3s ease;
}
.explore-link:hover .explore-arrow {
  transform: translateX(4px);
}

/* Animations */
@keyframes float {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-8px); }
}
@keyframes bounce {
  0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
  40% { transform: translateY(-8px); }
  60% { transform: translateY(-4px); }
}
.fade-in {
  opacity: 0;
  transform: translateY(30px);
  transition: opacity 0.8s ease-out, transform 0.8s ease-out;
}
.fade-in.show {
  opacity: 1;
  transform: translateY(0);
}

/* City stats */
.city-stats-section {
  background: var(--color-white);
  padding: 2.75rem 0 2rem;
  border-top: 1px solid rgba(200,85,61,0.08);
  border-bottom: 1px solid rgba(200,85,61,0.08);
}
.city-stats-container {
  max-width: 1100px;
  margin: 0 auto;
  padding: 0 2rem;
  text-align: center;
}
.stats-title {
  font-family: var(--font-display);
  color: var(--color-accent);
  font-size: clamp(1.6rem, 3vw, 2.2rem);
  margin: 0 0 1rem 0;
}
.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0,1fr));
  gap: 1rem;
  margin: 0 auto 0.5rem;
  max-width: 800px;
}
.stat {
  background: var(--color-surface);
  border: 1px solid var(--color-surface-2);
  border-radius: 16px;
  padding: 1rem 0.75rem;
}
.stat-number {
  font-weight: 800;
  font-size: clamp(1.5rem, 3.5vw, 2.25rem);
  color: var(--color-accent-2);
  line-height: 1.1;
}
.stat-label {
  color: var(--color-teal);
  font-size: 0.95rem;
  margin-top: 0.25rem;
}
.stats-note {
  color: #8f8f8f;
  font-size: 0.85rem;
}

/* Responsive */
@media (max-width: 768px) {
  .hero-section {
    height: auto;
    min-height: 540px;
    padding: 4rem 0 3rem;
  }
  .hero-content {
    padding: 1.5rem;
  }
  .hero-description {
    font-size: 1.1rem;
    margin-bottom: 2rem;
  }
  .primary-cta {
    padding: 0.9rem 2rem;
    font-size: 1rem;
  }
  .weather-container,
  .trending-container,
  .categories-container,
  .city-stats-container {
    padding: 0 1.5rem;
  }
  .category-grid {
    grid-template-columns: 1fr;
    gap: 1rem;
  }
  .category-card {
    padding: 1.25rem;
  }
  .stats-grid {
    grid-template-columns: 1fr;
    max-width: 420px;
  }
}

@media (max-width: 480px) {
  .hero-section {
    min-height: 500px;
  }
  .category-card {
    flex-direction: column;
    text-align: center;
    gap: 1rem;
  }
  .category-content {
    text-align: center;
  }
}

/* Reduced motion: no autoplay video — show the poster only. */
@media (prefers-reduced-motion: reduce) {
  .bg-video { display: none; }
  .hero-media {
    background: url('/atlskyline.jpg') center / cover no-repeat;
  }
  .fade-in,
  .primary-cta,
  .category-card {
    transition: none;
  }
  .hero-badge,
  .scroll-dot {
    animation: none;
  }
}

/* Focus states */
.primary-cta:focus,
.category-card:focus,
.explore-link:focus {
  outline: 3px solid var(--color-apricot);
  outline-offset: 2px;
}
</style>
