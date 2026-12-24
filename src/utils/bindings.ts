import { pointIdentity } from '~/runtime/identity'
import type { ExtendedPen } from '~/types'

import type { Device } from './deviceCatalog'
import { replaceTagBySuffix } from './meta2d/point/layout'

type PenMap = Record<string, ExtendedPen>

export function collectBindings(roots: ExtendedPen[], pens: PenMap) {
  const seen = new Set<string>()
  const result: ExtendedPen[] = []
  function visit(pen?: ExtendedPen) {
    if (!pen?.id || seen.has(pen.id)) return
    seen.add(pen.id)
    if (pen.machineKind || pen.sourceKey || pen.statusKey || pen.stateRules?.length || pen.name?.startsWith('point-combine')
      || pen.tags?.some(tag => tag === 'hasPointId' || tag === 'hasEquipId' || tag.startsWith('point-link-'))) result.push(pen)
    for (const id of pen.children ?? []) visit(pens[id])
  }
  roots.forEach(visit)
  return result
}

export function dataReferences(pens: PenMap, catalog: Device[]) {
  const points = new Map(catalog.flatMap(d => d.points.map(p => [p.id, d.id] as const)))
  const counts = new Map<string, number>()
  const rows = collectBindings(Object.values(pens), pens).flatMap((pen) => {
    const id = pen.id
    if (!id) return []
    const point = pen.name?.startsWith('point-combine') || pen.tags?.includes('hasPointId')
    const { equipmentId, pointId } = point ? pointIdentity(pen.tags) : { equipmentId: pen.dataId, pointId: undefined }
    const label = (point && pen.children && pens[pen.children[1]]?.text) || pen.layerName || pen.name || pen.id
    const source = pen.sourceKey || (point && pen.dataId) || ''
    const keys = []
    if (source || (!pen.statusKey && !pen.tags?.some(tag => tag.startsWith('point-link-')))) keys.push({ key: source, status: false })
    if (pen.statusKey) keys.push({ key: pen.statusKey, status: true })
    return keys.map(({ key, status }) => {
      if (key) counts.set(key, (counts.get(key) ?? 0) + 1)
      const owner = points.get(key)
      const missing = !!key && !!catalog.length && (!owner || (equipmentId && owner !== equipmentId))
      return { id, label, key, equipmentId, pointId, status, missing }
    })
  })
  return { rows, counts }
}

interface Change {
  id: string
  label?: string
  patch: ExtendedPen
  diffs: { field: string; before: string; after: string }[]
}

// 编号关联只修改业务字段。画布 ID、几何连接和自定义标题保持不变。
export function planRebind(targets: ExtendedPen[], pens: PenMap, from: string, to: string, associate: boolean) {
  const changes: Change[] = []
  if (!from || !to || from === to) return changes
  const replace = (key: string) => key.startsWith(from) ? to + key.slice(from.length) : key
  for (const pen of targets) {
    if (!pen.id) continue
    const patch: ExtendedPen = { id: pen.id }
    const diffs: Change['diffs'] = []
    const point = pen.tags?.includes('hasPointId')
    for (const field of ['sourceKey', 'statusKey', 'dataId'] as const) {
      if (field === 'dataId' && !associate) continue
      // 旧测点可能仅有内部编号，换绑时为它建立独立的外部键。
      const before = pen[field] || (field === 'sourceKey' && point && !associate ? pen.dataId : undefined)
      if (!before || !before.startsWith(from)) continue
      patch[field] = replace(before)
      diffs.push({ field, before, after: patch[field] })
    }
    if (associate && pen.tags) {
      const original = pen.tags
      const link = original[0]?.startsWith('point-link-')
      const tags = pen.tags.map((tag, index) => {
        if (tag === 'hasPointId' || tag === 'hasEquipId') return tag
        if (link && index === 0) return 'point-link-' + replace(tag.slice('point-link-'.length))
        if (index < (point || link ? 2 : pen.tags?.includes('hasEquipId') ? 1 : 0)) return replace(tag)
        return tag
      })
      tags.forEach((after, index) => {
        const before = original[index]
        if (after !== before) {
          patch.tags = tags
          diffs.push({ field: index === (link ? 1 : 0) ? 'equipmentId' : 'pointId', before, after })
        }
      })
    }
    if (!diffs.length) continue
    changes.push({ id: pen.id, label: pen.layerName || pen.id, patch, diffs })
    if (point && patch.dataId && pen.children) {
      for (const [index, suffix] of [[3, '__value'], [4, '__time']] as const) {
        const child = pens[pen.children[index]]
        if (!child?.id || child.parentId !== pen.id) continue
        const tags = replaceTagBySuffix(child.tags, suffix, patch.dataId + suffix)
        changes.push({ id: child.id, patch: { id: child.id, tags }, diffs: [] })
      }
    }
  }
  return changes
}
