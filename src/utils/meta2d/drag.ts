import type { Pen } from '@meta2d/core'
import { deepClone, s8 } from '@meta2d/core'

import { getDefaultPenColor } from '~/constants/options'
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
    if (!item.color) {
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

  return cloned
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

  const data = elem.data
  const color = getDefaultPenColor()
  const list: Partial<ExtendedPen>[] = Array.isArray(data)
    ? deepClone(data) as Partial<ExtendedPen>[]
    : [deepClone(data) as Partial<ExtendedPen>]
  list.forEach((item) => {
    if (!item.color) {
      item.color = color
    }
    if (!item.layerName && elem.name) {
      item.layerName = elem.name
    }
  })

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

  const scale = meta2d.store.data.scale || 1
  const originX = meta2d.store.data.x || 0
  const originY = meta2d.store.data.y || 0
  const canvasRect = meta2d.canvas?.canvas?.getBoundingClientRect()
  const viewCenterX = canvasRect ? (canvasRect.width / 2 - originX) / scale : 420
  const viewCenterY = canvasRect ? (canvasRect.height / 2 - originY) / scale : 260

  const offset = (quickInsertStep % 6) * 24
  quickInsertStep += 1

  const w = Number(root.width) || 100
  const h = Number(root.height) || 80
  root.x = Math.round(viewCenterX - w / 2 + offset)
  root.y = Math.round(viewCenterY - h / 2 + offset)

  // 处理组合子图元的 parentId 绑定
  if (freshPens.length > 1 && Array.isArray(root.children)) {
    for (let i = 1; i < freshPens.length; i += 1) {
      if (!freshPens[i].parentId) {
        freshPens[i].parentId = root.id
      }
    }
  }

  // 传入 history = true，确保单击落位图元可被 ⌘/Ctrl+Z 正常撤销
  meta2d.addPens(freshPens as Pen[], true)
  const inserted = root.id ? meta2d.findOne(root.id) : undefined
  if (inserted) {
    meta2d.active([inserted], true)
    meta2d.render()
  }
}
