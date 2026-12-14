import type { Pen } from '@meta2d/core';
import { describe, expect, it } from 'vitest';
import { resolveSelectionMode, SelectionMode, useMeta2dSelection } from '../src/composables/meta2d/selection';

describe('selection mode resolution', () => {
  it('returns File when nothing is selected', () => {
    expect(resolveSelectionMode()).toBe(SelectionMode.File);
    expect(resolveSelectionMode([])).toBe(SelectionMode.File);
  });

  it('returns Multi when multiple pens are selected', () => {
    const pens = [{ id: 'a', name: 'rectangle' }, { id: 'b', name: 'circle' }] as Pen[];
    expect(resolveSelectionMode(pens)).toBe(SelectionMode.Multi);
  });

  it('distinguishes Equip, Point, Line, and generic Pen', () => {
    expect(resolveSelectionMode([{ id: '1', name: 'image' }] as Pen[])).toBe(SelectionMode.Equip);
    expect(resolveSelectionMode([{ id: '2', name: 'point-combine-abc123' }] as Pen[])).toBe(SelectionMode.Point);
    expect(resolveSelectionMode([{ id: '3', name: 'line', type: 1 }] as Pen[])).toBe(SelectionMode.Line);
    expect(resolveSelectionMode([{ id: '4', name: 'rectangle' }] as Pen[])).toBe(SelectionMode.Pen);
  });

  it('updates reactive selections state via useMeta2dSelection', () => {
    const { selections, select } = useMeta2dSelection();
    const multi = [{ id: 'p1', name: 'rectangle' }, { id: 'p2', name: 'circle' }] as Pen[];
    select(multi);
    expect(selections.mode).toBe(SelectionMode.Multi);
    expect(selections.pen).toBeUndefined();
    expect(selections.pens).toHaveLength(2);

    select([{ id: 'p1', name: 'rectangle' }] as Pen[]);
    expect(selections.mode).toBe(SelectionMode.Pen);
    expect(selections.pen?.id).toBe('p1');

    select([]);
    expect(selections.mode).toBe(SelectionMode.File);
    expect(selections.pens).toHaveLength(0);
  });
});
