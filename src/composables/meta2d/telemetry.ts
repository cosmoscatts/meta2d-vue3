import type { Meta2d, Pen } from '@meta2d/core'

import { getDefaultPenColor } from '~/constants/options'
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

export const activeAlerts = ref<ActiveAlert[]>([])

// 区分运行时遥测刷新与用户主动编辑，避免高频数据推送不断重置自动保存定时器
let telemetryDepth = 0

export function isApplyingTelemetry() {
  return telemetryDepth > 0
}

export function runAsTelemetry<T>(fn: () => T): T {
  telemetryDepth += 1
  try {
    return fn()
  } finally {
    telemetryDepth -= 1
  }
}

export function clearActiveAlerts() {
  activeAlerts.value = []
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

function updateActiveAlertList(entry: ActiveAlert | null, id: string) {
  const idx = activeAlerts.value.findIndex(item => item.id === id)
  if (!entry) {
    if (idx !== -1) {
      activeAlerts.value.splice(idx, 1)
    }
    return
  }

  if (idx === -1) {
    activeAlerts.value.unshift(entry)
  } else {
    activeAlerts.value[idx] = entry
  }
}

function findPointParent(instance: Meta2d, id: string): ExtendedPen | undefined {
  const candidates = instance.find('hasPointId') || []
  return candidates.find(pen => (pen as ExtendedPen).dataId === id) as ExtendedPen | undefined
}

export function setPointData({ id, value, time }: PointData, instance: Meta2d = meta2d) {
  if (!instance) {
    return false
  }

  const [valueTag, timeTag] = [`${id}__value`, `${id}__time`]

  const index = valueTag.indexOf('__value')
  const signalType = valueTag.slice(index - 1, index)
  const unit = unitMap[signalType] || ''

  const valuePens = instance.find(valueTag)
  const timePens = instance.find(timeTag)

  if (!valuePens.length && !timePens.length) {
    return false
  }

  const numericValue = parseTelemetryNumber(value)
  const parentPen = findPointParent(instance, id)
  const alertConfig = parentPen?.alertConfig
  const evaluation = evaluatePointAlert(value, alertConfig)

  const alertColor = alertConfig?.alertColor || '#F53F3F'
  const normalColor = alertConfig?.normalColor || '#00B42A'
  const invalidColor = '#FF7D00'

  runAsTelemetry(() => {
    // 收到无效/非数值遥测（如 "offline" / NaN）时：
    // 1. 绝不写入 "NaN" 覆盖上一条有效读数
    // 2. 绝不误解除已有高/低限告警；若此前无告警则记录一条数据异常告警并亮起橙色状态灯
    if (numericValue === null) {
      timePens.forEach((pen) => {
        instance.setValue({ id: pen.id, text: time }, { render: false })
      })

      const existingAlert = activeAlerts.value.find(item => item.id === id)
      if (parentPen?.children?.length === 7) {
        const dotId = parentPen.children[6]
        if (!existingAlert || existingAlert.reason === 'invalid') {
          instance.setValue({ id: dotId, background: invalidColor, color: invalidColor }, { render: false })
          const namePen = instance.findOne(parentPen.children[1])
          updateActiveAlertList({
            id,
            label: namePen?.text || id,
            value: null,
            rawValue: String(value ?? ''),
            unit,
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
      const valueText = numericValue.toFixed(1)
      const newText = unit ? `${valueText} ${unit}` : valueText
      const patch: Partial<Pen> = { id: pen.id, text: newText }

      if (alertConfig?.enabled) {
        if (evaluation.isAlert) {
          if (!extPen.__normalTextColor) {
            extPen.__normalTextColor = pen.textColor || getDefaultPenColor()
          }
          patch.textColor = alertColor
        } else {
          const restoreColor = extPen.__normalTextColor || getDefaultPenColor()
          patch.textColor = restoreColor
        }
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
          updateActiveAlertList({
            id,
            label,
            value: numericValue,
            unit,
            reason: evaluation.reason,
            threshold: evaluation.threshold,
            time,
          }, id)
        } else {
          updateActiveAlertList(null, id)
        }
      } else {
        // 未启用阈值告警但此前曾收到无效值，恢复为正常状态灯并清除 invalid 异常
        const existing = activeAlerts.value.find(item => item.id === id)
        if (existing?.reason === 'invalid') {
          instance.setValue({ id: dotId, background: normalColor, color: normalColor }, { render: false })
          updateActiveAlertList(null, id)
        }
      }
    }

    instance.render()
  })

  return true
}
