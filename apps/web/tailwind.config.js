/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0E2A52',
          deep: '#06142C',
          mid: '#17407C',
        },
        gold: {
          DEFAULT: '#C29A45',
          soft: '#DCBB6A',
          bright: '#F5CE6B',
        },
        paper: '#F6F7F9',
        card: '#FBFAF5',
        ink: '#15233D',
        muted: '#5E6A7E',
      },
      fontFamily: {
        serif: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Archivo', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        sharp: '4px',
      },
    },
  },
  plugins: [],
};
