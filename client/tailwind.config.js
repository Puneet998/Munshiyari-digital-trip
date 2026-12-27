/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#061124',
          900: '#0B1D3A',
          800: '#132B52',
        },
        mountain: {
          600: '#1E4E79',
          500: '#2563EB',
        },
        skyaccent: {
          400: '#38BDF8',
          500: '#0EA5E9',
        },
      },
    },
  },
  plugins: [],
};
