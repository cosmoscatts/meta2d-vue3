<script setup lang="ts">
defineOptions({ name: 'ToolbarToArrow' })

const { currentArrow, arrows, changeArrow } = useArrow('toArrow')

const { t } = useI18n()
</script>

<template>
  <div>
    <div class="tool-caption">{{ t('toolbar.toArrow') }}</div>
    <div class="toolbar-group">
      <button
        v-for="item in arrows"
        :key="item.value"
        type="button"
        class="toolbar-btn"
        :aria-label="item.value || t('toolbar.noArrow')"
        :title="item.value || t('toolbar.noArrow')"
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
