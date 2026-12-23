import type { Meta2d, Pen } from '@meta2d/core'

export enum SelectionMode {
  File = 'file',
  Pen = 'pen',
  Equip = 'equip',
  Point = 'point',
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
  // name 以 'point-combine' 开头 默认为测点
  // type === 1 为连线
  // 其余为基础图元
  const pen = list[0]
  const penName = pen.name || ''
  if (penName === 'image') {
    return SelectionMode.Equip
  }
  if (penName.startsWith('point-combine')) {
    return SelectionMode.Point
  }
  if (pen.type === 1) {
    return SelectionMode.Line
  }
  return SelectionMode.Pen
}

export function canUncombine(pen?: Pick<Pen, 'children' | 'name'>) {
  return Boolean(pen?.children?.length && !pen.name?.startsWith('point-combine'))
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
      if (!pen.name?.startsWith('point-combine')) continue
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
