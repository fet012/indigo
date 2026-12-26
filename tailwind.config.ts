// tailwind.config.ts
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    // Staff dashboard classes live here. Only this file from lib/, so guest pages don't change.
    "./lib/adminUi.ts",
    // Guest-page field/button recipes (booking + welcome). Without this, classes used only here
    // (e.g. the buttons' px-8 padding) are never generated and the buttons collapse into circles.
    "./lib/ui.ts",
  ],
  theme: {
    extend: {
      colors: {
        indigo: { 500: "#4C01A0", 900: "#2D014F", 950: "#18012E" },
        orchid: { 600: "#783893" },
        lavender: { 300: "#C6A2F7" },
        champagne: { 300: "#DAD1C7" },
        ink: "#010101",
        cream: "#F6F2EC",
        porcelain: "#FBF9F6", // booking card surface over photography
        surface: "#FFFFFF",
        line: "#E6DFD6",
        muted: "#5E5668",
        edge: "#CBC1CF", // form control borders on porcelain
        // Links page ("/"): the bar at night. Deep indigo, lit plaster, backlit amber wood, marble.
        // DEFAULT = page (same as indigo-950); raised = solid fills (buttons, pop-up card); lift = hover.
        night: { DEFAULT: "#18012E", raised: "#21083A", lift: "#2A1046" },
        plaster: "#EFE6D8",
        brass: { 300: "#E8BF84", 500: "#D39A55" },
        vein: "#B9AFC6",
      },
      fontFamily: {
        // Variables set by next/font in app/layout.tsx.
        display: ["var(--font-display)", "'Cormorant Garamond'", "serif"],
        sans: ["var(--font-sans)", "'Montserrat'", "sans-serif"],
        script: ["var(--font-script)", "'Pinyon Script'", "cursive"],
        // Staff dashboard: the device's own UI font (Segoe UI on Windows, Roboto on Android, etc.).
        admin: ["system-ui", "-apple-system", "'Segoe UI'", "Roboto", "Arial", "sans-serif"],
      },
      borderRadius: { card: "20px", input: "12px" },
      boxShadow: { soft: "0 12px 40px rgba(45,1,79,0.10)" },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        // Booking steps: the next step arrives from the right, going back arrives from the left.
        "step-next": { from: { opacity: "0", transform: "translateX(20px)" }, to: { opacity: "1", transform: "none" } },
        "step-back": { from: { opacity: "0", transform: "translateX(-20px)" }, to: { opacity: "1", transform: "none" } },
        // Links page cover: the backlit sign is switched on, then its arched trim rises around it.
        "lights-on": { from: { filter: "brightness(0.3) saturate(0.7)" }, to: { filter: "brightness(1) saturate(1)" } },
        "trim-rise": { from: { clipPath: "inset(100% 0 0 0)" }, to: { clipPath: "inset(0 0 0 0)" } },
        // Left-to-right reveal: ARTEND brushstroke, reward ticket.
        "paint-on": { from: { clipPath: "inset(-20% 100% -20% 0)" }, to: { clipPath: "inset(-20% 0 -20% 0)" } },
        // For SVG paths with pathLength=1 and strokeDasharray=1.
        draw: { from: { strokeDashoffset: "1" }, to: { strokeDashoffset: "0" } },
        // Background photos: a very slow push-in while each one is showing.
        drift: { from: { transform: "scale(1)" }, to: { transform: "scale(1.05)" } },
      },
      animation: {
        "fade-up": "fade-up 320ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "fade-in": "fade-in 200ms ease-out both",
        "step-next": "step-next 360ms cubic-bezier(0.16, 1, 0.3, 1) both",
        "step-back": "step-back 360ms cubic-bezier(0.16, 1, 0.3, 1) both",
        "lights-on": "lights-on 1100ms cubic-bezier(0.3, 0, 0.2, 1) both",
        "trim-rise": "trim-rise 900ms cubic-bezier(0.16, 1, 0.3, 1) 350ms both",
        "paint-on": "paint-on 650ms cubic-bezier(0.65, 0, 0.2, 1) both",
        draw: "draw 700ms cubic-bezier(0.65, 0, 0.2, 1) both",
        drift: "drift 9s linear both",
      },
      transitionTimingFunction: { settle: "cubic-bezier(0.16, 1, 0.3, 1)" },
    },
  },
  plugins: [],
};
export default config;