/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FBF7EF',
        card: '#FFFDF8',
        ink: '#2B2B2B',
        muted: '#7A7065',
        line: '#E7DFD1',
        cinnabar: '#B5462F',
        'cinnabar-soft': '#F7E7E1',
        jade: '#3F7D6E',
        'jade-soft': '#E6F1ED',
        gold: '#B98A2F',
      },
      fontFamily: {
        poem: ['"STKaiti"', '"KaiTi"', '"Songti SC"', '"SimSun"', 'serif'],
      },
    },
  },
  plugins: [],
};
