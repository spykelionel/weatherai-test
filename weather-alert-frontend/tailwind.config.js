/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        night: '#0b1220',
        panel: '#131c2e',
        panel2: '#1a2436',
        line: '#263248',
        dim: '#9aa7ba',
        ink: '#e7edf5',
        accent: '#4f9cf9',
        accent2: '#2b7de9',
        // weather condition / rule tones
        rain: '#4f9cf9',
        storm: '#b892f6',
        frost: '#7fd3f2',
        wind: '#58c3b0',
        clear: '#f5b942',
        cloud: '#9fb0c7',
        hot: '#f97a5a',
        warn: '#f5a623',
        ok: '#35c28c',
        danger: '#f97066',
      },
      boxShadow: { card: '0 6px 24px rgba(0,0,0,0.35)' },
      keyframes: {
        slidein: {
          '0%': { opacity: '0', transform: 'translateY(-6px)' },
          '100%': { opacity: '1', transform: 'none' },
        },
      },
      animation: { slidein: 'slidein 0.25s ease' },
    },
  },
  // Condition tones are applied dynamically, so safelist the generated classes.
  safelist: [
    'text-rain', 'text-storm', 'text-frost', 'text-wind', 'text-clear', 'text-cloud', 'text-hot',
    'border-rain', 'border-storm', 'border-frost', 'border-wind', 'border-clear', 'border-cloud',
    'bg-rain/15', 'bg-storm/15', 'bg-frost/15', 'bg-wind/15', 'bg-clear/15', 'bg-cloud/15',
  ],
  plugins: [],
};
