<script setup lang="ts">
defineOptions({ name: 'ToolbarLineType' })

const { currentLineType, lineTypes, changeLineType } = useLineType()

const { t, graphicLabel } = useI18n()
</script>

<template>
  <div>
    <div class="tool-caption">{{ t('toolbar.lineType') }}</div>
    <div class="toolbar-group">
      <button
        v-for="item in lineTypes"
        :key="item.value"
        type="button"
        class="toolbar-btn"
        :aria-label="graphicLabel(item.name)"
        :title="graphicLabel(item.name)"
        :aria-pressed="currentLineType === item.value"
        @click="changeLineType(item.value)"
      >
        <svg width="20" height="20" aria-hidden="true" fill="currentColor">
          <use :xlink:href="item.icon" />
        </svg>
      </button>
    </div>
  </div>
</template>
