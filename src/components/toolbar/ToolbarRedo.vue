<script setup lang="ts">
defineOptions({ name: 'ToolbarRedo' })

const { t } = useI18n()
function redo() {
  meta2d?.redo()
}
</script>

<template>
  <a-tooltip :content="`${t('toolbar.redo')} (${modKeyLabel}+⇧+Z)`">
    <button type="button" class="toolbar-btn" @click="redo">
      <div i-lucide:redo-2 w-15px h-15px />
    </button>
  </a-tooltip>
</template>
