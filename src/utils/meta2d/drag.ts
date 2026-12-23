import type { Pen } from '@meta2d/core'
import { deepClone, s8 } from '@meta2d/core'

import { LONG_SIGNAL_LAYOUT } from '~/graphics/measurementPoint'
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
    if (!item.color && item.name !== 'image' && item.name !== 'text' && !item.name?.startsWith('point-combine')) {
      item.color = color
    }
  })

  cloned.forEach((item) => {
    if (item.parentId && idMap.has(item.parentId)) {
      item.parentId = idMap.get(item.parentId)
    }
    if (Array.isArray(item.children)) {
      item.children = item.children.map((cid: string) => idMap.get(cid) || cid)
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
      if (anchor.penId) anchor.penId = idMap.get(anchor.penId) ?? anchor.penId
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

/**
 * 原地创建选中图元的副本（带偏移量并立即选中，不依赖浏览器剪贴板权限）
 */
export function duplicatePens(pens: Pen[]) {
  if (typeof meta2d === 'undefined' || !meta2d || !pens.length) return
  const seen = new Set<string>()
  const raw: Pen[] = []
  function collect(pen?: Pen) {
    if (!pen?.id || seen.has(pen.id)) return
    seen.add(pen.id)
    const { calculative: _, ...rest } = pen
    raw.push(rest as Pen)
    for (const childId of pen.children ?? []) {
      collect(meta2d.store.pens[childId])
    }
  }
  pens.forEach(collect)
  if (!raw.length) return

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
}

/**
 * 支持双模式交互：
 * - 拖拽（DragEvent）：通过 DataTransfer 拖放到画布任意位置
 * - 单击（MouseEvent）：直接在画布可视区中心智能落位（带级联微偏移防重叠）并自动选中
 */
export function dragStart(e: DragEvent | MouseEvent, elem: GraphicItem) {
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
    if (!item.color && item.name !== 'image' && item.name !== 'text' && !item.name?.startsWith('point-combine')) {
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
    e.dataTransfer?.setData('Meta2d', JSON.stringify(list))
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
  const inserted = root.id ? meta2d.findOne(root.id) : undefined
  if (inserted) {
    meta2d.active([inserted], true)
    meta2d.render()
  }
}
