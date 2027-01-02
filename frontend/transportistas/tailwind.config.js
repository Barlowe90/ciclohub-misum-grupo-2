/** @type {import('tailwindcss').Config} */
module.exports = {
  // Las clases que se usan desde JS (public/js) tambien se escanean.
  content: ["./src/views/**/*.hbs", "./public/js/**/*.js", "./src/common/hbs-helpers.ts"],
  darkMode: ["class", '[data-theme="ciclovis-dark"]'],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "Segoe UI", "sans-serif"],
      },
    },
  },
  plugins: [require("daisyui")],
  daisyui: {
    themes: [
      {
        ciclovis: {
          primary: "#8f1d2c",
          "primary-content": "#ffffff",
          secondary: "#4c76a6",
          "secondary-content": "#ffffff",
          accent: "#2f8f62",
          neutral: "#262b36",
          "base-100": "#ffffff",
          "base-200": "#f5f6f8",
          "base-300": "#e7e9ed",
          "base-content": "#262b36",
          info: "#4c76a6",
          success: "#2f8f62",
          warning: "#c67a32",
          error: "#a94442",
          "error-content": "#ffffff",
        },
      },
      {
        "ciclovis-dark": {
          primary: "#c2413f",
          "primary-content": "#ffffff",
          secondary: "#6b93c4",
          "secondary-content": "#0f172a",
          accent: "#3fb37f",
          neutral: "#1f232b",
          "base-100": "#1d2129",
          "base-200": "#16191f",
          "base-300": "#2b303a",
          "base-content": "#e6e9ef",
          info: "#6b93c4",
          success: "#3fb37f",
          warning: "#e0954d",
          error: "#e06c6a",
        },
      },
    ],
    darkTheme: "ciclovis-dark",
  },
};
