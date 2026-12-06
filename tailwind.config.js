/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#f6f3ea",
        navy: { DEFAULT: "#1b2a49", soft: "#4a5878" },
        forest: { DEFAULT: "#3f7d58", dark: "#336649" },
        gold: { DEFAULT: "#c9a24b", dark: "#a8801f" },
        line: "#e3dfd2",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      keyframes: {
        rise: { "0%": { opacity: 0, transform: "translateY(16px) scale(.96)" }, "100%": { opacity: 1, transform: "none" } },
      },
      animation: { rise: "rise .6s ease-out both" },
    },
  },
  plugins: [],
};
