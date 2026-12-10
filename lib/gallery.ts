// lib/gallery.ts
export type VenuePhoto = { src: string; alt: string };

// Full gallery ("View Photos"), best first.
export const GALLERY_PHOTOS: VenuePhoto[] = [
  { src: "/images/venue-2.jpg", alt: "The Indigo bar, with the illuminated Indigo by Fortys sign between arched bottle shelves" },
  { src: "/images/venue-6.jpg", alt: "Black stone tables with purple velvet armchairs on the rooftop" },
  { src: "/images/venue-1.jpg", alt: "Lounge seating with amber velvet cushions under gold strip lighting" },
  { src: "/images/venue-7.jpg", alt: "Channel-tufted velvet banquette beneath glowing gold-lit glass panels" },
  { src: "/images/venue-5.jpg", alt: "Bar counter lit in warm amber, with whisky and cognac on display" },
  { src: "/images/venue-4.jpg", alt: "Corner banquette by the windows overlooking the Lagos skyline at night" },
  { src: "/images/venue-3.jpg", alt: "View across the marble bar to the dining room and its classical columns" },
];

// Rotating page background: the moodiest seating shots, which sit well behind the form.
export const BACKGROUND_PHOTOS: VenuePhoto[] = [
  GALLERY_PHOTOS[3], // venue-7
  GALLERY_PHOTOS[1], // venue-6
  GALLERY_PHOTOS[2], // venue-1
  GALLERY_PHOTOS[5], // venue-4
];
