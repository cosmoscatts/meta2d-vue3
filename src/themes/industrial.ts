import type { ExtendedPen } from '~/types'

// 工业模板只转换出厂配色，图纸中其他颜色按用户设置保留。
const palette = [
  ['#f5f8fd', '#0d1c31'],
  ['#fcfdff', '#162b45'],
  ['#c6d5e6', '#314963'],
  ['#98b2cb', '#3b5875'],
  ['#7896b3', '#375676'],
  ['#142941', '#ebf4ff'],
  ['#1b354f', '#e5f0ff'],
  ['#425d77', '#b3c9e2'],
  ['#536c84', '#9db5cf'],
  ['#006d68', '#6fefe0'],
  ['#037299', '#5ad9ff'],
  ['#6932bb', '#bea6ff'],
  ['#047458', '#53e6bc'],
  ['#098767', '#36dbbe'],
  ['#c82b37', '#ff867d'],
] as const

const toLight = new Map<string, string>(palette.map(([light, dark]) => [dark, light]))
const toDark = new Map<string, string>(palette)

export function industrialColor(value: string, dark: boolean) {
  return (dark ? toDark : toLight).get(value.toLowerCase()) ?? value
}

const colorFields = ['background', 'color', 'textColor', 'activeTextColor', 'hoverTextColor', 'animateColor', '__normalTextColor'] as const

export function industrialPenColors(pen: ExtendedPen, dark: boolean) {
  const patch: Partial<ExtendedPen> = {}
  for (const field of colorFields) {
    const value = pen[field]
    if (typeof value !== 'string') continue
    const next = industrialColor(value, dark)
    if (next !== value) patch[field] = next
  }
  if (pen.alertConfig) {
    const { normalColor, alertColor } = pen.alertConfig
    const normal = normalColor && industrialColor(normalColor, dark)
    const alert = alertColor && industrialColor(alertColor, dark)
    if (normal !== normalColor || alert !== alertColor) {
      patch.alertConfig = { ...pen.alertConfig, normalColor: normal, alertColor: alert }
    }
  }
  return patch
}
