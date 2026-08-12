<template>
  <component
    :is="to ? 'router-link' : 'div'"
    :to="to || undefined"
    class="venue-card"
  >
    <div class="venue-card__media">
      <!-- STATE 1: real photo -->
      <img
        v-if="imageUrl"
        class="venue-card__img"
        :src="imageUrl"
        :alt="venue.name || 'Venue photo'"
        :loading="eager ? 'eager' : 'lazy'"
        decoding="async"
      />

      <!-- STATE 2: branded category fallback (textless SVG per placeType + HTML label) -->
      <div
        v-else
        class="venue-card__fallback"
        :style="{ backgroundImage: `url(${fallbackSvg})` }"
      >
        <slot name="media-fallback">
          <span class="venue-card__fallback-label">{{ fallbackLabel }}</span>
        </slot>
      </div>

      <span v-if="priceLabel" class="venue-card__price">{{ priceLabel }}</span>

      <button
        v-if="showSave"
        type="button"
        class="venue-card__save"
        :class="{ 'is-saved': saved }"
        :aria-pressed="saved ? 'true' : 'false'"
        :title="saved ? 'Remove from saved' : 'Save this spot'"
        @click.stop.prevent="$emit('save', venue.id)"
      >{{ saved ? '♥' : '♡' }}</button>
    </div>

    <div class="venue-card__body">
      <h3 class="venue-card__title" :title="venue.name">{{ venue.name }}</h3>
      <p v-if="vibesText" class="venue-card__meta">{{ vibesText }}</p>
      <p v-if="showDescription" class="venue-card__desc">
        {{ venue.description || 'No description available.' }}
      </p>
      <span v-if="showType && placeTypeLabel" class="venue-card__type">{{ placeTypeLabel }}</span>
    </div>
  </component>
</template>

<script>
// placeTypes with a dedicated branded fallback card in /public/fallbacks/.
// Anything else falls back to generic.svg.
const KNOWN_FALLBACKS = ['restaurant', 'park', 'spa', 'cafe', 'museum', 'bar', 'art gallery'];

export default {
  name: 'VenueCard',
  props: {
    venue: { type: Object, required: true },
    // Router target; defaults to the listing detail page for this venue.
    to: {
      type: [Object, String],
      default: null,
    },
    showSave: { type: Boolean, default: false },
    saved: { type: Boolean, default: false },
    showDescription: { type: Boolean, default: false },
    showType: { type: Boolean, default: true },
    eager: { type: Boolean, default: false },
  },
  emits: ['save'],
  computed: {
    // Callers pass a ready URL (or null). Null → branded fallback state.
    imageUrl() {
      const v = this.venue || {};
      return v.photos?.[0] || v.image || null;
    },
    priceLabel() {
      return this.venue?.price || '';
    },
    placeTypeLabel() {
      const t = this.venue?.placeType;
      if (Array.isArray(t)) return t[0] || '';
      return t || '';
    },
    vibesText() {
      const raw = this.venue?.vibe ?? this.venue?.vibes ?? '';
      const arr = Array.isArray(raw)
        ? raw
        : String(raw).split(/[|,]\s*/).filter(Boolean);
      return arr.join(', ');
    },
    // Raw placeType, normalized (trim + lowercase) for lookup.
    fallbackKey() {
      return String(this.placeTypeLabel || '').trim().toLowerCase();
    },
    // The branded category SVG for this venue's placeType, else the generic card.
    fallbackSvg() {
      const slug = KNOWN_FALLBACKS.includes(this.fallbackKey)
        ? this.fallbackKey.replace(/\s+/g, '-')
        : 'generic';
      return `/fallbacks/${slug}.svg`;
    },
    // Category name overlaid on the card, sentence case. Brand name when unknown.
    fallbackLabel() {
      const s = String(this.placeTypeLabel || '').trim();
      return s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : 'WBITC';
    },
  },
};
</script>

<style scoped>
.venue-card {
  display: grid;
  grid-template-rows: auto 1fr;
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
  overflow: hidden;
  text-decoration: none;
  color: inherit;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}
.venue-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-md);
  border-color: rgba(200, 85, 61, 0.25);
}

/* ----- Media (fixed ratio for uniform cards) ----- */
.venue-card__media {
  position: relative;
  aspect-ratio: 16 / 9;
  background: var(--color-surface-2);
}
.venue-card__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.35s ease;
}
.venue-card:hover .venue-card__img {
  transform: scale(1.03);
}

/* Branded category fallback (state 2): textless SVG background + HTML label.
   The category name is overlaid here (real TAN Headline) so the SVGs stay
   textless — see /public/fallbacks/. */
.venue-card__fallback {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: flex-end;
  background-color: var(--color-surface-2); /* shows if the SVG fails to load */
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}
.venue-card__fallback-label {
  font-family: var(--font-display);
  font-size: var(--text-md);
  line-height: 1.1;
  color: var(--color-accent-dark);
  padding: var(--space-3);
}

/* Price badge */
.venue-card__price {
  position: absolute;
  bottom: var(--space-2);
  right: var(--space-2);
  padding: 0.32rem 0.56rem;
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  font-weight: 600;
  background: var(--color-white);
  color: var(--color-accent);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-sm);
}

/* Save (heart) */
.venue-card__save {
  position: absolute;
  top: var(--space-2);
  left: var(--space-2);
  width: 44px;
  height: 44px;
  border-radius: var(--radius-pill);
  display: grid;
  place-items: center;
  background: rgba(255, 255, 255, 0.92);
  color: var(--color-accent);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-sm);
  font-size: 1.1rem;
  line-height: 1;
  cursor: pointer;
  z-index: 2;
  transition: transform 0.12s ease, background 0.12s ease;
}
.venue-card__save:hover {
  transform: translateY(-1px);
  background: var(--color-white);
}
.venue-card__save.is-saved {
  background: var(--color-accent);
  color: var(--color-white);
  border-color: var(--color-accent);
}
.venue-card__save:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

/* ----- Body ----- */
.venue-card__body {
  padding: var(--space-3) var(--space-4) var(--space-4);
  display: grid;
  gap: 0.35rem;
}
.venue-card__title {
  font-family: var(--font-display);
  font-size: var(--text-md);
  font-weight: 600;
  color: var(--color-ink);
  margin: 0;
  line-height: 1.2;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.venue-card__meta {
  margin: 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
}
.venue-card__desc {
  margin: 0;
  color: var(--color-muted-2);
  font-size: var(--text-sm);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.venue-card__type {
  justify-self: start;
  margin-top: 0.15rem;
  padding: 0.18rem 0.5rem;
  border-radius: var(--radius-pill);
  background: var(--color-apricot);
  color: var(--color-accent);
  font-size: var(--text-xs);
  font-weight: 600;
  text-transform: capitalize;
}
</style>
