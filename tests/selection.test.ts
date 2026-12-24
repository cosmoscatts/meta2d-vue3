import type { Pen } from '@meta2d/core'
import { describe, expect, it } from 'vitest'

import { canUncombine, resolveSelectionMode, SelectionMode, useSelection } from '../src/composables/editor/useSelection'

describe('selection mode resolution', () => {
  it('returns File when nothing is selected', () => {
    expect(resolveSelectionMode()).toBe(SelectionMode.File)
    expect(resolveSelectionMode([])).toBe(SelectionMode.File)
  })

  it('returns Multi when multiple pens are selected', () => {
    const pens = [{ id: 'a', name: 'rectangle' }, { id: 'b', name: 'circle' }] as Pen[]
    expect(resolveSelectionMode(pens)).toBe(SelectionMode.Multi)
  })

  it('distinguishes Equip, Point, PointGroup, Line, and generic Pen', () => {
    expect(resolveSelectionMode([{ id: '1', name: 'image' }] as Pen[])).toBe(SelectionMode.Equip)
    expect(resolveSelectionMode([{ id: '2', name: 'point-combine-abc123' }] as Pen[])).toBe(SelectionMode.Point)
    expect(resolveSelectionMode([{ id: '2b', name: 'point-group-abc123', children: ['c1'] }] as Pen[])).toBe(SelectionMode.PointGroup)
    expect(resolveSelectionMode([{ id: '3', name: 'line', type: 1 }] as Pen[])).toBe(SelectionMode.Line)
    expect(resolveSelectionMode([{ id: '4', name: 'rectangle' }] as Pen[])).toBe(SelectionMode.Pen)
    expect(canUncombine({ name: 'point-group-abc123', children: ['c1'] })).toBe(false)
    expect(canUncombine({ name: 'combine', children: ['c1'] })).toBe(true)
  })

  it('updates reactive selections state via useSelection', () => {
    const { selections, select } = useSelection()
    const multi = [{ id: 'p1', name: 'rectangle' }, { id: 'p2', name: 'circle' }] as Pen[]
    select(multi)
    expect(selections.mode).toBe(SelectionMode.Multi)
    expect(selections.pen).toBeUndefined()
    expect(selections.pens).toHaveLength(2)

    select([{ id: 'p1', name: 'rectangle' }] as Pen[])
    expect(selections.mode).toBe(SelectionMode.Pen)
    expect(selections.pen?.id).toBe('p1')

    select([])
    expect(selections.mode).toBe(SelectionMode.File)
    expect(selections.pens).toHaveLength(0)
  })

  it('deduplicates child pens when their parent is also active (e.g. after undo)', () => {
    const { selections, select } = useSelection()
    const combined = [
      { id: 'pt1', name: 'point-combine-abc123' },
      { id: 'c1', parentId: 'pt1', name: 'rectangle' },
      { id: 'c2', parentId: 'pt1', name: 'text' },
    ] as Pen[]
    select(combined)
    expect(selections.mode).toBe(SelectionMode.Point)
    expect(selections.pen?.id).toBe('pt1')
    expect(selections.pens).toHaveLength(1)
  })
})
