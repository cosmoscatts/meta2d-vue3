import type { Meta2d } from '@meta2d/core'
import { describe, expect, it, vi } from 'vitest'

import { designPen, editDesign } from '../src/runtime/design'
import { bindSocketHandler, dispatchTelemetryPayload } from '../src/runtime/dispatch'
import {
  clearThresholdAlert,
  disposeRuntime,
  evaluatePointAlert,
  getActiveAlerts,
  isApplyingTelemetry,
  parseTelemetryNumber,
  qualityOf,
  resetBinding,
  runAsTelemetry,
  setPointData,
  startRuntime,
} from '../src/runtime/telemetry'
import type { ExtendedPen } from '../src/types'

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

type MockPenMap = Record<string, Partial<ExtendedPen>>

function createMockMeta2d(pens: MockPenMap, onSetValue?: () => void) {
  const byTag = (tag: string) =>
    Object.values(pens).filter(p => Array.isArray(p.tags) && p.tags.includes(tag))

  return {
    socketFn: undefined as unknown as Meta2d['socketFn'],
    find: vi.fn((tag: string) => byTag(tag)),
    findOne: vi.fn((id: string) => pens[id]),
    setValue: vi.fn((patch: Partial<ExtendedPen>) => {
      onSetValue?.()
      if (patch.id && pens[patch.id]) {
        Object.assign(pens[patch.id], patch)
      }
    }),
    render: vi.fn(),
  } as unknown as Meta2d
}

describe('parseTelemetryNumber & evaluatePointAlert', () => {
  it('strictly rejects non-numeric and invalid telemetry values', () => {
    expect(parseTelemetryNumber(42.5)).toBe(42.5)
    expect(parseTelemetryNumber(' 88.2 ')).toBe(88.2)
    expect(parseTelemetryNumber('offline')).toBeNull()
    expect(parseTelemetryNumber('')).toBeNull()
    expect(parseTelemetryNumber(null)).toBeNull()
    expect(parseTelemetryNumber(undefined)).toBeNull()
    expect(parseTelemetryNumber(Number.NaN)).toBeNull()
    expect(parseTelemetryNumber(Number.POSITIVE_INFINITY)).toBeNull()
    expect(parseTelemetryNumber(true)).toBeNull()
  })

  it('distinguishes normal, high, low, and invalid states', () => {
    expect(evaluatePointAlert(95, { enabled: false, max: 80 })).toEqual({ status: 'normal', isAlert: false })
    expect(evaluatePointAlert(60, { enabled: true, min: 30, max: 80 })).toEqual({ status: 'normal', isAlert: false })
    expect(evaluatePointAlert(88.5, { enabled: true, min: 30, max: 80 })).toEqual({
      status: 'high',
      isAlert: true,
      reason: 'high',
      threshold: 80,
    })
    expect(evaluatePointAlert(12, { enabled: true, min: 30, max: 80 })).toEqual({
      status: 'low',
      isAlert: true,
      reason: 'low',
      threshold: 30,
    })
    expect(evaluatePointAlert('offline', { enabled: true, min: 30, max: 80 })).toEqual({
      status: 'invalid',
      isAlert: true,
      reason: 'invalid',
    })
  })
})

describe('setPointData & bindSocketHandler', () => {
  it('复制测点后可独立改绑，共用数据源时分别计算精度、告警和恢复状态', () => {
    const pens: MockPenMap = {}
    for (const id of ['A', 'B']) {
      const children = ['box', 'name', 'label', 'value', 'time', 'line', 'dot'].map(key => id + key)
      pens[id] = {
        id,
        children,
        dataId: 'shared',
        sourceKey: id,
        tags: ['hasPointId'],
        precision: id === 'A' ? 1 : 2,
        alertConfig: { enabled: true, max: id === 'A' ? 80 : 50 },
      }
      pens[id + 'value'] = { id: id + 'value', tags: ['shared__value'] }
      pens[id + 'time'] = { id: id + 'time', tags: ['shared__time'] }
      pens[id + 'dot'] = { id: id + 'dot' }
    }
    const instance = createMockMeta2d(pens)
    const alerts = getActiveAlerts(instance)
    const send = (id: string, value: number) => dispatchTelemetryPayload({ id, value, time: id }, instance)
    send('A', 20)
    send('B', 60)
    expect([pens.Avalue.text, pens.Bvalue.text]).toEqual(['20.0', '60.00'])
    expect([pens.Atime.text, pens.Btime.text]).toEqual(['A', 'B'])
    expect(alerts.value.map(a => a.penId)).toEqual(['B'])
    expect(pens.Bdot.background).toBe('#F53F3F')

    pens.B.sourceKey = 'A'
    send('A', 90)
    expect(alerts.value).toHaveLength(2)
    send('A', 60)
    expect(alerts.value.map(a => a.penId)).toEqual(['B'])
    expect([pens.Adot.background, pens.Bdot.background]).toEqual(['#00B42A', '#F53F3F'])
  })

  it('updates value/time pens and triggers/clears threshold alerts', () => {
    const pens: MockPenMap = {
      parent: {
        id: 'parent',
        dataId: 'pt1-T',
        tags: ['equip-1', 'pt1', 'hasPointId'],
        children: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'],
        alertConfig: { enabled: true, min: 30, max: 80, alertColor: '#F53F3F', normalColor: '#00B42A' },
      },
      c2: { id: 'c2', text: '热锅炉温度' },
      c4: { id: 'c4', text: '0 ℃', textColor: '#1D2129', tags: ['pt1-T__value'] },
      c5: { id: 'c5', text: '', tags: ['pt1-T__time'] },
      c7: { id: 'c7', background: '#00B42A', color: '#00B42A' },
    }
    const instance = createMockMeta2d(pens)

    // 触发越上限告警
    const ok1 = setPointData({ id: 'pt1-T', value: 86.4, time: '12:00:01' }, instance)
    expect(ok1).toBe(true)
    expect(pens.c4.text).toBe('86.4 ℃')
    expect(pens.c4.textColor).toBe('#F53F3F')
    expect(pens.c7.background).toBe('#F53F3F')
    expect(pens.c5.text).toBe('12:00:01')
    expect(getActiveAlerts(instance).value).toHaveLength(1)
    expect(getActiveAlerts(instance).value[0].reason).toBe('high')

    // 数值回落后恢复正常并清除告警
    setPointData({ id: 'pt1-T', value: 65, time: '12:00:05' }, instance)
    expect(pens.c4.text).toBe('65.0 ℃')
    expect(pens.c4.textColor).toBe('#1D2129')
    expect(pens.c7.background).toBe('#00B42A')
    expect(getActiveAlerts(instance).value).toHaveLength(0)
  })

  it('preserves existing alarm and last valid reading when receiving "offline" or invalid values', () => {
    const pens: MockPenMap = {
      parent: {
        id: 'parent',
        dataId: 'pt1-V',
        tags: ['equip-1', 'pt1', 'hasPointId'],
        children: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'],
        alertConfig: { enabled: true, min: 35, max: 85, alertColor: '#F53F3F', normalColor: '#00B42A' },
      },
      c2: { id: 'c2', text: '磨煤机转速' },
      c4: { id: 'c4', text: '54.2 m/s', textColor: '#1D2129', tags: ['pt1-V__value'] },
      c5: { id: 'c5', text: '', tags: ['pt1-V__time'] },
      c7: { id: 'c7', background: '#00B42A', color: '#00B42A' },
    }
    const instance = createMockMeta2d(pens)

    // 1. 先发送 99 触发高限告警
    dispatchTelemetryPayload({ id: 'pt1-V', value: 99, time: '12:00:01' }, instance)
    expect(pens.c4.text).toBe('99.0 m/s')
    expect(getActiveAlerts(instance).value).toHaveLength(1)
    expect(getActiveAlerts(instance).value[0].reason).toBe('high')

    // 2. 再发送 "offline"，绝不能显示 NaN，更不能误解除已有高限告警
    dispatchTelemetryPayload({ id: 'pt1-V', value: 'offline', time: '12:00:02' }, instance)
    expect(pens.c4.text).toBe('99.0 m/s')
    expect(pens.c7.background).toBe('#F53F3F')
    expect(getActiveAlerts(instance).value).toHaveLength(1)
    expect(getActiveAlerts(instance).value[0].reason).toBe('high')
    clearThresholdAlert(instance, pens.parent)
    expect(pens.c7.background).toBe('#FF7D00')
    expect(getActiveAlerts(instance).value).toEqual([])
  })

  it('flags invalid data alert when receiving "offline" from nominal state and recovers on valid value', () => {
    const pens: MockPenMap = {
      parent: {
        id: 'parent',
        dataId: 'pt2-V',
        tags: ['equip-1', 'pt2', 'hasPointId'],
        children: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'],
        alertConfig: { enabled: true, min: 35, max: 85, alertColor: '#F53F3F', normalColor: '#00B42A' },
      },
      c2: { id: 'c2', text: '磨煤机转速' },
      c4: { id: 'c4', text: '54.2 m/s', textColor: '#1D2129', tags: ['pt2-V__value'] },
      c5: { id: 'c5', text: '', tags: ['pt2-V__time'] },
      c7: { id: 'c7', background: '#00B42A', color: '#00B42A' },
    }
    const instance = createMockMeta2d(pens)

    dispatchTelemetryPayload({ id: 'pt2-V', value: 'offline', time: '12:00:02' }, instance)
    expect(pens.c4.text).toBe('54.2 m/s')
    expect(pens.c7.background).toBe('#FF7D00')
    expect(getActiveAlerts(instance).value).toHaveLength(1)
    expect(getActiveAlerts(instance).value[0].reason).toBe('invalid')

    // 恢复有效正常数值后恢复绿灯并清除异常告警
    dispatchTelemetryPayload({ id: 'pt2-V', value: 60, time: '12:00:05' }, instance)
    expect(pens.c4.text).toBe('60.0 m/s')
    expect(pens.c7.background).toBe('#00B42A')
    expect(getActiveAlerts(instance).value).toHaveLength(0)
  })

  it('marks isApplyingTelemetry(instance) true while applying telemetry so auto-save is never starved', () => {
    const seenTelemetryFlags: boolean[] = []
    const pens: MockPenMap = {
      valPen: { id: 'valPen', text: '', tags: ['p1-V__value'] },
    }
    const instance = createMockMeta2d(pens, () => {
      seenTelemetryFlags.push(isApplyingTelemetry(instance))
    })

    expect(isApplyingTelemetry(instance)).toBe(false)
    setPointData({ id: 'p1-V', value: 50, time: '10:00:00' }, instance)
    expect(seenTelemetryFlags.length).toBeGreaterThan(0)
    expect(seenTelemetryFlags.every(Boolean)).toBe(true)
    expect(isApplyingTelemetry(instance)).toBe(false)
  })

  it('routes custom points to setPointData and passes native Meta2d updates through', () => {
    const pens: MockPenMap = {
      valPen: { id: 'valPen', text: '', tags: ['p1-V__value'] },
      timePen: { id: 'timePen', text: '', tags: ['p1-V__time'] },
    }
    const instance = createMockMeta2d(pens)
    bindSocketHandler(instance)

    const passthrough = instance.socketFn(JSON.stringify([
      { id: 'p1-V', value: 42.5, time: '10:00:00' },
      { id: 'native-pen', text: 'Online' },
    ]))

    expect(pens.valPen.text).toBe('42.5 m/s')
    expect(pens.timePen.text).toBe('10:00:00')
    expect(passthrough).toEqual({ id: 'native-pen', text: 'Online' })
  })
})

describe('独立运行组件数据绑定', () => {
  it('遥测标记仅影响当前画布，嵌套调用和异常退出后恢复', () => {
    const editor = createMockMeta2d({})
    const viewer = createMockMeta2d({})
    expect(() => runAsTelemetry(viewer, () => {
      runAsTelemetry(viewer, () => expect(isApplyingTelemetry(viewer)).toBe(true))
      expect(isApplyingTelemetry(viewer)).toBe(true)
      expect(isApplyingTelemetry(editor)).toBe(false)
      throw new Error('test')
    })).toThrow('test')
    expect(isApplyingTelemetry(viewer)).toBe(false)
  })

  it('映射嵌套路径、零值和自定义单位，异常报文不污染编辑器告警', () => {
    const instance = createMockMeta2d({})
    const pens: MockPenMap = {
      root: { id: 'root', dataId: 'internal', sourceKey: 'LT101', unit: '%', precision: 0, tags: ['hasPointId'], children: ['bg', 'name', 'signal', 'value', 'time', 'line', 'dot'], alertConfig: { enabled: true, max: 90 } },
      value: { id: 'value', tags: ['internal__value'] },
      time: { id: 'time', tags: ['internal__time'] },
      dot: { id: 'dot' },
      name: { id: 'name', text: '水位' },
      tank: { id: 'tank', machineKind: 'tank', sourceKey: 'LT101' },
    }
    const viewer = createMockMeta2d(pens)
    Object.assign(viewer, { store: { data: {
      pens: Object.values(pens),
      payloadMapping: { listPath: 'data.rows', idPath: 'tag', valuePath: 'v.raw', timePath: 'ts' },
    } } })
    const alerts = getActiveAlerts(viewer)
    bindSocketHandler(viewer)
    const send = (value: unknown) => dispatchTelemetryPayload({ data: { rows: [{ tag: 'LT101', v: { raw: value }, ts: '11:30' }] } }, viewer)
    send(92.4)
    expect(pens.value.text).toBe('92 %')
    expect(pens.time.text).toBe('11:30')
    expect(alerts.value[0].reason).toBe('high')
    expect(getActiveAlerts(instance).value).toHaveLength(0)
    const image = pens.tank.image
    expect(image).toMatch(/^data:image/)
    send('offline')
    expect(alerts.value[0].reason).toBe('high')
    expect(pens.value.text).toBe('92 %')
    expect(pens.tank.image).toBe(image)
    send(0)
    expect(pens.value.text).toBe('0 %')
    expect(alerts.value).toHaveLength(0)
    expect(pens.tank.image).not.toBe(image)
  })
})

it('空时间回退，外部编号后缀不会被当作信号，告警沿用精度', () => {
  const pens: MockPenMap = {
    root: { id: 'root', tags: ['hasPointId'], dataId: 'PUMP_A', precision: 2, alertConfig: { enabled: true, max: 3 }, children: ['box', 'name', 'label', 'v', 'time', 'line', 'dot'] },
    v: { id: 'v', tags: ['PUMP_A__value'] },
    time: { id: 'time', tags: ['PUMP_A__time'] },
    dot: { id: 'dot' },
  }
  const instance = createMockMeta2d(pens)
  dispatchTelemetryPayload({ id: 'PUMP_A', time: '  ', value: 4.85 }, instance)
  expect(pens.v.text).toBe('4.85')
  expect(pens.time.text?.trim()).toBeTruthy()
  expect(getActiveAlerts(instance).value[0].precision).toBe(2)
})

it('独立状态源驱动四态与管道，质量超时保留告警和用户设计值', () => {
  vi.useFakeTimers()
  const pens: MockPenMap = {
    card: { id: 'card', dataId: 'LT', tags: ['TK', 'LT', 'hasPointId', 'area-1'], children: ['box', 'name', 'unit', 'v', 'time', 'line', 'dot'], alertConfig: { enabled: true, max: 1 } },
    v: { id: 'v', text: '—', textColor: '#111111' },
    time: { id: 'time' },
    dot: { id: 'dot' },
    tank: { id: 'tank', machineKind: 'tank', sourceKey: 'LT', statusKey: 'ST' },
    pipe: { id: 'pipe', type: 1, sourceKey: 'ST', stateRules: [{ op: 'eq', value: 1, flow: true }] },
  }
  const instance = createMockMeta2d(pens)
  const animates = new Set<ExtendedPen>()
  const notify = vi.fn()
  Object.assign(instance, {
    store: { pens, animates, data: { defaultStaleTimeout: 2, pens: Object.values(pens) } },
    startAnimate: ([pen]: ExtendedPen[]) => animates.add(pen),
    stopAnimate: ([pen]: ExtendedPen[]) => animates.delete(pen),
  })
  try {
    startRuntime(instance, notify)
    expect(qualityOf(instance, 'card')).toBe('pending')
    expect(pens.tank.image).toBeUndefined()
    resetBinding(instance, pens.tank)
    dispatchTelemetryPayload({ id: 'LT', value: 2 }, instance)
    expect(decodeURIComponent(pens.tank.image ?? '')).toContain('>?</text>')
    expect(qualityOf(instance, 'tank')).toBe('pending')
    expect(qualityOf(instance, 'card')).toBe('good')
    dispatchTelemetryPayload([{ id: 'ST', value: 1 }, { id: 'LT', value: 2 }], instance)
    expect(decodeURIComponent(pens.tank.image ?? '')).toContain('▶')
    expect(animates.size).toBe(1)
    dispatchTelemetryPayload({ id: 'ST', value: 2 }, instance)
    expect(animates.size).toBe(0)
    expect(decodeURIComponent(pens.tank.image ?? '')).toContain('>!</text>')
    editDesign(instance, { id: 'v', textColor: '#335577' })
    dispatchTelemetryPayload({ id: 'LT', value: 'invalid' }, instance)
    expect(qualityOf(instance, 'card')).toBe('bad')
    vi.advanceTimersByTime(2000)
    expect(notify).toHaveBeenCalledOnce()
    expect(getActiveAlerts(instance).value[0]).toMatchObject({ reason: 'high', quality: 'stale', equipmentId: 'TK', pointId: 'LT' })
    expect(pens.v.text).toBe('2.0')
    expect(designPen(instance, pens.v as ExtendedPen)).toMatchObject({ text: '—', textColor: '#335577' })
    dispatchTelemetryPayload({ id: 'LT', value: 0 }, instance)
    expect(pens.v.textColor).toBe('#335577')
    expect(getActiveAlerts(instance).value).toEqual([])
    expect(qualityOf(instance, 'card')).toBe('good')
  } finally {
    disposeRuntime(instance)
    vi.useRealTimers()
  }
})

it('一框多测点卡片支持逐行遥测、告警、超时隔离及精准点击识别', async () => {
  vi.useFakeTimers()
  const { createPointGroupCard, computePointGroupSize } = await import('../src/graphics/measurementPoint')
  const { identify } = await import('../src/runtime/identity')

  expect(computePointGroupSize(4)).toMatchObject({ cols: 1, width: 240 })
  expect(computePointGroupSize(10)).toMatchObject({ cols: 2, width: 452 })

  const groupPens = createPointGroupCard([
    {
      pointId: 'PT_TEMP',
      signalType: 'T',
      dataId: 'PT_TEMP-T',
      label: '轴承温度',
      placeholder: '-- ℃',
      sourceKey: 'P101.T',
      unit: '℃',
      precision: 1,
      alertConfig: { enabled: true, min: 10, max: 80, alertColor: '#F53F3F', normalColor: '#00B42A' },
    },
    {
      pointId: 'PT_FLOW',
      signalType: 'V',
      dataId: 'PT_FLOW-V',
      label: '出口流量',
      placeholder: '-- m³/h',
      sourceKey: 'P101.F',
      unit: 'm³/h',
      precision: 1,
      alertConfig: { enabled: true, min: 5, max: 100, alertColor: '#F53F3F', normalColor: '#00B42A' },
    },
  ], { equipId: 'P101', title: '1# 循环水泵' })

  const pens: MockPenMap = Object.fromEntries(groupPens.map(p => [p.id || '', p]))
  const [root, _bg, _header, _divider, dot1, label1, val1, dot2, , val2] = groupPens
  const instance = createMockMeta2d(pens)
  Object.assign(instance, { store: { pens, animates: new Set(), data: { defaultStaleTimeout: 2, pens: groupPens } } })

  try {
    startRuntime(instance)
    // 点击行标签或值命中对应测点，点击卡片标题命中所属设备
    expect(identify(instance, label1)).toMatchObject({ kind: 'point', penId: val1.id, equipmentId: 'P101', pointId: 'PT_TEMP', sourceKey: 'P101.T', label: '轴承温度' })
    expect(identify(instance, root)).toMatchObject({ kind: 'equipment', penId: root.id, equipmentId: 'P101', label: '1# 循环水泵' })

    // 遥测更新与越限告警仅影响对应行，互不干扰，且设计态值保持洁净
    dispatchTelemetryPayload([
      { id: 'P101.T', value: 88.5, time: '10:00:01' },
      { id: 'P101.F', value: 42.3, time: '10:00:01' },
    ], instance)
    expect(val1.text).toBe('88.5 ℃')
    expect(val1.textColor).toBe('#F53F3F')
    expect(dot1.background).toBe('#F53F3F')
    expect(val2.text).toBe('42.3 m³/h')
    expect(dot2.background).toBe('#00B42A')
    expect(getActiveAlerts(instance).value).toHaveLength(1)
    expect(getActiveAlerts(instance).value[0]).toMatchObject({ penId: val1.id, sourceKey: 'P101.T', label: '轴承温度', reason: 'high' })
    expect(designPen(instance, val1)).toMatchObject({ text: '-- ℃', textColor: '#1E293B' })

    // 超时后状态灯变灰，保留最后有效值与已有告警
    vi.advanceTimersByTime(2000)
    expect(qualityOf(instance, val1.id || '')).toBe('stale')
    expect(qualityOf(instance, val2.id || '')).toBe('stale')
    expect(dot1.background).toBe('#94a3b8')
    expect(val2.text).toBe('42.3 m³/h')
    expect(val2.textColor).toBe('#94a3b8')
    expect(getActiveAlerts(instance).value[0].quality).toBe('stale')

    // 重置整个聚合卡片时清理全部子行告警
    resetBinding(instance, root)
    expect(getActiveAlerts(instance).value).toHaveLength(0)
  } finally {
    disposeRuntime(instance)
    vi.useRealTimers()
  }
})

it('遥测单位自动从全局信号注册表派生新增工业信号单位', () => {
  const pens: MockPenMap = {
    pVal: { id: 'pVal', text: '', tags: ['pt-P__value'] },
    fVal: { id: 'fVal', text: '', tags: ['pt-F__value'] },
    iVal: { id: 'iVal', text: '', tags: ['pt-I__value'] },
  }
  const instance = createMockMeta2d(pens)
  dispatchTelemetryPayload([
    { id: 'pt-P', value: 1.25, time: '12:00:00' },
    { id: 'pt-F', value: 86.4, time: '12:00:00' },
    { id: 'pt-I', value: 14.2, time: '12:00:00' },
  ], instance)
  expect(pens.pVal.text).toBe('1.3 MPa')
  expect(pens.fVal.text).toBe('86.4 m³/h')
  expect(pens.iVal.text).toBe('14.2 A')
})
