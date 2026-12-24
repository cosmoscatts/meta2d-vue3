export type PointLayoutMode = 'bottom' | 'sides' | 'right'
export type AnchorSide = 'top' | 'right' | 'bottom' | 'left'

export interface BoxRect {
  x: number
  y: number
  width: number
  height: number
}

export interface PointPlacement extends BoxRect {
  fromSide: AnchorSide
  toSide: AnchorSide
}

export function rectsOverlap(a: BoxRect, b: BoxRect, margin = 6): boolean {
  return !(
    a.x + a.width + margin <= b.x
    || b.x + b.width + margin <= a.x
    || a.y + a.height + margin <= b.y
    || b.y + b.height + margin <= a.y
  )
}

/**
 * 纯函数：根据设备包围盒、排布模式与已有占位矩形，计算新增测点的无重叠位置及最优连线锚点方位
 * - bottom：1~3 张居中单排；≥4 张自动切换双列中轴走线通道，避免挡住左右工艺管道且连线不穿卡
 * - sides：左右两侧对称分列，分别连设备左/右锚点，适合竖向工艺流
 * - right：设备右侧竖列展开，优先单列排布
 */
export function computeSmartPointPositions(
  equipRect: BoxRect,
  count: number,
  mode: PointLayoutMode = 'bottom',
  cardSize = { width: 140, height: 98 },
  gap = { x: 18, y: 18 },
  occupiedRects: BoxRect[] = [],
): PointPlacement[] {
  if (!Number.isSafeInteger(count) || count <= 0) {
    return []
  }

  const { width: cardW, height: cardH } = cardSize
  const equipCenterX = equipRect.x + equipRect.width / 2
  const equipCenterY = equipRect.y + equipRect.height / 2
  const equipBottomY = equipRect.y + equipRect.height
  const equipRightX = equipRect.x + equipRect.width

  const occupied = occupiedRects.slice()
  const results: PointPlacement[] = []
  // 为每个已占位矩形预留跨行/列的候选槽，异常几何数据由调用侧兜底。
  const maxSlots = count + occupied.reduce((n, r) => n + 3 * (2 + Math.ceil(Math.max(r.width / cardW, r.height / cardH))), 0)

  const isFree = (candidate: BoxRect) =>
    occupied.every(existing => !rectsOverlap(candidate, existing))

  if (mode === 'right') {
    // 1~3 张卡片：右侧单列竖排（左锚点接入）
    if (occupied.length === 0 && count <= 3) {
      const totalH = count * cardH + (count - 1) * gap.y
      const x = Math.round(equipRightX + 52)
      const startY = Math.round(equipCenterY - totalH / 2)
      for (let i = 0; i < count; i++) {
        results.push({ x, y: startY + i * (cardH + gap.y), width: cardW, height: cardH, fromSide: 'right', toSide: 'left' })
      }
      return results
    }

    // ≥4 张或增量多卡：右侧上下双行 + 40px 水平中轴走线通道（零穿卡）
    const channelGap = Math.max(40, gap.y * 2)
    const topY = Math.round(equipCenterY - channelGap / 2 - cardH)
    const bottomY = Math.round(equipCenterY + channelGap / 2)
    const startX = Math.round(equipRightX + 44)

    let slot = 0
    while (results.length < count && slot < maxSlots) {
      const col = Math.floor(slot / 2)
      const isBottom = slot % 2 === 1
      slot += 1
      const x = startX + col * (cardW + gap.x)
      const y = isBottom ? bottomY : topY
      const candidate: BoxRect = { x, y, width: cardW, height: cardH }
      if (!isFree(candidate)) continue
      occupied.push(candidate)
      results.push({
        x,
        y,
        width: cardW,
        height: cardH,
        fromSide: 'right',
        toSide: isBottom ? 'top' : 'bottom',
      })
    }
    return results
  }

  if (mode === 'sides') {
    const rowsPerBand = Math.min(4, Math.max(1, Math.ceil(count / 2)))
    const totalH = rowsPerBand * cardH + (rowsPerBand - 1) * gap.y
    const startY = Math.round(equipCenterY - totalH / 2)
    const bandCapacity = rowsPerBand * 2

    let slot = 0
    while (results.length < count && slot < maxSlots) {
      const band = Math.floor(slot / bandCapacity)
      const inBand = slot % bandCapacity
      const isRight = inBand % 2 === 1
      const row = Math.floor(inBand / 2)
      slot += 1
      const x = isRight
        ? Math.round(equipRightX + 52) + band * (cardW + gap.x)
        : Math.round(equipRect.x - 52 - cardW) - band * (cardW + gap.x)
      const y = startY + row * (cardH + gap.y)
      const candidate: BoxRect = { x, y, width: cardW, height: cardH }
      if (!isFree(candidate)) continue
      occupied.push(candidate)
      results.push({
        x,
        y,
        width: cardW,
        height: cardH,
        fromSide: isRight ? 'right' : 'left',
        toSide: isRight ? 'left' : 'right',
      })
    }
    return results
  }

  // 下方模式：1~3 张居中单排（顶锚点接入），≥4 张或增量多卡切换为双列中轴 40px 走线通道（零穿卡）
  if (occupied.length === 0 && count <= 3) {
    const totalW = count * cardW + (count - 1) * gap.x
    const startX = Math.round(equipCenterX - totalW / 2)
    const y = Math.round(equipBottomY + 52)
    for (let i = 0; i < count; i++) {
      const x = startX + i * (cardW + gap.x)
      results.push({ x, y, width: cardW, height: cardH, fromSide: 'bottom', toSide: 'top' })
    }
    return results
  }

  const channelGap = Math.max(40, gap.x * 2)
  const leftX = Math.round(equipCenterX - channelGap / 2 - cardW)
  const rightX = Math.round(equipCenterX + channelGap / 2)
  const startY = Math.round(equipBottomY + 44)

  let slot = 0
  while (results.length < count && slot < maxSlots) {
    const row = Math.floor(slot / 2)
    const isRight = slot % 2 === 1
    slot += 1
    const x = isRight ? rightX : leftX
    const y = startY + row * (cardH + gap.y)
    const candidate: BoxRect = { x, y, width: cardW, height: cardH }
    if (!isFree(candidate)) continue
    occupied.push(candidate)
    results.push({
      x,
      y,
      width: cardW,
      height: cardH,
      fromSide: 'bottom',
      toSide: isRight ? 'left' : 'right',
    })
  }

  return results
}

/**
 * 纯函数：根据设备包围盒与现有测点卡片包围盒，反推当前画布上的排布方位
 */
export function inferPointLayout(equipRect: BoxRect, cardRects: BoxRect[]): PointLayoutMode | null {
  if (!cardRects.length) return null
  const equipBottom = equipRect.y + equipRect.height
  if (cardRects.every(r => r.y >= equipBottom - 8)) return 'bottom'
  const equipRight = equipRect.x + equipRect.width
  const hasLeft = cardRects.some(r => r.x + r.width <= equipRect.x + 8)
  const hasRight = cardRects.some(r => r.x >= equipRight - 8)
  const allRight = cardRects.every(r => r.x >= equipRight - 8)
  const allLeft = cardRects.every(r => r.x + r.width <= equipRect.x + 8)
  if ((hasLeft && hasRight) || allLeft) return 'sides'
  if (allRight) return 'right'
  return 'bottom'
}

/**
 * 纯函数：替换带指定后缀的测点 tag（如 __value / __time），防止切换测点时残留旧 tag
 */
export function replaceTagBySuffix(tags: string[] | undefined, suffix: string, nextTag: string): string[] {
  const cleaned = (tags || []).filter(tag => !tag.endsWith(suffix))
  return [...cleaned, nextTag]
}
