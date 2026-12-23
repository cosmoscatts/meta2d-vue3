<script setup lang="ts">
defineOptions({ name: 'ToolbarPreview' })

const { t } = useI18n()
const { visible, preview } = usePreview()
</script>

<template>
  <a-button class="preview-button" type="primary" @click="preview">
    <template #icon><div i-lucide:play /></template>
    {{ t('toolbar.preview') }}
  </a-button>
  <PreviewModal v-model:visible="visible" />
</template>

<style scoped>
.preview-button {
  height: 32px;
  margin-right: 4px;
  font-size: 13px;
  font-weight: 600;
  border-radius: 7px;
  padding-inline: 13px;
}
</style>
