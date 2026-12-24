import type { Pen } from '@meta2d/core'
import { deepClone, s8 } from '@meta2d/core'

import { LONG_SIGNAL_LAYOUT } from '~/graphics/measurementPoint'
import { designPen } from '~/runtime/design'
import { isPointCard } from '~/runtime/identity'
import { diagramTheme } from '~/themes/diagram'
import { getDefaultPenColor } from '~/themes/palette'
import type { ExtendedPen, GraphicItem } from '~/types'

let quickInsertStep = 0

function cloneWithFreshIds(rawData: Partial<ExtendedPen>[]): ExtendedPen[] {
  const cloned = deepClone(rawData) as ExtendedPen[]
  const idMap = new Map<string, string>()
  const color = getDefaultPenColor()

  cloned.forEach((item) => {
    if (item.id) {
      const nextId = s8()
      idMap.set(item.id, nextId)
      item.id = nextId
    } else {
      item.id = s8()
    }
    if (!item.color && item.name !== 'image' && item.name !== 'text' && !isPointCard(item.name)) {
      item.color = color
    }
  })

  cloned.forEach((item) => {
    if (item.parentId) {
      item.parentId = idMap.get(item.parentId)
    }
    if (Array.isArray(item.children)) {
      item.children = item.children.flatMap(cid => idMap.get(cid) ?? [])
    }
  })

  // 兼容旧组件仅保存 children 的情况，独立根节点保持独立。
  const byId = new Map(cloned.map(item => [item.id, item]))
  for (const parent of cloned) {
    for (const id of parent.children ?? []) {
      const child = byId.get(id)
      if (child) child.parentId = parent.id
    }
    for (const anchor of parent.anchors ?? []) {
      if (anchor.penId) anchor.penId = parent.id
      if (anchor.connectTo) {
        const mapped = idMap.get(anchor.connectTo)
        if (mapped) {
          anchor.connectTo = mapped
        } else {
          delete anchor.connectTo
          delete anchor.anchorId
        }
      }
    }
    if (Array.isArray(parent.connectedLines)) {
      parent.connectedLines = parent.connectedLines.flatMap((link) => {
        const mapped = link.lineId ? idMap.get(link.lineId) : undefined
        return mapped ? [{ ...link, lineId: mapped }] : []
      })
    }
  }
  return cloned
}

function collectPenTree(pens: Pen[]): Pen[] {
  if (typeof meta2d === 'undefined' || !meta2d || !pens.length) return []
  const seen = new Set<string>()
  const raw: Pen[] = []
  function collect(pen?: Pen) {
    if (!pen?.id || seen.has(pen.id)) return
    seen.add(pen.id)
    const { calculative: _, ...rest } = designPen(meta2d, pen)
    raw.push(rest as Pen)
    for (const childId of pen.children ?? []) {
      collect(meta2d.store.pens[childId])
    }
  }
  pens.forEach(collect)
  return raw
}

interface ClipboardSnapshot {
  pens: Partial<ExtendedPen>[]
  scale: number
  origin: { x: number; y: number }
  pasteCount: number
}

let clipboardSnapshot: ClipboardSnapshot | null = null

export function hasClipboardPens(): boolean {
  return Boolean(clipboardSnapshot?.pens.length)
}

export function clearClipboardPens() {
  clipboardSnapshot = null
}

/**
 * 复制选中图元到编辑器内存剪贴板（不挑焦点位置、不依赖系统剪贴板权限，支持跨图纸粘贴）
 */
export function copyPensToClipboard(pens: Pen[]): boolean {
  const raw = collectPenTree(pens)
  if (!raw.length) return false
  const data = meta2d.store.data
  clipboardSnapshot = {
    pens: cloneWithFreshIds(raw as Partial<ExtendedPen>[]),
    scale: data.scale || 1,
    origin: { x: data.origin?.x || 0, y: data.origin?.y || 0 },
    pasteCount: 0,
  }
  return true
}

/**
 * 剪切选中图元：先复制到内存剪贴板，再删除当前画布中的对应图元
 */
export function cutPensToClipboard(pens: Pen[]): boolean {
  if (typeof meta2d === 'undefined' || !meta2d || meta2d.store.data.locked || !pens.length) return false
  if (!copyPensToClipboard(pens)) return false
  // 剪切后首次粘贴默认落回原位，后续连续粘贴再递增偏移
  if (clipboardSnapshot) clipboardSnapshot.pasteCount = -1
  meta2d.delete(pens)
  return true
}

/**
 * 从编辑器内存剪贴板粘贴图元（支持缩放换算、连续递增偏移与一次撤销）
 */
export function pastePensFromClipboard(): boolean {
  if (typeof meta2d === 'undefined' || !meta2d || meta2d.store.data.locked || !clipboardSnapshot?.pens.length) {
    return false
  }
  clipboardSnapshot.pasteCount += 1
  const freshPens = cloneWithFreshIds(clipboardSnapshot.pens)
  const data = meta2d.store.data
  const curScale = data.scale || 1
  const curOrigin = { x: data.origin?.x || 0, y: data.origin?.y || 0 }
  const ratio = curScale / (clipboardSnapshot.scale || 1)
  const delta = Math.round(24 * curScale * clipboardSnapshot.pasteCount)

  const roots = freshPens.filter(pen => !pen.parentId)
  for (const pen of roots) {
    const worldX = ((pen.x || 0) - clipboardSnapshot.origin.x) / (clipboardSnapshot.scale || 1)
    const worldY = ((pen.y || 0) - clipboardSnapshot.origin.y) / (clipboardSnapshot.scale || 1)
    pen.x = worldX * curScale + curOrigin.x + delta
    pen.y = worldY * curScale + curOrigin.y + delta
    if (typeof pen.width === 'number') pen.width *= ratio
    if (typeof pen.height === 'number') pen.height *= ratio
  }

  meta2d.addPens(freshPens as Pen[], true)
  const inserted = roots.map(pen => pen.id && meta2d.findOne(pen.id)).filter((p): p is Pen => Boolean(p))
  if (inserted.length) {
    meta2d.active(inserted, true)
    meta2d.render()
  }
  return true
}

/**
 * 原地创建选中图元的副本（带偏移量并立即选中，不覆盖用户的复制剪贴板）
 */
export function duplicatePens(pens: Pen[]): boolean {
  if (typeof meta2d === 'undefined' || !meta2d || meta2d.store.data.locked || !pens.length) return false
  const raw = collectPenTree(pens)
  if (!raw.length) return false

  const freshPens = cloneWithFreshIds(raw as Partial<ExtendedPen>[])
  const scale = meta2d.store.data.scale || 1
  const delta = Math.round(24 * scale)
  const roots = freshPens.filter(pen => !pen.parentId)
  for (const pen of roots) {
    pen.x = (pen.x || 0) + delta
    pen.y = (pen.y || 0) + delta
  }

  meta2d.addPens(freshPens as Pen[], true)
  const inserted = roots.map(pen => pen.id && meta2d.findOne(pen.id)).filter((p): p is Pen => Boolean(p))
  if (inserted.length) {
    meta2d.active(inserted, true)
    meta2d.render()
  }
  return true
}

/**
 * 支持双模式交互：
 * - 拖拽（DragEvent）：通过 DataTransfer 拖放到画布任意位置
 * - 单击（MouseEvent）：直接在画布可视区中心智能落位（带级联微偏移防重叠）并自动选中
 */
export function dragStart(e: DragEvent | MouseEvent | ClipboardEvent, elem: GraphicItem) {
  if (!elem || !elem.data) {
    return
  }

  e.stopPropagation()

  const { graphicLabel, isZh } = useI18n()
  const { isDark } = useTheme()
  const data = elem.data
  const color = getDefaultPenColor()
  const list: Partial<ExtendedPen>[] = Array.isArray(data)
    ? deepClone(data) as Partial<ExtendedPen>[]
    : [deepClone(data) as Partial<ExtendedPen>]
  list.forEach((item) => {
    if (item.text && !elem.template && !elem.customId && (elem.point || typeof elem.id === 'number')) item.text = graphicLabel(item.text)
    if (!item.color && item.name !== 'image' && item.name !== 'text' && !isPointCard(item.name)) {
      item.color = color
    }
    if (!item.layerName && elem.name) {
      item.layerName = elem.name
    }
  })

  if (elem.point && list.length === 8) {
    if (!isZh.value) {
      Object.assign(list[3], LONG_SIGNAL_LAYOUT.label)
      Object.assign(list[7], LONG_SIGNAL_LAYOUT.dot)
    }
    // 适配当前亮/暗主题色，保证从侧边栏拖入或点击的测点卡片视觉一致
    const theme = diagramTheme({}, isDark.value)
    const root = list[0]
    for (const pen of list.slice(1)) {
      Object.assign(pen, theme.penColors(pen as ExtendedPen, root as ExtendedPen))
    }
    if (list[6].color) {
      list[6].activeColor = list[6].hoverColor = list[6].color
    }
  }

  if (e instanceof DragEvent) {
    e.dataTransfer?.setData('Meta2d', JSON.stringify(elem.template ? cloneWithFreshIds(list) : list))
    return
  }

  // 单击直接插入到当前视口中心附近，触控板用户无需拖拽即可丝滑添图
  if (typeof meta2d === 'undefined' || !meta2d) {
    return
  }

  const freshPens = cloneWithFreshIds(list)
  const root = freshPens[0]
  if (!root) {
    return
  }

  // addPens 默认接收缩放后的画布坐标。组合子图元使用相对坐标，保持不变。
  const { scale = 1, x = 0, y = 0 } = meta2d.store.data
  const canvas = meta2d.canvas.canvas
  const offset = (quickInsertStep++ % 6) * 24
  const roots = freshPens.filter(pen => !pen.parentId)
  if (!roots.length) return
  const left = Math.min(...roots.map(p => p.x || 0))
  const top = Math.min(...roots.map(p => p.y || 0))
  const right = Math.max(...roots.map(p => (p.x || 0) + (p.width || 100)))
  const bottom = Math.max(...roots.map(p => (p.y || 0) + (p.height || 80)))
  for (const pen of roots) {
    pen.x = Math.round(canvas.offsetWidth / 2 - x + offset + ((pen.x || 0) - (left + right) / 2) * scale)
    pen.y = Math.round(canvas.offsetHeight / 2 - y + offset + ((pen.y || 0) - (top + bottom) / 2) * scale)
    pen.width = (pen.width || 100) * scale
    pen.height = (pen.height || 80) * scale
  }

  // 传入 history = true，确保单击落位图元可被 ⌘/Ctrl+Z 正常撤销
  meta2d.addPens(freshPens as Pen[], true)
  const inserted = roots.map(pen => pen.id && meta2d.findOne(pen.id)).filter((p): p is Pen => Boolean(p))
  if (inserted.length) {
    meta2d.active(inserted, true)
    meta2d.render()
  }
}
