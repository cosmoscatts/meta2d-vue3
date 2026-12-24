import type { Meta2d, Pen } from '@meta2d/core'

import { isPointCard, isPointCombine, isPointGroup } from '~/runtime/identity'

export enum SelectionMode {
  File = 'file',
  Pen = 'pen',
  Equip = 'equip',
  Point = 'point',
  PointGroup = 'pointGroup',
  Line = 'line',
  Multi = 'multi',
}

export interface Selections {
  mode: SelectionMode
  pen?: Pen
  pens?: Pen[]
}

const selections = reactive<Selections>({
  mode: SelectionMode.File,
  pen: undefined,
  pens: [],
})

export function normalizeActivePens(pens?: Pen[]): Pen[] {
  if (!pens?.length) return []
  const ids = new Set(pens.map(pen => pen.id).filter(Boolean))
  return pens.filter(pen => !pen.parentId || !ids.has(pen.parentId))
}

export function resolveSelectionMode(pens?: Pen[]): SelectionMode {
  const list = normalizeActivePens(pens)
  if (list.length === 0) {
    return SelectionMode.File
  }

  if (list.length > 1) {
    return SelectionMode.Multi
  }

  // name 为 'image' 默认为设备
  // name 以 'point-combine' 开头为独立测点，以 'point-group' 开头为聚合测点卡片
  // type === 1 为连线
  // 其余为基础图元
  const pen = list[0]
  const penName = pen.name || ''
  if (penName === 'image') {
    return SelectionMode.Equip
  }
  if (isPointGroup(penName)) {
    return SelectionMode.PointGroup
  }
  if (isPointCombine(penName)) {
    return SelectionMode.Point
  }
  if (pen.type === 1) {
    return SelectionMode.Line
  }
  return SelectionMode.Pen
}

export function canUncombine(pen?: Pick<Pen, 'children' | 'name'>) {
  return Boolean(pen?.children?.length && !isPointCard(pen.name))
}

export function useSelection() {
  const select = (pens?: Pen[]) => {
    const list = normalizeActivePens(pens)
    const mode = resolveSelectionMode(list)
    selections.mode = mode

    if (list.length === 0) {
      selections.pen = undefined
      selections.pens = []
      return
    }

    if (list.length > 1) {
      selections.pen = undefined
      selections.pens = list
      return
    }

    selections.pen = list[0]
    selections.pens = list
  }

  return {
    selections,
    select,
  }
}

export function bindMeta2dActive(instance: Meta2d = meta2d) {
  const { select } = useSelection()

  function onActive(pens?: Pen[]) {
    // 测点的数值可能正在告警，选中时保留它的实时颜色。
    for (const pen of pens ?? []) {
      if (!isPointCard(pen.name)) continue
      for (const id of pen.children ?? []) {
        const child = instance.store.pens[id]
        if (child?.name === 'text') {
          child.activeTextColor = child.hoverTextColor = child.textColor || child.color || instance.store.options.color
        }
      }
    }
    select(pens)
  }

  function onInactive() {
    select()
  }

  instance.on('active', onActive)
  instance.on('inactive', onInactive)

  return () => {
    instance.off('active', onActive)
    instance.off('inactive', onInactive)
  }
}
