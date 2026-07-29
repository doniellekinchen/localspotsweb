<template>
  <div v-if="showButton" class="install-affordance">
    <button class="install-btn" @click="onInstallClick">
      <span class="install-ico">📲</span>
      Add to your phone
    </button>

    <!-- iOS has no beforeinstallprompt event; show manual instructions -->
    <teleport to="body">
      <div v-if="showIosHelp" class="ios-backdrop" @click="showIosHelp = false">
        <div class="ios-sheet" role="dialog" aria-modal="true" aria-label="Install instructions" @click.stop>
          <h3 class="ios-title">Add WBITC to your Home Screen</h3>
          <ol class="ios-steps">
            <li>Tap the <strong>Share</strong> button <span aria-hidden="true">⬆️</span> in Safari's toolbar.</li>
            <li>Scroll down and tap <strong>Add to Home Screen</strong> <span aria-hidden="true">➕</span>.</li>
            <li>Tap <strong>Add</strong> in the top-right corner.</li>
          </ol>
          <button class="ios-close" @click="showIosHelp = false">Got it</button>
        </div>
      </div>
    </teleport>
  </div>
</template>

<script>
const DISMISS_KEY = 'wbitc_install_dismissed';

export default {
  name: 'InstallPrompt',
  data() {
    return {
      deferredPrompt: null, // captured beforeinstallprompt event (Android/desktop Chromium)
      canPrompt: false,     // native prompt available
      isIOS: false,         // iOS Safari, which needs manual instructions
      showIosHelp: false,
      dismissed: false,
    };
  },
  computed: {
    isStandalone() {
      return (
        (typeof window !== 'undefined' &&
          window.matchMedia &&
          window.matchMedia('(display-mode: standalone)').matches) ||
        (typeof navigator !== 'undefined' && navigator.standalone === true)
      );
    },
    showButton() {
      if (this.dismissed || this.isStandalone) return false;
      return this.canPrompt || this.isIOS;
    },
  },
  mounted() {
    try {
      this.dismissed = localStorage.getItem(DISMISS_KEY) === '1';
    } catch (_) {
      this.dismissed = false;
    }

    const ua = (navigator.userAgent || '').toLowerCase();
    this.isIOS = /iphone|ipad|ipod/.test(ua) && !/crios|fxios/.test(ua);

    window.addEventListener('beforeinstallprompt', this.onBeforeInstall);
    window.addEventListener('appinstalled', this.onAppInstalled);
  },
  beforeUnmount() {
    window.removeEventListener('beforeinstallprompt', this.onBeforeInstall);
    window.removeEventListener('appinstalled', this.onAppInstalled);
  },
  methods: {
    onBeforeInstall(e) {
      e.preventDefault(); // stop the mini-infobar; we drive the prompt ourselves
      this.deferredPrompt = e;
      this.canPrompt = true;
    },
    onAppInstalled() {
      this.canPrompt = false;
      this.deferredPrompt = null;
      this.dismiss();
    },
    async onInstallClick() {
      if (this.deferredPrompt) {
        this.deferredPrompt.prompt();
        try {
          await this.deferredPrompt.userChoice;
        } catch (_) {
          /* ignore */
        }
        this.deferredPrompt = null;
        this.canPrompt = false;
        return;
      }
      if (this.isIOS) {
        this.showIosHelp = true;
      }
    },
    dismiss() {
      this.dismissed = true;
      try {
        localStorage.setItem(DISMISS_KEY, '1');
      } catch (_) {
        /* ignore */
      }
    },
  },
};
</script>

<style scoped>
.install-affordance {
  margin-top: 1rem;
  display: flex;
  justify-content: center;
}
.install-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.65rem 1.3rem;
  border-radius: 999px;
  font-weight: 600;
  font-size: 0.95rem;
  cursor: pointer;
  color: var(--color-white);
  background: rgba(255, 255, 255, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.35);
  backdrop-filter: blur(8px);
  transition: transform 0.15s ease, background 0.15s ease;
}
.install-btn:hover {
  transform: translateY(-1px);
  background: rgba(255, 255, 255, 0.25);
}
.install-ico {
  font-size: 1.1rem;
}

/* iOS instruction sheet */
.ios-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: rgba(0, 0, 0, 0.45);
  display: grid;
  place-items: end center;
  padding: 1rem;
}
.ios-sheet {
  width: min(94vw, 420px);
  background: var(--color-white);
  border-radius: 18px 18px 12px 12px;
  padding: 1.25rem 1.25rem 1rem;
  box-shadow: 0 -8px 30px rgba(0, 0, 0, 0.2);
  color: var(--color-ink);
  font-family: 'Inter', system-ui, sans-serif;
  margin-bottom: env(safe-area-inset-bottom);
}
.ios-title {
  margin: 0 0 0.75rem;
  color: var(--color-accent);
  font-size: 1.15rem;
}
.ios-steps {
  margin: 0 0 1rem;
  padding-left: 1.2rem;
  line-height: 1.6;
  color: #444;
}
.ios-close {
  width: 100%;
  padding: 0.7rem 1rem;
  border: none;
  border-radius: 12px;
  font-weight: 700;
  color: var(--color-white);
  cursor: pointer;
  background: linear-gradient(135deg, var(--color-accent-2), var(--color-accent));
}
</style>
