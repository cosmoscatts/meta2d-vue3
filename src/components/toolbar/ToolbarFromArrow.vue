<script setup lang="ts">
import { getDefaultPenColor } from '~/constants'

defineOptions({ name: 'ToolbarFromArrow' })

const { currentFromArrow, fromArrows, changeFromArrow } = useFromArrow()

const svgFillColor = computed(() => getDefaultPenColor())
</script>

<template>
  <!-- 左箭头类型 -->
  <a-dropdown trigger="hover" :popup-max-height="false">
    <button type="button" class="toolbar-btn">
      <svg w-18px h-18px aria-hidden="true" :fill="svgFillColor">
        <use :xlink:href="fromArrows.find(item => item.value === currentFromArrow)?.icon" />
      </svg>
    </button>
    <template #content>
      <a-doption
        v-for="item in fromArrows"
        :key="item.value"
        @click="changeFromArrow(item.value)"
      >
        <div
          flex
          justify-center
          items-center
          px-12px
          py-8px
        >
          <svg size-5 aria-hidden="true" :fill="svgFillColor">
            <use :xlink:href="item.icon" />
          </svg>
        </div>
      </a-doption>
    </template>
  </a-dropdown>
</template>
