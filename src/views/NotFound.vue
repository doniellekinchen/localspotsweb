<template>
  <section class="notfound">
    <EmptyState
      emoji="🧭"
      title="This spot isn't on the map"
      message="The page you're looking for doesn't exist or moved. Let's get you back."
      action-label="Back to home"
      action-to="/"
    />
    <router-link class="btn btn-text notfound__alt" to="/vibematch">Or start VibeMatch →</router-link>
  </section>
</template>

<script>
import EmptyState from '../components/EmptyState.vue';

export default {
  name: 'NotFound',
  components: { EmptyState },
};
</script>

<style scoped>
.notfound {
  min-height: 80vh;
  display: grid;
  place-items: center;
  align-content: center;
  gap: var(--space-2);
  background: var(--gradient-surface);
  padding: var(--space-6) var(--space-4);
}
.notfound__alt {
  margin-top: calc(-1 * var(--space-2));
}
</style>
