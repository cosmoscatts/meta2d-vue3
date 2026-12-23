import { describe, expect, it } from 'vitest'

import { computeSmartPointPositions, rectsOverlap, replaceTagBySuffix } from '../src/utils/meta2d/point/layout'

describe('computeSmartPointPositions', () => {
  const equipRect = { x: 200, y: 150, width: 150, height: 110 }

  it('returns empty array when count <= 0', () => {
    expect(computeSmartPointPositions(equipRect, 0)).toEqual([])
  })

  it('lays out points horizontally centered beneath the equipment without overlap', () => {
    const spots = computeSmartPointPositions(equipRect, 3, 'bottom')
    expect(spots).toHaveLength(3)
    // 全部位于设备下方 y = 150 + 110 + 52 = 312
    expect(spots.every(s => s.y === 312)).toBe(true)
    // 水平严格递增无重叠
    expect(spots[1].x).toBeGreaterThan(spots[0].x + spots[0].width)
    expect(spots[2].x).toBeGreaterThan(spots[1].x + spots[1].width)
  })

  it('lays out points to the right of the equipment when mode is right', () => {
    const spots = computeSmartPointPositions(equipRect, 2, 'right')
    expect(spots).toHaveLength(2)
    // 全部位于设备右侧 x = 200 + 150 + 52 = 402
    expect(spots.every(s => s.x === 402)).toBe(true)
    expect(spots[1].y).toBeGreaterThan(spots[0].y + spots[0].height)
  })

  it('wraps into 2 columns when mode is grid', () => {
    const spots = computeSmartPointPositions(equipRect, 4, 'grid')
    expect(spots).toHaveLength(4)
    expect(spots[0].y).toBe(spots[1].y)
    expect(spots[2].y).toBeGreaterThan(spots[0].y + spots[0].height)
    expect(spots[2].x).toBe(spots[0].x)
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

it.each(['grid', 'bottom', 'right'] as const)('支持 %s 下的批量生成和旧测点占位', (mode) => {
  const equipment = { x: 0, y: 0, width: 120, height: 90 }
  const existing = computeSmartPointPositions(equipment, 4, mode)
  const next = computeSmartPointPositions(equipment, 204, mode, undefined, undefined, existing)
  expect(next).toHaveLength(204)
  expect(next.some(p => existing.some(r => rectsOverlap(p, r)))).toBe(false)
})
