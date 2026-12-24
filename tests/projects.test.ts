import type { Meta2dData } from '@meta2d/core'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { hasVisibleModal } from '../src/composables/editor/useEditorShortcuts'
import { usePreview } from '../src/composables/editor/usePreview'
import { persistProjectsToStorage, useProjects } from '../src/composables/editor/useProjects'
import { point } from '../src/graphics/measurementPoint'
import { diagramTemplates } from '../src/templates'
import type { ProjectRecord } from '../src/types'
import { parseDiagramFile, projectSnapshot, withoutConnections } from '../src/utils/diagramFile'
import {
  clearClipboardPens,
  copyPensToClipboard,
  cutPensToClipboard,
  dragStart,
  duplicatePens,
  hasClipboardPens,
  pastePensFromClipboard,
} from '../src/utils/meta2d/drag'

vi.mock('../src/utils/arco', () => ({ Message: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }))

vi.hoisted(() => {
  if (typeof globalThis.location === 'undefined') {
    Object.defineProperty(globalThis, 'location', {
      configurable: true,
      writable: true,
      value: {
        href: 'http://localhost/',
        host: 'localhost',
        hostname: 'localhost',
        origin: 'http://localhost',
        pathname: '/',
        search: '',
        hash: '',
      },
    })
  }
})

function mockLocalStorage(impl: Partial<Storage>) {
  const store = new Map<string, string>()
  const storage: Storage = {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (k: string) => store.get(k) ?? null,
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => {
      store.delete(k)
    },
    setItem: (k: string, v: string) => {
      store.set(k, v)
    },
    ...impl,
  }
  vi.stubGlobal('localStorage', storage)
  return store
}

describe('persistProjectsToStorage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns false when localStorage throws QuotaExceededError even after thumbnail strip', () => {
    mockLocalStorage({
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    })
    const list: ProjectRecord[] = [
      { id: 'p1', name: 'Diagram 1', updatedAt: 1, thumbnail: 'data:image/png;base64,xxx', data: { pens: [] } as unknown as Meta2dData },
    ]
    expect(persistProjectsToStorage(list, 'p1')).toBe(false)
  })

  it('retries without thumbnails when first write hits quota and succeeds on second write', () => {
    let attempts = 0
    const store = mockLocalStorage({
      setItem: (k: string, v: string) => {
        attempts += 1
        if (attempts === 1) {
          throw new Error('QuotaExceededError')
        }
        store.set(k, v)
      },
    })
    const list: ProjectRecord[] = [
      { id: 'p1', name: 'Diagram 1', updatedAt: 1, thumbnail: 'data:image/png;base64,HUGE', data: { pens: [] } as unknown as Meta2dData },
    ]
    expect(persistProjectsToStorage(list, 'p1')).toBe(true)
    const stored = JSON.parse(store.get('meta2d-projects') || '[]')
    expect(stored[0].thumbnail).toBeUndefined()
  })
})

describe('本地图纸和文件边界', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  function workspace() {
    vi.useFakeTimers()
    vi.stubGlobal('HTMLImageElement', class {})
    vi.stubGlobal('HTMLMediaElement', class {})
    vi.stubGlobal('requestAnimationFrame', vi.fn())
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    const store = mockLocalStorage({})
    const canvas = {
      store: { data: { pens: [{ id: 'fresh', name: 'rectangle' }] } },
      data: () => structuredClone(canvas.store.data),
      open: vi.fn((data) => {
        canvas.store.data = data
      }),
      closeWebsocket: vi.fn(),
      closeMqtt: vi.fn(),
      inactive: vi.fn(),
      getOptions: () => ({}),
      stopAnimate: vi.fn(),
    }
    vi.stubGlobal('meta2d', canvas)
    const api = useProjects()
    api.projects.value = ['a', 'b'].map(id => ({ id, name: id, updatedAt: 1, data: parseDiagramFile('{"pens":[]}') }))
    api.activeProjectId.value = 'a'
    api.isDirty.value = false
    api.setAutoSave(true)
    api.markDirty()
    return { api, store, canvas }
  }

  it('存储失败保留原图、当前选区和未保存状态', async () => {
    const { api, canvas } = workspace()
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    expect(await api.switchProject('b')).toBe(false)
    expect(await api.createProject()).toBeUndefined()
    expect(api.activeProjectId.value).toBe('a')
    expect(api.isDirty.value).toBe(true)
    expect(canvas.open).not.toHaveBeenCalled()
  })

  it('复制最新画布，关闭自动保存时不覆盖原稿', async () => {
    const { api } = workspace()
    api.setAutoSave(false)
    const copy = await api.duplicateProject('a')
    expect(copy?.data.pens[0].id).toBe('fresh')
    expect(api.activeProject.value.data.pens).toHaveLength(0)
    expect(api.isDirty.value).toBe(true)
  })

  it('复制时自动保存原图和副本', async () => {
    const { api } = workspace()
    const copy = await api.duplicateProject('a')
    expect(copy?.data.pens[0].id).toBe('fresh')
    expect(api.projects.value.find(p => p.id === 'a')?.data.pens).toHaveLength(1)
  })

  it('关闭自动保存会取消已排队任务，预览和取消切图不写入图纸', async () => {
    const { api, store } = workspace()
    api.setAutoSave(false)
    vi.advanceTimersByTime(2000)
    usePreview().preview()
    const switchResult = api.switchProject('b')
    expect(api.leavePrompt.value).toBe(true)
    api.decideLeave('cancel')
    expect(await switchResult).toBe(false)
    expect(store.has('meta2d-projects')).toBe(false)
    expect(api.isDirty.value).toBe(true)
    const discard = api.switchProject('b')
    api.decideLeave('discard')
    expect(await discard).toBe(true)
    expect(api.activeProjectId.value).toBe('b')
  })

  it('保留图形和映射，忽略非图形能力和远端资源', () => {
    const data = parseDiagramFile(JSON.stringify({ initJs: 'ignored', https: [{}], pens: [{ name: 'image', image: 'https://example.org/photo.png', events: [{}], sourceKey: 'meter' }] }))
    expect(data.pens).toEqual([{ name: 'image', sourceKey: 'meter' }])
    expect(data).not.toHaveProperty('initJs')
    expect(data).not.toHaveProperty('https')
  })

  it('本地不保存凭据，分享不保存连接，不改变活动连接', () => {
    const data = { ...parseDiagramFile('{"pens":[]}'), mqtt: 'wss://user:secret@example.org/feed?token=secret', mqttOptions: { password: 'secret' }, https: [{ http: 'https://example.org', httpHeaders: { authorization: 'secret' }, body: JSON.stringify({ token: 'secret' }) }] }
    const saved = projectSnapshot(data)
    expect(JSON.stringify(saved)).not.toContain('secret')
    expect(saved.editorConnection?.mqtt).toBe('wss://example.org/feed')
    expect(JSON.stringify(withoutConnections(saved))).not.toContain('example.org')
    expect(data.mqttOptions.password).toBe('secret')
  })

  it.each(diagramTemplates)('模板 $id 可重新导入并保留测点、动画和连线', (tpl) => {
    const initial = tpl.build()
    const result = parseDiagramFile(JSON.stringify(initial))
    expect(result.pens.map(p => p.name)).toEqual(initial.pens.map(p => p.name))
    expect(result.pens.map(p => p.tags)).toEqual(initial.pens.map(p => p.tags))
    expect(result.pens.map(p => p.animateDotSize)).toEqual(initial.pens.map(p => p.animateDotSize))
  })

  it('导出再导入保留 connectedLines.anchor、disableScale 和图形几何字段', () => {
    const raw = {
      disableScale: true,
      pens: [
        {
          id: 'equip1',
          name: 'image',
          connectedLines: [{ lineId: 'line1', lineAnchor: 'la1', anchor: 'a1' }],
        },
        {
          id: 'line1',
          name: 'line',
          type: 1,
          animateDotSize: 5,
          anchors: [{ id: 'la1', x: 0, y: 0, connectTo: 'equip1', anchorId: 'a1' }],
        },
      ],
    }
    const parsed = parseDiagramFile(JSON.stringify(raw))
    expect(parsed.disableScale).toBe(true)
    expect(parsed.pens[0].connectedLines).toEqual([{ lineId: 'line1', lineAnchor: 'la1', anchor: 'a1' }])
    expect(parsed.pens[1].animateDotSize).toBe(5)
  })

  it('单条损坏缓存记录不会清空其余有效本地图纸', async () => {
    const { api, store } = workspace()
    vi.stubGlobal('window', { location: { href: 'http://localhost/' }, history: { replaceState: vi.fn() } })
    store.set('meta2d-projects', JSON.stringify([
      { id: 'broken' },
      { id: 'valid', name: '有效图纸', updatedAt: 2, data: { pens: [{ id: 'p1', name: 'rectangle' }] } },
    ]))
    await api.initWorkspace()
    expect(api.projects.value).toHaveLength(1)
    expect(api.projects.value[0].id).toBe('valid')
  })

  it('拒绝循环组合和无效位置', () => {
    expect(() => parseDiagramFile('{"pens":[{"id":"a","parentId":"a","name":"rectangle"}]}')).toThrow()
    expect(() => parseDiagramFile('{"pens":[{"x":"a","name":"rectangle"}]}')).toThrow()
  })
})

it('点击插入测点时保留相对坐标和父子关联，多次插入 ID 独立', () => {
  vi.stubGlobal('HTMLImageElement', class {})
  vi.stubGlobal('HTMLMediaElement', class {})
  vi.stubGlobal('DragEvent', class {})
  const addPens = vi.fn()
  vi.stubGlobal('meta2d', { store: { data: { scale: 2, x: 30, y: 20 } }, canvas: { canvas: { offsetWidth: 640, offsetHeight: 480 } }, addPens, findOne: vi.fn() })
  try {
    const mouse = { stopPropagation: vi.fn() } as unknown as MouseEvent
    dragStart(mouse, point.list[0])
    dragStart(mouse, point.list[0])
    const first: Meta2dData['pens'] = addPens.mock.calls[0][0]
    expect(first.filter(p => !p.parentId)).toHaveLength(1)
    expect(first[0]).toMatchObject({ width: 280, height: 196, x: 150, y: 122 })
    expect(first.slice(1).every(p => p.parentId === first[0].id)).toBe(true)
    expect(first[1].width).toBe(1)
    expect(first[0].id).not.toBe(addPens.mock.calls[1][0][0].id)
  } finally {
    vi.unstubAllGlobals()
  }
})

it('duplicatePens 原地创建偏移副本并清理外部悬空连接', () => {
  vi.stubGlobal('HTMLImageElement', class {})
  vi.stubGlobal('HTMLMediaElement', class {})
  const addPens = vi.fn()
  const active = vi.fn()
  const render = vi.fn()
  const child = { id: 'c1', parentId: 'r1', name: 'text', text: 'A', x: 0, y: 0, width: 1, height: 0.25 }
  const root = {
    id: 'r1',
    name: 'point-combine-abc',
    x: 100,
    y: 200,
    width: 140,
    height: 98,
    children: ['c1'],
    connectedLines: [{ lineId: 'ext-line', lineAnchor: 'la', anchor: 'a' }],
  }
  vi.stubGlobal('meta2d', {
    store: { data: { scale: 1 }, pens: { r1: root, c1: child } },
    addPens,
    findOne: (id: string) => ({ id }),
    active,
    render,
  })
  try {
    duplicatePens([root as unknown as Meta2dData['pens'][number]])
    expect(addPens).toHaveBeenCalledOnce()
    const [copied, history] = addPens.mock.calls[0]
    expect(history).toBe(true)
    expect(copied).toHaveLength(2)
    expect(copied[0].id).not.toBe('r1')
    expect(copied[0].x).toBe(124)
    expect(copied[0].y).toBe(224)
    expect(copied[0].connectedLines).toEqual([])
    expect(copied[1].parentId).toBe(copied[0].id)
    expect(active).toHaveBeenCalledOnce()
  } finally {
    vi.unstubAllGlobals()
  }
})

it('内存剪贴板支持复制递增粘贴、跨缩放粘贴和剪切回原位', () => {
  vi.stubGlobal('HTMLImageElement', class {})
  vi.stubGlobal('HTMLMediaElement', class {})
  const addPens = vi.fn()
  const del = vi.fn()
  const active = vi.fn()
  const render = vi.fn()
  const root = { id: 'p1', name: 'rectangle', x: 100, y: 120, width: 80, height: 60 }
  const storeData = { scale: 1, origin: { x: 0, y: 0 }, locked: 0 }
  vi.stubGlobal('meta2d', {
    store: { data: storeData, pens: { p1: root } },
    addPens,
    delete: del,
    findOne: (id: string) => ({ id }),
    active,
    render,
  })
  try {
    clearClipboardPens()
    expect(hasClipboardPens()).toBe(false)
    expect(copyPensToClipboard([root as unknown as Meta2dData['pens'][number]])).toBe(true)
    expect(hasClipboardPens()).toBe(true)

    expect(pastePensFromClipboard()).toBe(true)
    expect(addPens.mock.calls[0][0][0]).toMatchObject({ x: 124, y: 144, width: 80, height: 60 })

    // 缩放到 2 倍后第二次粘贴：位置与尺寸按新比例换算并继续偏移
    storeData.scale = 2
    expect(pastePensFromClipboard()).toBe(true)
    expect(addPens.mock.calls[1][0][0]).toMatchObject({ x: 296, y: 336, width: 160, height: 120 })
    expect(addPens.mock.calls[1][0][0].id).not.toBe(addPens.mock.calls[0][0][0].id)

    // 剪切后首次粘贴落回原位
    storeData.scale = 1
    expect(cutPensToClipboard([root as unknown as Meta2dData['pens'][number]])).toBe(true)
    expect(del).toHaveBeenCalledOnce()
    expect(pastePensFromClipboard()).toBe(true)
    expect(addPens.mock.calls[2][0][0]).toMatchObject({ x: 100, y: 120 })
  } finally {
    clearClipboardPens()
    vi.unstubAllGlobals()
  }
})

it('hasVisibleModal 忽略隐藏的 Arco 弹窗容器，仅识别真实可见弹窗', () => {
  const hiddenContainer = { style: { display: 'none' } }
  const visibleContainer = { style: { display: '' } }
  const hiddenModal = {
    style: { display: 'none' },
    closest: () => hiddenContainer,
    getClientRects: () => [],
  }
  const hiddenByContainer = {
    style: { display: '' },
    closest: () => hiddenContainer,
    getClientRects: () => [],
  }
  const visibleModal = {
    style: { display: '' },
    closest: () => visibleContainer,
    getClientRects: () => [{ width: 400, height: 300 }],
  }
  vi.stubGlobal('document', { querySelectorAll: () => [hiddenModal, hiddenByContainer] })
  try {
    expect(hasVisibleModal()).toBe(false)
    vi.stubGlobal('document', { querySelectorAll: () => [hiddenModal, visibleModal] })
    expect(hasVisibleModal()).toBe(true)
  } finally {
    vi.unstubAllGlobals()
  }
})

it('旧图按版本 1 读取，保留状态规则，拒绝未来版本与无效配置', () => {
  const parse = (extra: object) => parseDiagramFile(JSON.stringify({ pens: [], ...extra }))
  expect(parse({}).schemaVersion).toBe(1)
  expect(() => parse({ schemaVersion: 99 })).toThrow('future')
  expect(() => parse({ schemaVersion: '1' })).toThrow('invalid')
  const stateRules = [{ op: 'eq', value: 1, flow: true }, { op: 'default', flow: false }]
  const diagram = parse({ defaultStaleTimeout: 5, pens: [{ name: 'line', type: 1, sourceKey: 'P102.STATUS', stateRules }] })
  expect(parse(diagram).pens[0]).toMatchObject({ stateRules })
  expect(() => parse({ defaultStaleTimeout: -1 })).toThrow()
})

describe('editorHost iframe 协议', () => {
  async function setupHost(search = '?embed') {
    vi.resetModules()
    const listeners: Array<(event: MessageEvent) => void> = []
    const postMessage = vi.fn()
    const parent = { postMessage }
    const win = {
      location: { origin: 'https://mes.example.com', search },
      parent,
      addEventListener: (_type: string, fn: (event: MessageEvent) => void) => listeners.push(fn),
      removeEventListener: (_type: string, fn: (event: MessageEvent) => void) => {
        const idx = listeners.indexOf(fn)
        if (idx >= 0) listeners.splice(idx, 1)
      },
    }
    vi.stubGlobal('window', win)
    const mod = await import('../src/utils/editorHost')
    const dispatch = (data: unknown, origin = 'https://mes.example.com', source: unknown = parent) => {
      for (const fn of [...listeners]) fn({ origin, source, data } as MessageEvent)
    }
    return { ...mod, postMessage, dispatch, parent, listeners }
  }

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('非 embed 模式不向父窗口发 ready', async () => {
    const { embedded, connectHost, postMessage } = await setupHost('')
    expect(embedded).toBe(false)
    connectHost(async () => true)()
    expect(postMessage).not.toHaveBeenCalled()
  })

  it('校验 origin/source/channel 并完成 load、busy 拒绝、save-result 与超时处理', async () => {
    vi.useFakeTimers()
    const { embedded, connectHost, requestSave, reportDirty, postMessage, dispatch } = await setupHost('?embed=1')
    expect(embedded).toBe(true)

    const load = vi.fn(async ({ documentId }: { documentId: string }) => {
      if (documentId === 'bad') throw new Error('invalid')
      return documentId !== 'cancel'
    })
    const disconnect = connectHost(load)
    expect(postMessage).toHaveBeenCalledWith({ channel: 'meta2d-editor/v1', type: 'ready' }, 'https://mes.example.com')

    // 忽略错误 origin、错误 source、错误 channel
    dispatch({ channel: 'meta2d-editor/v1', type: 'load', requestId: 'r0', documentId: 'd0', diagram: { pens: [] } }, 'https://evil.example.com')
    dispatch({ channel: 'meta2d-editor/v1', type: 'load', requestId: 'r0', documentId: 'd0', diagram: { pens: [] } }, 'https://mes.example.com', {})
    dispatch({ channel: 'other', type: 'load', requestId: 'r0', documentId: 'd0', diagram: { pens: [] } })
    expect(load).not.toHaveBeenCalled()

    // 正常 load、用户取消与抛错分别回传 ok / cancelled / invalid
    dispatch({ channel: 'meta2d-editor/v1', type: 'load', requestId: 'r1', documentId: 'water', diagram: { pens: [] } })
    await vi.runAllTicks()
    expect(postMessage).toHaveBeenLastCalledWith({ channel: 'meta2d-editor/v1', type: 'load-result', requestId: 'r1', documentId: 'water', ok: true, error: undefined }, 'https://mes.example.com')

    dispatch({ channel: 'meta2d-editor/v1', type: 'load', requestId: 'r2', documentId: 'cancel', diagram: { pens: [] } })
    await vi.runAllTicks()
    expect(postMessage).toHaveBeenLastCalledWith({ channel: 'meta2d-editor/v1', type: 'load-result', requestId: 'r2', documentId: 'cancel', ok: false, error: 'cancelled' }, 'https://mes.example.com')

    dispatch({ channel: 'meta2d-editor/v1', type: 'load', requestId: 'r3', documentId: 'bad', diagram: { pens: [] } })
    await vi.runAllTicks()
    expect(postMessage).toHaveBeenLastCalledWith({ channel: 'meta2d-editor/v1', type: 'load-result', requestId: 'r3', documentId: 'bad', ok: false, error: 'invalid' }, 'https://mes.example.com')

    reportDirty('water', true)
    expect(postMessage).toHaveBeenLastCalledWith({ channel: 'meta2d-editor/v1', type: 'dirty', documentId: 'water', dirty: true }, 'https://mes.example.com')

    // 保存进行中：拒绝并发 load（返回 busy），且只接受匹配的 save-result
    const emptyDiagram = { pens: [], x: 0, y: 0, scale: 1, origin: { x: 0, y: 0 }, center: { x: 0, y: 0 } }
    const savePromise = requestSave('water', emptyDiagram)
    const saveMsg = postMessage.mock.calls.at(-1)?.[0] as { requestId: string; type: string }
    expect(saveMsg.type).toBe('save')

    dispatch({ channel: 'meta2d-editor/v1', type: 'load', requestId: 'r4', documentId: 'air', diagram: { pens: [] } })
    await vi.runAllTicks()
    expect(postMessage).toHaveBeenLastCalledWith({ channel: 'meta2d-editor/v1', type: 'load-result', requestId: 'r4', documentId: 'air', ok: false, error: 'busy' }, 'https://mes.example.com')

    // 不匹配的 requestId 不得误结案
    dispatch({ channel: 'meta2d-editor/v1', type: 'save-result', requestId: 'wrong', documentId: 'water', ok: true })
    dispatch({ channel: 'meta2d-editor/v1', type: 'save-result', requestId: saveMsg.requestId, documentId: 'water', ok: true })
    expect(await savePromise).toBe(true)

    // 超时未应答时返回 false
    const timeoutSave = requestSave('water', emptyDiagram)
    vi.advanceTimersByTime(15000)
    expect(await timeoutSave).toBe(false)

    disconnect()
  })
})
