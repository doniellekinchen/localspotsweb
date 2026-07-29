<template>
  <footer class="app-footer">
    <div class="footer-container">
      <div class="footer-content">
        <!-- Brand Section -->
        <div class="footer-brand">
          <h3 class="footer-logo">WBITC</h3>
          <p class="footer-tagline">Discover Atlanta's best spots, tailored to your vibe</p>
        </div>

        <!-- Links Section -->
        <div class="footer-links">
          <div class="link-group">
            <h4>Explore</h4>
            <router-link to="/explore">Browse All</router-link>
            <router-link to="/favorites">Saved</router-link>
            <router-link to="/vibematch">VibeMatch Quiz</router-link>
          </div>

          <div class="link-group">
            <h4>Support</h4>
            <a href="mailto:hello@webeinthecity.com">Contact Us</a>
            <router-link to="/contact">Suggest a Place</router-link>
            <router-link to="/contact">Give Feedback</router-link>
          </div>

          <div class="link-group">
            <h4>Company</h4>
            <router-link to="/about">About</router-link>
            <router-link to="/privacypolicy">Privacy Policy</router-link>
            <router-link to="/termsofservice">Terms of Service</router-link>
          </div>
        </div>

        <!-- Social Section -->
        <div class="footer-social">
          <h4>Follow Us</h4>
          <div class="social-links">
            <a href="https://instagram.com/webeinthecity_atl" target="_blank" rel="noopener" aria-label="Instagram">
              <span class="social-icon">📷</span>
            </a>
            <a href="https://tiktok.com/@webeinthecity_atl" target="_blank" rel="noopener" aria-label="TikTok">
              <span class="social-icon">🎵</span>
            </a>
            <a href="https://twitter.com/wbitc" target="_blank" rel="noopener" aria-label="Twitter">
              <span class="social-icon">🐦</span>
            </a>
          </div>
        </div>
      </div>

      <!-- Bottom Bar -->
      <div class="footer-bottom">
        <p>&copy; 2025 WBITC. All rights reserved. Made with ❤️ in Atlanta.</p>
        <p class="footer-note">Venue information subject to change. Please verify details before visiting.</p>
      </div>
    </div>
  </footer>
</template>

<script>
export default {
  name: 'AppFooter'
}
</script>

<style scoped>

.app-footer {
  background: linear-gradient(135deg, #2c3e50 0%, #34495e 100%);
  color: white;
  font-family: 'Inter', system-ui, sans-serif;
  margin-top: auto;
}

.footer-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 3rem 2rem 1.5rem;
}

.footer-content {
  display: grid;
  grid-template-columns: 1fr 2fr 1fr;
  gap: 3rem;
  margin-bottom: 2rem;
}

@media (max-width: 768px) {
  .footer-content {
    grid-template-columns: 1fr;
    gap: 2rem;
    text-align: center;
  }
}

/* Brand Section */
.footer-brand {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.footer-logo {
  font-family: 'TAN Headline', serif;
  font-size: 1.8rem;
  font-weight: 700;
  color: var(--color-apricot);
  margin: 0;
  letter-spacing: 1px;
}

.footer-tagline {
  font-size: 0.9rem;
  color: #bdc3c7;
  margin: 0;
  line-height: 1.4;
}

/* Links Section */
.footer-links {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 2rem;
}

@media (max-width: 768px) {
  .footer-links {
    grid-template-columns: 1fr;
    gap: 1.5rem;
  }
}

.link-group h4 {
  font-family: 'Inter', system-ui, sans-serif;
  font-size: 1rem;
  font-weight: 600;
  color: var(--color-apricot);
  margin: 0 0 0.75rem 0;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.link-group a {
  display: block;
  color: #bdc3c7;
  text-decoration: none;
  font-size: 0.9rem;
  margin-bottom: 0.5rem;
  transition: color 0.2s ease;
  font-weight: 400;
}

.link-group a:hover {
  color: var(--color-apricot);
}

/* Social Section */
.footer-social {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.footer-social h4 {
  font-family: 'Inter', system-ui, sans-serif;
  font-size: 1rem;
  font-weight: 600;
  color: var(--color-apricot);
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.social-links {
  display: flex;
  gap: 1rem;
}

@media (max-width: 768px) {
  .social-links {
    justify-content: center;
  }
}

.social-links a {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  text-decoration: none;
  transition: all 0.2s ease;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.social-links a:hover {
  background: rgba(255, 213, 194, 0.2);
  border-color: var(--color-apricot);
  transform: translateY(-2px);
}

.social-icon {
  font-size: 1.2rem;
}

/* Bottom Bar */
.footer-bottom {
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  padding-top: 1.5rem;
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.footer-bottom p {
  font-size: 0.85rem;
  color: #95a5a6;
  margin: 0;
}

.footer-note {
  font-size: 0.75rem !important;
  color: #7f8c8d !important;
  font-style: italic;
}

@media (max-width: 768px) {
  .footer-bottom {
    padding-top: 1rem;
  }
  
  .footer-bottom p {
    font-size: 0.8rem;
  }
}
</style>