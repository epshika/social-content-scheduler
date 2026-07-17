/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#0F1420',
          50: '#1A2133',
          100: '#161C2C',
          200: '#0F1420',
          300: '#0A0E17',
        },
        signal: {
          amber: '#F5A623',
          teal: '#3DDC97',
          coral: '#FF5C5C',
          violet: '#8C7CFF',
        },
        ash: {
          100: '#EDEFF5',
          300: '#B7BECC',
          500: '#8A93A6',
          700: '#4B5468',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        panel: '0 20px 60px -20px rgba(0,0,0,0.6)',
      },
      keyframes: {
        pulse_dot: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.4', transform: 'scale(1.4)' },
        },
        ticker: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        pulse_dot: 'pulse_dot 1.6s ease-in-out infinite',
        ticker: 'ticker 30s linear infinite',
      },
    },
  },
  plugins: [],
};
