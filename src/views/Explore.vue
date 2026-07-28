<template>
  <div class="x-page">
    <!-- Hero -->
    <header class="hero fade-in">
      <!-- <div class="pill">🧭 Explore</div> -->
      <h1 class="page-title">
  Pick a Vibe — <span class="page-highlight">We’ll Show the Spots</span>
</h1>
<p class="page-subtitle">
  Browse by vibe, date type, or place type. Search to jump faster.
</p>

      <!-- Sticky toolbar -->
      <div class="toolbar">
        <div class="chips" role="tablist" aria-label="Explore groups">
          <button
            v-for="g in groups"
            :key="g.key"
            class="chip"
            :class="{ active: activeGroup === g.key }"
            role="tab"
            :aria-selected="activeGroup === g.key"
            @click="setGroup(g.key)"
          >
            <span class="c-emoji" aria-hidden="true">{{ g.emoji }}</span>{{ g.label }}
          </button>
        </div>

        <div class="search-wrap">
          <input
            v-model.trim="q"
            class="search"
            type="search"
            :placeholder="`Search ${groupsMap[activeGroup].label.toLowerCase()}…`"
            aria-label="Search categories"
          />
        </div>
      </div>
    </header>

    <!-- Featured (big tiles) -->
    <section v-if="featuredList.length" class="featured fade-in">
      <button
        v-for="(item, i) in featuredList"
        :key="'feat-' + i"
        class="feat-card"
        @click="goToCategory(activeGroup, item)"
        :aria-label="`Open ${item}`"
      >
        <div class="feat-img" :style="featBg(i)" aria-hidden="true">
          <div class="scrim"></div>
          <div class="badge">
            <span class="emoji">{{ emojiFor(item) }}</span>
            <span class="txt">{{ item }}</span>
          </div>
        </div>
      </button>
    </section>

    <!-- Grid for the rest -->
    <main class="grid-wrap fade-in">
      <div class="grid">
        <button
          v-for="item in remainderList"
          :key="activeGroup + '-' + item"
          class="category-card"
          @click="goToCategory(activeGroup, item)"
        >
          <span class="emoji">{{ emojiFor(item) }}</span>
          <span class="label">{{ item }}</span>
        </button>

        <p v-if="!remainderList.length" class="empty">
          No matches for “{{ q }}”.
        </p>
      </div>
    </main>

    <!-- Place Types quick-show (chip plate) when group=placeType -->
    <section v-if="activeGroup === 'placeType'" class="plate-section fade-in">
      <div class="section-header">
        <h2 class="section-title"><span class="icon">📍</span> Place Type Chips</h2>
        <button
          v-if="filteredCurrent.length > baseLimit"
          class="show-more"
          @click="expanded = !expanded"
        >
          {{ expanded ? 'Show less' : 'Show more' }}
        </button>
      </div>

      <div class="card-plate">
        <div class="chip-wrap">
          <button
            v-for="p in visiblePlaces"
            :key="'chip-' + p"
            class="chip-mini"
            @click="goToCategory('placeType', p)"
          >
            {{ p }}
          </button>
        </div>
      </div>
    </section>

    <!-- CTA -->
    <section class="cta fade-in">
      <div class="cta-card">
        <div class="cta-text">
          <h3>Want laser-accurate picks?</h3>
          <p>Run VibeMatch and we’ll tailor results to your mood, budget, and crew.</p>
        </div>
        <router-link to="/vibematch" class="cta-btn">Start VibeMatch →</router-link>
      </div>
    </section>
  </div>
</template>

<script>
export default {
  name: 'Explore',
  data() {
    return {
      // UI
      activeGroup: 'vibe', // 'vibe' | 'dateType' | 'placeType'
      q: '',
      expanded: false,
      baseLimit: 24,

      // Datasets
      vibes: [
        'Active','Artsy','Chill','Cultural','Foodie','Hidden gem','Historic','Luxury',
        'Nature','Quiet','Quirky','Romantic','Social','Sporty','Trendy','Late night'
      ],
      dateTypes: [
        'Solo','Date night','Friends','Family','First date','Second date','Group outing',
        'Tourists','Locals','Late night'
      ],
      placeTypes: [
        'arcade','art gallery','artesian market','arts and culture','bar','beach','bike path','book fair',
        'bookstore','boutique','board game Café','botanical garden','brewery','Café','cinema','club',
        'comedy club','cultural center','dance class','dessert spot','escape room','farmers market',
        'flea market','fitness studio','food hall','food truck','game night spot','garden','historic site',
        'hobby spot','hookah lounge','lake','live music venue','lounge','mediation studio','mini golf',
        'museum','outdoor market','painting class','park','picnic spot','pop-up shop','pottery studio',
        'restaurant','retail','rooftop','spa','sports and rec','street art walk','theater','trail',
        'trivia night venue','vintage shop','wine bar','zoo'
      ],
      groups: [
        { key: 'vibe', label: 'Vibes', emoji: '✨' },
        { key: 'dateType', label: 'Date Types', emoji: '❤️' },
        { key: 'placeType', label: 'Place Types', emoji: '📍' }
      ],

      // Optional curated featured + hero images (used if present)
      featuredByGroup: {
        vibe: ['Romantic', 'Foodie', 'Hidden gem'],
        dateType: ['First date', 'Date night', 'Friends'],
        placeType: ['rooftop', 'museum', 'wine bar']
      },
      heroImageMap: {
        Romantic: 'public/romantic.jpg',
        Foodie: 'public/foodie.jpg',
        'Hidden gem': 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?q=80&w=1600',
        'First date': 'public/firstdate.jpg',
        'Date night': 'public/datenight.jpg',
        Friends: 'public/friends.jpg',
        rooftop: 'public/rooftop.jpg',
        museum: 'public/museum.jpg',
        'wine bar': 'public/winebar.jpg'
      }
    };
  },
  computed: {
    groupsMap() {
      return this.groups.reduce((a, g) => (a[g.key] = g, a), {});
    },
    qLower() {
      return this.q.trim().toLowerCase();
    },
    currentList() {
      const map = { vibe: this.vibes, dateType: this.dateTypes, placeType: this.placeTypes };
      return map[this.activeGroup] || [];
    },
    filteredCurrent() {
      if (!this.qLower) return this.currentList;
      return this.currentList.filter(v => v.toLowerCase().includes(this.qLower));
    },
    featuredList() {
      const curated = this.featuredByGroup?.[this.activeGroup] || [];
      const visible = this.filteredCurrent;
      const curatedVisible = curated.filter(x => visible.includes(x)).slice(0, 3);
      if (curatedVisible.length) return curatedVisible;
      return visible.slice(0, 3);
    },
    remainderList() {
      const featuredSet = new Set(this.featuredList);
      return this.filteredCurrent.filter(v => !featuredSet.has(v));
    },
    visiblePlaces() {
      const list = this.filteredCurrent;
      return this.expanded ? list : list.slice(0, this.baseLimit);
    }
  },
  methods: {
    setGroup(key) {
      this.activeGroup = key;
      this.q = '';
      this.expanded = false;
    },
    goToCategory(filter, value) {
      this.$router.push({
        name: 'CategoryDirectory',
        query: { filter, value: encodeURIComponent(value) }
      });
    },
    emojiFor(label) {
      const key = String(label || '').toLowerCase();
      const map = {
        // vibes
        foodie: '🍽', chill: '😌', trendy: '🕶', artsy: '🎨', active: '🏃‍♀️',
        romantic: '💘', nature: '🌿', historic: '🏛', luxury: '💎', quirky: '🤪',
        social: '🥂', quiet: '🤫', sporty: '🏈', cultural: '🧠', 'hidden gem': '🕵️‍♀️',
        'late night': '🌙',
        // date types
        solo: '🧍‍♀️', 'date night': '❤️', friends: '👯‍♀️', family: '👨‍👩‍👧‍👦',
        'first date': '💞', 'second date': '💑', 'group outing': '👯‍♂️',
        tourists: '🧳', locals: '🏡',
        // place types
        bar: '🍸', restaurant: '🍽', museum: '🏛', 'live music venue': '🎶', 'wine bar': '🍷',
        default: '✨'
      };
      return map[key] || map.default;
    },
    featBg(i) {
      const label = this.featuredList[i];
      const img = this.heroImageMap?.[label];
      if (img) {
        return {
          backgroundImage: `url(${img})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        };
      }
      const palettes = [
        'linear-gradient(135deg, #FFEFE7, #FFF9F6)',
        'linear-gradient(135deg, #FFD5C2, #FFEFE7)',
        'linear-gradient(135deg, #FFF0EA, #FFE1D7)'
      ];
      return { backgroundImage: palettes[i % palettes.length] };
    }
  }
};
</script>

<style scoped>


.x-page {
  --bg1:#FFF9F6;
  --bg2:#FFEFE7;
  --accent:#C8553D;
  --accent2:#F28F3B;
  --text:#3a2a23;
  --muted:#666;
  --apricot:#FFD5C2;
  --border:rgba(200,85,61,.14);
  background: linear-gradient(135deg,var(--bg1),var(--bg2));
  min-height:100vh;
  padding: 1.75rem 1rem 3rem;
  color: var(--text);
}

/* hero */
.hero {
  text-align:center;
  max-width:1000px;
  margin:0 auto 1rem;
  display:grid;
  gap:.6rem;
}
.pill {
  display:inline-flex;
  gap:.4rem;
  align-items:center;
  background: rgba(255,255,255,.7);
  border:1px solid var(--border);
  padding:.35rem .7rem;
  border-radius:999px;
  color:var(--accent);
  font-weight:800;
}
.h1 {
  font-family:'TAN Headline', serif;
  font-size: clamp(2.1rem, 6vw, 3.4rem);
  color: var(--accent);
  margin:.4rem 0 0;
  line-height:1.05;
}
.sub {
  color:#588B8B;
  margin:0 auto .8rem;
  max-width:680px;
}

/* toolbar */
.toolbar {
  position: sticky;
  top: .5rem;
  z-index: 2;
  display:grid;
  gap:.8rem;
  justify-items:center;
  background: linear-gradient(180deg, rgba(255,239,231,.85), rgba(255,239,231,0));
  padding-bottom:.4rem;
}
.chips {
  display:flex;
  gap:.5rem;
  flex-wrap:wrap;
  justify-content:center;
}
.chip {
  display:inline-flex;
  align-items:center;
  gap:.5rem;
  padding:.55rem .9rem;
  border-radius:999px;
  border:1px solid var(--apricot);
  background:#fff;
  color:var(--accent);
  font-weight:800;
  cursor:pointer;
  transition: background .15s ease, transform .15s ease, box-shadow .15s ease;
  max-width: 100%;
}
.chip .c-emoji { font-size:1.05rem; }
.chip.active {
  background:var(--apricot);
  box-shadow:0 6px 16px rgba(0,0,0,.08);
}
.chip:hover { transform: translateY(-1px); }

.search-wrap { width:min(720px,100%); }
.search {
  width:100%;
  padding:.9rem 1rem;
  border-radius:12px;
  border:1px solid var(--apricot);
  background:#fff;
  font-size:1rem;
  box-shadow: 0 6px 16px rgba(0,0,0,.06);
}
.search::placeholder { color:#9a9a9a; }

/* featured */
.featured {
  max-width:1100px;
  margin:1.25rem auto 0;
  display:grid;
  gap:1rem;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
}
.feat-card {
  appearance:none;
  -webkit-appearance:none;
  border:0;
  padding:0;
  display:block;
  border-radius:18px;
  overflow:hidden;
  cursor:pointer;
  box-shadow: 0 10px 28px rgba(0,0,0,.08);
  background:transparent;
  transition: transform .18s ease, box-shadow .18s ease;
}
.feat-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 16px 40px rgba(0,0,0,.12);
}
.feat-img {
  position:relative;
  width: 100%;
  aspect-ratio: 16/9;
  background-size:cover;
  background-position:center;
  background-repeat: no-repeat;
}
.scrim {
  position:absolute;
  inset:0;
  background:linear-gradient(180deg,rgba(0,0,0,0) 30%, rgba(0,0,0,.55) 100%);
}
.badge {
  position:absolute;
  left:.9rem;
  bottom:.9rem;
  display:inline-flex;
  align-items:center;
  gap:.5rem;
  background: rgba(255,255,255,.92);
  border:1px solid rgba(200,85,61,.18);
  padding:.38rem .7rem;
  border-radius:12px;
  backdrop-filter: blur(4px);
  max-width: 80%;
}
.badge .emoji { font-size:1.05rem; }
.badge .txt {
  font-family:'Inter',system-ui,sans-serif;
  font-weight:800;
  letter-spacing:.2px;
  white-space: normal;         /* allow wrapping */
  line-height: 1.2;
}

/* grid */
.grid-wrap {
  max-width:1100px;
  margin:1rem auto 0;
}
.grid {
  display:grid;
  gap:1rem;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
}
.category-card {
  font-family:'Inter', system-ui, sans-serif;
  font-weight:600;
  display:flex;
  flex-direction:column;
  align-items:center;
  gap:.45rem;
  background:#fff;
  border:1px solid var(--border);
  border-radius:16px;
  padding:1rem;
  cursor:pointer;
  text-align:center;
  box-shadow: 0 8px 20px rgba(0,0,0,.06);
  transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease;
}
.category-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 12px 26px rgba(0,0,0,.12);
  border-color: rgba(200,85,61,.25);
}
.category-card .emoji { font-size:1.4rem; }
.category-card .label {
  font-weight:800;
  font-size:1rem;
  color:var(--text);
  text-wrap: balance;          /* nicer wrapping on multiple words */
  word-break: break-word;
}
.empty {
  grid-column:1 / -1;
  text-align:center;
  color:#888;
}

/* plate for place chips */
.plate-section {
  max-width:1100px;
  margin:1.2rem auto 0;
}
.section-header {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:.6rem;
  margin-bottom:.6rem;
}
.section-title {
  font-family:'TAN Headline', serif;
  display:flex;
  align-items:center;
  gap:.55rem;
  font-size: clamp(1.35rem, 3.2vw, 1.7rem);
  color: var(--accent);
  margin:0;
}
.icon { font-size:1.05em; }
.card-plate {
  background:#fff;
  border:1px solid var(--border);
  border-radius:16px;
  padding:.9rem;
  box-shadow: 0 8px 20px rgba(0,0,0,.06);
}
.chip-wrap {
  display:flex;
  flex-wrap:wrap;
  gap:.5rem;
}
.chip-mini {
  background: var(--apricot);
  color: var(--accent);
  border: 1px solid rgba(200,85,61,.18);
  padding: .34rem .6rem;
  border-radius: 999px;
  font-size: .9rem;
  font-weight: 800;
  cursor: pointer;
  transition: transform .15s ease, box-shadow .15s ease;
  max-width: 100%;
  white-space: normal;          /* allow multi-line place types */
}
.chip-mini:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 14px rgba(200,85,61,.18);
}
.show-more {
  background:#fff;
  border:1px solid var(--border);
  border-radius:12px;
  padding:.45rem .7rem;
  font-weight:800;
  color:var(--accent);
  cursor:pointer;
  transition: transform .15s ease, box-shadow .15s ease, background .15s ease;
}
.show-more:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 18px rgba(200,85,61,.12);
  background: var(--apricot);
}

/* CTA */
.cta {
  max-width:1100px;
  margin:1.5rem auto 0;
  padding:0 .25rem;
}
.cta-card {
  display:flex;
  gap:1rem;
  justify-content:space-between;
  align-items:center;
  background:#fff;
  border-radius:16px;
  border:1px solid var(--apricot);
  box-shadow:0 10px 28px rgba(0,0,0,.06);
  padding:1rem 1.25rem;
}
.cta-text h3 {
  margin:0;
  font-family:'Inter',system-ui,sans-serif;
  font-size:1.05rem;
  font-weight:800;
  color:#3a2a23;
}
.cta-text p {
  margin:.25rem 0 0;
  color:#6b6b6b;
}
.cta-btn {
  display:inline-flex;
  align-items:center;
  gap:.5rem;
  padding:.7rem 1rem;
  border-radius:999px;
  text-decoration:none;
  background: linear-gradient(135deg,#F28F3B,#C8553D);
  color:#fff;
  font-weight:800;
  box-shadow:0 10px 24px rgba(200,85,61,.28);
}

/* helpers */
.fade-in {
  opacity:0;
  transform: translateY(14px);
  animation: rise .5s ease-out forwards;
}
@keyframes rise {
  to {
    opacity:1;
    transform: translateY(0);
  }
}

/* ===== MOBILE TWEAKS ===== */
@media (max-width: 768px) {
  .x-page {
    padding: 1.5rem 0.9rem 2.5rem;
  }

  .toolbar {
    position: static;               /* avoid weird sticky overlap on small screens */
    background: transparent;
    padding-bottom: 0;
  }

  .chips {
    justify-content:flex-start;
  }

  .featured {
    grid-template-columns: 1fr;
  }

  .feat-img {
    aspect-ratio: 4/3;
  }

  .badge {
    max-width: 85%;
  }

  .badge .txt {
    font-size: 0.95rem;
  }

  .category-card {
    padding: 0.85rem 0.75rem;
  }

  .category-card .label {
    font-size: 0.95rem;
  }

  .cta-card {
    flex-direction: column;
    align-items: flex-start;
  }
}

@media (max-width: 480px) {
  .x-page {
    padding: 1.25rem 0.75rem 2.25rem;
  }

  .h1 {
    font-size: 2.1rem;
  }

  .badge {
    left: 0.75rem;
    right: 0.75rem;
    max-width: calc(100% - 1.5rem);
  }

  .badge .txt {
    text-align: left;
  }

  .grid {
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  }

  .chip-mini {
    font-size: 0.85rem;
  }
}
</style>

