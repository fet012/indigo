"use client";

import { useState } from "react";
import Image from "next/image";
import { venueConfig } from "@/lib/venue.config";

export default function BookingPage() {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successRef, setSuccessRef] = useState("");
  const [error, setError] = useState("");
  const [manageToken, setManageToken] = useState("");

  const [partySize, setPartySize] = useState(2);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [slots, setSlots] = useState<any[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [guest, setGuest] = useState({
    firstName: "", lastName: "", email: "", phone: "+234 ", specialRequests: "",
  });
  const [agreed, setAgreed] = useState(false);

  const images = ["/images/venue-1.jpg", "/images/venue-2.jpg", "/images/venue-3.jpg"];
  const [activeImage, setActiveImage] = useState(0);

  const fetchAvailability = async (newDate: string, newParty: number) => {
    if (!newDate) return;
    setLoadingSlots(true);
    setError("");
    try {
      const res = await fetch(`/api/availability?date=${newDate}&party=${newParty}`);
      const data = await res.json();
      if (res.ok) setSlots(data.slots);
    } catch (err) {
      setError("Failed to load times.");
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleSubmit = async () => {
    if (!agreed) return;
    setIsSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ partySize, date, time, guest }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 409) {
          setError(data.message);
          setStep(1);
        } else {
          setError(data.message || "Something went wrong.");
        }
        return;
      }

      setSuccessRef(data.reference);
      setManageToken(data.manageToken);
      setStep(4);
    } catch (err) {
      setError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- SUCCESS SCREEN ---
  if (step === 4) {
    return (
      <main className="min-h-screen bg-signature-gradient flex items-center justify-center p-4">
        <div className="bg-surface rounded-card shadow-soft max-w-lg w-full p-10 text-center animate-in zoom-in-95 duration-500">
          <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl">✓</div>
          <h1 className="font-display text-4xl text-indigo-950 mb-2">Your table is reserved.</h1>
          <p className="text-muted mb-8">We look forward to hosting you.</p>

          <div className="bg-cream p-6 rounded-input border border-line mb-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">Booking Reference</p>
            <p className="font-mono text-2xl font-bold text-indigo-900">{successRef}</p>
          </div>

          <div className="text-left space-y-2 mb-8 text-sm">
            <p><strong>Date:</strong> {date}</p>
            <p><strong>Time:</strong> {time}</p>
            <p><strong>Guests:</strong> {partySize}</p>
            <p><strong>Name:</strong> {guest.firstName} {guest.lastName}</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mt-6 mb-4">
            <a
              href={`/api/bookings/${manageToken}/ics`}
              className="flex-1 bg-indigo-500 text-white px-4 py-3 rounded-input font-medium text-center hover:bg-indigo-600 transition-colors"
            >
              Add to Calendar
            </a>
            <a
              href={`/manage/${manageToken}`}
              className="flex-1 border border-line px-4 py-3 rounded-input font-medium text-center hover:bg-cream transition-colors"
            >
              Manage Booking
            </a>
          </div>

          <a
            href="https://maps.google.com/?q=33+Akerele+Rd,+Surulere,+Lagos"
            target="_blank"
            rel="noopener noreferrer"
            className="block text-center text-sm text-indigo-500 hover:underline"
          >
            Get directions →
          </a>

          <div className="mt-8 pt-6 border-t border-line">
            <button
              onClick={() => window.location.reload()}
              className="text-muted text-sm font-medium hover:text-ink hover:underline"
            >
              Make another booking
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-cream flex flex-col">
      <header className="bg-white border-b border-line py-4 px-6 flex items-center justify-between sticky top-0 z-50">
        <div className="w-24 font-display text-2xl font-semibold text-indigo-900">indigo</div>
        <div className="flex items-center gap-2 md:gap-4 text-sm font-medium text-muted">
          {[1, 2, 3].map((num) => (
            <div key={num} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step === num ? "bg-indigo-500 text-white" : step > num ? "bg-indigo-100 text-indigo-500" : "bg-gray-100"}`}>
                {num}
              </div>
              <span className={`hidden md:inline ${step === num ? "text-ink" : ""}`}>
                {num === 1 ? "Booking" : num === 2 ? "Details" : "Confirm"}
              </span>
              {num < 3 && <div className="w-6 md:w-12 h-[1px] bg-line" />}
            </div>
          ))}
        </div>
        <div className="w-24 text-right">
          {step > 1 && <button onClick={() => setStep(step - 1)} className="text-sm text-muted hover:text-ink">Back</button>}
        </div>
      </header>

      <div className="flex-1 max-w-7xl mx-auto w-full p-4 md:p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 hidden md:block">
          <div className="bg-surface rounded-card overflow-hidden shadow-soft sticky top-28">
            <div className="relative h-[400px] w-full">
              <Image src={images[activeImage]} alt="Indigo Rooftop" fill className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-indigo-950/80 to-transparent" />
              <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2">
                {images.map((_, i) => (
                  <button key={i} onClick={() => setActiveImage(i)} className={`w-2 h-2 rounded-full transition-all ${activeImage === i ? "bg-white w-6" : "bg-white/50"}`} />
                ))}
              </div>
            </div>
            <div className="p-6">
              <h1 className="font-display text-3xl font-semibold text-indigo-950 mb-2">Indigo</h1>
              <p className="text-muted mb-4 text-sm">An evening above Lagos, hosted by Indigo.</p>
              <div className="space-y-2 text-sm text-muted">
                <p>📍 {venueConfig.address}</p>
                <p>🕒 Tue – Sun · 4:00 PM to 11:30 PM</p>
                <p>📞 {venueConfig.phone}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-7">
          <div className="bg-surface rounded-card shadow-soft p-6 md:p-10">
            {step === 1 && (
              <div className="animate-in fade-in">
                <h2 className="font-display text-3xl font-semibold text-indigo-950 mb-6">Select Date & Time</h2>
                {error && <div className="bg-red-50 text-red-600 p-3 rounded-input mb-4 text-sm">{error}</div>}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-muted mb-2">Guests</label>
                    <select value={partySize} onChange={(e) => { const v = parseInt(e.target.value); setPartySize(v); fetchAvailability(date, v); }} className="w-full border border-line rounded-input p-3 bg-white focus:ring-2 focus:ring-indigo-500 outline-none">
                      {[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n} {n === 1 ? "Guest" : "Guests"}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-muted mb-2">Date</label>
                    <input type="date" value={date} min={new Date().toISOString().split("T")[0]} onChange={(e) => { setDate(e.target.value); fetchAvailability(e.target.value, partySize); }} className="w-full border border-line rounded-input p-3 bg-white focus:ring-2 focus:ring-indigo-500 outline-none" />
                  </div>
                </div>

                {date && (
                  <div>
                    <label className="block text-xs font-semibold uppercase text-muted mb-2">Available Times</label>
                    {loadingSlots ? (
                      <div className="grid grid-cols-4 gap-2">{[...Array(8)].map((_, i) => <div key={i} className="h-12 bg-gray-100 animate-pulse rounded-input" />)}</div>
                    ) : (
                      <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
                        {slots.map((slot) => (
                          <button key={slot.time} disabled={!slot.available} onClick={() => setTime(slot.time)} className={`p-3 rounded-input text-sm font-medium border transition-all ${time === slot.time ? "bg-indigo-500 border-indigo-500 text-white shadow-md" : slot.available ? "bg-white border-line text-ink hover:border-indigo-500" : "bg-gray-50 border-transparent text-gray-400 cursor-not-allowed"}`}>
                            {slot.time}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-8 flex justify-end">
                  <button disabled={!date || !time} onClick={() => setStep(2)} className="bg-indigo-500 text-white px-8 py-3 rounded-input font-medium hover:bg-indigo-600 disabled:opacity-50 transition-colors">Continue</button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="animate-in fade-in">
                <h2 className="font-display text-3xl font-semibold text-indigo-950 mb-6">Guest Details</h2>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <input placeholder="First Name *" value={guest.firstName} onChange={e => setGuest({ ...guest, firstName: e.target.value })} className="w-full border border-line rounded-input p-3 bg-white focus:ring-2 focus:ring-indigo-500 outline-none" />
                    <input placeholder="Last Name *" value={guest.lastName} onChange={e => setGuest({ ...guest, lastName: e.target.value })} className="w-full border border-line rounded-input p-3 bg-white focus:ring-2 focus:ring-indigo-500 outline-none" />
                  </div>
                  <input type="email" placeholder="Email Address *" value={guest.email} onChange={e => setGuest({ ...guest, email: e.target.value })} className="w-full border border-line rounded-input p-3 bg-white focus:ring-2 focus:ring-indigo-500 outline-none" />
                  <input type="tel" placeholder="Phone Number *" value={guest.phone} onChange={e => setGuest({ ...guest, phone: e.target.value })} className="w-full border border-line rounded-input p-3 bg-white focus:ring-2 focus:ring-indigo-500 outline-none" />
                  <textarea placeholder="Special Requests (Optional)" value={guest.specialRequests} onChange={e => setGuest({ ...guest, specialRequests: e.target.value })} className="w-full border border-line rounded-input p-3 bg-white focus:ring-2 focus:ring-indigo-500 outline-none" rows={3} />
                </div>
                <div className="mt-8 flex justify-end">
                  <button disabled={!guest.firstName || !guest.lastName || !guest.email || !guest.phone} onClick={() => setStep(3)} className="bg-indigo-500 text-white px-8 py-3 rounded-input font-medium hover:bg-indigo-600 disabled:opacity-50 transition-colors">Review Booking</button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="animate-in fade-in">
                <h2 className="font-display text-3xl font-semibold text-indigo-950 mb-6">Confirm Reservation</h2>

                {error && <div className="bg-red-50 text-red-600 p-3 rounded-input mb-4 text-sm">{error}</div>}

                <div className="bg-cream rounded-input p-6 mb-6 border border-line">
                  <h3 className="font-display text-xl font-semibold text-indigo-900 mb-4 border-b border-line pb-2">Reservation Summary</h3>
                  <div className="space-y-2 text-sm">
                    <p><strong>Date:</strong> {date}</p>
                    <p><strong>Time:</strong> {time}</p>
                    <p><strong>Guests:</strong> {partySize}</p>
                    <p><strong>Name:</strong> {guest.firstName} {guest.lastName}</p>
                    <p><strong>Email:</strong> {guest.email}</p>
                    {guest.specialRequests && <p><strong>Requests:</strong> {guest.specialRequests}</p>}
                  </div>
                </div>

                <label className="flex items-start gap-3 mb-8 cursor-pointer">
                  <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} className="mt-1 w-4 h-4 text-indigo-500 rounded focus:ring-indigo-500" />
                  <span className="text-sm text-muted">I have read and accept the house rules (15-minute grace period, smart casual dress code).</span>
                </label>

                <button disabled={!agreed || isSubmitting} onClick={handleSubmit} className="w-full bg-indigo-500 text-white px-8 py-4 rounded-input font-medium hover:bg-indigo-600 disabled:opacity-50 transition-colors shadow-soft">
                  {isSubmitting ? "Confirming..." : "Confirm Reservation"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}