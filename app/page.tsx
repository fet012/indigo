"use client";

import { useState } from "react";
import Image from "next/image";
import { venueConfig } from "@/lib/venue.config";

export default function BookingPage() {
  const [step, setStep] = useState(1);
  
  // Form State
  const [partySize, setPartySize] = useState(2);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [slots, setSlots] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Gallery State
  const images = [
    "/images/venue-1.jpg", // Replace with real images
    "/images/venue-2.jpg",
    "/images/venue-3.jpg",
  ];
  const [activeImage, setActiveImage] = useState(0);

  // Fetch availability when date or party size changes
  const fetchAvailability = async (newDate: string, newParty: number) => {
    if (!newDate) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/availability?date=${newDate}&party=${newParty}`);
      const data = await res.json();
      if (res.ok) setSlots(data.slots);
    } catch (err) {
      setError("Failed to load times.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-cream flex flex-col">
      {/* HEADER WITH STEPPER */}
      <header className="bg-white border-b border-line py-4 px-6 flex items-center justify-between sticky top-0 z-50">
        <div className="w-32">
          {/* Replace with actual Indigo Logo SVG */}
          <div className="text-indigo-900 font-display text-2xl font-semibold tracking-tighter">indigo</div>
        </div>
        
        <div className="flex items-center gap-4 text-sm font-medium text-muted">
          {[1, 2, 3].map((num) => (
            <div key={num} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step === num ? 'bg-indigo-500 text-white' : step > num ? 'bg-indigo-100 text-indigo-500' : 'bg-gray-100'}`}>
                {num}
              </div>
              <span className={step === num ? 'text-ink' : ''}>
                {num === 1 ? 'Booking' : num === 2 ? 'Details' : 'Confirm'}
              </span>
              {num < 3 && <div className="w-12 h-[1px] bg-line" />}
            </div>
          ))}
        </div>
        
        <button className="text-muted hover:text-ink">✕</button>
      </header>

      {/* MAIN CONTENT SPLIT */}
      <div className="flex-1 max-w-7xl mx-auto w-full p-4 md:p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: VENUE GALLERY & INFO */}
        <div className="md:col-span-5 lg:col-span-5 hidden md:block">
          <div className="bg-surface rounded-card overflow-hidden shadow-soft sticky top-28">
            {/* Gallery */}
            <div className="relative h-[400px] w-full group">
              <Image 
                src={images[activeImage]} 
                alt="Indigo Rooftop" 
                fill 
                className="object-cover transition-opacity duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-indigo-950/80 to-transparent" />
              
              {/* Dots */}
              <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2">
                {images.map((_, i) => (
                  <button 
                    key={i} 
                    onClick={() => setActiveImage(i)}
                    className={`w-2 h-2 rounded-full transition-all ${activeImage === i ? 'bg-white w-6' : 'bg-white/50'}`}
                  />
                ))}
              </div>
            </div>

            {/* Info */}
            <div className="p-6">
              <h1 className="font-display text-3xl font-semibold text-indigo-950 mb-2">Indigo</h1>
              <p className="text-muted mb-4 text-sm">An evening above Lagos, hosted by Indigo.</p>
              
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-3 text-muted">
                  <span className="mt-0.5">📍</span>
                  <p>{venueConfig.address}</p>
                </div>
                <div className="flex items-start gap-3 text-muted">
                  <span className="mt-0.5">🕒</span>
                  <p>Tue – Sun · 4:00 PM to 11:30 PM</p>
                </div>
                <div className="flex items-start gap-3 text-muted">
                  <span className="mt-0.5">📞</span>
                  <a href={`tel:${venueConfig.phone}`} className="hover:text-indigo-500 transition-colors">{venueConfig.phone}</a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: BOOKING FORM */}
        <div className="md:col-span-7 lg:col-span-7">
          <div className="bg-surface rounded-card shadow-soft p-6 md:p-10">
            
            {/* STEP 1: DATE & TIME */}
            {step === 1 && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <h2 className="font-display text-3xl font-semibold text-indigo-950 mb-2">Select Date & Time</h2>
                <p className="text-muted mb-8">Choose your preferred dining experience.</p>

                <div className="space-y-6">
                  {/* Party Size & Date Row */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">Number of Guests</label>
                      <select 
                        value={partySize}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          setPartySize(val);
                          fetchAvailability(date, val);
                        }}
                        className="w-full border border-line rounded-input p-3 text-ink bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                      >
                        {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n} {n === 1 ? 'Guest' : 'Guests'}</option>)}
                      </select>
                      {partySize >= 7 && <p className="text-sm text-orchid-600 mt-2">For parties of 7+, call {venueConfig.phone}.</p>}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">Select Date</label>
                      <input 
                        type="date"
                        value={date}
                        min={new Date().toISOString().split("T")[0]}
                        onChange={(e) => {
                          setDate(e.target.value);
                          fetchAvailability(e.target.value, partySize);
                        }}
                        className="w-full border border-line rounded-input p-3 text-ink bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                    </div>
                  </div>

                  {/* Time Slots */}
                  {date && (
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">Available Times</label>
                      {loading ? (
                        <div className="grid grid-cols-4 gap-2">
                          {[...Array(8)].map((_, i) => <div key={i} className="h-12 bg-gray-100 animate-pulse rounded-input" />)}
                        </div>
                      ) : (
                        <div className="grid grid-cols-4 gap-2">
                          {slots.map((slot) => (
                            <button
                              key={slot.time}
                              disabled={!slot.available}
                              onClick={() => setTime(slot.time)}
                              className={`p-3 rounded-input text-sm font-medium border transition-all ${
                                time === slot.time 
                                  ? 'bg-indigo-500 border-indigo-500 text-white shadow-md' 
                                  : slot.available 
                                    ? 'bg-white border-line text-ink hover:border-indigo-500 hover:text-indigo-500' 
                                    : 'bg-gray-50 border-transparent text-gray-400 cursor-not-allowed'
                              }`}
                            >
                              {slot.time}
                            </button>
                          ))}
                        </div>
                      )}
                      {slots.length > 0 && slots.every(s => !s.available) && (
                        <p className="text-orchid-600 mt-4 text-sm font-medium">Fully booked for this day. Please try another date.</p>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-10 flex justify-end">
                  <button 
                    disabled={!date || !time}
                    onClick={() => setStep(2)}
                    className="bg-indigo-500 text-white px-8 py-3 rounded-button font-medium hover:bg-indigo-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-soft"
                  >
                    Continue
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2 & 3 will go here */}
            {step === 2 && (
              <div className="text-center py-20 text-muted">
                Step 2 (Guest Details) - Coming in the next message.
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}