<template>
  <div class="privacy-policy">
    <header class="privacy-hero">
      <h1 class="privacy-title">Privacy Policy</h1>
      <p class="privacy-sub">How we collect, use, and protect your information</p>
      <p class="last-updated">Last updated: {{ lastUpdated }}</p>
    </header>

    <main class="privacy-content">
      <!-- Friendly summary cards -->
      <section class="privacy-section">
        <h2>What Information We Collect</h2>
        <div class="info-grid">
          <div class="info-item">
            <h3>Quiz Responses</h3>
            <p>Preferences you select in VibeMatch (e.g., vibe, budget, who you're with, and any location you type) so we can recommend places.</p>
          </div>
          <div class="info-item">
            <h3>Usage Data</h3>
            <p>Basic, aggregate analytics about visits (pages viewed, rough visit counts, device/browser type, and general timing) to improve features. We do <em>not</em> run background GPS.</p>
          </div>
          <div class="info-item">
            <h3>Local Storage</h3>
            <p>We may store your latest quiz selections on <em>your</em> device so you can quickly pick up where you left off.</p>
          </div>
        </div>
      </section>

      <section class="privacy-section">
        <h2>What We Don’t Do</h2>
        <div class="dont-list">
          <div class="dont-item"><strong>No accounts</strong> — you can use the site without creating an account.</div>
          <div class="dont-item"><strong>No selling of data</strong> — ever.</div>
          <div class="dont-item"><strong>No background location tracking</strong> — we only process any location you type/search.</div>
          <div class="dont-item"><strong>No personal info sharing</strong> — except as needed to operate the service or if required by law.</div>
        </div>
      </section>

      <!-- Full legal text -->
      <section class="privacy-section">
        <h2>Full Privacy Notice</h2>
        <div v-html="policyHtml"></div>
      </section>

      <section class="privacy-section contact-section">
        <h2>Contact Us</h2>
        <p>If you have questions about this privacy policy or our data practices:</p>
        <div class="contact-info">
          <p><strong>Email:</strong><a href="mailto:hello@webeinthecity.com">hello@webeinthecity.com</a>
          </p>
        </div>
      </section>
    </main>
  </div>
</template>
<script>
export default {
  name: 'PrivacyPolicy',
  data() {
    return {
      // Update as needed
      lastUpdated: 'October 28, 2025',
      rawPolicyHtml: `
        <h3>1. Information We Collect</h3>
        <p><strong>Quiz responses you provide:</strong> your VibeMatch selections (such as vibe, budget, group type, and any location you type or choose). These are used to suggest places.</p>
        <p><strong>Usage data we collect automatically:</strong> limited, aggregate analytics such as pages viewed, approximate timing of visits, device/browser type, and general referral information. We do <em>not</em> collect precise geolocation or run background location services.</p>

        <h3>2. How We Use Information</h3>
        <ul class="privacy-list">
          <li>To recommend venues that match your inputs</li>
          <li>To operate, secure, and improve the site and its features</li>
          <li>To analyze aggregate usage so we can prioritize improvements</li>
          <li>To comply with legal obligations</li>
        </ul>

        <h3>3. Third-Party Services</h3>
        <ul class="privacy-list">
          <li><strong>Supabase</strong> — database/storage that powers our listings and content.</li>
          <li><strong>Analytics provider</strong> — privacy-minded, aggregate metrics about site usage (no selling of data). We configure analytics to avoid collecting sensitive info.</li>
        </ul>

        <h3>4. Cookies & Local Storage</h3>
        <p>We use cookies and/or localStorage to remember recent quiz selections and to understand how features are used at a high level. You can clear these in your browser settings; some conveniences may stop working.</p>

        <h3>5. Data Retention</h3>
        <p>We retain quiz responses and usage logs only as long as needed for the purposes above, then delete or de-identify them. Aggregated analytics may be kept longer to track long-term trends without identifying visitors.</p>

        <h3>6. Your Choices & Rights</h3>
        <p>You can clear local data from your browser at any time. Because we do not maintain accounts, we generally cannot identify you in server-side logs. If you still wish to request access or deletion related to a specific quiz submission, email us with as much detail as possible (approximate date/time, selections made) and we will make a good-faith effort to help.</p>

        <h3>7. Children’s Privacy</h3>
        <p>Our site is not directed to children under 13, and we do not knowingly collect personal information from children. If you believe a child has provided personal data, please contact us so we can remove it.</p>

        <h3>8. Security</h3>
        <p>We use industry-standard safeguards (encryption in transit, access controls). No method of transmission or storage is 100% secure.</p>

        <h3>9. Do Not Track</h3>
        <p>We currently do not respond to browser “Do Not Track” signals. If standards evolve, we will review and update this notice.</p>

        <h3>10. Changes to This Policy</h3>
        <p>We may update this policy from time to time. We will revise the “Last updated” date above and, for material changes, provide a more prominent notice.</p>
      `,
    };
  },
  computed: {
    policyHtml() {
      return this.cleanPolicyHtml(this.rawPolicyHtml);
    },
  },
  methods: {
    cleanPolicyHtml(raw) {
      // Strip odd builder tags if pasted; keep your classes intact
      return raw
        .replace(/<bdt[^>]*>|<\/bdt>/g, '')
        .replace(/data-custom-class="[^"]*"/g, '');
    },
  },
};
</script>


<style scoped>

.privacy-policy {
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

.privacy-hero {
  text-align: center;
  padding: 3rem 2rem 2rem;
  max-width: 800px;
  margin: 0 auto;
}

.privacy-title {
  font-family: 'TAN Headline', serif;
  font-size: clamp(2.5rem, 6vw, 4rem);
  color: var(--accent);
  margin: 0 0 1rem 0;
  font-weight: 700;
}

.privacy-sub {
  font-size: 1.2rem;
  color: var(--muted);
  margin: 0 0 0.5rem 0;
  font-weight: 400;
}

.last-updated {
  font-size: 0.9rem;
  color: var(--muted);
  font-style: italic;
  margin: 0;
}

.privacy-content {
  max-width: 900px;
  margin: 0 auto;
  padding: 0 2rem 3rem;
}

.privacy-section {
  background: white;
  border-radius: 16px;
  padding: 2rem;
  margin-bottom: 2rem;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06);
  border: 1px solid var(--border);
}

.privacy-section h2 {
  font-family: 'TAN Headline', serif;
  font-size: 1.5rem;
  color: var(--accent);
  margin: 0 0 1.5rem 0;
  font-weight: 600;
}

.privacy-section h3 {
  font-family: 'Inter', system-ui, sans-serif;
  font-size: 1.1rem;
  color: var(--accent);
  margin: 0 0 0.5rem 0;
  font-weight: 600;
}

.privacy-section p {
  line-height: 1.6;
  margin: 0 0 1rem 0;
  font-weight: 400;
}

.privacy-section p:last-child {
  margin-bottom: 0;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
  margin-top: 1rem;
}

.info-item {
  padding: 1.5rem;
  background: var(--bg1);
  border-radius: 12px;
  border: 1px solid var(--border);
}

.privacy-list {
  list-style: none;
  padding: 0;
  margin: 1rem 0 0 0;
}

.privacy-list li {
  padding: 0.75rem 0;
  border-bottom: 1px solid #eee;
  position: relative;
  padding-left: 1.5rem;
}

.privacy-list li:before {
  content: "✓";
  position: absolute;
  left: 0;
  color: var(--accent);
  font-weight: bold;
}

.privacy-list li:last-child {
  border-bottom: none;
}

.dont-list {
  display: grid;
  gap: 1rem;
  margin-top: 1rem;
}

.dont-item {
  background: #f8f9fa;
  padding: 1rem 1.5rem;
  border-radius: 8px;
  border-left: 4px solid var(--accent);
  font-weight: 400;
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
  font-weight: 400;
}

@media (max-width: 768px) {
  .privacy-hero {
    padding: 2rem 1rem 1.5rem;
  }
  .privacy-content {
    padding: 0 1rem 2rem;
  }
  .privacy-section {
    padding: 1.5rem;
  }
  .info-grid {
    grid-template-columns: 1fr;
    gap: 1rem;
  }
  .info-item {
    padding: 1rem;
  }
}
</style>
