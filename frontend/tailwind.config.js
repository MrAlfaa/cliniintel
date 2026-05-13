/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Public Sans"', 'sans-serif'],
        display: ['"Manrope"', 'sans-serif'],
      },
      colors: {
        clinical: {
          50: '#f2fbfb',
          100: '#ddf3f2',
          200: '#b8e7e4',
          300: '#80d1cd',
          400: '#46b4af',
          500: '#1b8f8b',
          600: '#117271',
          700: '#105a5b',
          800: '#10494b',
          900: '#0f3a3d',
          950: '#072527',
        },
        ink: {
          50: '#f6f8fa',
          100: '#eef2f5',
          200: '#d9e2e8',
          300: '#b9c8d3',
          400: '#8aa1b1',
          500: '#627b8d',
          600: '#4a6172',
          700: '#3b4e5d',
          800: '#32414d',
          900: '#2d3740',
          950: '#182128',
        },
      },
      boxShadow: {
        soft: '0 18px 45px rgba(15, 35, 42, 0.08)',
        panel: '0 22px 60px rgba(13, 38, 45, 0.12)',
      },
      borderRadius: {
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      backgroundImage: {
        'clinical-radial':
          'radial-gradient(circle at top left, rgba(27, 143, 139, 0.18), transparent 28%), radial-gradient(circle at bottom right, rgba(159, 188, 203, 0.2), transparent 24%)',
      },
    },
  },
  plugins: [],
}
