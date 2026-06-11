/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        forest: {
          950: "#0a1a14",
          900: "#0f2a1f",
          800: "#163d2d",
          700: "#1e523d",
          600: "#286a4d",
          500: "#2d8659",
          400: "#49a67a",
          300: "#7bc99e",
        },
        amber: {
          500: "#f59e0b",
          400: "#fbbf24",
        },
        alert: {
          600: "#dc2626",
          500: "#ef4444",
        },
      },
      fontFamily: {
        mono: ["JetBrains Mono", "Fira Code", "Consolas", "monospace"],
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "slide-in": "slideIn 0.3s ease-out",
      },
      keyframes: {
        slideIn: {
          "0%": { transform: "translateX(100%)" },
          "100%": { transform: "translateX(0)" },
        },
      },
    },
  },
  plugins: [],
};
