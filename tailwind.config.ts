import type { Config } from 'tailwindcss'

/**
 * Identidad NEXO.
 *
 * La escala `navy`/`plaza`/`accent` se conserva como alias de compatibilidad
 * mientras las pantallas se migran a los tokens semánticos (`ink`, `canvas`,
 * `sand`, `success`, `info`, `warning`). Los valores ya no son los originales:
 * al cambiar aquí, toda la aplicación adopta la nueva piel de una vez.
 */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: {
          DEFAULT: '#E0E0E0',
          app: '#F4F4F2',
        },
        surface: '#FFFFFF',
        ink: {
          DEFAULT: '#363537',
          50: '#F4F4F2',
          100: '#E3E2DF',
          200: '#D2D1CE',
          300: '#A8A7A9',
          400: '#8A898C',
          500: '#6C6B6E',
          600: '#4A494C',
          700: '#3E3D40',
          800: '#363537',
          900: '#2A292B',
          950: '#1F1E20',
          muted: '#6C6B6E',
        },
        line: {
          DEFAULT: '#D2D1CE',
          soft: '#E3E2DF',
          strong: '#A8A7A9',
        },
        sand: {
          DEFAULT: '#D7C465',
          deep: '#CDB84F',
          soft: '#F0E7BE',
        },
        gold: '#A9803A',
        signal: '#E00000',
        danger: '#DC2626',
        success: '#1F6F5C',
        info: '#4B6688',
        warning: '#A9803A',
        navy: {
          50: '#F4F4F2',
          100: '#E3E2DF',
          200: '#D2D1CE',
          300: '#A8A7A9',
          400: '#8A898C',
          500: '#6C6B6E',
          600: '#4A494C',
          700: '#3E3D40',
          800: '#363537',
          900: '#2A292B',
          950: '#1F1E20',
        },
        plaza: {
          50: '#EEF3F1',
          100: '#DDE9E4',
          200: '#BED6CD',
          300: '#8FB9AB',
          400: '#5E9584',
          500: '#1F6F5C',
          600: '#1A5E4E',
          700: '#175447',
          800: '#123F35',
          900: '#0F3A31',
        },
        accent: {
          50: '#EEF1F5',
          100: '#DDE3EC',
          200: '#C0CBD9',
          300: '#97A9C0',
          400: '#6C85A4',
          500: '#4B6688',
          600: '#3F5875',
          700: '#3A506E',
          800: '#2D3F57',
          900: '#26364A',
        },
      },
      fontFamily: {
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Libre Caslon Text"', 'Georgia', 'serif'],
        serif: ['"Libre Caslon Text"', 'Georgia', 'serif'],
      },
      // Identidad de esquinas rectas. Solo `rounded-full` sobrevive para
      // avatares y pills de estado; el resto de la escala se neutraliza.
      borderRadius: {
        none: '0px',
        sm: '0px',
        DEFAULT: '0px',
        md: '0px',
        lg: '0px',
        xl: '0px',
        '2xl': '0px',
        '3xl': '0px',
        full: '9999px',
      },
      maxWidth: {
        shell: '1280px',
        measure: '62ch',
      },
      boxShadow: {
        plate: '0 18px 40px -24px rgba(42,41,43,0.45)',
        card: 'none',
      },
      spacing: {
        18: '4.5rem',
        22: '5.5rem',
        23: '5.75rem',
      },
      transitionDuration: {
        DEFAULT: '150ms',
      },
    },
  },
  plugins: [],
} satisfies Config
