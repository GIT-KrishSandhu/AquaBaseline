/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        sky: {
          50: '#F6FAFC',
          100: '#E8F3F8',
        },
        ink: {
          DEFAULT: '#0F2933',
          muted: '#475569',
        },
        primary: {
          DEFAULT: '#0D9488',
          dark: '#0F766E',
          soft: '#E6F7F5',
        },
        cyan: {
          DEFAULT: '#06B6D4',
          soft: '#E0F7FA',
        },
        normal: {
          DEFAULT: '#15803D',
          soft: '#DCFCE7',
        },
        watch: {
          DEFAULT: '#B45309',
          soft: '#FEF3C7',
        },
        alert: {
          DEFAULT: '#B91C1C',
          soft: '#FEE2E2',
        },
        surface: '#FFFFFF',
        hairline: '#D8E6EE',
      },
      fontFamily: {
        heading: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 41, 51, 0.06)',
        'card-hover': '0 4px 12px rgba(15, 41, 51, 0.08)',
      },
    },
  },
  plugins: [],
}
