// app/privacy/page.tsx
// GENERIC PLACEHOLDER — have this reviewed before launch. When the text changes,
// bump PRIVACY_POLICY_VERSION in lib/privacy.ts.
import type { Metadata } from "next";
import Link from "next/link";
import { venueConfig } from "@/lib/venue.config";
import { PRIVACY_POLICY_EFFECTIVE } from "@/lib/privacy";

const TITLE = "Privacy Policy | Indigo by Fortys";
const DESCRIPTION =
  "How Indigo by Fortys in Surulere, Lagos collects and uses your personal data when you reserve a table, check in or use our guest Wi-Fi, and your rights.";
const SHARE_IMAGE = { url: "/images/og-share.jpg", width: 1200, height: 630, alt: "The illuminated Indigo by Fortys sign above the bar" };

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/privacy" },
  openGraph: {
    type: "website",
    siteName: "Indigo by Fortys",
    locale: "en_NG",
    url: "/privacy",
    title: TITLE,
    description: DESCRIPTION,
    images: [SHARE_IMAGE],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [SHARE_IMAGE.url] },
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-cream px-4 py-6 sm:py-14">
      <article className="mx-auto max-w-[42rem] rounded-card bg-porcelain p-6 text-base leading-relaxed text-[#443C4E] sm:p-12">
        <h1 className="font-display text-[2.75rem] font-semibold leading-[1.1] text-indigo-950">Privacy Policy</h1>
        <p className="mb-10 mt-2 text-sm text-muted">Effective {PRIVACY_POLICY_EFFECTIVE}</p>

        <Section title="Who we are">
          <p>
            This policy explains how {venueConfig.name} (&ldquo;Indigo&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;), part of
            the Fortys Group, located at {venueConfig.address}, collects and uses your personal data when you reserve a
            table, check in at our venue or use our guest Wi-Fi.
          </p>
        </Section>

        <Section title="What we collect">
          <ul className="list-disc space-y-2 pl-5 marker:text-brass-500">
            <li>Your name, phone number and email address.</li>
            <li>Details you choose to share, such as your birthday (day and month only), occasion, dietary notes and special requests.</li>
            <li>The dates of your reservations and visits.</li>
            <li>
              If you check in with our QR code: a random code, saved in a cookie on your phone for up to 400 days, so that
              scanning the QR code again records your visit without the form. Tap &ldquo;Not you?&rdquo; to remove it.
            </li>
            <li>
              If you sign up for our guest Wi-Fi: your first name, phone number and email address, the time you signed
              up, whether you asked to hear about events and offers, and a random code saved on your device so you
              don&apos;t have to sign up again.
            </li>
          </ul>
        </Section>

        <Section title="How we use it">
          <ul className="list-disc space-y-2 pl-5 marker:text-brass-500">
            <li>To manage your reservation and contact you about it.</li>
            <li>To recognise returning guests and improve your experience.</li>
            <li>To give you access to our guest Wi-Fi. A Wi-Fi sign-up is not a check-in and does not count as a visit.</li>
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
          <Link href="/" className="inline-flex min-h-[44px] items-center font-medium text-indigo-500 underline-offset-4 hover:underline">Back to Indigo</Link>
        </div>
      </article>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="font-display mb-2 text-2xl font-semibold leading-tight text-indigo-950">{title}</h2>
      {children}
    </section>
  );
}
