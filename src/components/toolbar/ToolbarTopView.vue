<script setup lang="ts">
defineOptions({ name: 'ToolbarTopView' })

const { t } = useI18n()
function topView() {
  meta2d?.topView()
}
</script>

<template>
  <a-tooltip :content="t('toolbar.topView')">
    <button type="button" class="toolbar-btn" @click="topView">
      <div i-lucide:align-start-horizontal w-15px h-15px />
    </button>
  </a-tooltip>
</template>
