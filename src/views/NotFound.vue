<template>
  <section class="notfound">
    <div class="nf-card">
      <div class="nf-badge">✨</div>
      <h1 class="nf-code">404</h1>
      <h2 class="nf-title">This spot isn't on the map</h2>
      <p class="nf-sub">
        The page you're looking for doesn't exist or has moved. Let's get you back to the good stuff.
      </p>
      <div class="nf-actions">
        <router-link to="/" class="nf-btn nf-btn-secondary">🏠 Home</router-link>
        <router-link to="/vibematch" class="nf-btn nf-btn-primary">🎯 Start VibeMatch</router-link>
      </div>
    </div>
  </section>
</template>

<script>
export default {
  name: 'NotFound'
};
</script>

<style scoped>
.notfound {
  --bg1: #FFF9F6; --bg2: #FFEFE7; --text: #333; --muted: #666;
  --accent: #C8553D; --accent-2: #F28F3B; --apricot: #FFD5C2;
  --border: rgba(200, 85, 61, 0.14);
  min-height: 80vh;
  display: grid;
  place-items: center;
  padding: 2.5rem 1.25rem;
  background: linear-gradient(135deg, var(--bg1) 0%, var(--bg2) 100%);
  font-family: 'Inter', system-ui, sans-serif;
  color: var(--text);
}
.nf-card {
  background: #fff;
  border: 1px solid var(--border);
  border-radius: 20px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.08);
  padding: 2.5rem 2rem;
  max-width: 520px;
  text-align: center;
}
.nf-badge {
  display: inline-grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 999px;
  background: var(--apricot);
  color: var(--accent);
  border: 1px solid var(--border);
  font-size: 1.4rem;
  margin-bottom: 1rem;
}
.nf-code {
  font-family: 'TAN Headline', serif;
  font-size: clamp(3rem, 10vw, 5rem);
  color: var(--accent);
  margin: 0;
  line-height: 1;
}
.nf-title {
  font-family: 'TAN Headline', serif;
  font-size: clamp(1.3rem, 4vw, 1.8rem);
  color: var(--accent);
  margin: 0.5rem 0 0.75rem;
}
.nf-sub {
  color: var(--muted);
  margin: 0 0 1.75rem;
  line-height: 1.5;
}
.nf-actions {
  display: flex;
  gap: 0.75rem;
  justify-content: center;
  flex-wrap: wrap;
}
.nf-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1.4rem;
  border-radius: 999px;
  font-weight: 600;
  text-decoration: none;
  border: 1px solid transparent;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.nf-btn:hover { transform: translateY(-1px); }
.nf-btn-primary {
  background: linear-gradient(135deg, var(--accent-2), var(--accent));
  color: #fff;
  box-shadow: 0 8px 22px rgba(242, 143, 59, 0.35);
}
.nf-btn-secondary {
  background: #fff;
  color: var(--accent);
  border-color: var(--border);
}
</style>
