import { DEFAULT_GRID_COLOR, DEFAULT_RULE_COLOR } from '~/constants/defaults'
import { designPen, editDesign } from '~/runtime/design'
import { diagramTheme } from '~/themes/diagram'
import {
  getDefaultActiveColor,
  getDefaultBackgroundColor,
  getDefaultGridColor,
  getDefaultHoverColor,
  getDefaultPenColor,
  getDefaultRuleColor,
  getDotColor,
} from '~/themes/palette'
import type { ExtendedMeta2dData } from '~/types'

const { isDark } = useTheme()
const LEGACY_GRID_COLORS = new Set([
  DEFAULT_GRID_COLOR.LIGHT.toLowerCase(),
  DEFAULT_GRID_COLOR.DARK.toLowerCase(),
  '#e4e4e6',
  '#e5e7eb',
  '#434345',
  '#243047',
])

const LEGACY_RULE_COLORS = new Set([
  DEFAULT_RULE_COLOR.LIGHT.toLowerCase(),
  DEFAULT_RULE_COLOR.DARK.toLowerCase(),
  '#4e5969',
  '#64748b',
  '#c5c5c5',
])

function setGridColor() {
  const currentGridColor = meta2d.store.data.gridColor?.toLowerCase()
  if ((meta2d.store.data as ExtendedMeta2dData).gridStyle === 'dots' && (!currentGridColor || ['#29364c', '#d1d9e5'].includes(currentGridColor))) {
    meta2d.setGrid({ gridColor: getDotColor() })
  } else if (!currentGridColor || LEGACY_GRID_COLORS.has(currentGridColor)) {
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

export function syncDiagramTheme() {
  const { runWithoutDirty } = useProjects()
  runWithoutDirty(() => {
    const data = meta2d.store.data as ExtendedMeta2dData
    const theme = diagramTheme(data, isDark.value)
    if (theme.industrial) data.templateTheme = 'industrial'
    if (theme.follows) {
      meta2d.setBackgroundColor(theme.background)
      setGridColor()
      setRuleColor()
      for (const pen of data.pens) {
        const patch = theme.penColors(designPen(meta2d, pen), pen.parentId ? meta2d.store.pens[pen.parentId] : undefined)
        if (Object.keys(patch).length) {
          editDesign(meta2d, { ...patch, id: pen.id })
        }
      }
    }
    meta2d.setOptions({
      gridColor: getDefaultGridColor(),
      ruleColor: getDefaultRuleColor(),
      color: getDefaultPenColor(),
      background: getDefaultBackgroundColor(),
      activeColor: data.editorActiveColor || getDefaultActiveColor(),
      hoverColor: data.editorHoverColor || getDefaultHoverColor(),
    })
    meta2d.render()
  })
}

export function useDiagramTheme() {
  syncDiagramTheme()
  const stop = watch(isDark, syncDiagramTheme)
  meta2d.on('opened', syncDiagramTheme)
  return () => {
    stop()
    meta2d.off('opened', syncDiagramTheme)
  }
}
