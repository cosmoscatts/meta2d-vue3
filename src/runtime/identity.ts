import type { Meta2d, Pen } from '@meta2d/core'

import type { ExtendedPen } from '~/types'

import type { ViewerPenEvent } from './types/viewer'

export function pointIdentity(tags: string[] = []) {
  return {
    equipmentId: tags.length >= 3 ? tags[0] || undefined : undefined,
    pointId: tags.length >= 3 ? tags[1] || undefined : undefined,
  }
}

export function identify(instance: Meta2d, target?: Pen): ViewerPenEvent | undefined {
  if (!target?.id) return
  let pen: ExtendedPen | undefined = target
  // 普通组合允许嵌套，命中最内层业务对象。旧图无设备编号时不借用测量键。
  for (let depth = 0; pen?.id && depth < 64; depth++) {
    const { id, name, children, dataId, machineKind, sourceKey, tags = [] } = pen
    const point = tags.includes('hasPointId') || name?.startsWith('point-combine-')
    if (point || machineKind || tags.includes('hasEquipId')) {
      return {
        kind: point ? 'point' : 'equipment',
        penId: id,
        ...point ? pointIdentity(tags) : { equipmentId: dataId || (tags.length === 2 && tags[0]) || undefined },
        label: (point && children && instance.store.pens[children[1]]?.text) || pen.layerName || dataId || '',
        machineKind,
        dataId,
        sourceKey,
      }
    }
    pen = pen.parentId ? instance.store.pens[pen.parentId] : undefined
  }
  return { kind: 'pen', penId: target.id, label: (target as ExtendedPen).layerName || target.text || '', sourceKey: (target as ExtendedPen).sourceKey }
}
