<script setup lang="ts">
defineOptions({ name: 'ToolbarScaleDefault' })

const { t } = useI18n()
function scaleDefault() {
  meta2d?.scale(1)
  meta2d?.centerView()
}
</script>

<template>
  <a-tooltip :content="t('toolbar.scaleDefault')">
    <button type="button" class="toolbar-btn" @click="scaleDefault">
      <div i-lucide:rotate-ccw w-15px h-15px />
    </button>
  </a-tooltip>
</template>
