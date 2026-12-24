import { afterEach, expect, it, vi } from 'vitest'
import { createRenderer } from 'vue'

import type { ViewerMethods } from '../src/runtime/types/viewer'
import { getExtraMeta2d } from '../src/utils/meta2d/instance'

import ScadaViewer from '../src/runtime/ScadaViewer.vue'

vi.mock('@meta2d/core', () => ({ deepClone: structuredClone, KeydownType: { None: 0 } }))
vi.mock('../src/utils/meta2d/instance', () => ({ getExtraMeta2d: vi.fn() }))
vi.mock('../src/utils/meta2d/register', () => ({ registerMeta2dPlugins: vi.fn() }))

// 在内存中挂载真实 Vue 组件，只替代浏览器画布与绘图引擎。
const renderer = createRenderer<object, object>({
  patchProp() {},
  insert() {},
  remove() {},
  setText() {},
  setElementText() {},
  createElement: () => ({}),
  createText: () => ({}),
  createComment: () => ({}),
  parentNode: () => null,
  nextSibling: () => null,
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function mountViewer(simulate = false) {
  const disconnect = vi.fn()
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect = disconnect
  })
  const reading = { id: 'value', text: '' }
  const handlers = new Map<string, (event: unknown) => void>()
  const point = { id: 'card', tags: ['tank', 'meter', 'hasPointId'], dataId: 'meter', children: ['box', 'name', 'unit', 'value'] }
  const engine = {
    canvas: {},
    on: (key: string, handler: (event: unknown) => void) => handlers.set(key, handler),
    off: (key: string) => handlers.delete(key),
    findOne: () => undefined,
    store: { data: { pens: [] }, pens: { card: point, name: { text: '液位' }, value: reading } },
    open: vi.fn(),
    render: vi.fn(),
    destroy: vi.fn(),
    find: (tag: string) => tag === 'hasPointId' ? [point] : tag === 'meter__value' ? [reading] : [],
    setValue: (patch: object) => Object.assign(reading, patch),
    socketFn: undefined as undefined | ((message: string) => unknown),
  }
  vi.mocked(getExtraMeta2d).mockReturnValue(engine as unknown as ReturnType<typeof getExtraMeta2d>)
  const onReadings = vi.fn()
  const onPointClick = vi.fn()
  const onPenClick = vi.fn()
  const app = renderer.createApp(ScadaViewer, { diagram: { pens: [] }, simulate, onReadings, onPointClick, onPenClick })
  const vm = app.mount({}) as unknown as ViewerMethods
  return { app, vm, engine, onReadings, disconnect, handlers, onPointClick, onPenClick }
}

it('手动推送和混合通信报文各发布一次最新读数，未命中时不通知', () => {
  const { app, vm, engine, onReadings, disconnect } = mountViewer()
  try {
    expect(engine.open).toHaveBeenCalledWith(expect.objectContaining({ locked: 1, rule: false }))
    expect(onReadings).toHaveBeenCalledWith([expect.objectContaining({ label: '液位', value: '' })])
    onReadings.mockClear()
    vm.push({ id: 'meter', value: 56 })
    expect(onReadings).toHaveBeenLastCalledWith([expect.objectContaining({ label: '液位', value: '56.0' })])
    const extra = { id: 'shape', text: 'native' }
    expect(engine.socketFn?.(JSON.stringify([{ id: 'meter', value: 72 }, extra]))).toEqual(extra)
    vm.push({ id: 'other', value: 12 })
    vm.push('null')
    expect(onReadings).toHaveBeenCalledTimes(2)
    expect(onReadings).toHaveBeenLastCalledWith([expect.objectContaining({ value: '72.0' })])
  } finally {
    app.unmount()
  }
  expect(engine.destroy).toHaveBeenCalledWith(true)
  expect(disconnect).toHaveBeenCalledOnce()
})

it('模拟模式首次挂载立即刷新，卸载后停止刷新', () => {
  vi.useFakeTimers()
  const { app, onReadings } = mountViewer(true)
  vi.advanceTimersByTime(850)
  app.unmount()
  vi.advanceTimersByTime(1700)
  expect(onReadings).toHaveBeenCalledTimes(2)
})

it('子图元点击归并到当前实例的测点，解绑后不再接收事件', () => {
  const first = mountViewer()
  const second = mountViewer()
  first.handlers.get('click')?.({ pen: { id: 'value', parentId: 'card' } })
  expect(first.onPointClick).toHaveBeenCalledOnce()
  expect(first.onPenClick).toHaveBeenCalledWith(expect.objectContaining({ penId: 'card', equipmentId: 'tank', pointId: 'meter' }))
  expect(second.onPointClick).not.toHaveBeenCalled()
  second.handlers.get('click')?.({ pen: { id: 'logo', name: 'image' } })
  expect(second.onPenClick).toHaveBeenCalledWith(expect.objectContaining({ kind: 'pen' }))
  first.app.unmount()
  second.app.unmount()
  expect(first.handlers.size).toBe(0)
})
