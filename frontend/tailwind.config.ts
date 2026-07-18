import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#000000",
          soft: "#333333",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          alt: "#F8F9FA",
          line: "#E9ECEF",
        },
        brand: {
          DEFAULT: "#61C9FF", // The light blue from the image
        }
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        body: ["var(--font-body)", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
