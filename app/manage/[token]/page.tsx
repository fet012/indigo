// app/manage/[token]/page.tsx
import { notFound } from "next/navigation";
import Booking from "@/models/Booking";
import dbConnect from "@/lib/db";
import { hashToken } from "@/lib/tokens";
import ManageBookingClient from "@/components/ManageBookingClient";

export const metadata = {
  robots: { index: false, follow: false },
};

export default async function ManagePage({ params }: { params: { token: string } }) {
  await dbConnect();
  const booking = await Booking.findOne({ manageTokenHash: hashToken(params.token) }).populate("guestId").lean();

  if (!booking) notFound();

  const b: any = booking;
  const guest: any = b.guestId;

  return <ManageBookingClient booking={JSON.parse(JSON.stringify(b))} guest={JSON.parse(JSON.stringify(guest))} token={params.token} />;
}