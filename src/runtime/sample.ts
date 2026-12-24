import type { Meta2d } from '@meta2d/core'
import dayjs from 'dayjs'

import type { ExtendedPen } from '~/types'

import { applyBatch } from './telemetry'

export function sampleRows(points: ExtendedPen[], pens: ExtendedPen[], tick: number) {
  const values = new Map<string, number>()
  points.forEach((point, index) => {
    const id = point.sourceKey || point.dataId
    if (!id || values.has(id)) return
    const [low, high] = point.sampleRange ?? [25, 100]
    const wave = (Math.sin(tick * 0.24 + index * 1.6) + 1) / 2
    values.set(id, low === 0 && high === 1 ? Number(wave > 0.15) : low + wave * (high - low))
  })
  for (const pen of pens) {
    if (pen.statusKey && !values.has(pen.statusKey)) values.set(pen.statusKey, 1)
  }
  return Array.from(values, ([id, value]) => ({ id, value }))
}

export function sampleTick(instance: Meta2d, tick: number) {
  const time = dayjs().format('YY-MM-DD HH:mm:ss')
  const rows = sampleRows(instance.find('hasPointId'), instance.store.data.pens, tick)
  return applyBatch(rows.map(row => ({ ...row, time })), instance).size
}
