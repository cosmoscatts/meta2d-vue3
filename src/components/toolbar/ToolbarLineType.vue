<script setup lang="ts">
import { getDefaultPenColor } from '~/constants'

defineOptions({ name: 'ToolbarLineType' })

const { currentLineType, lineTypes, changeLineType } = useLineType()

const svgFillColor = computed(() => getDefaultPenColor())
</script>

<template>
  <a-dropdown trigger="hover">
    <button type="button" class="toolbar-btn">
      <svg w-17px h-17px aria-hidden="true" :fill="svgFillColor">
        <use :xlink:href="lineTypes.find(item => item.value === currentLineType)?.icon" />
      </svg>
    </button>
    <template #content>
      <a-doption
        v-for="item in lineTypes"
        :key="item.value"
        @click="changeLineType(item.value)"
      >
        <div
          flex
          items-center
          justify-center
          gap-5
        >
          <span>
            {{ item.name }}
          </span>
          <svg size-5 aria-hidden="true" :fill="svgFillColor">
            <use :xlink:href="item.icon" />
          </svg>
        </div>
      </a-doption>
    </template>
  </a-dropdown>
</template>
