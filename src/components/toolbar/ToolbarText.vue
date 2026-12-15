<script setup lang="ts">
defineOptions({ name: 'ToolbarText' })

const { t } = useI18n()
const { selected, onClick, onDrag } = useShapeInsertTool('text')
</script>

<template>
  <a-tooltip :content="t('toolbar.text')">
    <button
      type="button"
      class="toolbar-btn"
      :class="{ 'toolbar-btn-active': selected }"
      :draggable="true"
      @dragstart="onDrag"
      @click="onClick"
    >
      <div i-lucide:type w-15px h-15px />
    </button>
  </a-tooltip>
</template>
