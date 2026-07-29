<template>
  <section class="auth-page">
    <div class="auth-card">
      <div class="auth-brand">
        <span class="auth-badge">✨</span>
        We Be In The City
      </div>

      <div class="auth-tabs" role="tablist">
        <button
          :class="['auth-tab', { active: mode === 'signin' }]"
          role="tab"
          :aria-selected="mode === 'signin'"
          @click="switchMode('signin')"
        >
          Sign in
        </button>
        <button
          :class="['auth-tab', { active: mode === 'signup' }]"
          role="tab"
          :aria-selected="mode === 'signup'"
          @click="switchMode('signup')"
        >
          Create account
        </button>
      </div>

      <form class="auth-form" @submit.prevent="submit">
        <label v-if="mode === 'signup'" class="field">
          <span class="field-label">Display name</span>
          <input
            v-model.trim="displayName"
            type="text"
            autocomplete="nickname"
            placeholder="What should we call you?"
          />
        </label>

        <label class="field">
          <span class="field-label">Email</span>
          <input
            v-model.trim="email"
            type="email"
            required
            autocomplete="email"
            placeholder="you@example.com"
          />
        </label>

        <label class="field">
          <span class="field-label">Password</span>
          <input
            v-model="password"
            type="password"
            required
            minlength="6"
            :autocomplete="mode === 'signup' ? 'new-password' : 'current-password'"
            placeholder="At least 6 characters"
          />
        </label>

        <p v-if="error" class="auth-error">{{ error }}</p>
        <p v-if="notice" class="auth-notice">{{ notice }}</p>

        <button class="auth-submit" type="submit" :disabled="busy">
          {{ busy ? 'Please wait…' : (mode === 'signin' ? 'Sign in' : 'Create account') }}
        </button>
      </form>

      <p class="auth-foot">
        <router-link to="/">← Back to home</router-link>
      </p>
    </div>
  </section>
</template>

<script>
import { useAuth } from '../composables/useAuth';

export default {
  name: 'AuthView',
  setup() {
    const { signIn, signUp } = useAuth();
    return { signIn, signUp };
  },
  data() {
    return {
      mode: this.$route.query.mode === 'signup' ? 'signup' : 'signin',
      email: '',
      password: '',
      displayName: '',
      error: '',
      notice: '',
      busy: false,
    };
  },
  methods: {
    switchMode(m) {
      this.mode = m;
      this.error = '';
      this.notice = '';
    },
    redirectAfterAuth() {
      const target = this.$route.query.redirect || '/favorites';
      this.$router.replace(String(target));
    },
    async submit() {
      this.error = '';
      this.notice = '';
      this.busy = true;
      try {
        if (this.mode === 'signin') {
          const { error } = await this.signIn(this.email, this.password);
          if (error) {
            this.error = error.message || 'Could not sign in.';
            return;
          }
          this.redirectAfterAuth();
        } else {
          const { data, error } = await this.signUp(this.email, this.password, this.displayName);
          if (error) {
            this.error = error.message || 'Could not create account.';
            return;
          }
          // Email-confirmation on → no session yet; otherwise we're signed in.
          if (data?.session) {
            this.redirectAfterAuth();
          } else {
            this.notice = 'Account created! Check your email to confirm, then sign in.';
            this.mode = 'signin';
          }
        }
      } catch (e) {
        this.error = e?.message || 'Something went wrong.';
      } finally {
        this.busy = false;
      }
    },
  },
};
</script>

<style scoped>
.auth-page {
  --bg1: #FFF9F6; --bg2: #FFEFE7; --text: #333; --muted: #666;
  --accent: #C8553D; --accent-2: #F28F3B; --apricot: #FFD5C2;
  --border: rgba(200, 85, 61, 0.14);
  min-height: 85vh;
  display: grid;
  place-items: center;
  padding: 2rem 1.25rem;
  background: linear-gradient(135deg, var(--bg1) 0%, var(--bg2) 100%);
  font-family: 'Inter', system-ui, sans-serif;
  color: var(--text);
}
.auth-card {
  width: min(94vw, 420px);
  background: #fff;
  border: 1px solid var(--border);
  border-radius: 20px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.08);
  padding: 1.75rem 1.5rem;
}
.auth-brand {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  font-family: 'TAN Headline', serif;
  font-weight: 800;
  color: var(--accent);
  font-size: 1.3rem;
  margin-bottom: 1.25rem;
}
.auth-badge {
  display: inline-grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 999px;
  background: var(--apricot);
  border: 1px solid var(--border);
}
.auth-tabs {
  display: flex;
  gap: 0.4rem;
  background: #FFEDE5;
  border: 1px solid #FFD9C8;
  border-radius: 999px;
  padding: 0.3rem;
  margin-bottom: 1.25rem;
}
.auth-tab {
  flex: 1;
  border: 1px solid transparent;
  background: transparent;
  color: #7A2C21;
  font-weight: 700;
  padding: 0.5rem 0.75rem;
  border-radius: 999px;
  cursor: pointer;
}
.auth-tab.active {
  background: #fff;
  color: var(--accent);
  border-color: rgba(200, 85, 61, 0.18);
  box-shadow: 0 6px 14px rgba(200, 85, 61, 0.12);
}
.auth-form {
  display: grid;
  gap: 0.85rem;
}
.field {
  display: grid;
  gap: 0.3rem;
}
.field-label {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--muted);
}
.field input {
  width: 100%;
  box-sizing: border-box;
  padding: 0.7rem 0.8rem;
  border: 1px solid #E9E2DF;
  border-radius: 12px;
  font-size: 16px;
  outline: none;
  background: #fff;
}
.field input:focus {
  border-color: var(--accent-2);
  box-shadow: 0 0 0 3px rgba(242, 143, 59, 0.15);
}
.auth-error {
  margin: 0;
  color: #b3261e;
  font-size: 0.9rem;
}
.auth-notice {
  margin: 0;
  color: #587;
  font-size: 0.9rem;
}
.auth-submit {
  margin-top: 0.25rem;
  padding: 0.8rem 1rem;
  border: none;
  border-radius: 12px;
  font-weight: 700;
  color: #fff;
  cursor: pointer;
  background: linear-gradient(135deg, var(--accent-2), var(--accent));
  box-shadow: 0 8px 22px rgba(242, 143, 59, 0.35);
}
.auth-submit:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.auth-foot {
  text-align: center;
  margin: 1.1rem 0 0;
}
.auth-foot a {
  color: var(--accent);
  text-decoration: none;
  font-weight: 600;
}
</style>
