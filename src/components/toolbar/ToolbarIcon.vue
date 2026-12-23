<script setup lang="ts">
defineOptions({ name: 'ToolbarIcon' })

// 统一笔画、圆角和视觉边界，选中态只改变颜色。
const paths = {
  'undo-2': 'M7 3 3 7l4 4M3 7h9.5a4.5 4.5 0 0 1 0 9H8',
  'redo-2': 'm13 3 4 4-4 4m4-4H7.5a4.5 4.5 0 0 0 0 9H12',
  'mouse-pointer-2': 'M3 3 17 9 11 11 9 17Z',
  'type': 'M3.5 6V3.5h13V6M10 4v12M7 16.5h6',
  'pen-tool': 'M3 3 13 6l2 6-3 3-6-2ZM3 3l5 5M16 11l1.5 1.5-5 5L11 16ZM10 9a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
  'pencil': 'm3 17 1-4L13.5 3.5a2.12 2.12 0 0 1 3 3L7 16ZM12 5l3 3',
  'slash': 'M3.5 16.5 16.5 3.5',
  'spline': 'M4.5 13.5a9 9 0 0 1 9-9M6 15.5a1.75 1.75 0 1 1-3.5 0 1.75 1.75 0 0 1 3.5 0M17.5 4.5a1.75 1.75 0 1 1-3.5 0 1.75 1.75 0 0 1 3.5 0',
  'anchor': 'M12 4.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0M10 6.5V17M7 9h6M5.5 11H3c0 4 5 5 7 6 2-1 7-2 7-6h-2.5',
  'sliders-horizontal': 'M3 5h3m3 0h8M3 10h8m3 0h3M3 15h4m3 0h7M8 3v4m4.5 1v4m-4 1v4',
  'ellipsis': 'M4 10h.01M10 10h.01M16 10h.01',
}
const { name } = defineProps<{ name: keyof typeof paths }>()
</script>

<template>
  <svg
    width="20"
    height="20"
    viewBox="0 0 20 20"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    stroke-linecap="round"
    stroke-linejoin="round"
    :stroke-width="name === 'ellipsis' ? 3 : 1.6"
  >
    <path :d="paths[name]" />
  </svg>
</template>
