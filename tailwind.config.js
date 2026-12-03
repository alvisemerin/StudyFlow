/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: { sans: ['"Inter Variable"', 'Inter', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'] },
      colors: {
        accent: 'rgb(var(--accent) / <alpha-value>)',
        brand: 'rgb(var(--brand) / <alpha-value>)',
      },
      boxShadow: { soft: '0 1px 2px rgba(0,0,0,.04), 0 4px 16px rgba(0,0,0,.05)' },
    },
  },
  plugins: [],
};
