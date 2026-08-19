import { Link } from 'react-router-dom';

function LegalPage({ title, children }) {
  return (
    <div className="max-w-2xl mx-auto py-12 px-4 animate-fade-in">
      <Link to="/" className="text-sm hover:opacity-70 transition-opacity mb-8 inline-block"
        style={{ color: 'var(--text-muted)' }}>← Back to home</Link>
      <h1 className="font-serif text-3xl font-bold mb-2">{title}</h1>
      <p className="text-sm mb-8" style={{ color: 'var(--text-muted)' }}>Last updated: January 2025</p>
      <div className="prose-inkwell">{children}</div>
    </div>
  );
}

export function Terms() {
  return (
    <LegalPage title="Terms of Service">
      <h2>1. Acceptance of Terms</h2>
      <p>By accessing and using Inkwell, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the platform.</p>
      <h2>2. User Accounts</h2>
      <p>You are responsible for maintaining the confidentiality of your account credentials. You agree to notify us immediately of any unauthorized use of your account.</p>
      <h2>3. Content Guidelines</h2>
      <p>You retain ownership of content you publish on Inkwell. By publishing, you grant Inkwell a non-exclusive license to display and distribute your content on the platform. You agree not to publish content that is illegal, harmful, or violates others' rights.</p>
      <h2>4. Intellectual Property</h2>
      <p>The Inkwell platform, including its design, code, and branding, is protected by copyright and other intellectual property laws.</p>
      <h2>5. Termination</h2>
      <p>We reserve the right to suspend or terminate accounts that violate these terms or engage in harmful behavior on the platform.</p>
      <h2>6. Limitation of Liability</h2>
      <p>Inkwell is provided "as is" without warranties of any kind. We are not liable for any indirect or consequential damages arising from your use of the platform.</p>
    </LegalPage>
  );
}

export function Privacy() {
  return (
    <LegalPage title="Privacy Policy">
      <h2>Information We Collect</h2>
      <p>We collect information you provide directly, including your name, email address, and content you publish. We also collect usage data such as page views and interactions.</p>
      <h2>How We Use Your Information</h2>
      <p>We use your information to provide and improve the Inkwell service, send relevant notifications, and ensure platform security.</p>
      <h2>Data Storage</h2>
      <p>Your data is stored securely using industry-standard encryption. We do not sell your personal information to third parties.</p>
      <h2>Cookies</h2>
      <p>We use cookies to maintain your session and remember your preferences such as dark mode settings.</p>
      <h2>Your Rights</h2>
      <p>You have the right to access, update, or delete your personal information. Contact us to exercise these rights.</p>
      <h2>Contact</h2>
      <p>For privacy-related questions, please reach out through the platform's support channels.</p>
    </LegalPage>
  );
}
