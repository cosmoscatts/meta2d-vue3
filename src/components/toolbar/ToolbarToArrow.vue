<script setup lang="ts">
const { currentToArrow, toArrows, changeToArrow } = getToArrowInfo();

const svgFillColor = computed(() => ['#232323', '#f3f3f3'][Number(isDark.value)]);
</script>

<template>
  <a-dropdown trigger="hover" :popup-max-height="false">
    <button type="button" class="toolbar-btn">
      <svg w-18px h-18px aria-hidden="true" :fill="svgFillColor">
        <use
          :xlink:href="
            toArrows.find((item) => item.value === currentToArrow)?.icon
          "
        />
      </svg>
    </button>
    <template #content>
      <a-doption v-for="item in toArrows" :key="item.value">
        <div flex justify-center items-center px-12px py-8px @click="changeToArrow(item.value)">
          <svg size-5 aria-hidden="true" :fill="svgFillColor">
            <use :xlink:href="item.icon" />
          </svg>
        </div>
      </a-doption>
    </template>
  </a-dropdown>
</template>
