<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'

import type { ViewerPenEvent, ViewerReading } from '../src/runtime/types/viewer'
import { industrialTemplates } from '../src/templates/industrial'
import type { ExtendedMeta2dData } from '../src/types'

import ScadaViewer from '../src/runtime/ScadaViewer.vue'

defineOptions({ name: 'EmbeddedExample' })
const diagram: ExtendedMeta2dData = industrialTemplates[0].build()
const useHttp = new URLSearchParams(location.search).get('example') === 'http'
if (useHttp) {
  diagram.https = [{ http: 'http://127.0.0.1:9797/mapped', method: 'GET', httpTimeInterval: 1000 }]
  diagram.payloadMapping = { listPath: 'data.rows', idPath: 'tag', valuePath: 'reading.v', timePath: '' }
}
const viewer = useTemplateRef('viewer')
const value = ref(65)
const selected = ref<ViewerPenEvent>()
const rows = ref<ViewerReading[]>([])
const selectedRows = computed(() => {
  const target = selected.value
  if (target?.kind === 'point') return rows.value.filter(row => row.penId === target.penId)
  return target?.equipmentId ? rows.value.filter(row => row.equipmentId === target.equipmentId) : []
})
function select(event: ViewerPenEvent) {
  selected.value = event
}
function setPump(status: number) {
  viewer.value?.push([{ id: 'P102.STATUS', value: status }, { id: 'FT102', value: status === 1 ? 78 : 0 }, { id: 'XV103', value: Number(status === 1) }])
}
function push(event: Event) {
  viewer.value?.push({ id: 'LT101', value: (event.target as HTMLInputElement).valueAsNumber })
}
</script>

<template>
  <div class="example-shell">
    <p v-if="useHttp" class="example-bar">
      HTTP · http://127.0.0.1:9797/mapped · 1 s
    </p>
    <div v-else class="example-control">
      <label for="level">LT101</label>
      <input
        id="level"
        v-model.number="value"
        type="range"
        min="0"
        max="100"
        @input="push($event)"
      >
      {{ value }} %
      <button type="button" @click="setPump(1)">P102 ▶</button>
      <button type="button" @click="setPump(2)">P102 ⚠</button>
    </div>
    <div class="example-canvas">
      <ScadaViewer
        ref="viewer"
        :diagram
        @equipment-click="select"
        @point-click="select"
        @readings="rows = $event"
      />
    </div>
    <p v-if="selected" class="example-bar">
      {{ selected.label }} · {{ selected.equipmentId }}
      <span v-for="row in selectedRows" :key="row.penId">
        {{ row.dataId }} · {{ row.value }} · {{ row.quality }}
      </span>
    </p>
  </div>
</template>

<style scoped>
.example-shell {
  display: flex;
  flex-direction: column;
  height: 100dvh;
}

.example-bar {
  padding: 0 16px;
}

.example-control {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
}

.example-control button {
  padding: 6px 10px;
  color: var(--c-accent);
  background: var(--c-accent-soft);
  border-radius: 6px;
  cursor: pointer;
}

.example-canvas {
  flex: 1;
  min-height: 0;
}
</style>
