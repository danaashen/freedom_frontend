/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      colors: {
        brand: { 50: "#ecfdf3", 100: "#d1fadf", 500: "#12a150", 600: "#0b8a42", 700: "#086c34", 900: "#053d1e" },
      },
    },
  },
  plugins: [],
};
