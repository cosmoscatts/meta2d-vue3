import type { Meta2d, Pen } from '@meta2d/core'

import type { ExtendedPen } from '~/types'

// v0.5 的本地缓存可能仍带有越限时的临时文字颜色。
export function restorePointColor(pen: ExtendedPen) {
  if (typeof pen.__normalTextColor === 'string' && pen.__normalTextColor) {
    pen.textColor = pen.activeTextColor = pen.hoverTextColor = pen.__normalTextColor
  }
  delete pen.__normalTextColor
}

// 仅记录遥测覆盖过的字段。几何、用户输入和绑定关系仍由 Meta2d 管理。
interface Overlay {
  base: Record<string, unknown>
  live: Record<string, unknown>
}

const overlays = new WeakMap<Meta2d, Map<string, Overlay>>()
const silent = { render: false, history: false, doEvent: false }

export function designPen(instance: Meta2d, pen: ExtendedPen): ExtendedPen {
  const state = pen.id && overlays.get(instance)?.get(pen.id)
  if (!state) return pen
  const copy = { ...pen }
  for (const [key, value] of Object.entries(state.live)) {
    if (Reflect.get(pen, key) === value) Reflect.set(copy, key, state.base[key])
  }
  return copy
}

export function designData(instance: Meta2d) {
  const data = instance.data()
  data.pens = data.pens.map(pen => designPen(instance, pen))
  return data
}

// 同一图元下一帧未匹配的字段恢复设计值。使用副本，避免将运行数据写回到历史或组件。
export function paint(instance: Meta2d, pen: Pen, patch: Partial<Pen>) {
  if (!pen.id) return
  let map = overlays.get(instance)
  if (!map) overlays.set(instance, map = new Map())
  const state: Overlay = map.get(pen.id) ?? { base: {}, live: {} }
  const changes: Record<string, unknown> = {}
  for (const key of new Set([...Object.keys(state.live), ...Object.keys(patch)])) {
    const current = Reflect.get(pen, key)
    if (!(key in state.live) || current !== state.live[key]) state.base[key] = current
    const value = Object.hasOwn(patch, key) ? Reflect.get(patch, key) : state.base[key]
    if (current !== value) changes[key] = value
  }
  state.live = { ...patch }
  if (Object.keys(patch).length) map.set(pen.id, state)
  else map.delete(pen.id)
  if (Object.keys(changes).length) instance.setValue({ id: pen.id, ...changes }, silent)
}

const DISPLAY_FIELDS = new Set(['text', 'textColor', 'color', 'background', 'activeTextColor', 'hoverTextColor', 'image'])

export function paintNative(instance: Meta2d, item: unknown) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false
  const { id, tag, ...patch } = item as Record<string, unknown>
  const keys = Object.keys(patch)
  if (!keys.length || !keys.every(key => DISPLAY_FIELDS.has(key))) return false
  const targets = typeof id === 'string' ? [instance.store?.pens?.[id]] : typeof tag === 'string' ? instance.find(tag) : []
  if (!targets.length || targets.some(pen => !pen?.id || pen.children?.length)) return false
  for (const pen of targets) {
    const previous = pen.id && overlays.get(instance)?.get(pen.id)
    paint(instance, pen, { ...(previous && previous.live), ...patch })
  }
  return true
}

export function clearDesign(instance: Meta2d) {
  overlays.delete(instance)
}

// 属性面板和主题切换改的是设计值，告警等覆盖效果仍需保留。
export function editDesign(instance: Meta2d, patch: Partial<Pen>) {
  const overlay = patch.id && overlays.get(instance)?.get(patch.id)
  const next = { ...patch }
  if (overlay) {
    for (const [key, value] of Object.entries(patch)) {
      if (!Object.hasOwn(overlay.live, key)) continue
      overlay.base[key] = value
      Reflect.set(next, key, overlay.live[key])
    }
  }
  instance.setValue(next, { render: false, history: false })
}

export function pruneDesign(instance: Meta2d) {
  const map = overlays.get(instance)
  map?.forEach((_, id) => {
    if (!instance.store.pens[id]) map.delete(id)
  })
}

export function bindDesignHistory(instance: Meta2d, resetBinding: (instance: Meta2d, pen: ExtendedPen) => void) {
  // 内核 pushHistory 发出的 previous/current 指向入栈的两个快照数组。
  function clean({ previous, current }: { previous?: Pen[]; current?: Pen[] } = {}) {
    for (const pens of [previous, current]) {
      pens?.forEach((pen, index) => {
        if (!pen.id || pen === instance.store.pens[pen.id]) return
        const snapshot = designPen(instance, pen)
        pens[index] = snapshot
        if (!snapshot.calculative) return
        // 内核删除后才记录层级，-1 会使逆序插回的卡片底板遮住文字。
        // 使用相同的插入位置，保留父子图元在删除快照中的相对顺序。
        if (!previous && snapshot.calculative.layer === -1) {
          snapshot.calculative.layer = instance.store.data.pens.length
        }
        // 撤销删除时内核直接用缓存排版绘制，须同步恢复文字、灯色等设计值。
        const live = overlays.get(instance)?.get(pen.id)?.live
        if (live) {
          for (const key of Object.keys(live)) Reflect.set(snapshot.calculative, key, Reflect.get(snapshot, key))
        }
      })
    }
  }
  // 删除在历史入栈后触发。撤销新增、重做删除则只有历史事件。
  function removed(pens: ExtendedPen[] = []) {
    for (const pen of pens) {
      if (pen.id && !instance.store.pens[pen.id]) resetBinding(instance, pen)
    }
    pruneDesign(instance)
  }
  function replay({ initPens, pens = [] }: { initPens?: ExtendedPen[]; pens?: ExtendedPen[] } = {}) {
    removed(pens)
    if (initPens) {
      removed(initPens)
      const before = new Map(initPens.map(pen => [pen.id, pen]))
      for (const pen of pens) {
        const previous = before.get(pen.id)
        const current = pen.id && instance.store.pens[pen.id]
        if (!previous || !current) continue
        if (previous.sourceKey !== pen.sourceKey || previous.statusKey !== pen.statusKey
          || previous.dataId !== pen.dataId || JSON.stringify(previous.tags) !== JSON.stringify(pen.tags) || JSON.stringify(previous.stateRules) !== JSON.stringify(pen.stateRules)) {
          resetBinding(instance, current)
        }
      }
    }
    overlays.get(instance)?.forEach((state, id) => {
      const pen = instance.store.pens[id]
      if (pen) paint(instance, pen, state.live)
    })
    instance.render()
  }
  instance.on('update', clean)
  instance.on('delete', removed)
  instance.on('undo', replay)
  instance.on('redo', replay)
  return () => {
    instance.off('update', clean)
    instance.off('delete', removed)
    instance.off('undo', replay)
    instance.off('redo', replay)
  }
}
