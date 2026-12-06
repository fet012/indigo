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
        indigo: { 500: "#4C01A0", 900: "#2D014F", 950: "#18012E" },
        orchid: { 600: "#783893" },
        lavender: { 300: "#C6A2F7" },
        champagne: { 300: "#DAD1C7" },
        ink: "#010101",
        cream: "#F6F2EC",
        surface: "#FFFFFF",
        line: "#E6DFD6",
        muted: "#5E5668",
      },
      fontFamily: {
        display: ["'Cormorant Garamond'", "serif"],
        sans: ["'Montserrat'", "sans-serif"],
        script: ["'Pinyon Script'", "cursive"],
      },
      borderRadius: { card: "20px", input: "12px" },
      boxShadow: { soft: "0 12px 40px rgba(45,1,79,0.10)" },
      backgroundImage: {
        "signature-gradient": "linear-gradient(135deg, #2D014F 0%, #4C01A0 100%)",
      },
    },
  },
  plugins: [],
};
export default config;