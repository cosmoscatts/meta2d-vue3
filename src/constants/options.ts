export const DefaultGridColor = {
  DARK: '#1A2438',
  LIGHT: '#EAEEF5',
} as const

export const DefaultRuleColor = {
  DARK: '#475569',
  LIGHT: '#94A3B8',
} as const

export const DefaultPenColor = {
  DARK: '#F1F5F9',
  LIGHT: '#1E293B',
} as const

export const DefaultBackgroundColor = {
  DARK: '#0B1120',
  LIGHT: '#F6F8FC',
} as const

export const getDefaultGridColor = () => isDark.value ? DefaultGridColor.DARK : DefaultGridColor.LIGHT
export const getDefaultRuleColor = () => isDark.value ? DefaultRuleColor.DARK : DefaultRuleColor.LIGHT
export const getDefaultPenColor = () => isDark.value ? DefaultPenColor.DARK : DefaultPenColor.LIGHT
export const getDefaultBackgroundColor = () => isDark.value ? DefaultBackgroundColor.DARK : DefaultBackgroundColor.LIGHT
export const getDefaultActiveColor = () => isDark.value ? '#A78BFA' : '#722ED1'
export const getDefaultHoverColor = () => isDark.value ? '#C4B5FD' : '#9254DE'

export function getDefaultOptions() {
  return {
    grid: true,
    gridColor: getDefaultGridColor(),
    gridSize: 15,
    rule: true,
    ruleColor: getDefaultRuleColor(),
    color: getDefaultPenColor(),
    disableScale: false,
    background: getDefaultBackgroundColor(),
    activeColor: getDefaultActiveColor(),
    hoverColor: getDefaultHoverColor(),
  }
}
