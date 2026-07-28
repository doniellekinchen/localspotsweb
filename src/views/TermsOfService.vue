<template>
  <div class="terms-of-service">
    <header class="terms-hero">
      <h1 class="terms-title">Terms of Service</h1>
      <p class="terms-sub">Please read these terms carefully before using our site</p>
      <p class="last-updated">Last updated: {{ lastUpdated }}</p>
    </header>

    <main class="terms-content">
      <!-- Summary Cards -->
      <section class="terms-section">
        <h2>Quick Summary</h2>
        <div class="info-grid">
          <div class="info-item">
            <h3>No Accounts Needed</h3>
            <p>You can use We Be In The City without signing up. We do not create or store user accounts.</p>
          </div>
          <div class="info-item">
            <h3>Recommendations Only</h3>
            <p>We provide local discovery content — we do not operate, manage, or guarantee any venues listed.</p>
          </div>
          <div class="info-item">
            <h3>Third-Party Links</h3>
            <p>Some listings may include links to external websites or maps. We are not responsible for third-party content.</p>
          </div>
        </div>
      </section>

      <!-- Full Legal Text -->
      <section class="terms-section">
        <h2>Full Terms</h2>
        <div v-html="termsHtml"></div>
      </section>

      <section class="terms-section contact-section">
        <h2>Contact Us</h2>
        <p>If you have any questions about these terms or our service:</p>
        <div class="contact-info">
          <p><strong>Email:</strong><a href="mailto:hello@webeinthecity.com">
          hello@webeinthecity.com</a></p>
        </div>
      </section>
    </main>
  </div>
</template>

<script>
export default {
  name: 'TermsOfService',
  data() {
    return {
      lastUpdated: 'October 29, 2025',
      rawTermsHtml: `
        <h3>1. About Our Service</h3>
        <p>We Be In The City (“WBITC”, “we”, “our”, or “us”) helps users explore and discover Atlanta’s best local experiences, restaurants, attractions, and events based on vibe, budget, and occasion. We do not sell tickets, process reservations, or operate any venues listed. All information is for general informational and entertainment purposes only.</p>

        <h3>2. Acceptance of Terms</h3>
        <p>By using this website, you agree to be bound by these Terms of Service. If you do not agree, please do not use the site. We may update these Terms periodically, and your continued use means you accept any updates.</p>

        <h3>3. Use of the Site</h3>
        <p>You agree to use WBITC only for lawful purposes. You may not:</p>
        <ul class="terms-list">
          <li>Copy, scrape, or reproduce our listings or data for commercial use.</li>
          <li>Misrepresent, disrupt, or interfere with the site’s functionality.</li>
          <li>Post or submit false, misleading, or harmful content (if submissions are enabled in the future).</li>
        </ul>

        <h3>4. Information Accuracy</h3>
        <p>We aim to keep information accurate and current, but cannot guarantee the completeness, reliability, or availability of listings, venues, or events. Venues may change hours, pricing, or operations without notice. Always confirm details directly with the venue before visiting.</p>

        <h3>5. Third-Party Links</h3>
        <p>Our site may include links to third-party websites or services. These are provided for convenience and do not imply endorsement. We are not responsible for their content, policies, or actions.</p>

        <h3>6. Intellectual Property</h3>
        <p>All logos, branding, and original content on WBITC are owned by We Be In The City or its licensors. You may share content for non-commercial use as long as you give proper credit and do not alter the material.</p>

        <h3>7. Limitation of Liability</h3>
        <p>The site is provided “as is” and “as available.” To the fullest extent permitted by law, WBITC and its team are not liable for any direct, indirect, incidental, or consequential damages that result from using the site or relying on its information.</p>

        <h3>8. Privacy and Data</h3>
        <p>We collect limited, non-personal analytics data to improve site functionality. We do not collect personal information or maintain user accounts. Please review our Privacy Policy for more information.</p>

        <h3>9. Modifications and Termination</h3>
        <p>We may modify, suspend, or discontinue parts of the site at any time without notice. We also reserve the right to change these Terms at any time. Updates will be reflected on this page.</p>

        <h3>10. Governing Law</h3>
        <p>These Terms are governed by and interpreted under the laws of the State of Georgia, USA.</p>
      `,
    };
  },
  computed: {
    termsHtml() {
      return this.cleanTermsHtml(this.rawTermsHtml);
    },
  },
  methods: {
    cleanTermsHtml(raw) {
      return raw
        .replace(/<bdt[^>]*>|<\/bdt>/g, '')
        .replace(/data-custom-class="[^"]*"/g, '');
    },
  },
};
</script>


<style scoped>

.terms-of-service {
  --bg1: #FFF9F6;
  --bg2: #FFEFE7;
  --accent: #C8553D;
  --accent-2: #F28F3B;
  --text: #333;
  --muted: #666;
  --border: rgba(200, 85, 61, 0.14);

  min-height: 100vh;
  background: linear-gradient(135deg, var(--bg1) 0%, var(--bg2) 100%);
  font-family: 'Inter', system-ui, sans-serif;
  color: var(--text);
}

.terms-hero {
  text-align: center;
  padding: 3rem 2rem 2rem;
  max-width: 800px;
  margin: 0 auto;
}

.terms-title {
  font-family: 'TAN Headline', serif;
  font-size: clamp(2.5rem, 6vw, 4rem);
  color: var(--accent);
  margin: 0 0 1rem 0;
  font-weight: 700;
}

.terms-sub {
  font-size: 1.2rem;
  color: var(--muted);
  margin: 0 0 0.5rem 0;
}

.last-updated {
  font-size: 0.9rem;
  color: var(--muted);
  font-style: italic;
  margin: 0;
}

.terms-content {
  max-width: 900px;
  margin: 0 auto;
  padding: 0 2rem 3rem;
}

.terms-section {
  background: white;
  border-radius: 16px;
  padding: 2rem;
  margin-bottom: 2rem;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06);
  border: 1px solid var(--border);
}

.terms-section h2 {
  font-family: 'TAN Headline', serif;
  font-size: 1.5rem;
  color: var(--accent);
  margin: 0 0 1.5rem 0;
  font-weight: 600;
}

.terms-section h3 {
  font-family: 'Inter', system-ui, sans-serif;
  font-size: 1.1rem;
  color: var(--accent);
  margin: 0 0 0.5rem 0;
  font-weight: 600;
}

.terms-section p {
  line-height: 1.6;
  margin: 0 0 1rem 0;
}

.terms-list {
  list-style: none;
  padding: 0;
  margin: 1rem 0 0 0;
}

.terms-list li {
  padding: 0.75rem 0;
  border-bottom: 1px solid #eee;
  position: relative;
  padding-left: 1.5rem;
}

.terms-list li:before {
  content: "✓";
  position: absolute;
  left: 0;
  color: var(--accent);
  font-weight: bold;
}

.link {
  color: var(--accent);
  text-decoration: underline;
}

.contact-section {
  background: var(--bg1);
  border: 2px solid var(--accent);
}

.contact-info {
  background: white;
  padding: 1.5rem;
  border-radius: 8px;
  margin-top: 1rem;
}

.contact-info p {
  margin: 0.5rem 0;
}

@media (max-width: 768px) {
  .terms-hero {
    padding: 2rem 1rem 1.5rem;
  }
  .terms-content {
    padding: 0 1rem 2rem;
  }
  .terms-section {
    padding: 1.5rem;
  }
}
</style>
