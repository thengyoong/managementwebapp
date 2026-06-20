import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#1a1a2e', 50: '#f0f0ff', 500: '#1a1a2e', 600: '#16162a', 700: '#111126' },
        accent: { DEFAULT: '#e94560', 500: '#e94560', 600: '#d03d55' },
      },
    },
  },
  plugins: [],
}

export default config
