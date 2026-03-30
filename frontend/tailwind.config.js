/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        luxury: {
          bg: {
            primary: '#0B0B0B',
            secondary: '#141414',
            card: '#1C1C1C',
          },
          gold: {
            DEFAULT: '#C8A44B',
            hover: '#E0C36A',
          },
          text: {
            primary: '#FFFFFF',
            secondary: '#A0A0A0',
          },
          border: 'rgba(255,255,255,0.08)',
        },
      },
      fontFamily: {
        heading: ['Playfair Display', 'Cinzel', 'serif'],
        body: ['Inter', 'Poppins', 'sans-serif'],
      },
      letterSpacing: {
        'luxury': '0.1em',
      },
    },
  },
  plugins: [],
}

