import type { Locale } from '~/locales'
import { MESSAGES } from '~/locales'
import { GRAPHIC_LABELS } from '~/locales/graphics'

const STORAGE_KEY = 'meta2d-locale'

function detectInitialLocale(): Locale {
  if (typeof window === 'undefined') {
    return 'zh-CN'
  }
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'zh-CN' || saved === 'en-US') {
    return saved
  }
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en-US'
}

const locale = ref<Locale>(detectInitialLocale())

function syncDocumentLang(next: Locale) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = next
  }
}
syncDocumentLang(locale.value)

export function useI18n() {
  const isZh = computed(() => locale.value === 'zh-CN')

  function setLocale(next: Locale) {
    locale.value = next
    syncDocumentLang(next)
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, next)
    }
  }

  function toggleLocale() {
    setLocale(locale.value === 'zh-CN' ? 'en-US' : 'zh-CN')
  }

  function t(key: string, params?: Record<string, string | number>): string {
    const dict = MESSAGES[locale.value] || MESSAGES['zh-CN']
    let text = dict[key] ?? MESSAGES['zh-CN'][key] ?? key
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        text = text.replaceAll(`{${k}}`, String(v))
      }
    }
    return text
  }

  return {
    locale,
    isZh,
    graphicLabel: (label: string) => isZh.value ? label.replace('无 / None', '无') : GRAPHIC_LABELS[label] ?? label,
    setLocale,
    toggleLocale,
    t,
  }
}
