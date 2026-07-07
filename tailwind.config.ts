import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        positive: "#16a34a",
        negative: "#dc2626",
        neutral: "#64748b",
        bg: "#0b0f14",
        panel: "#111823",
        border: "#1f2a37",
      },
    },
  },
  plugins: [],
};
export default config;
