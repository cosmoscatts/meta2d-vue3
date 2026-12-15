<script setup lang="ts">
defineOptions({ name: 'ToolbarPreview' })

const { t } = useI18n()
const { visible, preview } = usePreview()
</script>

<template>
  <a-tooltip :content="t('toolbar.preview')">
    <button type="button" class="toolbar-btn hover:text-accent!" @click="preview">
      <div i-lucide:eye w-15px h-15px />
    </button>
  </a-tooltip>
  <PreviewModal v-model:visible="visible" />
</template>
