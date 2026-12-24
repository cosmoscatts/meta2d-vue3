import type { Pen, Point } from '@meta2d/core'

import type { ExtendedPen } from '~/types'

import type { AnchorSide, PointLayoutMode } from './layout'

/**
 * 根据几何位置从图元已计算的 worldAnchors 中挑选指定方位（上/右/下/左）的锚点
 */
export function pickAnchorBySide(pen: Pen, side: AnchorSide): Point | undefined {
  const anchors = pen.calculative?.worldAnchors
  if (!anchors?.length) {
    return undefined
  }

  return anchors.reduce((best, cur) => {
    if (side === 'top') {
      return cur.y < best.y ? cur : best
    }
    if (side === 'bottom') {
      return cur.y > best.y ? cur : best
    }
    if (side === 'left') {
      return cur.x < best.x ? cur : best
    }
    return cur.x > best.x ? cur : best
  }, anchors[0])
}

/**
 * 使用 Meta2d 原生 connectLine 建立设备与测点间的锚点绑定正交折线：
 * - 拖动设备或任意测点卡片时，连线会自动跟随并重新正交寻路，永不悬空脱落
 * - 禁用连线自身锚点（disableAnchor: true），避免后续手动连线误吸附到辅助虚线上
 */
export function connectEquipToPoint(
  equipPen: Pen,
  pointPen: Pen,
  mode: PointLayoutMode,
  opts: { layerName: string; tags: string[]; fromSide?: AnchorSide; toSide?: AnchorSide },
): Pen | undefined {
  if (!meta2d || !equipPen || !pointPen) {
    return undefined
  }

  const fromSide: AnchorSide = opts.fromSide ?? (mode === 'right' ? 'right' : 'bottom')
  const toSide: AnchorSide = opts.toSide ?? (mode === 'right' ? 'left' : 'top')
  const fromAnchor = pickAnchorBySide(equipPen, fromSide)
  const toAnchor = pickAnchorBySide(pointPen, toSide)

  const line = meta2d.connectLine(equipPen, pointPen, fromAnchor, toAnchor, false)
  if (!line?.id) {
    return undefined
  }

  meta2d.updateLineType(line, 'polyline')
  meta2d.setValue(
    {
      id: line.id,
      layerName: opts.layerName,
      color: '#94A3B8',
      lineDash: [4, 4],
      lineWidth: 1.5,
      disableAnchor: true,
      tags: opts.tags,
    } as ExtendedPen,
    { render: false },
  )

  // 强制按已绑定锚点重新计算正交折线路径与包围盒
  meta2d.canvas.updateLines(equipPen)
  meta2d.canvas.updateLines(pointPen)
  meta2d.canvas.initLineRect(line)
  return line
}
