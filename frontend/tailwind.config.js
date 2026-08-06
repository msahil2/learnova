/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Learnova brand — deep indigo + electric violet accent
        brand: {
          50:  '#f0f0ff',
          100: '#e0e0fe',
          200: '#c4c2fd',
          300: '#a29afb',
          400: '#8270f8',
          500: '#6350f0',
          600: '#5038e3',
          700: '#4228c8',
          800: '#3621a2',
          900: '#2c1b82',
          950: '#1a1050',
        },
        // Neutral — cool slate
        surface: {
          50:  '#f8f8fc',
          100: '#f0f0f8',
          200: '#e2e2f0',
          300: '#cbcbdf',
          400: '#9898bb',
          500: '#6b6b96',
          600: '#4e4e72',
          700: '#38385a',
          800: '#252540',
          900: '#16162e',
          950: '#0d0d1f',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.25s ease-out',
        'pulse-slow': 'pulse 2.5s cubic-bezier(0.4,0,0.6,1) infinite',
        'spin-slow': 'spin 2s linear infinite',
        'typing': 'typing 1.2s steps(3) infinite',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        typing: {
          '0%,100%': { content: '"●"' },
          '33%':     { content: '"● ●"' },
          '66%':     { content: '"● ● ●"' },
        },
      },
      boxShadow: {
        'glow': '0 0 20px rgba(99,80,240,0.25)',
        'glow-sm': '0 0 10px rgba(99,80,240,0.15)',
        'card': '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04)',
        'card-hover': '0 4px 12px rgba(0,0,0,0.10), 0 2px 4px rgba(0,0,0,0.06)',
      },
    },
  },
  plugins: [],
};
