<script setup lang="ts">
import { getDefaultPenColor } from '~/constants'

defineOptions({ name: 'ToolbarToArrow' })

const { currentToArrow, toArrows, changeToArrow } = useToArrow()

const svgFillColor = computed(() => getDefaultPenColor())
</script>

<template>
  <a-dropdown trigger="hover" :popup-max-height="false">
    <button type="button" class="toolbar-btn">
      <svg w-18px h-18px aria-hidden="true" :fill="svgFillColor">
        <use :xlink:href="toArrows.find(item => item.value === currentToArrow)?.icon" />
      </svg>
    </button>
    <template #content>
      <a-doption
        v-for="item in toArrows"
        :key="item.value"
        @click="changeToArrow(item.value)"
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
