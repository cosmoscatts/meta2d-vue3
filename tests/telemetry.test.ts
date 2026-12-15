import type { Meta2d } from '@meta2d/core'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { bindSocketHandler, dispatchTelemetryPayload } from '../src/composables/meta2d/communication'
import {
  activeAlerts,
  clearActiveAlerts,
  evaluatePointAlert,
  isApplyingTelemetry,
  parseTelemetryNumber,
  setPointData,
} from '../src/composables/meta2d/telemetry'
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
  beforeEach(() => {
    clearActiveAlerts()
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
    expect(activeAlerts.value).toHaveLength(1)
    expect(activeAlerts.value[0].reason).toBe('high')

    // 数值回落后恢复正常并清除告警
    setPointData({ id: 'pt1-T', value: 65, time: '12:00:05' }, instance)
    expect(pens.c4.text).toBe('65.0 ℃')
    expect(pens.c4.textColor).toBe('#1D2129')
    expect(pens.c7.background).toBe('#00B42A')
    expect(activeAlerts.value).toHaveLength(0)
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
    expect(activeAlerts.value).toHaveLength(1)
    expect(activeAlerts.value[0].reason).toBe('high')

    // 2. 再发送 "offline"，绝不能显示 NaN，更不能误解除已有高限告警
    dispatchTelemetryPayload({ id: 'pt1-V', value: 'offline', time: '12:00:02' }, instance)
    expect(pens.c4.text).toBe('99.0 m/s')
    expect(pens.c7.background).toBe('#F53F3F')
    expect(activeAlerts.value).toHaveLength(1)
    expect(activeAlerts.value[0].reason).toBe('high')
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
    expect(activeAlerts.value).toHaveLength(1)
    expect(activeAlerts.value[0].reason).toBe('invalid')

    // 恢复有效正常数值后恢复绿灯并清除异常告警
    dispatchTelemetryPayload({ id: 'pt2-V', value: 60, time: '12:00:05' }, instance)
    expect(pens.c4.text).toBe('60.0 m/s')
    expect(pens.c7.background).toBe('#00B42A')
    expect(activeAlerts.value).toHaveLength(0)
  })

  it('marks isApplyingTelemetry() true while applying telemetry so auto-save is never starved', () => {
    const seenTelemetryFlags: boolean[] = []
    const pens: MockPenMap = {
      valPen: { id: 'valPen', text: '', tags: ['p1-V__value'] },
    }
    const instance = createMockMeta2d(pens, () => {
      seenTelemetryFlags.push(isApplyingTelemetry())
    })

    expect(isApplyingTelemetry()).toBe(false)
    setPointData({ id: 'p1-V', value: 50, time: '10:00:00' }, instance)
    expect(seenTelemetryFlags.length).toBeGreaterThan(0)
    expect(seenTelemetryFlags.every(Boolean)).toBe(true)
    expect(isApplyingTelemetry()).toBe(false)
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
