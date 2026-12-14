<script setup lang="ts">
const { currentFromArrow, fromArrows, changeFromArrow } = getFormArrowInfo();

const svgFillColor = computed(() => ['#232323', '#f3f3f3'][Number(isDark.value)]);
</script>

<template>
  <!-- 左箭头类型 -->
  <a-dropdown trigger="hover" :popup-max-height="false">
    <button type="button" class="toolbar-btn">
      <svg w-18px h-18px aria-hidden="true" :fill="svgFillColor">
        <use
          :xlink:href="
            fromArrows.find((item) => item.value === currentFromArrow)?.icon
          "
        />
      </svg>
    </button>
    <template #content>
      <a-doption v-for="item in fromArrows" :key="item.value">
        <div flex justify-center items-center px-12px py-8px @click="changeFromArrow(item.value)">
          <svg size-5 aria-hidden="true" :fill="svgFillColor">
            <use :xlink:href="item.icon" />
          </svg>
        </div>
      </a-doption>
    </template>
  </a-dropdown>
</template>
