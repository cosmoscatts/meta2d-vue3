<script setup lang="ts">
import type { Meta2d, Meta2dData } from '@meta2d/core'
import { deepClone, KeydownType } from '@meta2d/core'
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'

import { restoreMachineImages } from '~/graphics/machineSvg'
import { getExtraMeta2d } from '~/utils/meta2d/instance'
import { registerMeta2dPlugins } from '~/utils/meta2d/register'
import { fitDiagram } from '~/utils/meta2d/viewport'

import { bindSocketHandler, dispatchTelemetryPayload } from './dispatch'
import { sampleTick } from './sample'
import type { ActiveAlert } from './telemetry'
import { getActiveAlerts } from './telemetry'

defineOptions({ name: 'ScadaViewer' })

const { diagram, simulate = false } = defineProps<{ diagram: Meta2dData; simulate?: boolean }>()
const emit = defineEmits<{
  alerts: [alerts: ActiveAlert[]]
  readings: [rows: { label: string; value: string; color?: string }[]]
}>()
const host = useTemplateRef('host')
let instance: Meta2d | undefined
let observer: ResizeObserver | undefined
let timer: ReturnType<typeof setInterval> | undefined
let tick = 0

function push(payload: Parameters<typeof dispatchTelemetryPayload>[0]) {
  if (instance) dispatchTelemetryPayload(payload, instance, emitReadings)
}

function resize() {
  const el = host.value
  if (!instance || !el?.clientWidth || !el.clientHeight) return
  instance.resize(el.clientWidth, el.clientHeight)
  fitDiagram(instance, 2, 22)
}

function emitReadings() {
  const target = instance
  if (!target) return
  const rows = target.find('hasPointId').map((point) => {
    const children = point.children || []
    const value = target.store.pens[children[3]]
    return { label: target.store.pens[children[1]]?.text || '', value: value?.text || '', color: value?.textColor }
  })
  emit('readings', rows)
}

function refreshTimer() {
  clearInterval(timer)
  const target = instance
  if (target && simulate) {
    const run = () => {
      sampleTick(target, tick++)
      emitReadings()
    }
    run()
    timer = setInterval(run, 850)
  }
}

function open() {
  if (!instance) return
  stopAlerts?.()
  const alerts = getActiveAlerts(instance)
  alerts.value = []
  stopAlerts = watch(alerts, list => emit('alerts', [...list]), { deep: true, immediate: true })
  const data = deepClone(diagram) as Meta2dData
  Object.assign(data, { locked: 1, grid: false, rule: false })
  restoreMachineImages(data.pens)
  instance.open(data)
  bindSocketHandler(instance, emitReadings)
  resize()
  tick = 0
  if (!simulate) emitReadings()
  refreshTimer()
}

let stopAlerts: (() => void) | undefined
watch(() => diagram, open)
watch(() => simulate, refreshTimer)

onMounted(() => {
  if (!host.value) return
  instance = getExtraMeta2d(host.value, { keydown: KeydownType.None, disableInput: true, disableClipboard: true, grid: false, rule: false })
  registerMeta2dPlugins()
  open()
  observer = new ResizeObserver(resize)
  observer.observe(host.value)
})

onBeforeUnmount(() => {
  stopAlerts?.()
  clearInterval(timer)
  observer?.disconnect()
  if (!instance) return
  clearTimeout(instance.canvas.timer)
  instance.destroy(true)
  instance = undefined
})

defineExpose({ push, fit: resize })
</script>

<template>
  <div ref="host" :style="{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }" />
</template>
