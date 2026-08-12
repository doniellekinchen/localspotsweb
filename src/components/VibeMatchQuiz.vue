<template>
  <section class="quiz-section" aria-labelledby="quiz-title">
    <!-- header -->
<header class="quiz-header">
  <div>
    <!-- <span class="icon">✨</span> -->
    <h1 id="quiz-title" class="page-title">✨Find Your <span class="page-highlight">Vibe✨</span></h1>
    <p class="page-subtitle">Answer a few quick questions to get personalized matches.</p>
  </div>


      <div class="progress-wrap" v-if="questions && questions.length">
        <span class="progress-text">Step {{ Math.min(step + 1, totalSteps) }} of {{ totalSteps }}</span>
        <div class="progress-dots">
          <span v-for="i in totalSteps" :key="i" :class="['dot', { active: step + 1 === i }]" />
        </div>
      </div>
    </header>

    <!-- card -->
    <div class="quiz-card">
      <transition name="fade" mode="out-in">
        <!-- ============ STEP 0: LOCATION (new) ============ -->
        <div v-if="step === 0" key="loc" class="step location-step">
          <h2 class="step-title">Which area are you exploring?</h2>
          <p class="step-sub">Pick neighborhoods, suburbs, zones, use your location, or type a city.</p>

          <!-- segmented control -->
          <div class="segment">
            <button
              v-for="m in ['near','atlMetro','other']"
              :key="m"
              :class="['seg-btn', { active: locMode === m }]"
              @click="onModeChange(m)"
            >
              {{ m === 'near' ? 'Near me' : m === 'atlMetro' ? 'Atlanta Metro' : 'Other city' }}
            </button>
          </div>

          <!-- NEAR ME -->
          <div v-if="locMode==='near'" class="near-me">
            <p class="muted center">We’ll find great spots nearby using your location.</p>
            <button class="btn btn-primary" @click="useMyLocation" :disabled="busy">{{ busy ? 'Getting location…' : 'Use my location →' }}</button>
          </div>

          <!-- OTHER CITY -->
          <div v-if="locMode==='other'" class="other-city">
            <div class="search-input">
              <span class="search-ico">🔎</span>
              <input
                v-model="otherCity"
                class="input"
                placeholder="City or area (e.g., Athens, GA)"
                @keyup.enter="submitOtherCity"
              />
            </div>
            <button class="btn btn-primary" @click="submitOtherCity">Next →</button>
          </div>

          <!-- ATLANTA METRO -->
          <div v-if="locMode==='atlMetro'" class="atl-wrap">
            <!-- sub tabs -->
            <div class="subtabs">
              <button
                v-for="t in metroTabs"
                :key="t.key"
                :class="['subtab', { active: metroTab===t.key }]"
                @click="onMetroTab(t.key)"
              >
                {{ t.label }}
              </button>
            </div>

            <!-- filter within list -->
            <div class="search-input">
              <span class="search-ico">🔎</span>
              <input
                v-model="filterTerm"
                class="input"
                :placeholder="`Search ${metroTab==='zones' ? 'zones' : 'areas'}…`"
              />
            </div>

            <!-- selected tray -->
            <div v-if="selectedAreas.length || selectedZonesSelected.length" class="selected-tray">
              <span
                v-for="name in selectedZonesSelected"
                :key="'zone-'+name"
                class="sel-chip"
                @click="removeZone(name)"
                title="Remove zone"
              >
                {{ name }} ✕
              </span>
              <span
                v-for="name in selectedAreas"
                :key="'area-'+name"
                class="sel-chip"
                @click="toggleArea(name)"
                title="Remove"
              >
                {{ name }} ✕
              </span>
            </div>

            <!-- grid -->
            <div class="grid">
              <button
                v-for="name in visibleItems"
                :key="name"
                :class="['tile', { selected: isItemSelected(name) }]"
                @click="onTileClick(name)"
                :title="`Toggle ${name}`"
              >
                <span class="tile-ico">📍</span>
                <span class="tile-label">{{ name }}</span>
                <span v-if="isItemSelected(name)" class="check">✓</span>
              </button>
              <p v-if="!visibleItems.length" class="muted center">No matches. Try another term.</p>
            </div>

            <!-- overlay footer -->
            <div class="footer-bar">
              <div class="footer-note">
                <span>📌</span>
                <strong>{{ selectedCountText }}</strong>
              </div>
              <button class="btn btn-primary" :disabled="!selectedAreas.length" @click="submitAtlantaMetro">
                Continue →
              </button>
            </div>
          </div>
        </div>

        <!-- ============ STEPS 1..: QUESTIONS ============ -->
        <div
          v-else-if="currentQuestion"
          key="q"
          :class="['step', { 'vibe-step': step === vibeStep, 'budget-step': step === budgetStep }]"
        >
          <h2 class="step-title">{{ currentQuestion.question }}</h2>

          <div class="options-wrap">
            <button
              v-for="(option, index) in currentQuestion.options"
              :key="index"
              :class="['chip', { selected: isSelected(option) }]"
              @click="handleOptionClick(option)"
            >
              {{ option }}
            </button>
          </div>

          <div class="actions" v-if="step === vibeStep || step === budgetStep">
            <button class="btn btn-secondary" @click="step = Math.max(0, step - 1)">← Back</button>
            <button class="btn btn-primary" @click="submitMultiSelect">
              {{ step === budgetStep ? 'See my matches →' : 'Next →' }}
            </button>
          </div>
        </div>
      </transition>
    </div>
  </section>
</template>

<script>
/* Mapbox geocoding for "Other city" — enabled when VITE_MAPBOX_TOKEN is set */
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN || '';
const geocode = async (query) => {
  if (!MAPBOX_TOKEN) return null;
  try {
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${MAPBOX_TOKEN}&autocomplete=true&limit=1`;
    const res = await fetch(url);
    const json = await res.json();
    const f = json.features?.[0];
    return f ? { lat: f.center[1], lon: f.center[0], placeName: f.place_name } : null;
  } catch { return null; }
};

export default {
  name: 'VibeMatchQuiz',
  data() {
    return {
      step: 0,

      /* ----- LOCATION STEP STATE (new) ----- */
      busy: false,
      locMode: 'atlMetro',                 // 'near' | 'atlMetro' | 'other'
      metroTab: 'itp',                     // 'itp' | 'otp' | 'zones'
      otherCity: '',
      filterTerm: '',
      selectedAreas: [],
      ZONES: {
        'OTP – North': ['Sandy Springs','Dunwoody','Brookhaven','Chamblee','Doraville','Alpharetta','Roswell','Johns Creek','Peachtree Corners','Duluth','Norcross'],
        'OTP – West': ['Smyrna','Vinings','Marietta','Mableton'],
        'OTP – East': ['Decatur','Avondale Estates','Tucker','Stone Mountain'],
        'OTP – South': ['College Park','East Point','Hapeville','Forest Park'],
        ITP: ['Midtown','Old Fourth Ward','Inman Park','Buckhead','West Midtown','Downtown','Virginia-Highland','Edgewood','Grant Park','Little Five Points','Cabbagetown','Reynoldstown','Castleberry Hill','West End','Kirkwood'],
        OTP: ['Decatur','Avondale Estates','Brookhaven','Sandy Springs','Dunwoody','Chamblee','Doraville','Smyrna','Marietta','Vinings','Mableton','Alpharetta','Roswell','Johns Creek','Peachtree Corners','Duluth','Norcross','Tucker','Stone Mountain','College Park','East Point','Hapeville','Forest Park'],
        OTM: ['Dahlonega', 'Ball Ground', 'Monroe', 'Newnan', 'Braselton', 'Ringgold', 'Cleveland', 'Blue Ridge', 'Villa Rica', 'Dawsonville', 'Rabun Gap', 'Winder', 'Hartwell'],
      },

      /* ----- REST OF QUIZ ----- */
      answers: [],
      selectedMulti: [],
      vibeStep: 2,
      budgetStep: 3,
      questions: [
        { question: "Who are you with? Choose one.", options: ["Solo","Date Night","Family","Friends","First Date","Second Date","Group Outing","Tourist","Locals","Late Night"] },
        { question: "What's your vibe today? Choose many.", options: ["Foodie","Chill","Adventurous","Romantic","Arts & Culture","Trendy","Artsy","Nature","Historic","Luxury","Quirky","Quiet","Sporty","Cultural","Hidden Gem","Social","Active"] },
        { question: "What's your budget? Choose many", options: ["$","$$","$$$","$-$$","$$-$$$"] }
      ],

      /* ----- Outside-metro support ----- */
      outsideMode: false,
      outsideCities: ['Dahlonega','Ball Ground','Monroe','Newnan','Carrollton','Canton','Athens'], // extend as you like
      selectedOutside: [],
    };
  },

  computed: {
    totalSteps() { return this.questions.length + 1; },
    currentQuestion() { return this.questions[this.step - 1]; },

    metroTabs() {
      return [
        { key: 'itp', label: 'Neighborhoods (ITP)' },
        { key: 'otp', label: 'Suburbs (OTP)' },
        { key: 'zones', label: 'Quick Zones' },
        { key: 'otm', label: 'Outside Metro Atlanta (OTM)'},
      ];
    },

    listForCurrentTab() {
      if (this.metroTab === 'itp') return this.ZONES.ITP;
      if (this.metroTab === 'otp') return this.ZONES.OTP;
      if (this.metroTab === 'otm') return this.ZONES.OTM;
      return Object.keys(this.ZONES).filter(k => !['ITP','OTP'].includes(k));

    },

    visibleItems() {
      const list = this.listForCurrentTab || [];
      if (!this.filterTerm.trim()) return list;
      const t = this.filterTerm.toLowerCase();
      return list.filter(n => n.toLowerCase().includes(t));
    },

    selectedZonesSelected() {
      // Show fully-selected zones in the tray
      return Object.keys(this.ZONES)
        .filter(z => !['ITP','OTP'].includes(z))
        .filter(z => this.ZONES[z].every(a => this.selectedAreas.includes(a)));
    },

    selectedCountText() {
      const c = this.selectedAreas.length + (this.selectedOutside?.length || 0);
      return c ? `${c} selected` : 'Choose one or more areas';
    },
  },

  methods: {
    /* ---------- Location helpers ---------- */
    onModeChange(m) {
      this.locMode = m;
      this.filterTerm = '';
      this.metroTab = 'itp';
      this.selectedAreas = [];
      this.otherCity = '';
      // preserve outsideMode / selectedOutside intentionally (user may toggle separately)
    },
    onMetroTab(key) {
      this.metroTab = key;
      this.filterTerm = '';
    },
    isItemSelected(name) {
      if (this.metroTab === 'zones') {
        const members = this.ZONES[name] || [];
        return members.length && members.every(a => this.selectedAreas.includes(a));
      }
      return this.selectedAreas.includes(name);
    },
    toggleArea(name) {
      const i = this.selectedAreas.indexOf(name);
      if (i >= 0) this.selectedAreas.splice(i, 1);
      else this.selectedAreas.push(name);
    },
    onTileClick(name) {
      if (this.metroTab === 'zones') {
        const members = this.ZONES[name] || [];
        const hasAll = members.every(a => this.selectedAreas.includes(a));
        this.selectedAreas = hasAll
          ? this.selectedAreas.filter(a => !members.includes(a))
          : Array.from(new Set([...this.selectedAreas, ...members]));
      } else {
        this.toggleArea(name);
      }
    },

    toggleOutside(city) {
      const i = this.selectedOutside.indexOf(city);
      if (i >= 0) this.selectedOutside.splice(i,1);
      else this.selectedOutside.push(city);
    },

    removeZone(zName) {
      const members = this.ZONES[zName] || [];
      this.selectedAreas = this.selectedAreas.filter(a => !members.includes(a));
    },

    async useMyLocation() {
      if (!navigator.geolocation) {
        alert('Location is not supported in this browser.');
        return;
      }
      this.busy = true;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          this.busy = false;
          const { latitude, longitude } = pos.coords;
          // include outside selection if present
          const locationObj = { placeName: 'near-me', lat: latitude, lon: longitude };
          if (this.outsideMode && this.selectedOutside.length) {
            locationObj.outside = true;
            locationObj.outsideCities = this.selectedOutside.slice();
          }
          this.answers.push(locationObj);
          this.step++;
        },
        (err) => {
          this.busy = false;
          console.warn('Geolocation error:', err?.message);
          alert('Could not get your location. Try allowing permission or pick Atlanta Metro.');
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    },

    async submitOtherCity() {
      if (!this.otherCity.trim()) {
        alert('Please enter a city or area.');
        return;
      }
      let coords = null;
      if (MAPBOX_TOKEN) coords = await geocode(this.otherCity.trim());
      const loc = coords ? coords : { placeName: this.otherCity.trim() };
      if (this.outsideMode && this.selectedOutside.length) {
        loc.outside = true;
        loc.outsideCities = this.selectedOutside.slice();
      }
      this.answers.push(loc);
      this.step++;
    },

    // single, authoritative submit for metro/outside payload
    submitAtlantaMetro() {
      // allow outsideMode even if no selectedAreas (user might only want outside towns)
      if (!this.selectedAreas.length && !this.outsideMode) {
        alert('Choose at least one area or enable "Include locations outside Metro Atlanta".');
        return;
      }

      const payload = {
        placeName: this.selectedAreas.length ? this.selectedAreas.join(', ') : null,
        areas: this.selectedAreas.slice()
      };

      if (this.outsideMode && this.selectedOutside.length) {
        payload.outside = true;
        payload.outsideCities = this.selectedOutside.slice();
      }

      this.answers.push(payload);
      this.step++;
    },

    /* ---------- Quiz core ---------- */
    isSelected(option) { return this.selectedMulti.includes(option); },

    handleOptionClick(option) {
      if (this.step === this.vibeStep || this.step === this.budgetStep) {
        this.selectedMulti = this.selectedMulti.includes(option)
          ? this.selectedMulti.filter(o => o !== option)
          : [...this.selectedMulti, option];
      } else {
        this.answers.push(option);
        this.step++;
        this.selectedMulti = [];
      }
    },

    async submitMultiSelect() {
      if (!this.selectedMulti.length) {
        alert('Please select at least one option.');
        return;
      }
      this.answers.push(this.selectedMulti);
      this.step++;

      if (this.step > this.questions.length) {
        const [location, dateType, vibe, budget] = this.answers;
        const query = {
          dateType,
          vibe: JSON.stringify(vibe),
          budget: JSON.stringify(budget),
        };

        if (typeof location?.lat === 'number' && typeof location?.lon === 'number') {
          query.lat = location.lat;
          query.lon = location.lon;
        }

        if (location?.areas?.length) {
          query.location = 'Atlanta Metro';
          query.areas = location.areas.join(',');
        } else if (location?.placeName) {
          query.location = location.placeName;
        }

        // include outside data (CSV) if present
        if (location?.outside) {
          query.outside = '1';
          query.outsideCities = Array.isArray(location.outsideCities)
            ? location.outsideCities.join(',')
            : String(location.outsideCities || '');
        }

        this.$router.push({ name: 'VibeMatchResults', query });
      } else {
        this.selectedMulti = [];
      }
    },
  },
};
</script>


<style scoped>

html { -webkit-text-size-adjust: 100%; }


/* Mobile-first base (390px); min-width queries scale up. */
.quiz-section {
  min-height: 100svh;
  padding: 1rem 0.9rem calc(1.25rem + env(safe-area-inset-bottom));
  background: linear-gradient(135deg, var(--bg1) 0%, var(--bg2) 100%);
  font-family: var(--font-body);
  color: var(--text);
  display: grid;
  grid-template-rows: auto auto;
  gap: 0.75rem;
  position: relative;
  overflow-x: hidden;
}
@media (min-width: 641px) {
  .quiz-section { padding: 2.25rem 1.25rem 3rem; gap: 1rem; }
}

/* .title { display: flex; align-items: center; gap: .6rem; font-family: var(--font-display); font-size: clamp(2rem, 5vw, 3rem); color: var(--accent); margin: 0; font-weight: 700; text-shadow: 0 1px 0 rgba(255,255,255,.6); } */
.icon { font-size: 1.1em; }
/* .subtitle { margin: .25rem 0 0; color: var(--cyan); font-size: 1.05rem; font-weight: 400; } */

.progress-wrap { display: grid; gap: .4rem; justify-items: center; }
.progress-text { color: var(--muted); font-size: .95rem; }
.progress-dots { display: flex; gap: .4rem; align-items: center; }
.dot { width: 10px; height: 10px; border-radius: 50%; background: #e8e8e8; transition: background-color .3s, transform .3s; }
.dot.active { background: var(--accent-2); transform: scale(1.1); }

.quiz-card { align-self: start; max-width: 880px; margin: 0 auto; background: var(--color-white); border: 1px solid var(--border); border-radius: 20px; box-shadow: 0 12px 30px rgba(0,0,0,.08); padding: 1.25rem; }

.step { display: grid; gap: 1rem; }
.step-title { font-family: var(--font-display); font-size: var(--text-lg); color: var(--accent); margin: .25rem 0 .2rem; text-align: center; }
.step-sub { color: var(--muted); text-align: center; margin: -.5rem auto .25rem; }

/* segmented */
.segment{
  display: inline-flex;
  gap: .5rem;
  padding: .4rem;
  margin: .25rem auto 0;
  background: #FFEDE5;
  border: 1px solid #FFD9C8;
  border-radius: 999px;
  align-items: center;
  justify-content: center;
  width: auto;
}
.seg-btn{
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--color-accent-dark);
  font-weight: 800;
  padding: .55rem .9rem;
  border-radius: 999px;
  line-height: 1;
  cursor: pointer;
  transition: transform .12s ease, box-shadow .12s ease, background .12s ease, color .12s ease, border-color .12s ease;
}
.seg-btn:hover{ transform: translateY(-1px); }
.seg-btn.active{
  background: var(--color-white);
  color: var(--color-accent);
  border-color: rgba(200,85,61,.18);
  box-shadow: 0 6px 14px rgba(200,85,61,.12);
}

/* ===== Sub-tabs (ITP / OTP / Zones) ===== */
.subtabs{
  display:flex;
  justify-content:center;     /* center the group */
  flex-wrap:wrap;
  gap:.5rem;
  margin:.6rem 0 .2rem;
}

.subtab{
  appearance:none;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  min-height:44px;
  border:1px solid rgba(200,85,61,.18);
  background:var(--color-white);
  color:var(--color-accent);
  font-weight:800;
  padding:.45rem .85rem;
  border-radius:999px;
  line-height:1;
  cursor:pointer;
  transition:transform .12s ease, background .12s ease, box-shadow .12s ease, border-color .12s ease, color .12s ease;
}

.subtab:hover{ transform:translateY(-1px); background:#FFF5F0; }
.subtab.active{
  background:var(--color-apricot);               /* peach fill like mobile */
  border-color:var(--color-apricot);
  color:var(--color-accent-dark);
  box-shadow:0 6px 14px rgba(200,85,61,.12);
}

/* keyboard focus */
.subtab:focus-visible{
  outline:2px solid var(--color-accent-2);
  outline-offset:2px;
  box-shadow:0 0 0 2px var(--color-white), 0 0 0 4px var(--color-accent-2);
}


/* search input */
.search-input { display:flex; align-items:center; gap:.5rem; background:var(--color-white); border:1px solid #E9E2DF; border-radius:12px; padding:.5rem .6rem; }
.search-ico { opacity:.7; }
.input { flex:1; border:0; outline:0; font-size:16px; background:transparent; }

/* trays / grid */
.selected-tray { display:flex; flex-wrap:wrap; gap:.5rem; }
.sel-chip { background:#FFF1EA; border:1px solid rgba(200,85,61,.18); color:var(--color-accent); padding:.35rem .55rem; border-radius:999px; font-weight:700; cursor:pointer; }

.grid { display:grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap:.6rem; }
.tile { position:relative; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:.4rem; min-height:64px; padding: .8rem .6rem; border:1px solid var(--border); border-radius:14px; background:var(--color-white); cursor:pointer; }
.tile.selected { background:var(--color-accent); border-color:var(--color-accent); box-shadow: 0 8px 18px rgba(200,85,61,.25); }
.tile-ico { opacity:.8; }
.tile-label { font-weight:800; color:#1F2937; }
.tile.selected .tile-label, .tile.selected .tile-ico { color:var(--color-white); }
.check { position:absolute; top:8px; right:8px; font-size:.8rem; color:var(--color-white); background:var(--color-accent-dark); width:20px; height:20px; display:grid; place-items:center; border-radius:999px; }

.near-me, .other-city, .atl-wrap { display:grid; gap:.75rem; }
.center { text-align:center; }

/* footer */
.footer-bar {
  display:flex; align-items:center; justify-content:space-between;
  background:var(--color-surface); border:1px solid #FFE1D6; border-radius:14px; padding:.6rem .7rem;
}
.footer-note { display:flex; align-items:center; gap:.4rem; color:var(--color-accent-dark); }
/* Primary/secondary buttons use the global .btn system (style.css). */

/* options */
.options-wrap { display:grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap:.6rem; justify-self:center; }
.vibe-step .options-wrap { grid-template-columns: repeat(2, minmax(0,1fr)); gap:.6rem .8rem; }
@media (max-width: 360px) { .vibe-step .options-wrap { grid-template-columns:repeat(2,1fr); gap:.5rem .6rem; } }

.chip { display:inline-flex; align-items:center; justify-content:center; min-height:44px; padding:.7rem .9rem; border-radius:999px; border:1px solid rgba(200,85,61,.18); background:var(--color-white); color:var(--accent); font-weight:500; transition:.15s; box-shadow: 0 2px 8px rgba(0,0,0,.04); cursor:pointer; }
.chip:hover { transform: translateY(-1px); background:#FFF5F0; }
.chip.selected { background: var(--accent); color:var(--color-white); box-shadow: 0 8px 18px rgba(200,85,61,.25); }

.actions { margin-top:.25rem; display:flex; gap:.6rem; justify-content:center; flex-wrap:wrap; }

/* transitions */
.fade-enter-active, .fade-leave-active { transition: opacity .28s ease, transform .28s ease; }
.fade-enter-from, .fade-leave-to { opacity:0; transform: translateY(8px); }

/* ===== Mobile: keep the primary action reachable without scrolling =====
   Fixed (not sticky) because .quiz-section uses overflow-x:hidden, which makes
   it a scroll container and would break position:sticky. Fixed pins the bar to
   the viewport bottom and respects the iOS home-bar inset. */
@media (max-width: 640px) {
  .quiz-card { padding: 1rem; }

  /* Reserve room so the last content isn't hidden behind the fixed bar */
  .quiz-section { padding-bottom: calc(84px + env(safe-area-inset-bottom)); }

  .actions,
  .footer-bar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 20;
    margin: 0;
    background: var(--color-white);
    border-top: 1px solid var(--border);
    padding: 0.75rem 1rem calc(0.75rem + env(safe-area-inset-bottom));
    box-shadow: 0 -6px 18px rgba(0, 0, 0, 0.06);
  }
  .actions .btn,
  .footer-bar .btn { flex: 1; }
  .footer-bar { justify-content: space-between; gap: 0.75rem; }
}
</style>
