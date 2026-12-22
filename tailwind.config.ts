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
      },
      animation: {
        "fade-up": "fade-up 320ms cubic-bezier(0.22, 1, 0.36, 1) both",
      },
      backgroundImage: {
        "signature-gradient": "linear-gradient(135deg, #2D014F 0%, #4C01A0 100%)",
      },
    },
  },
  plugins: [],
};
export default config;