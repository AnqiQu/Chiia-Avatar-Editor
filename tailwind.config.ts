import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        chiia: {
          blue: "var(--chiia-blue)",
          softBlue: "var(--chiia-softBlue)",
          softBlue2: "var(--chiia-softBlue2)",
          lilac: "var(--chiia-lilac)",
          surface: "var(--chiia-surface)",
          surfaceAlt: "var(--chiia-surfaceAlt)",
          ink: "var(--chiia-ink)",
          glassWhite: "var(--chiia-glassWhite)",
          glassWhite2: "var(--chiia-glassWhite2)",
        },
      },
      fontFamily: {
        heading: ["var(--font-heading)", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.5rem",
      },
      boxShadow: {
        card: "0 18px 40px rgba(15,23,42,0.10)",
      },
    },
  },
  plugins: [],
};

export default config;
