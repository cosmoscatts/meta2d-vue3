import { getDefaultBackgroundColor, getDefaultRuleColor, getDotColor } from '~/themes/palette'
import type { ExtendedMeta2dData } from '~/types'

export function baseCanvasMeta(name: string): Partial<ExtendedMeta2dData> {
  return {
    name,
    grid: true,
    gridStyle: 'dots',
    gridSize: 20,
    gridColor: getDotColor(),
    rule: true,
    ruleColor: getDefaultRuleColor(),
    background: getDefaultBackgroundColor(),
    locked: 0,
    scale: 1,
  }
}
