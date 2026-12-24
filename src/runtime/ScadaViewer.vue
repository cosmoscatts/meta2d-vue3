<script setup lang="ts">
import type { Meta2d, Pen } from '@meta2d/core'
import { deepClone, KeydownType } from '@meta2d/core'
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'

import { restoreMachineImages } from '~/graphics/machineSvg'
import type { ExtendedMeta2dData, ExtendedPen } from '~/types'
import { getExtraMeta2d } from '~/utils/meta2d/instance'
import { registerMeta2dPlugins } from '~/utils/meta2d/register'
import { fitDiagram } from '~/utils/meta2d/viewport'

import { restorePointColor } from './design'
import { bindSocketHandler, dispatchTelemetryPayload } from './dispatch'
import { identify, resolvePointParts } from './identity'
import { sampleTick } from './sample'
import { checkVersion, DiagramVersionError } from './schema'
import type { ActiveAlert } from './telemetry'
import { disposeRuntime, getActiveAlerts, qualityOf, startRuntime } from './telemetry'
import type { ViewerPenEvent, ViewerReading } from './types/viewer'

defineOptions({ name: 'ScadaViewer' })

const { diagram, simulate = false } = defineProps<{ diagram: ExtendedMeta2dData; simulate?: boolean }>()
const emit = defineEmits<{
  'alerts': [alerts: ActiveAlert[]]
  'readings': [rows: ViewerReading[]]
  'pen-click': [event: ViewerPenEvent]
  'point-click': [event: ViewerPenEvent]
  'equipment-click': [event: ViewerPenEvent]
  'pen-hover': [event: ViewerPenEvent | null]
  'diagram-error': [reason: 'future' | 'invalid']
}>()
const host = useTemplateRef('host')
let instance: Meta2d | undefined
let observer: ResizeObserver | undefined
let timer: ReturnType<typeof setInterval> | undefined
let tick = 0
let hovered: string | undefined
let ready = false

function click({ pen }: { pen?: Pen } = {}) {
  if (!ready) return
  const event = instance && identify(instance, pen)
  if (!event) return
  emit('pen-click', event)
  if (event.kind === 'point') emit('point-click', event)
  if (event.kind === 'equipment') emit('equipment-click', event)
}

function hover(pen?: Pen) {
  const event = ready && instance ? identify(instance, pen) : undefined
  if (instance) {
    const cursor = event && event.kind !== 'pen' ? 'pointer' : 'default'
    instance.store.options.hoverCursor = cursor
    instance.canvas.externalElements.style.cursor = cursor
  }
  if (hovered === event?.penId) return
  hovered = event?.penId
  emit('pen-hover', event ?? null)
}

function leave() {
  // 内核切换两个子图元时先 leave 再 enter，合并为一次业务目标变化。
  queueMicrotask(() => hover(instance?.store.hover))
}

function push(payload: Parameters<typeof dispatchTelemetryPayload>[0]) {
  if (ready && instance) dispatchTelemetryPayload(payload, instance, emitReadings)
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
  const pens = target.store.pens as Record<string, ExtendedPen>
  const rows = target.find('hasPointId').map((point: ExtendedPen) => {
    const parts = resolvePointParts(pens, point)
    const event = identify(target, point)
    const penId = point.id || point.dataId || ''
    return {
      ...event,
      penId,
      label: parts.label?.text || '',
      value: parts.value?.text || '',
      color: parts.value?.textColor,
      unit: point.unit,
      quality: qualityOf(target, penId),
    }
  })
  emit('readings', rows)
}

function refreshTimer() {
  clearInterval(timer)
  const target = instance
  if (ready && target && simulate) {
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
  ready = false
  clearInterval(timer)
  stopAlerts?.()
  if (hovered) hover()
  disposeRuntime(instance)
  try {
    checkVersion(diagram)
  } catch (error) {
    // 保留最后画面，但隔离旧连接、在途报文和宿主业务事件。
    instance.socketFn = () => false
    instance.closeSocket()
    instance.closeNetwork()
    instance.stopDataMock()
    instance.pauseAnimate()
    emit('alerts', [])
    emit('readings', [])
    emit('diagram-error', error instanceof DiagramVersionError && error.message === 'future' ? 'future' : 'invalid')
    return
  }
  const alerts = getActiveAlerts(instance)
  stopAlerts = watch(alerts, list => emit('alerts', [...list]), { deep: true, immediate: true })
  const data = deepClone(diagram) as ExtendedMeta2dData
  Object.assign(data, { locked: 1, grid: false, rule: false })
  data.pens.forEach(restorePointColor)
  restoreMachineImages(data.pens)
  instance.open(data)
  ready = true
  startRuntime(instance, emitReadings)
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
  instance = getExtraMeta2d(host.value, { keydown: KeydownType.None, disableInput: true, disableClipboard: true, hoverCursor: 'default', grid: false, rule: false })
  registerMeta2dPlugins()
  instance.on('click', click)
  instance.on('enter', hover)
  instance.on('leave', leave)
  open()
  observer = new ResizeObserver(resize)
  observer.observe(host.value)
})

onBeforeUnmount(() => {
  stopAlerts?.()
  clearInterval(timer)
  observer?.disconnect()
  if (!instance) return
  instance.off('click', click)
  instance.off('enter', hover)
  instance.off('leave', leave)
  hovered = undefined
  disposeRuntime(instance)
  clearTimeout(instance.canvas.timer)
  instance.destroy(true)
  instance = undefined
})

defineExpose({ push, fit: resize })
</script>

<template>
  <div ref="host" :style="{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }" @mouseleave="hover()" />
</template>
