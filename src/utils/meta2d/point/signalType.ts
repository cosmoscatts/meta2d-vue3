import type { Pen } from '@meta2d/core'

import { SIGNAL_OPTIONS } from '~/constants/signals'
import { GRAPHIC_LABELS } from '~/locales/graphics'
import type { ExtendedPen } from '~/types'

/**
 * 获取测点信号类型（AVDT）
 * 独立测点卡片优先读取信号名，聚合测点行及其他场景回退解析 dataId 后缀
 */
export function getSignalTypeValue(pen?: Pen) {
  if (!pen) {
    return ''
  }

  const children = pen.children
  if (children?.length === 7) {
    const signalPen = meta2d.findOne(children[2])
    if (signalPen) {
      const matched = SIGNAL_OPTIONS.find(i => i.label === signalPen.text || GRAPHIC_LABELS[i.label] === signalPen.text)?.value
      if (matched) return matched
    }
  }

  const dataId = (pen as ExtendedPen).dataId || ''
  const suffix = /-([AVDT])$/.exec(dataId)
  return suffix ? suffix[1] : ''
}
