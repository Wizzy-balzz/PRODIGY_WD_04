/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FAF9F6',
        lavender: '#B8AEF4',
        cyan: '#8DE2EB',
        ink: '#24232B',
        muted: '#E9E7E2',
        periwinkle: '#D9D5FC',
        palecyan: '#DDF7F7',
        success: '#63B88A',
        warning: '#E9B95D',
        coral: '#E47F85',
        darkbg: '#16161C',
        darkcard: '#1F1F27',
        darkborder: '#2E2D38',
      },
      fontFamily: {
        heading: ['"Space Grotesk"', 'sans-serif'],
        sans: ['"DM Sans"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      boxShadow: {
        soft: '0 8px 30px rgba(36, 35, 43, 0.06)',
        float: '0 18px 45px rgba(36, 35, 43, 0.10)',
        glow: '0 0 40px rgba(184, 174, 244, 0.28)',
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
          '50%': { transform: 'translateY(-10px) rotate(2deg)' },
        },
        floatReverse: {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
          '50%': { transform: 'translateY(8px) rotate(-2deg)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: 0.75, transform: 'scale(1)' },
          '50%': { opacity: 1, transform: 'scale(1.04)' },
        },
      },
      animation: {
        'float-slow': 'floatSlow 6s ease-in-out infinite',
        'float-reverse': 'floatReverse 7s ease-in-out infinite',
        'pulse-soft': 'pulseSoft 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
