import type { Meta2d, Pen } from '@meta2d/core'
import type { Ref } from 'vue'
import { ref } from 'vue'

import { MACHINE_NAMES, machineImage } from '~/graphics/machineSvg'
import type { ExtendedPen, PointAlertConfig } from '~/types'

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

export interface ActiveAlert {
  id: string
  label: string
  value: number | null
  precision?: number
  rawValue?: string
  unit: string
  reason: AlertReason
  threshold?: number
  time: string
}

const unitMap: Record<string, string> = {
  A: 'm/s²',
  V: 'm/s',
  D: 'm',
  T: '℃',
}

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

function updateActiveAlertList(list: Ref<ActiveAlert[]>, entry: ActiveAlert | null, id: string) {
  const idx = list.value.findIndex(item => item.id === id)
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

function findPointParent(instance: Meta2d, id: string): ExtendedPen | undefined {
  const candidates = instance.find('hasPointId') || []
  return candidates.find(pen => (pen as ExtendedPen).dataId === id) as ExtendedPen | undefined
}

export function clearThresholdAlert(instance: Meta2d, point: ExtendedPen) {
  if (!point?.dataId || point.children?.length !== 7) return
  const list = getActiveAlerts(instance)
  const item = list.value.find(a => a.id === point.dataId)
  if (item?.reason === 'invalid') return
  updateActiveAlertList(list, null, point.dataId)
  const value = instance.store.pens[point.children[3]] as ExtendedPen
  const textColor = value?.__normalTextColor
  if (textColor) {
    delete value.__normalTextColor
    instance.setValue({ id: value.id, textColor, activeTextColor: textColor, hoverTextColor: textColor }, { render: false })
  }
  const color = point.alertConfig?.normalColor || '#00B42A'
  instance.setValue({ id: point.children[6], color, background: color }, { render: false })
}

export function setPointData({ id, value, time }: PointData, instance: Meta2d) {
  if (!instance) {
    return false
  }

  const alerts = getActiveAlerts(instance)
  const [valueTag, timeTag] = [`${id}__value`, `${id}__time`]

  const signalType = /-[AVDT]$/.test(id) ? id.slice(-1) : ''

  const valuePens = instance.find(valueTag)
  const timePens = instance.find(timeTag)

  if (!valuePens.length && !timePens.length) {
    return false
  }

  const numericValue = parseTelemetryNumber(value)
  const parentPen = findPointParent(instance, id)
  const unit = parentPen?.unit ?? unitMap[signalType] ?? ''
  const precision = Math.max(0, Math.min(6, parentPen?.precision ?? 1))
  const alertConfig = parentPen?.alertConfig
  const evaluation = evaluatePointAlert(value, alertConfig)

  const alertColor = alertConfig?.alertColor || '#F53F3F'
  const normalColor = alertConfig?.normalColor || '#00B42A'
  const invalidColor = '#FF7D00'

  runAsTelemetry(instance, () => {
    // 收到无效/非数值遥测（如 "offline" / NaN）时：
    // 1. 绝不写入 "NaN" 覆盖上一条有效读数
    // 2. 绝不误解除已有高/低限告警；若此前无告警则记录一条数据异常告警并亮起橙色状态灯
    if (numericValue === null) {
      timePens.forEach((pen) => {
        instance.setValue({ id: pen.id, text: time }, { render: false })
      })

      const existingAlert = alerts.value.find(item => item.id === id)
      if (parentPen?.children?.length === 7) {
        const dotId = parentPen.children[6]
        if (!existingAlert || existingAlert.reason === 'invalid') {
          instance.setValue({ id: dotId, background: invalidColor, color: invalidColor }, { render: false })
          const namePen = instance.findOne(parentPen.children[1])
          updateActiveAlertList(alerts, {
            id,
            label: namePen?.text || id,
            value: null,
            rawValue: String(value ?? ''),
            unit,
            precision,
            reason: 'invalid',
            time,
          }, id)
        }
      }

      instance.render()
      return
    }

    valuePens.forEach((pen) => {
      const extPen = pen as ExtendedPen
      const valueText = numericValue.toFixed(precision)
      const newText = unit ? `${valueText} ${unit}` : valueText
      const patch: Partial<Pen> = { id: pen.id, text: newText }

      if (alertConfig?.enabled) {
        if (evaluation.isAlert) {
          if (!extPen.__normalTextColor) {
            extPen.__normalTextColor = pen.textColor || instance.store?.options?.color || '#1e293b'
          }
          patch.textColor = alertColor
        } else {
          const restoreColor = extPen.__normalTextColor || pen.textColor || instance.store?.options?.color || '#1e293b'
          patch.textColor = restoreColor
          delete extPen.__normalTextColor
        }
      }

      if (patch.textColor) {
        patch.activeTextColor = patch.textColor
        patch.hoverTextColor = patch.textColor
      }
      instance.setValue(patch as Pen, { render: false })
    })

    timePens.forEach((pen) => {
      instance.setValue({ id: pen.id, text: time }, { render: false })
    })

    // 联动状态指示圆点（测点组合的第 7 个子图元）
    if (parentPen?.children?.length === 7) {
      const dotId = parentPen.children[6]
      if (alertConfig?.enabled) {
        const dotColor = evaluation.isAlert ? alertColor : normalColor
        instance.setValue({ id: dotId, background: dotColor, color: dotColor }, { render: false })

        const namePen = instance.findOne(parentPen.children[1])
        const label = namePen?.text || id
        if (evaluation.isAlert && evaluation.reason && evaluation.threshold !== undefined) {
          updateActiveAlertList(alerts, {
            id,
            label,
            value: numericValue,
            unit,
            precision,
            reason: evaluation.reason,
            threshold: evaluation.threshold,
            time,
          }, id)
        } else {
          updateActiveAlertList(alerts, null, id)
        }
      } else {
        // 未启用阈值告警但此前曾收到无效值，恢复为正常状态灯并清除 invalid 异常
        const existing = alerts.value.find(item => item.id === id)
        if (existing?.reason === 'invalid') {
          instance.setValue({ id: dotId, background: normalColor, color: normalColor }, { render: false })
          updateActiveAlertList(alerts, null, id)
        }
      }
    }

    instance.render()
  })

  return true
}

const phases = new WeakMap<ExtendedPen, number>()

// 外部编号可同时驱动多个测点及设备，图元内部的标识和标签不随映射改变。
export function applyReading(reading: PointData, instance: Meta2d) {
  const points = instance.find('hasPointId') as ExtendedPen[]
  const ids = new Set<string>()
  for (const point of points) {
    if (point.dataId && (point.sourceKey || point.dataId) === reading.id) ids.add(point.dataId)
  }
  if (!ids.size && !points.some(p => p.dataId === reading.id)) ids.add(reading.id)
  let handled = false
  for (const id of ids) {
    if (setPointData({ ...reading, id }, instance)) handled = true
  }
  const value = parseTelemetryNumber(reading.value)
  for (const pen of (instance.store?.data?.pens || []) as ExtendedPen[]) {
    if (!pen.machineKind || !Object.hasOwn(MACHINE_NAMES, pen.machineKind) || !pen.sourceKey || pen.sourceKey !== reading.id) continue
    handled = true
    if (value === null) continue
    const phase = ((phases.get(pen) || 0) + 1) % 4
    phases.set(pen, phase)
    const image = machineImage(pen.machineKind, value, phase)
    if (image !== pen.image) instance.setValue({ id: pen.id, image }, { history: false, doEvent: false })
  }
  return handled
}
