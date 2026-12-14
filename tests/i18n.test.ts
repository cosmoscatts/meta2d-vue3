import { describe, expect, it } from 'vitest';
import { useI18n } from '../src/composables/i18n';

describe('useI18n', () => {
  it('switches between zh-CN and en-US and interpolates parameters', () => {
    const { locale, setLocale, toggleLocale, t } = useI18n();

    setLocale('zh-CN');
    expect(locale.value).toBe('zh-CN');
    expect(t('props.multiTitle', { count: 3 })).toBe('多选排版 (3)');

    toggleLocale();
    expect(locale.value).toBe('en-US');
    expect(t('props.multiTitle', { count: 3 })).toBe('Multi-Select (3)');

    setLocale('zh-CN');
  });
});
