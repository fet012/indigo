// tailwind.config.ts
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        indigo: {
          500: "#4C01A0", // Brand primary
          900: "#2D014F", // Dark panels
          950: "#18012E", // Deepest backgrounds
        },
        orchid: {
          600: "#783893", // Hairlines, accents
        },
        lavender: {
          300: "#C6A2F7", // Highlights, text on dark
        },
        champagne: {
          300: "#DAD1C7", // Borders, subtle fills
        },
        ink: "#010101", // Body text
        cream: "#F6F2EC", // Page background
        surface: "#FFFFFF", // Card background
        line: "#E6DFD6", // Borders
        muted: "#5E5668", // Secondary text
      },
      fontFamily: {
        // We will inject these via next/font in layout.tsx
        display: ["var(--font-cormorant)", "serif"],
        sans: ["var(--font-montserrat)", "sans-serif"],
        script: ["var(--font-pinyon)", "cursive"],
      },
      borderRadius: {
        card: "20px",
        input: "12px",
      },
      boxShadow: {
        soft: "0 12px 40px rgba(45,1,79,0.10)",
      },
      backgroundImage: {
        "signature-gradient": "linear-gradient(135deg, #2D014F 0%, #4C01A0 100%)",
      }
    },
  },
  plugins: [],
};
export default config;