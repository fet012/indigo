"use client";

import { useState } from "react";
import Image from "next/image";
import { venueConfig } from "@/lib/venue.config";

// Clean SVG Icons
const IconLocation = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
const IconClock = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
const IconPhone = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>;
const IconUser = () => <svg className="w-5 h-5 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>;
const IconMail = () => <svg className="w-5 h-5 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>;
const IconChevronDown = () => <svg className="w-4 h-4 text-muted absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>;
const IconUtensils = () => <svg className="w-4 h-4 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" /></svg>;
const IconCake = () => <svg className="w-4 h-4 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 15.546c-.523 0-1.046.151-1.5.454a2.704 2.704 0 01-3 0 2.704 2.704 0 00-3 0 2.704 2.704 0 01-3 0 2.704 2.704 0 00-3 0 2.704 2.704 0 01-3 0 2.701 2.701 0 00-1.5-.454M9 6v2m3-2v2m3-2v2M9 3h.01M12 3h.01M15 3h.01M21 21v-7a2 2 0 00-2-2H5a2 2 0 00-2 2v7h18zm-3-9v-2a2 2 0 00-2-2H8a2 2 0 00-2 2v2h12z" /></svg>;
const IconHeart = () => <svg className="w-4 h-4 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>;
const IconBriefcase = () => <svg className="w-4 h-4 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>;
const IconUsers = () => <svg className="w-4 h-4 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>;
const IconStar = () => <svg className="w-4 h-4 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" /></svg>;
const IconGraduation = () => <svg className="w-4 h-4 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l9-5-9-5-9 5 9 5z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" /></svg>;

export default function BookingPage() {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successRef, setSuccessRef] = useState("");
  const [error, setError] = useState("");
  const [manageToken, setManageToken] = useState("");

  // Booking State
  const [partySize, setPartySize] = useState(2);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [slots, setSlots] = useState<any[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [showingAllSlots, setShowingAllSlots] = useState(false);

  // Guest State
  const [guest, setGuest] = useState({
    title: "", firstName: "", lastName: "", email: "", phone: "+234 ", specialRequests: ""
  });
  const [occasion, setOccasion] = useState("");
  const [occasionOther, setOccasionOther] = useState("");
  const [dobMonth, setDobMonth] = useState("");
  const [dobDay, setDobDay] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [showRules, setShowRules] = useState(false);

  // Gallery State
  const images = ["/images/venue-1.jpg", "/images/venue-2.jpg", "/images/venue-3.jpg"];
  const [activeImage, setActiveImage] = useState(0);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);

  const fetchAvailability = async (newDate: string, newParty: number) => {
    if (!newDate) return;
    setLoadingSlots(true);
    setError("");
    setShowingAllSlots(false);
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
      const payload = { 
        partySize, date, time, 
        guest: { 
          ...guest, 
          occasion: occasion === "Other" ? occasionOther : occasion,
          birthday: dobMonth && dobDay ? { month: parseInt(dobMonth), day: parseInt(dobDay) } : undefined
        } 
      };

      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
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

  const occasionOptions = [
    { label: "Casual Dining", icon: <IconUtensils /> },
    { label: "Birthday", icon: <IconCake /> },
    { label: "Anniversary", icon: <IconHeart /> },
    { label: "Business", icon: <IconBriefcase /> },
    { label: "Date Night", icon: <IconUsers /> },
    { label: "First Date", icon: <IconStar /> },
    { label: "Graduation", icon: <IconGraduation /> },
  ];

  const getCelebrationMessage = () => {
    if (occasion === "Birthday") return "We would love to be part of your birthday celebration!";
    if (occasion === "Anniversary") return "Congratulations on your anniversary. Let us make it special.";
    if (occasion === "Date Night") return "A perfect evening for two awaits.";
    return "An evening above Lagos, hosted by Indigo.";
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
            <p><strong>Name:</strong> {guest.title} {guest.firstName} {guest.lastName}</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mt-6 mb-4">
            <a href={`/api/bookings/${manageToken}/ics`} className="flex-1 bg-indigo-500 text-white px-4 py-3 rounded-input font-medium text-center hover:bg-indigo-600 transition-colors">
              Add to Calendar
            </a>
            <a href={`/manage/${manageToken}`} className="flex-1 border border-line px-4 py-3 rounded-input font-medium text-center hover:bg-cream transition-colors">
              Manage Booking
            </a>
          </div>
          
          <button onClick={() => window.location.reload()} className="text-indigo-500 text-sm font-medium hover:underline mt-4">
            Make another booking
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-cream flex flex-col">
      <header className="bg-white border-b border-line py-4 px-6 flex items-center justify-between sticky top-0 z-50">
        <div className="w-32 relative h-12">
          <Image src="/logo.png" alt="Indigo by Fortys" fill className="object-contain object-left" />
        </div>
        <div className="flex items-center gap-2 md:gap-4 text-sm font-medium text-muted">
          {[1, 2, 3].map((num) => (
            <div key={num} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step === num ? 'bg-indigo-500 text-white' : step > num ? 'bg-indigo-100 text-indigo-500' : 'bg-gray-100'}`}>
                {num}
              </div>
              <span className={`hidden md:inline ${step === num ? 'text-ink' : ''}`}>
                {num === 1 ? 'Booking' : num === 2 ? 'Details' : 'Confirm'}
              </span>
              {num < 3 && <div className="w-6 md:w-12 h-[1px] bg-line" />}
            </div>
          ))}
        </div>
        <div className="w-32 text-right">
            {/* Empty div to balance the logo */}
        </div>
      </header>

      <div className="flex-1 max-w-7xl mx-auto w-full p-4 md:p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: GALLERY (Hidden on mobile, sticky on desktop) */}
        <div className="md:col-span-5 hidden md:block">
          <div className="bg-surface rounded-card overflow-hidden shadow-soft sticky top-28">
            <div className="relative h-[400px] w-full cursor-pointer group" onClick={() => setIsGalleryOpen(true)}>
              <Image src={images[activeImage]} alt="Indigo Rooftop" fill className="object-cover group-hover:scale-105 transition-transform duration-500" />
              <div className="absolute inset-0 bg-black/10 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                <span className="text-white opacity-0 group-hover:opacity-100 font-medium tracking-wide">Click to expand</span>
              </div>
              <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2">
                {images.map((_, i) => (
                  <button key={i} onClick={(e) => { e.stopPropagation(); setActiveImage(i); }} className={`w-2 h-2 rounded-full transition-all ${activeImage === i ? 'bg-white w-6' : 'bg-white/50'}`} />
                ))}
              </div>
            </div>
            <div className="p-6">
              <h1 className="font-display text-3xl font-semibold text-indigo-950 mb-2">Indigo</h1>
              <p className="text-muted mb-4 text-sm">{getCelebrationMessage()}</p>
              <div className="space-y-3 text-sm text-muted">
                <div className="flex items-center gap-3"><IconLocation /> <span>{venueConfig.address}</span></div>
                <div className="flex items-center gap-3"><IconClock /> <span>Tue – Sun · 9:00 AM to 9:00 PM</span></div>
                <div className="flex items-center gap-3"><IconPhone /> <span>{venueConfig.phone}</span></div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: FORM */}
        <div className="md:col-span-7">
          <div className="bg-surface rounded-card shadow-soft p-6 md:p-10">
            
            {/* STEP 1: DATE & TIME */}
            {step === 1 && (
              <div className="animate-in fade-in">
                <h2 className="font-display text-3xl font-semibold text-indigo-950 mb-6">Select Date & Time</h2>
                {error && <div className="bg-red-50 text-red-600 p-3 rounded-input mb-4 text-sm">{error}</div>}
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-muted mb-2">Guests</label>
                    <select value={partySize} onChange={(e) => { const v = parseInt(e.target.value); setPartySize(v); fetchAvailability(date, v); }} className="w-full border border-line rounded-input p-3 bg-white focus:ring-2 focus:ring-indigo-500 outline-none">
                      {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n} {n === 1 ? 'Guest' : 'Guests'}</option>)}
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
                      <>
                        <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
                          {slots.slice(0, showingAllSlots ? slots.length : 10).map((slot) => (
                            <button key={slot.time} disabled={!slot.available} onClick={() => setTime(slot.time)} className={`p-3 rounded-input text-sm font-medium border transition-all ${time === slot.time ? 'bg-indigo-500 border-indigo-500 text-white shadow-md' : slot.available ? 'bg-white border-line text-ink hover:border-indigo-500' : 'bg-gray-50 border-transparent text-gray-400 cursor-not-allowed'}`}>
                              {slot.time}
                            </button>
                          ))}
                        </div>
                        {slots.length > 10 && !showingAllSlots && (
                          <button onClick={() => setShowingAllSlots(true)} className="mt-3 text-sm font-medium text-indigo-500 hover:text-indigo-700 underline">
                            See more times...
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}

                <div className="mt-8 flex justify-end">
                  <button disabled={!date || !time} onClick={() => setStep(2)} className="bg-indigo-500 text-white px-8 py-3 rounded-input font-medium hover:bg-indigo-600 disabled:opacity-50 transition-colors">Continue</button>
                </div>
              </div>
            )}

            {/* STEP 2: GUEST DETAILS */}
            {step === 2 && (
              <div className="animate-in fade-in">
                <h2 className="font-display text-3xl font-semibold text-indigo-950 mb-1">Guest Details</h2>
                <p className="text-sm text-muted mb-6">Please provide your contact information</p>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-muted mb-1">Title</label>
                    <div className="relative">
                      <select value={guest.title} onChange={e => setGuest({...guest, title: e.target.value})} className="w-full border border-line rounded-input p-3 bg-white appearance-none outline-none focus:ring-2 focus:ring-indigo-500">
                        <option value="">Select</option>
                        <option value="Mr.">Mr.</option>
                        <option value="Mrs.">Mrs.</option>
                        <option value="Ms.">Ms.</option>
                        <option value="Dr.">Dr.</option>
                      </select>
                      <IconChevronDown />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="relative">
                      <label className="block text-sm font-medium text-muted mb-1">First Name *</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><IconUser /></div>
                        <input placeholder="First Name" value={guest.firstName} onChange={e => setGuest({...guest, firstName: e.target.value})} className="w-full border border-line rounded-input py-3 pl-10 pr-3 bg-white outline-none focus:ring-2 focus:ring-indigo-500" />
                      </div>
                    </div>
                    <div className="relative">
                      <label className="block text-sm font-medium text-muted mb-1">Last Name *</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><IconUser /></div>
                        <input placeholder="Last Name" value={guest.lastName} onChange={e => setGuest({...guest, lastName: e.target.value})} className="w-full border border-line rounded-input py-3 pl-10 pr-3 bg-white outline-none focus:ring-2 focus:ring-indigo-500" />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-muted mb-1">Email Address *</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><IconMail /></div>
                      <input type="email" placeholder="Email Address" value={guest.email} onChange={e => setGuest({...guest, email: e.target.value})} className="w-full border border-line rounded-input py-3 pl-10 pr-3 bg-white outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-muted mb-1">Phone Number *</label>
                    <div className="relative flex">
                      <div className="flex items-center justify-center border border-line rounded-l-input bg-gray-50 px-4 text-sm text-muted font-medium">+234</div>
                      <input type="tel" placeholder="800 000 0000" value={guest.phone.replace("+234 ", "")} onChange={e => setGuest({...guest, phone: "+234 " + e.target.value})} className="w-full border border-line rounded-r-input p-3 bg-white outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-line mt-6">
                    <label className="block text-sm font-medium text-ink mb-3">What occasion are you celebrating?</label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {occasionOptions.map(opt => (
                        <button key={opt.label} onClick={() => setOccasion(opt.label)} className={`flex flex-col items-center justify-center p-3 rounded-xl border text-sm transition-colors ${occasion === opt.label ? 'bg-indigo-50 border-indigo-500 text-indigo-900' : 'bg-white border-line text-muted hover:border-indigo-300'}`}>
                          {opt.icon}
                          <span className="mt-1">{opt.label}</span>
                        </button>
                      ))}
                    </div>
                    <div className="mt-3">
                      <input placeholder="Others?" value={occasionOther} onChange={e => {setOccasionOther(e.target.value); setOccasion("Other");}} className="w-full border border-line rounded-input p-3 bg-white outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-line mt-6">
                    <label className="block text-sm font-medium text-ink mb-3">Date of Birth (Day & Month) - Optional</label>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="relative">
                        <select value={dobMonth} onChange={e => setDobMonth(e.target.value)} className="w-full border border-line rounded-input p-3 bg-white appearance-none outline-none focus:ring-2 focus:ring-indigo-500">
                          <option value="">Month</option>
                          {["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map((m, i) => (
                            <option key={m} value={i+1}>{m}</option>
                          ))}
                        </select>
                        <IconChevronDown />
                      </div>
                      <div className="relative">
                        <select value={dobDay} onChange={e => setDobDay(e.target.value)} className="w-full border border-line rounded-input p-3 bg-white appearance-none outline-none focus:ring-2 focus:ring-indigo-500">
                          <option value="">Day</option>
                          {Array.from({length: 31}, (_, i) => i + 1).map(d => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                        <IconChevronDown />
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-line mt-6">
                    <label className="block text-sm font-medium text-ink mb-2">Special Requests / Dietary Notes</label>
                    <textarea placeholder="Do you have any special requests?" value={guest.specialRequests} onChange={e => setGuest({...guest, specialRequests: e.target.value})} className="w-full border border-line rounded-input p-3 bg-white outline-none focus:ring-2 focus:ring-indigo-500" rows={3} />
                  </div>
                </div>

                <div className="mt-8 flex justify-between items-center">
                  <button onClick={() => setStep(1)} className="text-indigoTheme-500 font-medium hover:underline flex items-center gap-2">
                    <span>←</span> Back
                  </button>
                  <button disabled={!guest.firstName || !guest.lastName || !guest.email || !guest.phone} onClick={() => setStep(3)} className="bg-indigo-500 text-white px-8 py-3 rounded-input font-medium hover:bg-indigo-600 disabled:opacity-50 transition-colors">Review Booking</button>
                </div>
              </div>
            )}

            {/* STEP 3: CONFIRM */}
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
                    <p><strong>Name:</strong> {guest.title} {guest.firstName} {guest.lastName}</p>
                    <p><strong>Email:</strong> {guest.email}</p>
                    {occasion && <p><strong>Occasion:</strong> {occasion === "Other" ? occasionOther : occasion}</p>}
                    {guest.specialRequests && <p><strong>Requests:</strong> {guest.specialRequests}</p>}
                  </div>
                </div>

                <label className="flex items-start gap-3 mb-8 cursor-pointer bg-indigo-50/50 p-4 rounded-input border border-indigo-100">
                  <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} className="mt-1 w-4 h-4 text-indigo-500 rounded focus:ring-indigo-500" />
                  <span className="text-sm text-muted">
                    I have read and accept the{" "}
                    <button type="button" onClick={() => setShowRules(true)} className="text-indigo-600 font-semibold hover:underline">
                      house rules and cancellation policy
                    </button>.
                  </span>
                </label>

                <div className="flex justify-between items-center mt-8">
                  <button onClick={() => setStep(2)} className="text-indigoTheme-500 font-medium hover:underline flex items-center gap-2">
                    <span>←</span> Back
                  </button>
                  <button disabled={!agreed || isSubmitting} onClick={handleSubmit} className="bg-indigo-500 text-white px-8 py-4 rounded-input font-medium hover:bg-indigo-600 disabled:opacity-50 transition-colors shadow-soft">
                    {isSubmitting ? "Confirming..." : "Confirm Reservation"}
                  </button>
                </div>
              </div>
            )}
            
          </div>
        </div>

        {/* MOBILE GALLERY (Only visible on Step 1) */}
        {step === 1 && (
          <div className="md:hidden col-span-1 mt-4">
            <div className="bg-surface rounded-card overflow-hidden shadow-soft">
              <div className="relative h-48 w-full cursor-pointer" onClick={() => setIsGalleryOpen(true)}>
                <Image src={images[activeImage]} alt="Indigo Rooftop" fill className="object-cover" />
                <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-2">
                  {images.map((_, i) => (
                    <button key={i} onClick={(e) => { e.stopPropagation(); setActiveImage(i); }} className={`w-2 h-2 rounded-full transition-all ${activeImage === i ? 'bg-white w-6' : 'bg-white/50'}`} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* HOUSE RULES MODAL */}
      {showRules && (
        <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-card max-w-lg w-full p-8 relative max-h-[80vh] overflow-y-auto">
            <button onClick={() => setShowRules(false)} className="absolute top-4 right-4 text-muted hover:text-ink">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
            <h3 className="font-display text-2xl font-semibold text-indigo-950 mb-4">House Rules & Policy</h3>
            <div className="space-y-4 text-sm text-muted">
              <p><strong>1. Grace Period:</strong> Your table will be held for 15 minutes past your booking time. After this, the table may be released to other guests.</p>
              <p><strong>2. Dress Code:</strong> We recommend smart casual attire for an evening at Indigo.</p>
              <p><strong>3. Cancellations:</strong> Free cancellation or changes online up to 24 hours before your reservation. Within 24 hours, please call us directly at 0906 608 0011.</p>
              <p><strong>4. Outside Food:</strong> Outside food and beverages are not permitted on the premises.</p>
              <p><strong>5. Children:</strong> Children are welcome, and we ask that they remain supervised at all times.</p>
              <p><strong>6. Large Parties:</strong> For parties of 7 or more, please call us at 0906 608 0011 to arrange your booking.</p>
            </div>
            <button onClick={() => setShowRules(false)} className="mt-8 w-full bg-indigo-500 text-white py-3 rounded-input font-medium hover:bg-indigo-600">
              I Understand
            </button>
          </div>
        </div>
      )}

      {/* FULLSCREEN GALLERY MODAL */}
      {isGalleryOpen && (
        <div className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <button onClick={() => setIsGalleryOpen(false)} className="absolute top-6 right-6 text-white bg-white/10 hover:bg-white/20 p-3 rounded-full transition-colors z-10">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
          
          <button onClick={() => setActiveImage((prev) => (prev === 0 ? images.length - 1 : prev - 1))} className="absolute left-6 text-white bg-white/10 hover:bg-white/20 p-3 rounded-full transition-colors z-10">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
          </button>

          <div className="relative w-full max-w-4xl h-[70vh]">
            <Image src={images[activeImage]} alt="Venue Photo" fill className="object-contain" />
          </div>

          <button onClick={() => setActiveImage((prev) => (prev === images.length - 1 ? 0 : prev + 1))} className="absolute right-6 text-white bg-white/10 hover:bg-white/20 p-3 rounded-full transition-colors z-10">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
          </button>
        </div>
      )}
    </main>
  );
}