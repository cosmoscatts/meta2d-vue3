import type { Pen } from '@meta2d/core'

import {
  DefaultBackgroundColor,
  DefaultGridColor,
  DefaultPenColor,
  DefaultRuleColor,
  getDefaultActiveColor,
  getDefaultBackgroundColor,
  getDefaultGridColor,
  getDefaultHoverColor,
  getDefaultPenColor,
  getDefaultRuleColor,
} from '~/constants'
import type { ExtendedPen } from '~/types'

// 亮/暗模式卡片配色成对映射，保证测点与模板卡片在暗色画布上同样具有高对比度
const CARD_FILL_PAIRS: [string, string][] = [
  ['#E8F3FF', '#17253B'],
  ['#FFF7E8', '#2C2214'],
  ['#F5E8FF', '#271A38'],
  ['#E8FFEA', '#132A1C'],
  ['#FFECE8', '#2F191A'],
]

const LIGHT_PEN_COLORS = new Set([
  DefaultPenColor.LIGHT.toLowerCase(),
  '#1d2129',
  '#232323',
  '#000000',
])

const DARK_PEN_COLORS = new Set([
  DefaultPenColor.DARK.toLowerCase(),
  '#f6f6f6',
  '#f3f3f3',
  '#ffffff',
])

const LEGACY_BG_COLORS = new Set([
  DefaultBackgroundColor.LIGHT.toLowerCase(),
  DefaultBackgroundColor.DARK.toLowerCase(),
  '#fbfbff',
  '#182033',
])

const LEGACY_GRID_COLORS = new Set([
  DefaultGridColor.LIGHT.toLowerCase(),
  DefaultGridColor.DARK.toLowerCase(),
  '#e4e4e6',
  '#e5e7eb',
  '#434345',
  '#243047',
])

const LEGACY_RULE_COLORS = new Set([
  DefaultRuleColor.LIGHT.toLowerCase(),
  DefaultRuleColor.DARK.toLowerCase(),
  '#4e5969',
  '#64748b',
  '#c5c5c5',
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

export function listenDarkModeChange() {
  const { runWithoutDirty } = useProjects()

  function setBackground() {
    const currentBackground = meta2d.store.data.background?.toLowerCase()
    if (!currentBackground || LEGACY_BG_COLORS.has(currentBackground)) {
      meta2d.setBackgroundColor(getDefaultBackgroundColor())
    }
  }

  function setGridColor() {
    const currentGridColor = meta2d.store.data.gridColor?.toLowerCase()
    if (!currentGridColor || LEGACY_GRID_COLORS.has(currentGridColor)) {
      meta2d.setGrid({
        gridColor: getDefaultGridColor(),
      })
    }
  }

  function setRuleColor() {
    const currentRuleColor = meta2d.store.data.ruleColor?.toLowerCase()
    if (!currentRuleColor || LEGACY_RULE_COLORS.has(currentRuleColor)) {
      meta2d.setRule({
        ruleColor: getDefaultRuleColor(),
      })
    }
  }

  function setPenColors() {
    const targetPenColor = getDefaultPenColor()
    const targetBgColor = getDefaultBackgroundColor()
    const toDark = isDark.value

    Object.values(meta2d.store.pens).filter(Boolean).forEach((pen) => {
      const patch: Partial<ExtendedPen> = { id: pen.id }
      let changed = false

      // 1. 适配默认边框/线条色
      const colorLower = pen.color?.toLowerCase()
      if (!colorLower || LIGHT_PEN_COLORS.has(colorLower) || DARK_PEN_COLORS.has(colorLower)) {
        if (pen.color !== targetPenColor) {
          patch.color = targetPenColor
          changed = true
        }
      }

      // 2. 适配默认文字色（避免标题/设备名/测点文字在暗色模式下黑字叠黑底）
      const textColorLower = pen.textColor?.toLowerCase()
      const parentHasExplicitLightBg = pen.background && !mapCardBackground(pen.background, toDark) && !LEGACY_BG_COLORS.has(pen.background.toLowerCase())
      if (!parentHasExplicitLightBg && (!textColorLower || LIGHT_PEN_COLORS.has(textColorLower) || DARK_PEN_COLORS.has(textColorLower))) {
        if (pen.textColor !== targetPenColor) {
          patch.textColor = targetPenColor
          changed = true
        }
      }

      // 3. 适配模板/测点卡片柔和底色
      const mappedBg = mapCardBackground(pen.background, toDark)
      if (mappedBg && mappedBg !== pen.background) {
        patch.background = mappedBg
        changed = true
      }

      // 4. 适配连线文字底色（保证管道文字胶囊随画布背景同步）
      const textBgLower = (pen as ExtendedPen).textBackground?.toLowerCase()
      if (textBgLower && LEGACY_BG_COLORS.has(textBgLower)) {
        patch.textBackground = targetBgColor
        changed = true
      }

      if (changed) {
        meta2d.setValue(patch as Pen, { render: false })
      }
    })
  }

  function resetColor() {
    runWithoutDirty(() => {
      setBackground()
      setGridColor()
      setRuleColor()
      meta2d.setOptions({
        gridColor: getDefaultGridColor(),
        ruleColor: getDefaultRuleColor(),
        color: getDefaultPenColor(),
        background: getDefaultBackgroundColor(),
        activeColor: getDefaultActiveColor(),
        hoverColor: getDefaultHoverColor(),
      })
      setPenColors()
      meta2d.render()
    })
  }

  resetColor()
  return watch(isDark, resetColor)
}
