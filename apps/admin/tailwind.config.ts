/** Mirrors apps/web/tailwind.config.ts so both applications share one token set. */
import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "rgb(var(--cx-background) / <alpha-value>)",
        surface: "rgb(var(--cx-surface) / <alpha-value>)",
        "surface-raised": "rgb(var(--cx-surface-raised) / <alpha-value>)",
        border: "rgb(var(--cx-border) / <alpha-value>)",
        primary: {
          DEFAULT: "rgb(var(--cx-primary) / <alpha-value>)",
          foreground: "rgb(var(--cx-primary-foreground) / <alpha-value>)",
          muted: "rgb(var(--cx-primary-muted) / <alpha-value>)",
        },
        content: {
          DEFAULT: "rgb(var(--cx-text) / <alpha-value>)",
          secondary: "rgb(var(--cx-text-secondary) / <alpha-value>)",
          muted: "rgb(var(--cx-text-muted) / <alpha-value>)",
        },
        danger: "rgb(var(--cx-danger) / <alpha-value>)",
        warning: "rgb(var(--cx-warning) / <alpha-value>)",
        success: "rgb(var(--cx-primary) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.125rem",
      },
      boxShadow: {
        glow: "0 0 0 1px rgb(var(--cx-primary) / 0.25), 0 18px 60px -24px rgb(var(--cx-primary) / 0.45)",
        card: "0 1px 0 0 rgb(255 255 255 / 0.03) inset, 0 24px 48px -32px rgb(0 0 0 / 0.6)",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.4s ease-out both",
        shimmer: "shimmer 1.6s infinite",
      },
    },
  },
  plugins: [],
};

export default config;
