import type { Meta2d } from '@meta2d/core'
import dayjs from 'dayjs'

import type { ExtendedMeta2dData } from '~/types'

import { applyReading, runAsTelemetry } from './telemetry'

function readPath(data: unknown, path: string) {
  let current = data
  for (const key of path.split('.')) {
    if (!current || typeof current !== 'object' || !Object.hasOwn(current, key)) return undefined
    current = (current as Record<string, unknown>)[key]
  }
  return current
}

/**
 * 统一遥测消息分发器：
 * - 命中自定义测点（`${id}__value` / `${id}__time`）时自动调用 `setPointData` 更新数值、时间与越限告警
 * - 透传原始 value 给 setPointData 进行严格数值校验（防止 "offline" 等异常值被误判为正常）
 * - 其余标准 Meta2d 消息（`{ id, text, ... }` 或 `{ dataId, value }`）返回供核心库默认逻辑处理
 */
export function dispatchTelemetryPayload(
  message: string | Record<string, unknown> | Record<string, unknown>[],
  instance: Meta2d,
  onReading?: () => void,
) {
  let parsed: unknown
  try {
    parsed = typeof message === 'string' ? JSON.parse(message) : message
  } catch {
    return true
  }

  if (!parsed) {
    return false
  }

  const mapping = (instance.store?.data as ExtendedMeta2dData | undefined)?.payloadMapping
  const list = mapping?.listPath ? readPath(parsed, mapping.listPath) : parsed
  if (list == null) return false
  const items: unknown[] = Array.isArray(list) ? list : [list]
  const passthrough: unknown[] = []
  const now = dayjs().format('YY-MM-DD HH:mm:ss')

  let updated = false
  runAsTelemetry(instance, () => {
    for (const item of items) {
      const id = readPath(item, mapping?.idPath || 'id')
      const value = readPath(item, mapping?.valuePath || 'value')
      const time = readPath(item, mapping?.timePath || 'time')
      if ((typeof id === 'string' || typeof id === 'number') && String(id) && value !== undefined) {
        const handled = applyReading({ id: String(id), value, time: String(time ?? '').trim() || now }, instance)
        if (handled) {
          updated = true
          continue
        }
      }
      if (!mapping) passthrough.push(item)
    }
  })

  if (updated) onReading?.()
  if (!passthrough.length) {
    return false
  }

  return passthrough.length === 1 ? passthrough[0] : passthrough
}

/**
 * 为 Meta2d 实例绑定统一通信回调
 */
export function bindSocketHandler(instance: Meta2d, onReading?: () => void) {
  if (!instance) {
    return
  }

  instance.socketFn = (message: string) => {
    const result = dispatchTelemetryPayload(message, instance, onReading)
    return result as string | boolean
  }
}
