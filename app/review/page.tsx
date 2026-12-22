// app/review/page.tsx — private guest review form (linked from the links page). Reviews go to staff
// only (admin "Reviews" tab). Not indexed. The Google link on the thank-you screen comes from
// venueConfig.links.googleReview and is shown to everyone, whatever their rating.
import type { Metadata } from "next";
import Link from "next/link";
import { venueConfig } from "@/lib/venue.config";
import ReviewForm from "@/components/links/ReviewForm";
import { ICON_PATTERN, ICON_PATTERN_SIZE } from "@/components/links/pattern";

export const metadata: Metadata = {
  title: "Leave a review | Indigo by Fortys",
  description: "Tell the Indigo team about your visit.",
  robots: { index: false, follow: false },
};

export default function ReviewPage() {
  return (
    <div
      className="flex min-h-dvh flex-col bg-night text-plaster [&_*:focus-visible]:ring-brass-300 [&_*:focus-visible]:ring-offset-night"
      style={{ backgroundImage: ICON_PATTERN, backgroundSize: ICON_PATTERN_SIZE, backgroundRepeat: "repeat" }}
    >
      <main className="mx-auto w-full max-w-[440px] flex-1 px-4 pb-12 pt-5 sm:pt-12">
        <Link href="/" className="inline-flex min-h-[44px] items-center rounded-md px-1 text-sm text-vein underline-offset-4 hover:text-plaster hover:underline">
          Back to Indigo
        </Link>
        <ReviewForm googleReviewUrl={venueConfig.links.googleReview} />
      </main>
    </div>
  );
}
