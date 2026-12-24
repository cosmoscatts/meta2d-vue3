import type { Meta2d } from '@meta2d/core'
import type { Ref } from 'vue'
import { ref } from 'vue'

import { extractSignalKeyFromDataId, SIGNAL_UNIT_MAP } from '~/constants/signals'
import type { ExtendedMeta2dData, ExtendedPen, PointAlertConfig } from '~/types'

import { clearDesign, paint, pruneDesign } from './design'
import { isPointGroup, pointIdentity, resolvePointParts } from './identity'
import { applyLink, paintMachine } from './linkage'
import type { LinkState } from './linkage'
import type { DataQuality, ViewerAlert } from './types/viewer'

/**
 * 更新测点实时数据并支持阈值告警联动
 */

export interface PointData {
  id: string
  value: unknown
  time: string
}

export type AlertReason = 'high' | 'low' | 'invalid'

export interface AlertEvaluation {
  status: 'normal' | 'high' | 'low' | 'invalid'
  isAlert: boolean
  reason?: AlertReason
  threshold?: number
}

export type ActiveAlert = ViewerAlert

// 每个画布独立维护告警与遥测写入状态，预览和嵌入实例互不干扰。
const alertsByInstance = new WeakMap<Meta2d, Ref<ActiveAlert[]>>()
const applyingTelemetry = new WeakSet<Meta2d>()

export function getActiveAlerts(instance: Meta2d) {
  let alerts = alertsByInstance.get(instance)
  if (!alerts) {
    alerts = ref<ActiveAlert[]>([])
    alertsByInstance.set(instance, alerts)
  }
  return alerts
}

export function isApplyingTelemetry(instance: Meta2d) {
  return applyingTelemetry.has(instance)
}

export function runAsTelemetry<T>(instance: Meta2d, fn: () => T): T {
  if (applyingTelemetry.has(instance)) return fn()
  applyingTelemetry.add(instance)
  try {
    return fn()
  } finally {
    applyingTelemetry.delete(instance)
  }
}

/**
 * 严格解析遥测数值：拒绝 null、空字符串、布尔值、NaN、Infinity 及 "offline" 等非数值字符串
 */
export function parseTelemetryNumber(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (!trimmed) {
      return null
    }
    const parsed = Number(trimmed)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

/**
 * 纯函数：区分正常、越上限、越下限与数据无效四种状态
 */
export function evaluatePointAlert(rawValue: unknown, config?: PointAlertConfig): AlertEvaluation {
  const numeric = parseTelemetryNumber(rawValue)
  if (numeric === null) {
    return { status: 'invalid', isAlert: true, reason: 'invalid' }
  }

  if (!config?.enabled) {
    return { status: 'normal', isAlert: false }
  }

  if (typeof config.max === 'number' && Number.isFinite(config.max) && numeric > config.max) {
    return { status: 'high', isAlert: true, reason: 'high', threshold: config.max }
  }

  if (typeof config.min === 'number' && Number.isFinite(config.min) && numeric < config.min) {
    return { status: 'low', isAlert: true, reason: 'low', threshold: config.min }
  }

  return { status: 'normal', isAlert: false }
}

function updateActiveAlertList(list: Ref<ActiveAlert[]>, entry: ActiveAlert | null, penId: string) {
  const idx = list.value.findIndex(item => (item.penId ?? item.id) === penId)
  if (!entry) {
    if (idx !== -1) {
      list.value.splice(idx, 1)
    }
    return
  }

  if (idx === -1) {
    list.value.unshift(entry)
  } else {
    list.value[idx] = entry
  }
}

interface RuntimeEntry extends LinkState {
  quality: DataQuality
  receivedAt: number
  key: string
}

interface Runtime {
  entries: Map<string, RuntimeEntry>
  phase: number
  timer?: ReturnType<typeof setInterval>
}

const runtimes = new WeakMap<Meta2d, Runtime>()

function runtime(instance: Meta2d) {
  let rt = runtimes.get(instance)
  if (!rt) {
    rt = { entries: new Map(), phase: 0 }
    runtimes.set(instance, rt)
  }
  return rt
}

export function qualityOf(instance: Meta2d, id: string): DataQuality {
  return runtimes.get(instance)?.entries.get(id)?.quality ?? 'pending'
}

function keyOf(pen: ExtendedPen) {
  return pen.statusKey || pen.sourceKey || pen.dataId || ''
}

function entryFor(instance: Meta2d, pen: ExtendedPen) {
  const rt = runtime(instance)
  const key = keyOf(pen)
  const id = pen.id || pen.dataId || key
  let entry = rt.entries.get(id)
  if (!entry || entry.key !== key) {
    entry = { quality: 'pending', receivedAt: 0, key }
    rt.entries.set(id, entry)
  }
  return entry
}

function child(instance: Meta2d, pen: ExtendedPen, index: number) {
  const id = pen.children?.[index]
  return id ? instance.store?.pens?.[id] ?? instance.findOne(id) : undefined
}

function partsOf(instance: Meta2d, point: ExtendedPen) {
  const resolved = resolvePointParts(instance.store?.pens as Record<string, ExtendedPen> | undefined, point)
  if (resolved.grouped) return resolved
  return {
    ...resolved,
    label: resolved.label ?? child(instance, point, 1),
    value: resolved.value ?? child(instance, point, 3),
    time: resolved.time ?? child(instance, point, 4),
    dot: resolved.dot ?? child(instance, point, 6),
  }
}

function lamp(instance: Meta2d, point: ExtendedPen, color: string) {
  const led = partsOf(instance, point).dot
  if (led) paint(instance, led, { color, background: color })
}

export function resetBinding(instance: Meta2d, pen: ExtendedPen) {
  if (!pen.id) return
  if (isPointGroup(pen.name)) {
    for (const childId of pen.children ?? []) {
      runtimes.get(instance)?.entries.delete(childId)
      updateActiveAlertList(getActiveAlerts(instance), null, childId)
      const item = instance.store.pens[childId]
      if (item) paint(instance, item, {})
    }
    return
  }
  runtimes.get(instance)?.entries.delete(pen.id)
  updateActiveAlertList(getActiveAlerts(instance), null, pen.id)
  if (pen.type === 1) {
    // 撤销时内核会替换图元对象，动画集合可能仍持有旧引用。
    const active = [...instance.store.animates].find(item => item.id === pen.id)
    if (active) instance.stopAnimate([active])
  }
  if (!instance.store.pens[pen.id]) return
  paint(instance, pen, {})
  if (pen.tags?.includes('hasPointId')) {
    const p = partsOf(instance, pen)
    if (p.grouped) {
      if (p.dot) paint(instance, p.dot, {})
    } else {
      for (const id of pen.children ?? []) {
        const item = instance.store.pens[id]
        if (item) paint(instance, item, {})
      }
    }
  }
}

export function clearThresholdAlert(instance: Meta2d, point: ExtendedPen, reset = false) {
  if (reset) return resetBinding(instance, point)
  const id = point.id || point.dataId
  if (!id) return
  const alerts = getActiveAlerts(instance)
  const current = alerts.value.find(a => (a.penId ?? a.id) === id)
  if (!current || current.reason === 'invalid') return
  updateActiveAlertList(alerts, null, id)
  const value = partsOf(instance, point).value
  if (value) paint(instance, value, { text: value.text })
  const quality = qualityOf(instance, id)
  lamp(instance, point, quality === 'good' ? point.alertConfig?.normalColor || '#00B42A' : quality === 'bad' ? '#FF7D00' : '#94a3b8')
}

export function disposeRuntime(instance: Meta2d) {
  clearInterval(runtimes.get(instance)?.timer)
  runtimes.delete(instance)
  clearDesign(instance)
  getActiveAlerts(instance).value = []
}

// 编辑器在启动通信时才显示等待状态。后接入的通道不能覆盖已有读数。
export function showPending(instance: Meta2d) {
  let changed = false
  for (const pen of (instance.store.data.pens || []) as ExtendedPen[]) {
    if (!pen.id || qualityOf(instance, pen.id) !== 'pending') continue
    if (pen.tags?.includes('hasPointId') && (pen.staleTimeout ?? (instance.store.data as ExtendedMeta2dData).defaultStaleTimeout)) {
      const p = partsOf(instance, pen)
      lamp(instance, pen, '#94a3b8')
      if (p.time) paint(instance, p.time, { text: '—' })
      changed = true
    }
    if (pen.type === 1 && pen.sourceKey && instance.store.animates?.has(pen)) instance.stopAnimate([pen])
    if (pen.machineKind && (pen.statusKey || pen.stateRules?.length)) {
      applyLink(instance, pen, entryFor(instance, pen), null, 0)
      changed = true
    }
  }
  if (changed) instance.render()
}

// 每画布一个时钟；只在质量变化时通知宿主，动画帧不触发读数事件。
export function startRuntime(instance: Meta2d, notify?: () => void) {
  const rt = runtime(instance)
  clearInterval(rt.timer)
  if (instance.store.data.locked) showPending(instance)
  rt.timer = setInterval(() => {
    let changed = false
    let repaint = false
    let removed = false
    const now = Date.now()
    const fallback = (instance.store.data as ExtendedMeta2dData).defaultStaleTimeout ?? 0
    rt.phase = (rt.phase + 1) % 4
    for (const [id, entry] of rt.entries) {
      const pen = instance.store.pens[id] as ExtendedPen | undefined
      if (!pen || entry.key !== keyOf(pen)) {
        if (pen) {
          resetBinding(instance, pen)
          repaint = true
        } else {
          rt.entries.delete(id)
          updateActiveAlertList(getActiveAlerts(instance), null, id)
          removed = true
        }
        continue
      }
      const timeout = pen.staleTimeout ?? fallback
      if (timeout > 0 && entry.quality !== 'pending' && entry.quality !== 'stale' && now - entry.receivedAt >= timeout * 1000) {
        entry.quality = 'stale'
        if (pen.tags?.includes('hasPointId')) {
          const alert = getActiveAlerts(instance).value.find(a => a.penId === id)
          if (alert) alert.quality = 'stale'
          lamp(instance, pen, '#94a3b8')
          const p = partsOf(instance, pen)
          if (p.time) {
            paint(instance, p.time, { text: '— STALE —' })
          } else if (p.grouped && p.value && !alert) {
            paint(instance, p.value, { text: p.value.text, textColor: '#94a3b8', activeTextColor: '#94a3b8', hoverTextColor: '#94a3b8' })
          }
        } else {
          if (pen.machineKind) {
            entry.status = 'unknown'
            paintMachine(instance, pen, entry, rt.phase)
          } else {
            applyLink(instance, pen, entry, null, rt.phase)
          }
        }
        changed = repaint = true
      } else if (entry.rotating) {
        paintMachine(instance, pen, entry, rt.phase)
        repaint = true
      }
    }
    if (removed) pruneDesign(instance)
    if (repaint) instance.render()
    if (changed) notify?.()
  }, 250)
}

function writePoint(instance: Meta2d, reading: PointData, point?: ExtendedPen) {
  const { time, value } = reading
  const id = point?.dataId || reading.id
  const penId = point?.id ?? id
  const p = point ? partsOf(instance, point) : undefined
  const values = p ? (p.value ? [p.value] : []) : instance.find(id + '__value')
  const times = p ? (p.time ? [p.time] : []) : instance.find(id + '__time')
  if (!values.length && !times.length) return false

  const numeric = parseTelemetryNumber(value)
  const config = point?.alertConfig
  const unit = point?.unit ?? SIGNAL_UNIT_MAP[extractSignalKeyFromDataId(id, pointIdentity(point?.tags).pointId)] ?? ''
  const precision = Math.max(0, Math.min(6, point?.precision ?? 1))
  const evaluation = evaluatePointAlert(value, config)
  const color = config?.alertColor || '#F53F3F'
  const quality = numeric === null ? 'bad' : 'good'
  if (point) Object.assign(entryFor(instance, point), { quality, receivedAt: Date.now() })
  for (const pen of times) paint(instance, pen, { text: time })
  if (numeric !== null) {
    const text = [numeric.toFixed(precision), unit].filter(Boolean).join(' ')
    for (const pen of values) {
      paint(instance, pen, evaluation.isAlert ? { text, textColor: color, activeTextColor: color, hoverTextColor: color } : { text })
    }
  }
  if (!point || (!p?.grouped && point.children?.length !== 7)) return true
  const list = getActiveAlerts(instance)
  const previous = list.value.find(a => (a.penId ?? a.id) === penId)
  const keepAlarm = numeric === null && previous && previous.reason !== 'invalid'
  if (numeric === null && p?.grouped && p.value && !keepAlarm) {
    // 聚合行无独立时间戳，恢复非法值时的文本颜色并保留最后有效值
    paint(instance, p.value, { text: p.value.text })
  }
  lamp(instance, point, keepAlarm ? color : numeric === null ? '#FF7D00' : evaluation.isAlert ? color : config?.normalColor || '#00B42A')
  if (keepAlarm) {
    previous.quality = 'bad'
  } else if (evaluation.reason) {
    updateActiveAlertList(list, {
      id,
      penId,
      quality,
      unit,
      precision,
      time,
      ...pointIdentity(point.tags),
      sourceKey: point.sourceKey,
      dataId: id,
      label: p?.label?.text || id,
      value: numeric,
      rawValue: numeric === null ? String(value ?? '') : undefined,
      reason: evaluation.reason,
      threshold: evaluation.threshold,
    }, penId)
  } else if (previous) {
    updateActiveAlertList(list, null, penId)
  }
  return true
}

function writePoints(instance: Meta2d, reading: PointData, points: ExtendedPen[]) {
  let handled = false
  let reserved = false
  for (const point of points) {
    if (point.dataId === reading.id || point.sourceKey === reading.id) reserved = true
    if (!point.dataId || (point.sourceKey || point.dataId) !== reading.id) continue
    if (writePoint(instance, reading, point)) handled = true
  }
  return handled || (!reserved && writePoint(instance, reading))
}

export function setPointData(reading: PointData, instance: Meta2d) {
  if (!instance) return false
  return runAsTelemetry(instance, () => {
    const handled = writePoints(instance, reading, instance.find('hasPointId'))
    if (handled) instance.render()
    return handled
  })
}

// 每批只查一次设备和测点，保留同一来源连续报文的先后顺序。
export function applyBatch(readings: PointData[], instance: Meta2d) {
  if (!readings.length) return new Set<string>()
  const points = instance.find('hasPointId') as ExtendedPen[]
  const links = ((instance.store?.data?.pens || []) as ExtendedPen[]).filter(p => p.machineKind || p.stateRules?.length || (p.type === 1 && p.sourceKey))
  const handled = new Set<string>()
  const rt = runtime(instance)
  runAsTelemetry(instance, () => {
    for (const reading of readings) {
      const { id } = reading
      if (writePoints(instance, reading, points)) handled.add(id)
      for (const pen of links) {
        if (pen.sourceKey !== id && pen.statusKey !== id) continue
        handled.add(id)
        const value = parseTelemetryNumber(reading.value)
        const state = entryFor(instance, pen)
        if (pen.machineKind && pen.sourceKey === id && value !== null) {
          state.level = value
          if (!pen.statusKey && !pen.stateRules?.length) state.status = undefined
        }
        if (keyOf(pen) === id) {
          state.receivedAt = Date.now()
          state.quality = value === null ? 'bad' : 'good'
          applyLink(instance, pen, state, value, rt.phase)
        } else if (value !== null) {
          paintMachine(instance, pen, state, rt.phase)
        }
      }
    }
    if (handled.size) instance.render()
  })
  return handled
}
