<script setup lang="ts">
defineOptions({ name: 'ToolbarPencil' })

const { t } = useI18n()
const selected = ref(false)

function onClick() {
  if (!meta2d) {
    return
  }
  selected.value = !selected.value

  if (selected.value) {
    meta2d.drawingPencil()
  } else {
    meta2d.stopPencil()
  }
}
</script>

<template>
  <a-tooltip :content="t('toolbar.pencil')">
    <button
      type="button"
      class="toolbar-btn"
      :class="{ 'toolbar-btn-active': selected }"
      @click="onClick"
    >
      <div i-lucide:pencil w-15px h-15px />
    </button>
  </a-tooltip>
</template>
