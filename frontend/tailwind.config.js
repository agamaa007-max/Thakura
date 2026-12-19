/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0E2439',
          50: '#EDF2F6',
          100: '#D2DFE9',
          700: '#163858',
          800: '#0E2439',
          900: '#081523',
        },
        brand: {
          DEFAULT: '#0F7657',
          dark: '#0B5A42',
          light: '#169670',
          soft: '#E4F4EE',
        },
        gold: {
          DEFAULT: '#D97706',
          soft: '#FEF3C7',
          bright: '#F59E0B',
        },
        surface: {
          DEFAULT: '#F7F6F2',
          cool: '#F2F5F4',
          card: '#FFFFFF',
          border: '#E4E2DA',
        },
        ink: {
          DEFAULT: '#102030',
          muted: '#4E5D6C',
          subtle: '#6E7C89',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(14, 36, 57, 0.04), 0 6px 18px rgba(14, 36, 57, 0.045)',
        'card-hover': '0 14px 36px rgba(14, 36, 57, 0.11), 0 2px 6px rgba(15, 118, 87, 0.06)',
        elevated: '0 20px 50px rgba(8, 21, 35, 0.14)',
        'pop-brand': '0 6px 18px -4px rgba(15, 118, 87, 0.45), inset 0 1px 0 rgba(255,255,255,0.22)',
        'pop-navy': '0 6px 18px -4px rgba(14, 36, 57, 0.42), inset 0 1px 0 rgba(255,255,255,0.16)',
        'pop-gold': '0 6px 18px -4px rgba(217, 119, 6, 0.42), inset 0 1px 0 rgba(255,255,255,0.25)',
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-7px)' },
        },
        popIn: {
          '0%': { opacity: '0', transform: 'translateY(10px) scale(0.97)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        marquee: 'marquee 32s linear infinite',
        'float-slow': 'floatSlow 5.5s ease-in-out infinite',
        'float-delayed': 'floatSlow 6.5s ease-in-out 1.4s infinite',
        'pop-in': 'popIn 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        shimmer: 'shimmer 2.8s linear infinite',
      },
    },
  },
  plugins: [],
};
