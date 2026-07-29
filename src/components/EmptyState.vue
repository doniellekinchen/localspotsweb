<template>
  <div class="empty-state" role="status">
    <p v-if="emoji" class="empty-state__emoji" aria-hidden="true">{{ emoji }}</p>
    <h2 class="empty-state__title">{{ title }}</h2>
    <p v-if="message" class="empty-state__msg">{{ message }}</p>

    <router-link
      v-if="actionTo && actionLabel"
      class="btn btn-primary empty-state__action"
      :to="actionTo"
    >{{ actionLabel }}</router-link>
    <button
      v-else-if="actionLabel"
      type="button"
      class="btn btn-primary empty-state__action"
      @click="$emit('action')"
    >{{ actionLabel }}</button>
  </div>
</template>

<script>
// One pattern for empty and error states: a short plain-language line and one
// action to move forward. Errors say what happened and what to do — no apology.
export default {
  name: 'EmptyState',
  props: {
    emoji: { type: String, default: '' },
    title: { type: String, required: true },
    message: { type: String, default: '' },
    actionLabel: { type: String, default: '' },
    actionTo: { type: [String, Object], default: null },
  },
  emits: ['action'],
};
</script>

<style scoped>
.empty-state {
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  text-align: center;
  max-width: 460px;
  margin: var(--space-7) auto;
  padding: 0 var(--space-4);
}
.empty-state__emoji {
  font-size: 2.4rem;
  margin: 0;
}
.empty-state__title {
  font-family: var(--font-display);
  font-size: var(--text-lg);
  color: var(--color-accent);
  margin: 0;
}
.empty-state__msg {
  color: var(--color-muted);
  margin: 0;
  line-height: 1.5;
}
.empty-state__action {
  margin-top: var(--space-2);
}
</style>
