import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';

export default {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  prefix: '',
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'Noto Sans',
          'sans-serif',
          'Apple Color Emoji',
          'Segoe UI Emoji',
          'Segoe UI Symbol',
          'Noto Color Emoji',
        ],
        heading: [
          'TT Firs Neue',
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'Noto Sans',
          'sans-serif',
        ],
        label: [
          'ABC Diatype',
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'Noto Sans',
          'sans-serif',
        ],
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        label: '#B4B4B4',
        sublabel: 'hsl(var(--sublabel))',
        borderActionCta: 'hsl(var(--border-action-cta))',
        borderCard: 'hsl(var(--border-card))',
        navActive: 'hsl(var(--nav-active))',
        textActivated: 'hsl(var(--text-activated))',
        textSuccess: 'hsl(var(--text-success))',
        textInfo: 'hsl(var(--text-info))',
        textWarning: 'hsl(var(--text-warning))',
        textOnActionInvert: 'hsl(var(--text-on-action-invert))',
        badgePrimary: 'hsl(var(--badge-primary))',
        dialogOverlay: 'hsla(var(--dialog-overlay))',
        dialogBorder: 'hsla(var(--dialog-border))',
        dialogButtonBg: 'hsla(var(--dialog-button-bg))',
        header: {
          bg: 'rgba(0, 0, 0, 0.24)',
          border: 'rgba(255, 255, 255, 0.05)',
        },
        table: {
          text: 'hsla(0, 0%, 87%, 1)',
          'row-selected-bg': 'var(--table-row-selected-bg)',
          'row-selected-border': 'var(--table-row-selected-border)',
        },
        slider: {
          active: 'hsl(var(--slider-active))',
        },
        divider: 'hsla(var(--divider))',
        badge: {
          apy: {
            bg: 'var(--badge-apy-bg)',
            border: 'var(--badge-apy-border)',
            text: 'hsla(var(--badge-apy-text))',
          },
        },
        green: {
          gains:
            'hsl(var(--button-default))' /* #73F9C4 - same as button default */,
        },
        button: {
          default: 'hsl(var(--button-default))',
          'default-foreground': 'hsl(var(--button-default-foreground))',
          secondary: 'hsl(var(--button-secondary))',
          'secondary-foreground': 'hsl(var(--button-secondary-foreground))',
          destructive: {
            bg: 'var(--button-destructive-bg)',
            'bg-hover': 'var(--button-destructive-bg-hover)',
            'bg-disabled': 'var(--button-destructive-bg-disabled)',
            text: 'var(--button-destructive-text)',
            border: 'var(--button-destructive-border)',
          },
        },
        control: {
          border: 'hsla(195, 68%, 20%, 1)',
        },
        lock: {
          bg: 'hsl(var(--lock-bg))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
          bg: 'hsl(var(--card-bg))',
        },
        page: {
          bg: 'hsl(var(--page-bg))',
        },
        sidebar: {
          DEFAULT: 'hsl(var(--sidebar-background))',
          foreground: 'hsl(var(--sidebar-foreground))',
          primary: 'hsl(var(--sidebar-primary))',
          'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
          accent: 'hsl(var(--sidebar-accent))',
          'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
          border: 'hsl(var(--sidebar-border))',
          ring: 'hsl(var(--sidebar-ring))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
        button: 'var(--radius-button)',
        card: 'var(--radius-card)',
      },
      boxShadow: {
        xs: 'var(--shadow-xs)',
        'nav-button': 'var(--nav-button-shadow)',
      },
      keyframes: {
        'accordion-down': {
          from: {
            height: '0',
          },
          to: {
            height: 'var(--radix-accordion-content-height)',
          },
        },
        'accordion-up': {
          from: {
            height: 'var(--radix-accordion-content-height)',
          },
          to: {
            height: '0',
          },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
      backgroundImage: {
        'brand-gradient':
          'linear-gradient(15deg, hsla(195, 100%, 60%, 1), hsla(156, 92%, 71%, 1))',
      },
    },
  },
  plugins: [animate],
} satisfies Config;
