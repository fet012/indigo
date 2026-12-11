// app/unsubscribe/page.tsx — destination of the "Unsubscribe" button in every email.
import type { Metadata } from "next";
import SiteShell from "@/components/site/SiteShell";
import UnsubscribeForm from "@/components/UnsubscribeForm";
import { verifyUnsubscribeToken } from "@/lib/unsubscribe";

export const metadata: Metadata = {
  title: "Email preferences | Indigo by Fortys",
  robots: { index: false, follow: false },
};

export default function UnsubscribePage({ searchParams }: { searchParams: { t?: string } }) {
  const token = searchParams.t ?? "";
  const email = verifyUnsubscribeToken(token);
  return (
    <SiteShell>
      <UnsubscribeForm token={token} email={email} />
    </SiteShell>
  );
}
