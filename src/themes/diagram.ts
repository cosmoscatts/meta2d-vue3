import { DEFAULT_BACKGROUND_COLOR, DEFAULT_PEN_COLOR } from '~/constants/defaults'
import { isPointCard } from '~/runtime/identity'
import { industrialColor, industrialPenColors } from '~/themes/industrial'
import type { ExtendedMeta2dData, ExtendedPen } from '~/types'

// 亮/暗模式卡片配色成对映射，保证测点与模板卡片在暗色画布上同样具有高对比度
const CARD_FILL_PAIRS: [string, string][] = [
  ['#F8FAFC', '#162032'],
  ['#E8F3FF', '#17253B'],
  ['#FFF7E8', '#2C2214'],
  ['#F5E8FF', '#271A38'],
  ['#E8FFEA', '#132A1C'],
  ['#FFECE8', '#2F191A'],
]

const LIGHT_PEN_COLORS = new Set([
  DEFAULT_PEN_COLOR.LIGHT.toLowerCase(),
  '#1d2129',
  '#232323',
  '#000000',
])

const DARK_PEN_COLORS = new Set([
  DEFAULT_PEN_COLOR.DARK.toLowerCase(),
  '#e5e7eb',
  '#f6f6f6',
  '#f3f3f3',
  '#ffffff',
])

const POINT_BORDER_COLORS = new Set([
  '#3b4e6b',
  '#64748b',
  '#a9b7ca',
])

const DIVIDER_COLORS = new Set([
  '#d8e1ec',
  '#243248',
])

const TEXT_THEME_PAIRS: [string, string][] = [
  ['#64748B', '#94A3B8'],
  ['#722ED1', '#A78BFA'],
  ['#165DFF', '#76ADFF'],
  ['#0284C7', '#38BDF8'],
  ['#D97706', '#FBBF24'],
  ['#059669', '#34D399'],
]

function mapPairColor(value: string | undefined, pairs: [string, string][], toDark: boolean): string | undefined {
  if (!value) return undefined
  const lower = value.toLowerCase()
  for (const [lightHex, darkHex] of pairs) {
    if (toDark && lower === lightHex.toLowerCase()) return darkHex
    if (!toDark && lower === darkHex.toLowerCase()) return lightHex
  }
  return undefined
}

const LEGACY_BG_COLORS = new Set([
  DEFAULT_BACKGROUND_COLOR.LIGHT.toLowerCase(),
  DEFAULT_BACKGROUND_COLOR.DARK.toLowerCase(),
  '#fbfbff',
  '#182033',
])

function mapCardBackground(bg: string | undefined, toDark: boolean): string | undefined {
  if (!bg) {
    return undefined
  }
  const lower = bg.toLowerCase()
  for (const [lightHex, darkHex] of CARD_FILL_PAIRS) {
    if (toDark && lower === lightHex.toLowerCase()) {
      return darkHex
    }
    if (!toDark && lower === darkHex.toLowerCase()) {
      return lightHex
    }
  }
  return undefined
}

// 旧图纸没有标记，只有能确认是默认背景时才联动。手动锁定优先于色值判断。
export function diagramTheme(data: Partial<ExtendedMeta2dData>, dark: boolean) {
  const current = data.background?.toLowerCase()
  const industrial = data.templateTheme === 'industrial'
    || (current === '#0d1c31' && data.pens?.some(p => (p as ExtendedPen).sampleRange)) || false
  const follows = !data.fixedBackground && !data.bkImage
    && (!current || LEGACY_BG_COLORS.has(current) || (industrial && ['#0d1c31', '#f5f8fd'].includes(current)))
  const defaultBackground = industrial ? industrialColor('#0d1c31', dark) : dark ? DEFAULT_BACKGROUND_COLOR.DARK : DEFAULT_BACKGROUND_COLOR.LIGHT
  const background = follows ? defaultBackground : data.background
  const foreground = dark ? DEFAULT_PEN_COLOR.DARK : DEFAULT_PEN_COLOR.LIGHT
  const isDefault = (value?: string) => !value || LIGHT_PEN_COLORS.has(value.toLowerCase()) || DARK_PEN_COLORS.has(value.toLowerCase())

  function penColors(pen: ExtendedPen, parent?: ExtendedPen) {
    // 组合图元的属性会递归写入子项，测点卡片、读数和状态灯需分别转换。
    if (!follows) return {}
    const patch: Partial<ExtendedPen> = industrial ? industrialPenColors(pen, dark) : {}
    if (isPointCard(pen.name)) {
      return patch.alertConfig ? { alertConfig: patch.alertConfig } : {}
    }
    const point = isPointCard(parent?.name)
    if (point && pen.__normalTextColor && isDefault(pen.__normalTextColor)) patch.__normalTextColor = foreground
    const fill = mapCardBackground(pen.background, dark)
    if (fill) patch.background = fill
    if (point && (pen.name === 'rectangle' || pen.name === 'line')) {
      const lowerColor = pen.color?.toLowerCase() || ''
      if (isDefault(pen.color) || POINT_BORDER_COLORS.has(lowerColor)) {
        const border = dark ? '#3B4E6B' : '#A9B7CA'
        if (pen.color !== border) patch.color = border
        if (pen.name === 'line') {
          if (pen.activeColor !== border) patch.activeColor = border
          if (pen.hoverColor !== border) patch.hoverColor = border
        }
      }
    } else if (point && pen.name === 'circle') {
      if (isDefault(pen.color) && pen.background) {
        if (pen.color !== pen.background) patch.color = pen.background
        if (pen.activeColor !== pen.background) patch.activeColor = pen.background
        if (pen.hoverColor !== pen.background) patch.hoverColor = pen.background
      }
    } else if (pen.name === 'line' && DIVIDER_COLORS.has(pen.color?.toLowerCase() || '')) {
      const divider = dark ? '#243248' : '#D8E1EC'
      if (pen.color !== divider) patch.color = divider
    } else {
      const needsStroke = pen.color != null || (pen.name !== 'image' && pen.name !== 'text' && pen.lineWidth !== 0)
      if (needsStroke && isDefault(pen.color) && pen.color !== foreground) patch.color = foreground
    }
    const needsText = pen.textColor != null || Boolean(pen.text)
    if (needsText && (!pen.background || fill || LEGACY_BG_COLORS.has(pen.background.toLowerCase())) && isDefault(pen.textColor) && pen.textColor !== foreground) {
      patch.textColor = foreground
    }
    if (point && ['#52647d', '#a9b7ca'].includes(pen.textColor?.toLowerCase() || '')) {
      patch.textColor = dark ? '#A9B7CA' : '#52647D'
    }
    const pairedText = mapPairColor(pen.textColor, TEXT_THEME_PAIRS, dark)
    if (!point && pairedText && (pen.name === 'text' || (pen.name === 'line' && pen.autoPlay))) {
      patch.textColor = pairedText
      if (pen.name === 'text' && pen.color && mapPairColor(pen.color, TEXT_THEME_PAIRS, dark)) {
        patch.color = pairedText
      }
    }
    if (pen.textBackground && LEGACY_BG_COLORS.has(pen.textBackground.toLowerCase())) patch.textBackground = defaultBackground
    if (point && pen.name === 'text') {
      const text = patch.textColor || pen.textColor || foreground
      if (pen.activeTextColor !== text) patch.activeTextColor = text
      if (pen.hoverTextColor !== text) patch.hoverTextColor = text
    }
    return patch
  }

  return { follows, background, defaultBackground, industrial, penColors }
}
