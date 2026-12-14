export enum defaultGridColorMap {
  DARK = '#1A2438',
  LIGHT = '#EAEEF5',
}
export enum defaultRuleColorMap {
  DARK = '#475569',
  LIGHT = '#94A3B8',
}
export enum defaultPenColorMap {
  DARK = '#F1F5F9',
  LIGHT = '#1E293B',
}
export enum defaultBackgroundColorMap {
  DARK = '#0B1120',
  LIGHT = '#F6F8FC',
}

export const getDefaultGridColor = () => isDark.value ? defaultGridColorMap.DARK : defaultGridColorMap.LIGHT;
export const getDefaultRuleColor = () => isDark.value ? defaultRuleColorMap.DARK : defaultRuleColorMap.LIGHT;
export const getDefaultPenColor = () => isDark.value ? defaultPenColorMap.DARK : defaultPenColorMap.LIGHT;
export const getDefaultBackgroundColor = () => isDark.value ? defaultBackgroundColorMap.DARK : defaultBackgroundColorMap.LIGHT;
export const getDefaultActiveColor = () => isDark.value ? '#A78BFA' : '#722ED1';
export const getDefaultHoverColor = () => isDark.value ? '#C4B5FD' : '#9254DE';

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
  };
}
