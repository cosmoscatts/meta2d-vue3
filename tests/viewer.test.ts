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
  const point = { dataId: 'meter', children: ['box', 'name', 'unit', 'value'] }
  const engine = {
    canvas: {},
    store: { data: { pens: [] }, pens: { name: { text: '液位' }, value: reading } },
    open: vi.fn(),
    render: vi.fn(),
    destroy: vi.fn(),
    find: (tag: string) => tag === 'hasPointId' ? [point] : tag === 'meter__value' ? [reading] : [],
    setValue: (patch: object) => Object.assign(reading, patch),
    socketFn: undefined as undefined | ((message: string) => unknown),
  }
  vi.mocked(getExtraMeta2d).mockReturnValue(engine as unknown as ReturnType<typeof getExtraMeta2d>)
  const onReadings = vi.fn()
  const app = renderer.createApp(ScadaViewer, { diagram: { pens: [] }, simulate, onReadings })
  const vm = app.mount({}) as unknown as ViewerMethods
  return { app, vm, engine, onReadings, disconnect }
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
