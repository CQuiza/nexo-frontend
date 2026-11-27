import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f4f6fa',
          100: '#e6ebf3',
          200: '#c8d3e3',
          300: '#9eb0c9',
          400: '#6d87a8',
          500: '#4b6688',
          600: '#3a506e',
          700: '#2d3f57',
          800: '#1c2b3f',
          900: '#0b1f3a',
          950: '#071427',
        },
        plaza: {
          50: '#effaf5',
          100: '#d8f3e6',
          200: '#b4e6d2',
          300: '#84d2b7',
          400: '#4fb596',
          500: '#1f8a70',
          600: '#177a63',
          700: '#12604f',
          800: '#104c40',
          900: '#0e3f36',
        },
        accent: {
          50: '#eff5ff',
          100: '#dbe8fe',
          200: '#bfd7fe',
          300: '#93bbfd',
          400: '#609afa',
          500: '#2f6fed',
          600: '#1f56d8',
          700: '#1d45b0',
          800: '#1e3a8a',
          900: '#1e3470',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(11, 31, 58, 0.06), 0 8px 24px rgba(11, 31, 58, 0.06)',
      },
    },
  },
  plugins: [],
} satisfies Config
