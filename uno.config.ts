import {
  defineConfig,
  presetAttributify,
  presetIcons,
  presetWebFonts,
  presetWind3,
  transformerDirectives,
  transformerVariantGroup,
} from 'unocss';

export default defineConfig({
  shortcuts: [
    {
      'text-base': 'text-#1e293b dark:text-#f1f5f9',
      'text-accent': 'text-[var(--c-accent)]',
      'border-base': 'border-[var(--c-border-base)]',
      'border-accent': 'border-[var(--c-accent-border)]',
      'border-box': 'border border-base border-solid rounded-lg',
      'bg-base': 'bg-white dark:bg-#0f172a',
      'bg-surface': 'bg-#f8fafc dark:bg-#162033',
      'bg-accent-soft': 'bg-[var(--c-accent-soft)]',
      'bg-glass': 'bg-white/88 dark:bg-#0f172a/88 backdrop-blur-10',
      'bg-hover': 'bg-slate-900/4 dark:bg-white/6',
      'bg-active': 'bg-slate-900/8 dark:bg-white/12',
      'text-button': 'border-box bg-hover hover:bg-active px3 py1 cursor-pointer flex gap-1 items-center justify-center transition',
      'icon-button': 'border border-transparent hover:bg-active rounded-lg h-30px w-30px cursor-pointer transition flex items-center justify-center',
      'icon-button-sm': 'border border-transparent hover:bg-active rounded-md p1 text-sm cursor-pointer transition flex items-center justify-center',
      'action-button': 'border border-base border-solid rounded-lg h-30px bg-transparent flex gap-1.5 items-center cursor-pointer px2.5 text-sm op85 hover:op100 hover:bg-hover transition',
      'action-button-active': 'bg-accent-soft text-accent border border-accent border-solid rounded-lg h-30px flex gap-1.5 items-center cursor-pointer px2.5 text-sm font-medium hover:op95 transition',
    },
    [/^btn-(\w+)$/, ([_, color]) => `op90 px2.5 py1 transition-all duration-200 ease-out no-underline! cursor-pointer hover:(text-${color} bg-${color}/10) border border-base! rounded`],
    [/^tag-(\w+)$/, ([_, color]) => `op90 px2.5 py1 transition-all duration-200 ease-out no-underline! cursor-pointer text-${color} bg-${color}/10 border border-base! rounded`],
  ],
  rules: [
    [/^slide-enter-(\d+)$/, ([_, n]) => ({
      '--enter-stage': n,
    })],
  ],
  presets: [
    presetAttributify(),
    presetWind3(),
    presetIcons({
      scale: 1.2,
    }),
    presetWebFonts({
      fonts: {
        sans: 'Inter',
        mono: 'DM Mono',
      },
    }),
  ],
  transformers: [
    transformerDirectives(),
    transformerVariantGroup(),
  ],
  theme: {
    breakpoints: {
      xs: '320px',
      sm: '640px',
      md: '1024px',
      lg: '1280px',
      xl: '1536px',
      xxl: '1920px',
    },
    colors: {
      primary: '#722ED1',
    },
  },
  safelist: [
    'i-lucide:gauge',
    'i-lucide:wind',
    'i-lucide:waves',
    'i-lucide:thermometer',
    'i-lucide:factory',
    'i-lucide:git-branch',
    'i-lucide:network',
    'i-lucide:spline',
    'i-lucide:cpu',
    'i-lucide:activity',
    'i-lucide:type',
    'i-lucide:layers',
    'i-lucide:hexagon',
    'i-lucide:eye',
    'i-lucide:eye-off',
    'i-lucide:lock',
    'i-lucide:lock-open',
  ],
});
