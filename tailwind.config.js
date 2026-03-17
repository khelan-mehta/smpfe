/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#2563EB', 50: '#EFF6FF', 500: '#3B82F6', 700: '#1D4ED8', 900: '#1E3A8A' },
        success: '#16A34A',
        warning: '#D97706',
        danger: '#DC2626',
        surface: '#F8FAFC',
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
