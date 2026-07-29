<template>
  <div class="category-directory">
    <h1 class="category-title fade-in">{{ title }}</h1>

    <div v-if="loading" class="loading fade-in">
      <p>Loading listings...</p>
      <div class="spinner"></div>
    </div>

    <div v-else>
      <div v-if="filteredListings.length">
        <div
          v-for="(group, type) in groupedListings"
          :key="type"
          class="result-section fade-in"
        >
          <h2 class="place-type-heading">{{ formatPlaceType(type) }}</h2>

          <div class="result-grid">
            <VenueCard
              v-for="item in group"
              :key="item.id"
              class="fade-in"
              :venue="item"
              :to="{ name: 'ListingDetails', params: { id: item.id } }"
              :show-type="false"
            />
          </div>
        </div>
      </div>

      <EmptyState
        v-else
        emoji="🔍"
        title="Nothing here yet"
        message="We haven't added spots for this category yet. Try another, or run VibeMatch."
        action-label="Start VibeMatch"
        action-to="/vibematch"
      />
    </div>
  </div>
</template>

<script>
import { supabase } from '../supabase'
import VenueCard from '../components/VenueCard.vue'
import EmptyState from '../components/EmptyState.vue'

const BUCKET = 'locations_img'

export default {
  name: 'CategoryDirectory',
  components: { VenueCard, EmptyState },
  data() {
    return {
      listings: [],
      placeholderImage: '/atlskyline.jpg',
      loading: true,
      filter: '',
      value: '',
    }
  },
  computed: {
    title() {
      const v = this.value || ''
      return v ? v.charAt(0).toUpperCase() + v.slice(1) : 'Results'
    },
    filteredListings() {
      return this.listings
    },
    groupedListings() {
      const groups = {}
      this.filteredListings.forEach((item) => {
        const pt = Array.isArray(item.placeType)
          ? (item.placeType[0] || 'Other')
          : (item.placeType || 'Other')
        if (!groups[pt]) groups[pt] = []
        groups[pt].push(item)
      })
      return groups
    },
  },
  async created() {
    const { filter, value } = this.$route.query
    this.filter = filter || ''
    this.value = decodeURIComponent(value || '')

    // Base select (only fields you render)
    let q = supabase
      .from('atl_locations4')
      .select('id,name,price,vibe,"placeType","dateType",city,image,description')

    // Apply coarse server-side filter
    if (this.filter === 'vibe') {
      q = q.not('vibe', 'is', null)
    } else if (this.filter === 'dateType') {
      q = q.not('dateType', 'is', null)
    } else if (this.filter === 'placeType') {
      q = q.not('placeType', 'is', null)
    } else {
      q = q.limit(60)
    }

    q = q.order('name', { ascending: true })

    const { data, error } = await q
    if (error) {
      console.error('Error loading listings:', error.message)
      this.loading = false
      return
    }

    // Normalize rows
    let rows = (data || []).map((item) => {
      item.vibe     = this.fixArray(item.vibe)
      item.dateType = this.fixArray(item.dateType)
      item.tags     = this.fixArray(item.tags)
      item.photos   = this.processPhotos(item.image)
      // resolved URL or null → VenueCard shows the branded fallback when null
      item.image    = item.photos[0] || null
      return item
    })

    // Client-side robust matching
    const needle = this.value.trim().toLowerCase()

    if (needle) {
      if (this.filter === 'vibe') {
        rows = rows.filter((item) =>
          item.vibe.some((v) => String(v).trim().toLowerCase() === needle)
        )
      } else if (this.filter === 'dateType') {
        rows = rows.filter((item) =>
          item.dateType.some((d) => String(d).trim().toLowerCase() === needle)
        )
      } else if (this.filter === 'placeType') {
        rows = rows.filter((item) =>
          String(
            Array.isArray(item.placeType) ? item.placeType[0] : item.placeType ?? ''
          )
            .trim()
            .toLowerCase() === needle
        )
      }
    }

    this.listings = rows
    this.loading = false
  },
  methods: {
    // Convert Supabase Storage path -> public URL
    pathToPublicUrl(path) {
      if (!path) return this.placeholderImage
      let cleanPath = String(path).replace(/^\/+/, '')
      cleanPath = cleanPath.replace(new RegExp(`^${BUCKET}/`), '')
      const { data } = supabase.storage.from(BUCKET).getPublicUrl(cleanPath)
      return data?.publicUrl || this.placeholderImage
    },

    // Turn image field into array of displayable URLs
    processPhotos(photosField) {
      const photos = this.fixArray(photosField)
      return photos
        .map((p) => {
          if (!p || typeof p !== 'string') return null
          if (/^https?:\/\//i.test(p)) return p
          return this.pathToPublicUrl(p)
        })
        .filter(Boolean)
    },

    // Robust array normalizer (handles null, string, csv, json, array)
    fixArray(field) {
      if (field == null) return []
      if (Array.isArray(field)) return field.filter((x) => x && String(x).trim() !== '')
      if (typeof field === 'string') {
        const trimmed = field.trim()
        if (!trimmed) return []
        try {
          const parsed = JSON.parse(trimmed)
          if (Array.isArray(parsed)) return parsed.filter(Boolean)
        } catch (_) {}
        if (trimmed.includes(',')) {
          return trimmed
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean)
        }
        return [trimmed]
      }
      return [String(field)].filter(Boolean)
    },

    formatPlaceType(type) {
      const icons = {
        restaurant: '🍽',
        park: '🏞',
        spa: '💆',
        cafe: '☕',
        museum: '🏛',
        bar: '🍹',
        'art gallery': '🎨',
      }
      return `${icons[String(type).toLowerCase()] || '📍'} ${type}`
    },
  },
}
</script>

<style scoped>

.category-directory {
  
  
  
  
  

  min-height: 100vh;
  padding: 2.5rem 1.5rem 3rem;
  background: linear-gradient(135deg, var(--bg1) 0%, var(--bg2) 100%);
  color: var(--color-ink);
  font-family: 'Inter', system-ui, sans-serif;
}

/* Page title */
.category-title {
  font-family: 'TAN Headline', serif;
  font-size: clamp(2rem, 5vw, 2.8rem);
  color: var(--accent);
  text-align: center;
  margin-bottom: 2.5rem;
  font-weight: 700;
}

/* Loading state */
.loading {
  text-align: center;
  margin-top: 4rem;
  color: #888;
}
.spinner {
  width: 32px;
  height: 32px;
  border: 4px solid #eee;
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 1rem auto;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* Section grouping */
.result-section {
  max-width: 1200px;
  margin: 0 auto 3.5rem;
}

/* Place type headings */
.place-type-heading {
  font-family: 'TAN Headline', serif;
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--accent);
  margin-bottom: 1rem;
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

/* Grid */
.result-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 1.25rem;
  align-items: stretch;
}

/* Responsive */
@media (max-width: 768px) {
  .category-directory {
    padding: var(--space-6) var(--space-4) var(--space-7);
  }
  .result-section {
    margin-bottom: var(--space-6);
  }
  .result-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .category-directory {
    padding: var(--space-5) var(--space-3) var(--space-6);
  }
}
</style>
