import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#2B3A42",
        paper: "#F1F6F5",
        line: "#D5E2E0",
        brand: { DEFAULT: "#3D7C80", dark: "#2F6165", soft: "#E2F0EE" },
        warn: "#A8661F",
        danger: { DEFAULT: "#B4503F", dark: "#963F30", soft: "#FBEDEA" },
      },
      fontFamily: {
        sans: ["'Segoe UI'", "system-ui", "-apple-system", "Roboto", "'Helvetica Neue'", "Arial", "sans-serif"],
      },
      borderRadius: { DEFAULT: "6px" },
    },
  },
  plugins: [],
};
export default config;
