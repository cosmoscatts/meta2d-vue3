export type PointLayoutMode = 'bottom' | 'right' | 'grid'

export interface BoxRect {
  x: number
  y: number
  width: number
  height: number
}

export type PointPlacement = BoxRect

export function rectsOverlap(a: BoxRect, b: BoxRect, margin = 6): boolean {
  return !(
    a.x + a.width + margin <= b.x
    || b.x + b.width + margin <= a.x
    || a.y + a.height + margin <= b.y
    || b.y + b.height + margin <= a.y
  )
}

/**
 * 纯函数：根据设备包围盒、排布模式与已有占位矩形，计算新增测点的无重叠位置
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
  const totalExpected = count + occupied.length
  // 为每个已占位矩形预留跨行/列的候选槽，异常几何数据由调用侧兜底。
  const maxSlots = count + occupied.reduce((n, r) => n + 3 * (2 + Math.ceil(Math.max(r.width / cardW, r.height / cardH))), 0)

  const isFree = (candidate: BoxRect) =>
    occupied.every(existing => !rectsOverlap(candidate, existing))

  if (mode === 'right') {
    const maxRows = Math.min(3, Math.max(count, totalExpected))
    const totalH = maxRows * cardH + (maxRows - 1) * gap.y
    const startX = Math.round(equipRightX + 52)
    const startY = Math.round(equipCenterY - totalH / 2)

    let slot = 0
    while (results.length < count && slot < maxSlots) {
      const col = Math.floor(slot / maxRows)
      const row = slot % maxRows
      slot += 1
      const x = startX + col * (cardW + gap.x)
      const y = startY + row * (cardH + gap.y)
      const candidate: BoxRect = { x, y, width: cardW, height: cardH }
      if (!isFree(candidate)) {
        continue
      }
      occupied.push(candidate)
      results.push({
        x,
        y,
        width: cardW,
        height: cardH,
      })
    }
    return results
  }

  const maxCols = mode === 'grid' ? 2 : 3
  const cols = occupied.length > 0 ? maxCols : Math.min(maxCols, count)
  const totalW = cols * cardW + (cols - 1) * gap.x
  const startX = Math.round(equipCenterX - totalW / 2)
  const startY = Math.round(equipBottomY + 52)

  let slot = 0
  while (results.length < count && slot < maxSlots) {
    const row = Math.floor(slot / cols)
    const col = slot % cols
    slot += 1
    const x = startX + col * (cardW + gap.x)
    const y = startY + row * (cardH + gap.y)
    const candidate: BoxRect = { x, y, width: cardW, height: cardH }
    if (!isFree(candidate)) {
      continue
    }
    occupied.push(candidate)
    results.push({
      x,
      y,
      width: cardW,
      height: cardH,
    })
  }

  return results
}

/**
 * 纯函数：替换带指定后缀的测点 tag（如 __value / __time），防止切换测点时残留旧 tag
 */
export function replaceTagBySuffix(tags: string[] | undefined, suffix: string, nextTag: string): string[] {
  const cleaned = (tags || []).filter(tag => !tag.endsWith(suffix))
  return [...cleaned, nextTag]
}
