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

export function resolveSelectionMode(pens?: Pen[]): SelectionMode {
  if (!pens || pens.length === 0) {
    return SelectionMode.File
  }

  if (pens.length > 1) {
    return SelectionMode.Multi
  }

  // name 为 'image' 默认为设备
  // name 以 'point-combine' 开头 默认为测点
  // type === 1 为连线
  // 其余为基础图元
  const pen = pens[0]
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

export function useMeta2dSelection() {
  const select = (pens?: Pen[]) => {
    const mode = resolveSelectionMode(pens)
    selections.mode = mode

    if (!pens || pens.length === 0) {
      selections.pen = undefined
      selections.pens = []
      return
    }

    if (pens.length > 1) {
      selections.pen = undefined
      selections.pens = pens
      return
    }

    selections.pen = pens[0]
    selections.pens = pens
  }

  return {
    selections,
    select,
  }
}

export function bindMeta2dActive(instance: Meta2d = meta2d) {
  const { select } = useMeta2dSelection()

  function onActive(pens?: Pen[]) {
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
