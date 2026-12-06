import type { Config } from 'tailwindcss'

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        // font-pixel = inherit от body[data-ui-font] — позволяет шрифту реально меняться
        pixel: ['inherit'],
        terminal: ['VT323', 'ui-monospace', 'monospace'],
      },
      colors: {
        ally: {
          glow: '#7cc8ff',
          deep: '#0a1530',
          cream: '#f4e4c1',
          hood: '#3a8ff5',
          shade: '#1f5fb8',
        },
      },
      boxShadow: {
        'px-sm': '2px 2px 0 rgba(36,97,194,0.55)',
        'px':    '3px 3px 0 rgba(36,97,194,0.6)',
        'px-lg': '4px 4px 0 rgba(36,97,194,0.65)',
        'px-inset': 'inset 0 0 0 2px rgba(36,97,194,0.4)',
      },
    },
  },
  plugins: [],
} satisfies Config
