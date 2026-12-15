<script setup lang="ts">
import type { Pen } from '@meta2d/core'

defineOptions({ name: 'ToolbarLayout' })

const { t } = useI18n()
const { selections } = useMeta2dSelection()

function layout() {
  if (!meta2d) {
    return
  }
  if (selections.pens?.length && selections.pens.length > 1) {
    meta2d.layout(selections.pens as Pen[])
    return
  }
  meta2d.layout()
}
</script>

<template>
  <a-tooltip :content="t('toolbar.layout')">
    <button type="button" class="toolbar-btn" @click="layout">
      <div i-lucide:layout-grid w-15px h-15px />
    </button>
  </a-tooltip>
</template>
