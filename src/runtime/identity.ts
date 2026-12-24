import type { Meta2d, Pen } from '@meta2d/core'

import type { ExtendedPen } from '~/types'

import type { ViewerPenEvent } from './types/viewer'

const GROUP_HEADER_COUNT = 3
const GROUP_ROW_COUNT = 3

export function isPointCombine(name?: string) {
  return Boolean(name?.startsWith('point-combine'))
}

export function isPointGroup(name?: string) {
  return Boolean(name?.startsWith('point-group'))
}

export function isPointCard(name?: string) {
  return isPointCombine(name) || isPointGroup(name)
}

export function pointIdentity(tags: string[] = []) {
  return {
    equipmentId: tags.length >= 3 ? tags[0] || undefined : undefined,
    pointId: tags.length >= 3 ? tags[1] || undefined : undefined,
  }
}

export interface PointParts {
  root: ExtendedPen
  card: ExtendedPen
  label?: ExtendedPen
  value?: ExtendedPen
  time?: ExtendedPen
  dot?: ExtendedPen
  grouped: boolean
}

function getPen(pens: Record<string, ExtendedPen> | undefined, id?: string) {
  return id ? pens?.[id] : undefined
}

export function resolvePointParts(pens: Record<string, ExtendedPen> | undefined, point: ExtendedPen): PointParts {
  if (point.parentId) {
    const parent = getPen(pens, point.parentId)
    if (parent && isPointGroup(parent.name) && Array.isArray(parent.children)) {
      const index = parent.children.indexOf(point.id || '')
      if (index >= GROUP_HEADER_COUNT && (index - GROUP_HEADER_COUNT) % GROUP_ROW_COUNT === 2) {
        return {
          root: point,
          card: parent,
          dot: getPen(pens, parent.children[index - 2]),
          label: getPen(pens, parent.children[index - 1]),
          value: point,
          time: undefined,
          grouped: true,
        }
      }
    }
  }
  const children = point.children ?? []
  return {
    root: point,
    card: point,
    label: getPen(pens, children[1]),
    value: getPen(pens, children[3]),
    time: getPen(pens, children[4]),
    dot: getPen(pens, children[6]),
    grouped: false,
  }
}

export interface PointGroupRow {
  index: number
  dot: ExtendedPen
  label: ExtendedPen
  value: ExtendedPen
}

export function listPointGroupRows(pens: Record<string, ExtendedPen> | undefined, group: ExtendedPen): PointGroupRow[] {
  if (!isPointGroup(group.name) || !Array.isArray(group.children)) return []
  const rows: PointGroupRow[] = []
  for (let i = GROUP_HEADER_COUNT; i + 2 < group.children.length; i += GROUP_ROW_COUNT) {
    const dot = getPen(pens, group.children[i])
    const label = getPen(pens, group.children[i + 1])
    const value = getPen(pens, group.children[i + 2])
    if (dot && label && value) {
      rows.push({ index: rows.length, dot, label, value })
    }
  }
  return rows
}

function groupRowEvent(pens: Record<string, ExtendedPen>, group: ExtendedPen, targetId: string): ViewerPenEvent | undefined {
  const index = group.children?.indexOf(targetId) ?? -1
  if (index < GROUP_HEADER_COUNT) return undefined
  const base = GROUP_HEADER_COUNT + Math.floor((index - GROUP_HEADER_COUNT) / GROUP_ROW_COUNT) * GROUP_ROW_COUNT
  const labelPen = getPen(pens, group.children?.[base + 1])
  const valuePen = getPen(pens, group.children?.[base + 2])
  if (!valuePen?.id) return undefined
  return {
    kind: 'point',
    penId: valuePen.id,
    ...pointIdentity(valuePen.tags),
    label: labelPen?.text || valuePen.layerName || valuePen.dataId || '',
    dataId: valuePen.dataId,
    sourceKey: valuePen.sourceKey,
  }
}

export function identify(instance: Meta2d, target?: Pen): ViewerPenEvent | undefined {
  if (!target?.id) return
  const pens = instance.store.pens as Record<string, ExtendedPen>
  let pen: ExtendedPen | undefined = target
  // 普通组合允许嵌套，命中最内层业务对象。聚合卡片内点击具体行命中测点，点击标题栏命中设备。
  for (let depth = 0; pen?.id && depth < 64; depth++) {
    const { id, name, children, dataId, machineKind, sourceKey, tags = [] } = pen
    if (pen.parentId && isPointGroup(pens[pen.parentId]?.name)) {
      const parent = pens[pen.parentId]
      const rowEvent = groupRowEvent(pens, parent, id)
      if (rowEvent) return rowEvent
      const equipId = parent.tags?.[0] || undefined
      const headerLabel = getPen(pens, parent.children?.[1])?.text || parent.layerName || equipId || ''
      return equipId
        ? { kind: 'equipment', penId: parent.id || id, equipmentId: equipId, label: headerLabel }
        : { kind: 'pen', penId: parent.id || id, label: headerLabel }
    }
    if (isPointGroup(name)) {
      const equipId = tags[0] || undefined
      const headerLabel = getPen(pens, children?.[1])?.text || pen.layerName || equipId || ''
      return equipId
        ? { kind: 'equipment', penId: id, equipmentId: equipId, label: headerLabel }
        : { kind: 'pen', penId: id, label: headerLabel }
    }
    const point = tags.includes('hasPointId') || isPointCombine(name)
    if (point || machineKind || tags.includes('hasEquipId')) {
      return {
        kind: point ? 'point' : 'equipment',
        penId: id,
        ...point ? pointIdentity(tags) : { equipmentId: dataId || (tags.length === 2 && tags[0]) || undefined },
        label: (point && children && pens[children[1]]?.text) || pen.layerName || dataId || '',
        machineKind,
        dataId,
        sourceKey,
      }
    }
    pen = pen.parentId ? pens[pen.parentId] : undefined
  }
  return { kind: 'pen', penId: target.id, label: (target as ExtendedPen).layerName || target.text || '', sourceKey: (target as ExtendedPen).sourceKey }
}
