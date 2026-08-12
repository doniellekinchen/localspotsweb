<template>
  <div class="vibematch-page">
    <VibeMatchQuiz />
  </div>
</template>

<script>
import VibeMatchQuiz from '../components/VibeMatchQuiz.vue'

export default {
  name: 'VibeMatch',
  components: {
    VibeMatchQuiz
  }
}
</script>

<style scoped>
.vibematch-page {
  min-height: 100vh;
  background: linear-gradient(135deg, var(--color-surface), var(--color-surface-2));
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 1.5rem 1rem 3rem;
  /* max-width: 600px;
  margin: 0 auto; */
}

/* Mobile adjustments */
@media (max-width: 768px) {
  .vibematch-page {
    padding: 1rem;
    max-width: 100%;
  }
}
</style>
