<script setup lang="ts">
defineOptions({ name: 'ToolbarDrawLine' })

const { t } = useI18n()
const isDrawLine = ref(false)

function drawLine() {
  if (!meta2d) {
    return
  }
  if (isDrawLine.value) {
    isDrawLine.value = false
    meta2d.finishDrawLine()
    meta2d.drawLine()
    meta2d.store.options.disableAnchor = true
  } else {
    isDrawLine.value = true
    meta2d.drawLine(meta2d.store.options.drawingLineName)
    meta2d.store.options.disableAnchor = false
  }
}
</script>

<template>
  <a-tooltip :content="t('toolbar.drawLine')">
    <button
      type="button"
      class="toolbar-btn"
      :class="{ 'toolbar-btn-active': isDrawLine }"
      @click="drawLine"
    >
      <div i-lucide:spline w-15px h-15px />
    </button>
  </a-tooltip>
</template>
