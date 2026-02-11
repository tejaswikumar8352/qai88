import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#f5f8f3",
        ink: "#0d1f18",
        accent: "#0f766e",
        accent2: "#14532d"
      },
      backgroundImage: {
        "hero-grid":
          "radial-gradient(circle at 1px 1px, rgba(15, 118, 110, 0.18) 1px, transparent 0)"
      }
    }
  },
  plugins: []
};

export default config;
