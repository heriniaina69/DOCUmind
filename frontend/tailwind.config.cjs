/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: "#2854f5",
        navy: "#101b3d",
      },
      boxShadow: {
        panel: "0 8px 30px rgba(35, 67, 151, 0.06)",
      },
    },
  },
  plugins: [],
};
