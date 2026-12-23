import type { Pen } from '@meta2d/core'

import { SIGNAL_OPTIONS } from '~/constants/signals'
import { GRAPHIC_LABELS } from '~/locales/graphics'

/**
 * 获取测点信号类型（AVDT）
 * 目前是根据信号名称进行匹配
 */
export function getSignalTypeValue(pen?: Pen) {
  if (!pen) {
    return ''
  }

  const children = pen.children

  if (!children) {
    return ''
  }

  const pens = children.map(id => meta2d.findOne(id))

  if (!pens || !pens.length || pens.length !== 7) {
    return ''
  }

  const signalPen = pens[2]
  if (!signalPen) {
    return ''
  }

  return SIGNAL_OPTIONS.find(i => i.label === signalPen.text || GRAPHIC_LABELS[i.label] === signalPen.text)?.value || ''
}
