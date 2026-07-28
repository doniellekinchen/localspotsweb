<template>
  <div id="app" class="app-shell">
    <NavBar />
    <main class="app-main">
      <router-view />
    </main>
    <AppFooter />
  </div>
</template>

<script>
import NavBar from './components/NavBar.vue';
import AppFooter from './components/AppFooter.vue';

export default {
  name: 'App',
  components: {
    NavBar,
    AppFooter,
  },
};
</script>

<style>
/* ---------- Design tokens ---------- */
:root {
  --bg1:#FFF9F6; --bg2:#FFEFE7; --text:#333; --muted:#666; --muted-2:#8a8a8a;
  --accent:#C8553D; --accent-2:#F28F3B; --cyan:#588B8B; --apricot:#FFD5C2;
  --chip-bg:#FFF1EC; --border:rgba(200,85,61,0.14);

  /* breakpoints */
  --bp-sm: 480px;
  --bp-md: 640px;
  --bp-lg: 1024px;
}

/* ---------- Global reset / base ---------- */
*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body,
#app {
  margin: 0;
  padding: 0;
  width: 100%;
  min-height: 100%;
  overflow-x: hidden;
  font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
}

body {
  background: linear-gradient(135deg, #FFF9F6 0%, #FFEFE7 100%);
}

/* keep old homepage overflow protection */
.homepage {
  overflow-x: hidden;
  width: 100%;
  max-width: 100vw;
}

/* ---------- App layout shell (nav + main + footer) ---------- */
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-main {
  flex: 1;
  width: 100%;
}

/* ---------- Reusable layout helpers ---------- */

/* Use this on any page root: <section class="page">… */
.page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2.5rem 2rem;
}

/* Use this on any card grid: <div class="card-grid">…cards… */
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1rem;
}

/* Global buttons you can reuse */
.btn-primary,
.btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.75rem 1.2rem;
  border-radius: 999px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  text-decoration: none;
}

.btn-primary {
  background: linear-gradient(135deg, var(--accent-2), var(--accent));
  color: #fff;
}

.btn-secondary {
  background: #fff;
  color: var(--accent);
  border-color: var(--border);
}

/* ---------- Global mobile behavior ---------- */

/* Tablets / phones */
@media (max-width: 768px) {
  .page {
    padding: 1.5rem 1rem;
  }

  /* Any grid using this class becomes single-column on mobile */
  .card-grid {
    grid-template-columns: 1fr;
  }

  /* Shared button behaviors; also target your existing CTA classes */
  .btn-primary,
  .btn-secondary,
  .primary-cta,
  .share-btn,
  .share-menu-trigger {
    width: 100%;
    justify-content: center;
  }

  /* Heading defaults; your scoped overrides can still tweak these */
  .title {
    font-size: 2rem;
  }
}

/* Very small phones */
@media (max-width: 480px) {
  .page {
    padding: 1.25rem 0.75rem;
  }
}
</style>
