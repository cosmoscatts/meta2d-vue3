<script setup lang="ts">
defineOptions({ name: 'ToolbarFocus' })

const { t } = useI18n()
function focus() {
  meta2d?.fitView()
}
</script>

<template>
  <a-tooltip :content="t('toolbar.fitView')">
    <button type="button" class="toolbar-btn" @click="focus">
      <div i-lucide:maximize-2 w-15px h-15px />
    </button>
  </a-tooltip>
</template>
