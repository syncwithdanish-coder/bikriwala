/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FAF7F2',
        charcoal: '#2C2C2A',
        brand: '#854F0B',
        'warm-gray': '#8C7B6B',
        'warm-bg': '#F5F0E8',
        'warm-border': '#E8E0D0',
      },
      fontFamily: {
        serif: ['var(--font-playfair)', 'Georgia', 'serif'],
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
