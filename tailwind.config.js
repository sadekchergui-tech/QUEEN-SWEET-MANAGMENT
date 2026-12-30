/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Cairo', 'Tajawal', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#fdf5ef',
          100: '#fae8d7',
          200: '#f4cdb0',
          300: '#eca87f',
          400: '#e37b4d',
          500: '#dc5a2b',
          600: '#c74622',
          700: '#a5351d',
          800: '#842d1f',
          900: '#7c2d12',
        },
        gold: {
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
        },
      },
    },
  },
  plugins: [],
};
