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
            <div
              v-for="item in group"
              :key="item.id"
              class="card-wrapper fade-in"
            >
              <router-link
                :to="{ name: 'ListingDetails', params: { id: item.id } }"
                class="card"
              >
                <img
                  :src="getImageUrl(item)"
                  :alt="`${item.name} - ${item.placeType}`"
                  @error="handleImageError"
                />

                <h2 class="card-title" :title="item.name">
                  {{ item.name }}
                </h2>

                <div class="meta-info">
                  <span
                    class="location-badge"
                    v-if="item['city']"
                  >
                    📍 {{ item['city'] }}
                  </span>

                  <span class="price-badge">
                    {{ item.price || '$$' }}
                  </span>

                  <div class="vibe-tags">
                    <span
                      v-for="vibe in (item.vibe || ['vibe unknown'])"
                      :key="vibe"
                      class="vibe-tag"
                    >
                      {{ vibe }}
                    </span>
                  </div>
                </div>

                <!-- Optional description
                <p class="description">
                  {{ item.description || 'No description available.' }}
                </p>
                -->
              </router-link>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="no-results fade-in">
        <p>No listings found for this category.</p>
      </div>
    </div>
  </div>
</template>

<script>
import { supabase } from '../supabase'

const BUCKET = 'locations_img'

export default {
  name: 'CategoryDirectory',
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

    getImageUrl(item) {
      return (item.photos && item.photos[0]) || this.placeholderImage
    },

    handleImageError(e) {
      e.target.src = this.placeholderImage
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
  --bg1: #FFF9F6;
  --bg2: #FFEFE7;
  --accent: #C8553D;
  --accent-2: #F28F3B;
  --border: rgba(200, 85, 61, 0.14);

  min-height: 100vh;
  padding: 2.5rem 1.5rem 3rem;
  background: linear-gradient(135deg, var(--bg1) 0%, var(--bg2) 100%);
  color: #333;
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

/* Card wrapper */
.card-wrapper {
  min-width: 0;
  width: 100%;
  display: block;
}

/* Card itself */
.card {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background: #fff;
  border-radius: 18px;
  padding: 1rem;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.06);
  text-decoration: none;
  color: inherit;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 25px rgba(0, 0, 0, 0.08);
}

/* Card image */
.card img {
  width: 100%;
  height: 180px;
  object-fit: cover;
  object-position: 50% 25%;
  border-radius: 12px;
  margin-bottom: 0.6rem;
  transition: filter 0.3s ease;
}
.card:hover img {
  filter: brightness(1.05) saturate(1.12);
}

/* Card text */
.card-title {
  font-family: 'TAN Headline', serif;
  font-size: 1.1rem;
  margin: 0.2rem 0 0.15rem;
  font-weight: 700;
  color: var(--accent);
  /* prevent awkward clipping on narrow screens */
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card p {
  font-family: 'Inter', system-ui, sans-serif;
  font-weight: 400;
  margin: 0.25rem 0;
  font-size: 0.92rem;
  color: #555;
}

/* Meta row */
.meta-info {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  margin: 0.2rem 0 0.4rem 0;
  flex-wrap: wrap;
}

/* Location + price */
.location-badge {
  display: inline-flex;
  align-items: center;
  background: #f0f0f0;
  color: #666;
  padding: 0.2rem 0.5rem;
  border-radius: 999px;
  font-family: 'Inter', system-ui, sans-serif;
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.3px;
  flex-shrink: 0;
  border: 1px solid #ddd;
}

.price-badge {
  display: inline-flex;
  align-items: center;
  background: var(--accent);
  color: white;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  font-family: 'Inter', system-ui, sans-serif;
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.5px;
  flex-shrink: 0;
}

/* Vibes */
.vibe-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
  min-width: 0;
}

.vibe-tag {
  background: rgba(200, 85, 61, 0.1);
  color: var(--accent);
  padding: 0.2rem 0.5rem;
  border-radius: 999px;
  font-family: 'Inter', system-ui, sans-serif;
  font-size: 0.75rem;
  font-weight: 500;
  border: 1px solid rgba(200, 85, 61, 0.2);
  white-space: nowrap;
}

.description {
  font-size: 0.9rem;
  color: #555;
  line-height: 1.4;
  margin-top: 0.2rem;
}

/* No results */
.no-results {
  text-align: center;
  margin-top: 3rem;
  font-size: 1rem;
  color: #777;
}

/* Responsive */
@media (max-width: 768px) {
  .category-directory {
    padding: 2rem 1rem 2.5rem;
  }

  .result-section {
    margin-bottom: 2.5rem;
  }

  .result-grid {
    grid-template-columns: 1fr;
  }

  .card {
    padding: 0.85rem 0.9rem;
  }

  .card img {
    height: 160px;
  }

  .card-title {
    white-space: normal;
    /* allow wrapping on very small screens */
  }
}

@media (max-width: 480px) {
  .category-directory {
    padding: 1.75rem 0.85rem 2.25rem;
  }

  .card img {
    height: 150px;
  }

  .meta-info {
    gap: 0.4rem;
  }
}
</style>
