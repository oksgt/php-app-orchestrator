/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/renderer/index.html",
    "./src/renderer/src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: {
          light: '#f8fafc',
          dark: '#0a0e17',
        },
        surface: {
          light: '#ffffff',
          dark: '#111827',
          card: {
            light: '#ffffff',
            dark: '#131c2e',
          },
          border: {
            light: '#e2e8f0',
            dark: '#1e293b',
          }
        },
        primary: {
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#f97316', // Soft Orange Primary
          600: '#ea580c',
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12',
          950: '#431407',
        },
      },
      fontFamily: {
        sans: [
          'Segoe UI Variable Display',
          'Segoe UI',
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          'Cascadia Code',
          'JetBrains Mono',
          'Consolas',
          'Fira Code',
          'monospace',
        ],
      },
      borderRadius: {
        'xl': '0.75rem',
        'lg': '0.5rem',
        'md': '0.375rem',
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
}
