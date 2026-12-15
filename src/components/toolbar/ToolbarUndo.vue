<script setup lang="ts">
defineOptions({ name: 'ToolbarUndo' })

const { t } = useI18n()
function undo() {
  meta2d?.undo()
}
</script>

<template>
  <a-tooltip :content="`${t('toolbar.undo')} (${modKeyLabel}+Z)`">
    <button type="button" class="toolbar-btn" @click="undo">
      <div i-lucide:undo-2 w-15px h-15px />
    </button>
  </a-tooltip>
</template>
