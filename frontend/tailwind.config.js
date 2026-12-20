/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        border: '#E2E8F0',
        input: '#E2E8F0',
        ring: '#2563EB',
        background: '#F8FAFC',
        foreground: '#0B0D12',
        sidebar: '#0B0D12',
        primary: {
          DEFAULT: '#2563EB',
          foreground: '#FFFFFF',
        },
        secondary: {
          DEFAULT: '#14B8A6',
          foreground: '#FFFFFF',
        },
        muted: {
          DEFAULT: '#F1F5F9',
          foreground: '#64748B',
        },
        accent: {
          DEFAULT: '#EFF6FF',
          foreground: '#2563EB',
        },
        destructive: {
          DEFAULT: '#EF4444',
          foreground: '#FFFFFF',
        },
        card: {
          DEFAULT: '#FFFFFF',
          foreground: '#0B0D12',
        },
      },
      borderRadius: {
        lg: '0.875rem',
        md: '0.625rem',
        sm: '0.5rem',
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(11, 13, 18, 0.04), 0 1px 2px -1px rgba(11, 13, 18, 0.03)',
        'card-hover': '0 10px 25px -5px rgba(11, 13, 18, 0.07), 0 4px 10px -6px rgba(11, 13, 18, 0.04)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
