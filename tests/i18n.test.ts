import { describe, expect, it } from 'vitest'

import { useI18n } from '../src/composables/useI18n'
import { MESSAGES } from '../src/locales'

describe('useI18n', () => {
  it('中英文词条与插值变量保持一致', () => {
    const zh = MESSAGES['zh-CN']
    const en = MESSAGES['en-US']
    expect(Object.keys(en).sort()).toEqual(Object.keys(zh).sort())
    for (const key of Object.keys(zh)) {
      expect(en[key].match(/\{\w+\}/g)?.sort(), key).toEqual(zh[key].match(/\{\w+\}/g)?.sort())
    }
  })

  it('switches between zh-CN and en-US and interpolates parameters', () => {
    const { locale, setLocale, toggleLocale, t } = useI18n()

    setLocale('zh-CN')
    expect(locale.value).toBe('zh-CN')
    expect(t('props.multiTitle', { count: 3 })).toBe('多选排版 (3)')

    toggleLocale()
    expect(locale.value).toBe('en-US')
    expect(t('props.multiTitle', { count: 3 })).toBe('Multi-Select (3)')

    setLocale('zh-CN')
  })
})
