<script setup lang="ts">
defineOptions({ name: 'ToolbarLine' })

const { t } = useI18n()
const { selected, onClick, onDrag } = useShapeInsertTool('line')
</script>

<template>
  <a-tooltip :content="t('toolbar.line')">
    <button
      type="button"
      class="toolbar-btn"
      :class="{ 'toolbar-btn-active': selected }"
      :draggable="true"
      @dragstart="onDrag"
      @click="onClick"
    >
      <div i-lucide:slash w-15px h-15px />
    </button>
  </a-tooltip>
</template>
