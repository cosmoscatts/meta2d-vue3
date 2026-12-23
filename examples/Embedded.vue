<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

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
function push(event: Event) {
  viewer.value?.push({ id: 'LT101', value: (event.target as HTMLInputElement).valueAsNumber })
}
</script>

<template>
  <div class="example-shell">
    <p v-if="useHttp" class="example-bar">
      HTTP · http://127.0.0.1:9797/mapped · 1 s
    </p>
    <label v-else class="example-control">
      LT101
      <input
        v-model.number="value"
        type="range"
        min="0"
        max="100"
        @input="push($event)"
      >
      {{ value }} %
    </label>
    <div class="example-canvas">
      <ScadaViewer ref="viewer" :diagram />
    </div>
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
  padding: 16px;
}

.example-canvas {
  flex: 1;
  min-height: 0;
}
</style>
