import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        pitch: {
          950: '#060e0a', // Latar belakang lebih hitam elegan
          900: '#0a1811',
          800: '#10261c',
          700: '#173827',
        },
        gold: {
          400: '#facc15',
          500: '#eab308',
          600: '#ca8a04',
        }
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'sans-serif'],
      },
      boxShadow: {
        'glow': '0 0 20px -5px rgba(234, 179, 8, 0.4)',
      }
    },
  },
  plugins: [],
};
export default config;