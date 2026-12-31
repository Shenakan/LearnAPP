/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Share Tech Mono"', 'monospace'],
      },
      colors: {
        obsidian: '#070B12',
        abyss: '#0A111C',
        surface: '#0F1726',
        'surface-elevated': '#131D30',
        'cyan-hud': '#00F0FF',
        'violet-hud': '#A855F7',
        'coral-hud': '#FF6B6B',
        'amber-hud': '#FF9F43',
      },
      boxShadow: {
        'glow-cyan': '0 0 20px rgba(0, 240, 255, 0.25), 0 0 4px rgba(0, 240, 255, 0.45)',
        'glow-violet': '0 0 22px rgba(168, 85, 247, 0.30), 0 0 6px rgba(168, 85, 247, 0.50)',
        'glow-coral': '0 0 20px rgba(255, 107, 107, 0.28), 0 0 5px rgba(255, 107, 107, 0.45)',
      },
    },
  },
  plugins: [],
};
