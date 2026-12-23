import { useTheme } from '~/composables/useTheme'
import { DEFAULT_BACKGROUND_COLOR, DEFAULT_GRID_COLOR, DEFAULT_PEN_COLOR, DEFAULT_RULE_COLOR } from '~/constants/defaults'

const { isDark } = useTheme()

export const getDotColor = () => isDark.value ? '#29364C' : '#D1D9E5'
export const getPointBorder = () => isDark.value ? '#64748B' : '#A9B7CA'

export const getDefaultGridColor = () => isDark.value ? DEFAULT_GRID_COLOR.DARK : DEFAULT_GRID_COLOR.LIGHT
export const getDefaultRuleColor = () => isDark.value ? DEFAULT_RULE_COLOR.DARK : DEFAULT_RULE_COLOR.LIGHT
export const getDefaultPenColor = () => isDark.value ? DEFAULT_PEN_COLOR.DARK : DEFAULT_PEN_COLOR.LIGHT
export const getDefaultBackgroundColor = () => isDark.value ? DEFAULT_BACKGROUND_COLOR.DARK : DEFAULT_BACKGROUND_COLOR.LIGHT
export const getDefaultActiveColor = () => isDark.value ? '#A78BFA' : '#722ED1'
export const getDefaultHoverColor = () => isDark.value ? '#C4B5FD' : '#9254DE'

export function getDefaultOptions() {
  return {
    grid: true,
    gridColor: getDefaultGridColor(),
    gridSize: 20,
    rule: true,
    ruleColor: getDefaultRuleColor(),
    color: getDefaultPenColor(),
    disableScale: false,
    background: getDefaultBackgroundColor(),
    activeColor: getDefaultActiveColor(),
    hoverColor: getDefaultHoverColor(),
  }
}
