import type { Meta2d } from '@meta2d/core'
import dayjs from 'dayjs'

import type { ExtendedPen } from '~/types'

import { applyReading, runAsTelemetry } from './telemetry'

export function sampleTick(instance: Meta2d, tick: number) {
  const time = dayjs().format('YY-MM-DD HH:mm:ss')
  const points = instance.find('hasPointId') as ExtendedPen[]
  const seen = new Set<string>()
  runAsTelemetry(instance, () => {
    points.forEach((point, index) => {
      const id = point.sourceKey || point.dataId
      if (!id || seen.has(id)) return
      seen.add(id)
      const [low, high] = point.sampleRange ?? [25, 100]
      const wave = (Math.sin(tick * 0.24 + index * 1.6) + 1) / 2
      const value = low === 0 && high === 1 ? Number(wave > 0.15) : low + wave * (high - low)
      applyReading({ id, value, time }, instance)
    })
  })
  return seen.size
}
