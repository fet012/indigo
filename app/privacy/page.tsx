// app/privacy/page.tsx
// GENERIC PLACEHOLDER — have this reviewed before launch. When the text changes,
// bump PRIVACY_POLICY_VERSION in lib/privacy.ts.
import type { Metadata } from "next";
import Link from "next/link";
import { venueConfig } from "@/lib/venue.config";
import { PRIVACY_POLICY_EFFECTIVE } from "@/lib/privacy";

export const metadata: Metadata = {
  title: "Privacy Policy | Indigo by Fortys",
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-cream px-4 py-10">
      <article className="bg-surface rounded-card shadow-soft max-w-2xl mx-auto p-6 md:p-10 text-sm text-muted leading-relaxed">
        <h1 className="font-display text-4xl font-semibold text-indigo-950 mb-1">Privacy Policy</h1>
        <p className="text-xs uppercase tracking-wider mb-8">Effective {PRIVACY_POLICY_EFFECTIVE}</p>

        <Section title="Who we are">
          <p>
            This policy explains how {venueConfig.name} (&ldquo;Indigo&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;), part of
            the Fortys Group, located at {venueConfig.address}, collects and uses your personal data when you reserve a
            table or check in at our venue.
          </p>
        </Section>

        <Section title="What we collect">
          <ul className="list-disc pl-5 space-y-1">
            <li>Your name, phone number and email address.</li>
            <li>Details you choose to share, such as your birthday (day and month only), occasion, dietary notes and special requests.</li>
            <li>The dates of your reservations and visits.</li>
          </ul>
        </Section>

        <Section title="How we use it">
          <ul className="list-disc pl-5 space-y-1">
            <li>To manage your reservation and contact you about it.</li>
            <li>To recognise returning guests and improve your experience.</li>
            <li>With your consent, to tell you about events, offers and news from Indigo, and to send you birthday messages.</li>
          </ul>
        </Section>

        <Section title="Legal basis">
          <p>
            We process your data in line with the Nigeria Data Protection Act 2023, on the basis of your consent or where
            it is necessary to provide the service you requested.
          </p>
        </Section>

        <Section title="Sharing">
          <p>
            We do not sell your data. We share it only with service providers that help us run our reservations and
            communications (for example, hosting and email delivery), and only as needed for those services.
          </p>
        </Section>

        <Section title="How long we keep it">
          <p>We keep your data for as long as you remain a guest of ours or until you ask us to delete it.</p>
        </Section>

        <Section title="Your rights">
          <p>
            You may ask to access, correct or delete your data, or withdraw your consent to marketing at any time. Every
            email we send includes an unsubscribe button, or you can email{" "}
            <a href={`mailto:${venueConfig.email}`} className="text-indigo-500 font-semibold hover:underline">{venueConfig.email}</a>{" "}
            or call {venueConfig.phone}.
          </p>
        </Section>

        <div className="mt-10 pt-6 border-t border-line">
          <Link href="/welcome" className="text-indigo-500 font-medium hover:underline">← Back</Link>
        </div>
      </article>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-6">
      <h2 className="font-display text-xl font-semibold text-indigo-900 mb-2">{title}</h2>
      {children}
    </section>
  );
}
