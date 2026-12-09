/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          950: '#09090b',
          900: '#121216',
          800: '#1b1b21',
          700: '#27272f'
        }
      }
    }
  },
  plugins: []
};
