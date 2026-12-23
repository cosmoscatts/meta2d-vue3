<script setup lang="ts">
defineOptions({ name: 'ToolbarFromArrow' })

const { currentArrow, arrows, changeArrow, arrowLabel } = useArrow('fromArrow')

const { t } = useI18n()
</script>

<template>
  <div>
    <div class="tool-caption">{{ t('toolbar.fromArrow') }}</div>
    <div class="toolbar-group">
      <button
        v-for="item in arrows"
        :key="item.value"
        type="button"
        class="toolbar-btn"
        :aria-label="arrowLabel(item.value)"
        :title="arrowLabel(item.value)"
        :aria-pressed="currentArrow === item.value"
        @click="changeArrow(item.value)"
      >
        <svg width="20" height="20" aria-hidden="true" fill="currentColor">
          <use :xlink:href="item.icon" />
        </svg>
      </button>
    </div>
  </div>
</template>
