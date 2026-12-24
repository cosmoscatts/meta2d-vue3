import type { Meta2d } from '@meta2d/core'
import dayjs from 'dayjs'

import type { ExtendedMeta2dData } from '~/types'

import { paintNative } from './design'
import { applyBatch, runAsTelemetry } from './telemetry'

function readPath(data: unknown, path: string) {
  let current = data
  for (const key of path.split('.')) {
    if (!current || typeof current !== 'object' || !Object.hasOwn(current, key)) return undefined
    current = (current as Record<string, unknown>)[key]
  }
  return current
}

// 命中的测点、设备和规则按批更新；未映射的原生消息保留内核兼容路径。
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
  const now = dayjs().format('YY-MM-DD HH:mm:ss')

  const ids = new Map<unknown, string>()
  const rows = items.flatMap((item) => {
    const id = readPath(item, mapping?.idPath || 'id')
    const value = readPath(item, mapping?.valuePath || 'value')
    const time = readPath(item, mapping?.timePath || 'time')
    if ((typeof id !== 'string' && typeof id !== 'number') || !String(id) || value === undefined) return []
    ids.set(item, String(id))
    return [{ id: String(id), value, time: String(time ?? '').trim() || now }]
  })
  const handled = applyBatch(rows, instance)
  if (handled.size) onReading?.()
  const passthrough = mapping ? [] : items.filter(item => !handled.has(ids.get(item) ?? ''))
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
    if (!result || result === true || instance.store?.data?.locked) return result as string | boolean

    // 编辑器支持原生 id / tag 显示更新，也应与设计快照隔离。
    const items = Array.isArray(result) ? result : [result]
    const rest = runAsTelemetry(instance, () => items.filter(item => !paintNative(instance, item)))
    if (rest.length !== items.length) instance.render()
    if (!rest.length) return false
    return (rest.length === 1 ? rest[0] : rest) as string | boolean
  }
}
