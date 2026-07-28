<template>
  <div class="listing-card">
    <router-link
      :to="{ name: 'ListingDetails', params: { id: listing.id } }"
      class="card-content"
    >
      <div class="img-wrap">
        <img
          :src="listing.photos?.[0] || placeholderImage"
          :alt="listing.name || 'Listing image'"
          @error="onImgError"
        />
      </div>

      <div class="info">
        <h2 class="name" :title="listing.name">{{ listing.name }}</h2>

        <div class="meta-row">
          <span class="price-pill">
            {{ listing.price || '$$' }}
          </span>

          <span
            v-if="listing.city"
            class="city-pill"
          >
            📍 {{ listing.city }}
          </span>
        </div>

        <p class="tags">
          {{ tagsText }}
        </p>
      </div>
    </router-link>

    <button
      class="favorite-btn"
      type="button"
      @click.stop="toggleFavorite"
      :aria-pressed="isFav.toString()"
      :aria-label="isFav ? 'Remove from favorites' : 'Add to favorites'"
    >
      {{ isFav ? '💖' : '🤍' }}
    </button>
  </div>
</template>

<script>
export default {
  name: 'ListingCard',
  props: {
    listing: {
      type: Object,
      required: true
    },
    favorites: {
      type: Array,
      default: () => []
    }
  },
  emits: ['update:favorites'],
  data() {
    return {
      placeholderImage:
        'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg'
    };
  },
  computed: {
    isFav() {
      return Array.isArray(this.favorites)
        ? this.favorites.includes(this.listing.id)
        : false;
    },
    tagsText() {
      const v = this.listing?.vibe;
      if (Array.isArray(v)) return v.join(', ');
      if (typeof v === 'string' && v.trim()) return v;
      return 'Vibe coming soon';
    }
  },
  methods: {
    toggleFavorite() {
      const current = Array.isArray(this.favorites) ? [...this.favorites] : [];
      const idx = current.indexOf(this.listing.id);

      if (idx > -1) {
        current.splice(idx, 1);
      } else {
        current.push(this.listing.id);
      }

      try {
        localStorage.setItem('favorites', JSON.stringify(current));
      } catch (e) {
        console.warn('Failed to persist favorites:', e);
      }

      this.$emit('update:favorites', current);
    },
    onImgError(e) {
      e.target.src = this.placeholderImage;
    }
  }
};
</script>

<style scoped>

.listing-card {
  --accent: #C8553D;
  --accent-2: #F28F3B;
  --border: rgba(200, 85, 61, 0.14);

  position: relative;
  border-radius: 16px;
  overflow: hidden;
  background: #fff;
  border: 1px solid var(--border);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.06);
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}

.listing-card:hover {
  transform: translateY(-3px);
  border-color: rgba(200, 85, 61, 0.25);
  box-shadow: 0 12px 26px rgba(0, 0, 0, 0.1);
}

.card-content {
  display: block;
  text-decoration: none;
  color: inherit;
}

/* Image */
.img-wrap {
  width: 100%;
  height: 180px;
  overflow: hidden;
  background: #f6f6f6;
}
.img-wrap img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

/* Info */
.info {
  padding: 0.8rem 0.9rem 1rem;
  font-family: 'Inter', system-ui, sans-serif;
}

.name {
  margin: 0 0 0.35rem 0;
  font-family: 'TAN Headline', serif;
  font-size: 1.05rem;
  color: var(--accent);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.meta-row {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin-bottom: 0.4rem;
  flex-wrap: wrap;
}

.price-pill {
  display: inline-flex;
  align-items: center;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  background: #fff7f2;
  color: var(--accent);
  font-size: 0.8rem;
  font-weight: 700;
  border: 1px solid rgba(200, 85, 61, 0.18);
}

.city-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  background: #f3f3f3;
  color: #666;
  font-size: 0.75rem;
  font-weight: 500;
}

.tags {
  margin: 0;
  font-size: 0.85rem;
  color: #777;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Favorite button */
.favorite-btn {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  background: #ffffff;
  border: 1px solid rgba(0,0,0,0.06);
  border-radius: 999px;
  padding: 0.35rem 0.4rem;
  font-size: 1.4rem;
  cursor: pointer;
  box-shadow: 0 4px 10px rgba(0,0,0,0.16);
  z-index: 2;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.favorite-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 14px rgba(0,0,0,0.2);
}
</style>
