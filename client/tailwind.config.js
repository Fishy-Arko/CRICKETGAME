/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      screens: {
        xs: '420px',
      },
      fontFamily: {
        display: ['Fredoka', 'Outfit', 'sans-serif'],
        sans: ['Outfit', 'system-ui', 'sans-serif'],
        chalk: ['Patrick Hand', 'cursive'],
      },
      colors: {
        chalkboard: '#1e4231',
        chalk: '#f4f7f2',
        godgold: '#facc15',
        godpurple: '#6d28d9',
      },
      animation: {
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'float-slow': 'floatSlow 4s ease-in-out infinite',
        'shimmer': 'shimmer 2.8s linear infinite',
        'pop-in': 'popIn 0.38s cubic-bezier(0.22, 1, 0.36, 1) both',
        'shake': 'shake 0.45s cubic-bezier(.36,.07,.19,.97) both',
        'coin-spin': 'coinSpin 1.4s cubic-bezier(0.2, 0.8, 0.2, 1) forwards',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 18px rgba(250, 204, 21, 0.45), 0 0 36px rgba(109, 40, 217, 0.35)' },
          '50%': { boxShadow: '0 0 30px rgba(250, 204, 21, 0.9), 0 0 60px rgba(168, 85, 247, 0.7)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        popIn: {
          '0%': { opacity: 0, transform: 'scale(0.84) translateY(12px)' },
          '100%': { opacity: 1, transform: 'scale(1) translateY(0)' },
        },
        shake: {
          '10%, 90%': { transform: 'translate3d(-3px, 0, 0)' },
          '20%, 80%': { transform: 'translate3d(4px, 0, 0)' },
          '30%, 50%, 70%': { transform: 'translate3d(-6px, 0, 0)' },
          '40%, 60%': { transform: 'translate3d(6px, 0, 0)' },
        },
      },
    },
  },
  plugins: [],
};
