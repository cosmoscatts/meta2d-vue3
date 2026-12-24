import type { Pen } from '@meta2d/core'

import { extractSignalKeyFromDataId, findSignalKeyByLabel } from '~/constants/signals'
import type { ExtendedPen } from '~/types'

/**
 * 获取测点信号类型键（基于全局信号注册表）：
 * 独立测点卡片优先匹配信号标签文本，聚合测点行及其他场景回退解析 dataId 后缀
 */
export function getSignalTypeValue(pen?: Pen) {
  if (!pen) {
    return ''
  }

  const children = pen.children
  if (children?.length === 7) {
    const signalPen = meta2d.findOne(children[2])
    if (signalPen) {
      const matched = findSignalKeyByLabel(signalPen.text)
      if (matched) return matched
    }
  }

  return extractSignalKeyFromDataId((pen as ExtendedPen).dataId)
}
