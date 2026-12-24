import { describe, expect, it } from 'vitest'

import { computeSmartPointPositions, inferPointLayout, rectsOverlap, replaceTagBySuffix } from '../src/utils/meta2d/point/layout'

describe('computeSmartPointPositions', () => {
  const equipRect = { x: 200, y: 150, width: 150, height: 110 }

  it('returns empty array when count <= 0', () => {
    expect(computeSmartPointPositions(equipRect, 0)).toEqual([])
  })

  it('lays out 1~3 points horizontally centered beneath the equipment with top anchors', () => {
    const spots = computeSmartPointPositions(equipRect, 3, 'bottom')
    expect(spots).toHaveLength(3)
    // 全部位于设备下方 y = 150 + 110 + 52 = 312
    expect(spots.every(s => s.y === 312)).toBe(true)
    expect(spots.every(s => s.fromSide === 'bottom' && s.toSide === 'top')).toBe(true)
    // 水平严格递增无重叠
    expect(spots[1].x).toBeGreaterThan(spots[0].x + spots[0].width)
    expect(spots[2].x).toBeGreaterThan(spots[1].x + spots[1].width)
  })

  it('switches to 2-column center-bus layout for >= 4 points under bottom mode without crossing cards', () => {
    const spots = computeSmartPointPositions(equipRect, 6, 'bottom')
    expect(spots).toHaveLength(6)
    // 左列连右锚点、右列连左锚点，中间留出 >= 40px 走线通道
    expect(spots[0].y).toBe(spots[1].y)
    expect(spots[1].x - (spots[0].x + spots[0].width)).toBeGreaterThanOrEqual(40)
    expect(spots[0]).toMatchObject({ fromSide: 'bottom', toSide: 'right' })
    expect(spots[1]).toMatchObject({ fromSide: 'bottom', toSide: 'left' })
    expect(spots[2].x).toBe(spots[0].x)
    expect(spots[2].y).toBeGreaterThan(spots[0].y + spots[0].height)
  })

  it('flanks both sides symmetrically when mode is sides', () => {
    const spots = computeSmartPointPositions(equipRect, 4, 'sides')
    expect(spots).toHaveLength(4)
    expect(spots[0]).toMatchObject({ fromSide: 'left', toSide: 'right' })
    expect(spots[1]).toMatchObject({ fromSide: 'right', toSide: 'left' })
    expect(spots[0].x + spots[0].width).toBeLessThan(equipRect.x)
    expect(spots[1].x).toBeGreaterThan(equipRect.x + equipRect.width)
    expect(spots[0].y).toBe(spots[1].y)
    expect(spots[2].y).toBeGreaterThan(spots[0].y + spots[0].height)
  })

  it('lays out 1~3 points in a single column and switches to 2-row horizontal bus for >= 4 points under right mode', () => {
    const spots3 = computeSmartPointPositions(equipRect, 3, 'right')
    expect(spots3).toHaveLength(3)
    expect(spots3.every(s => s.x === 402)).toBe(true)
    expect(spots3.every(s => s.fromSide === 'right' && s.toSide === 'left')).toBe(true)
    expect(spots3[1].y).toBeGreaterThan(spots3[0].y + spots3[0].height)

    const spots6 = computeSmartPointPositions(equipRect, 6, 'right')
    expect(spots6).toHaveLength(6)
    expect(spots6[0].x).toBe(spots6[1].x)
    expect(spots6[1].y - (spots6[0].y + spots6[0].height)).toBeGreaterThanOrEqual(40)
    expect(spots6[0]).toMatchObject({ fromSide: 'right', toSide: 'bottom' })
    expect(spots6[1]).toMatchObject({ fromSide: 'right', toSide: 'top' })
  })

  it('avoids occupied slots when adding points incrementally in multiple batches', () => {
    const batch1 = computeSmartPointPositions(equipRect, 1, 'bottom')
    expect(batch1).toHaveLength(1)

    // 第二次再追加一个测点，传入第一次生成的占位区域
    const batch2 = computeSmartPointPositions(
      equipRect,
      1,
      'bottom',
      { width: 140, height: 98 },
      { x: 18, y: 18 },
      batch1.map(p => ({ x: p.x, y: p.y, width: p.width, height: p.height })),
    )
    expect(batch2).toHaveLength(1)
    expect(rectsOverlap(batch1[0], batch2[0])).toBe(false)
  })
})

describe('replaceTagBySuffix', () => {
  it('replaces stale __value / __time tags without dropping style tags', () => {
    const original = ['__pt_textColor', '__pt_fontSize', 'old-T__value']
    const next = replaceTagBySuffix(original, '__value', 'new-V__value')
    expect(next).toEqual(['__pt_textColor', '__pt_fontSize', 'new-V__value'])
  })
})

it.each(['bottom', 'sides', 'right'] as const)('支持 %s 下的批量生成和旧测点占位', (mode) => {
  const equipment = { x: 0, y: 0, width: 120, height: 90 }
  const existing = computeSmartPointPositions(equipment, 4, mode)
  const next = computeSmartPointPositions(equipment, 204, mode, undefined, undefined, existing)
  expect(next).toHaveLength(204)
  expect(next.some(p => existing.some(r => rectsOverlap(p, r)))).toBe(false)
})

it('inferPointLayout 准确反推画布上现有测点的下方、两侧和右侧排布', () => {
  const equip = { x: 200, y: 150, width: 150, height: 110 }
  expect(inferPointLayout(equip, [])).toBeNull()
  expect(inferPointLayout(equip, computeSmartPointPositions(equip, 5, 'bottom'))).toBe('bottom')
  expect(inferPointLayout(equip, computeSmartPointPositions(equip, 4, 'sides'))).toBe('sides')
  expect(inferPointLayout(equip, computeSmartPointPositions(equip, 1, 'sides'))).toBe('sides')
  expect(inferPointLayout(equip, computeSmartPointPositions(equip, 3, 'right'))).toBe('right')
})
