<script setup lang="ts">
import type { Meta2dData } from '@meta2d/core'

import type { DiagramTemplate } from '~/templates'

defineOptions({ name: 'TemplateThumbnail' })
const { template, data } = defineProps<{ template?: DiagramTemplate; data?: Meta2dData }>()

// 直接使用模板的坐标、颜色及设备素材，避免缩略图实例抢占主画布的快捷键和通信回调。
const diagram = computed(() => data ?? template?.build())
const shapes = computed(() => {
  const pens = diagram.value?.pens ?? []
  const roots = new Map(pens.filter(p => !p.parentId).map(p => [p.id, p]))
  return pens.map((pen) => {
    const parent = roots.get(pen.parentId)
    const x = (parent?.x ?? 0) + (pen.x ?? 0) * (parent?.width ?? 1)
    const y = (parent?.y ?? 0) + (pen.y ?? 0) * (parent?.height ?? 1)
    const width = (pen.width ?? 0) * (parent?.width ?? 1)
    const height = (pen.height ?? 0) * (parent?.height ?? 1)
    const points = pen.anchors?.map(a => [x + a.x * width, y + a.y * height].join(',')).join(' ')
    return { pen, x, y, width, height, points, cx: x + width / 2, cy: y + height / 2 }
  })
})
const bounds = computed(() => {
  const left = Math.min(...shapes.value.map(p => p.x))
  const top = Math.min(...shapes.value.map(p => p.y))
  const right = Math.max(...shapes.value.map(p => p.x + p.width))
  const bottom = Math.max(...shapes.value.map(p => p.y + p.height))
  return [left - 24, top - 24, right - left + 48, bottom - top + 48].join(' ')
})
</script>

<template>
  <!-- 使用像素样式，避免 SVG 数字字号被 UnoCSS 属性选择器放大。 -->
  <svg
    v-if="diagram && shapes.length"
    :viewBox="bounds"
    :style="{ backgroundColor: diagram.background }"
    aria-hidden="true"
    text-anchor="middle"
    dominant-baseline="middle"
  >
    <g
      v-for="{ pen, x, y, width, height, cx, cy, points } in shapes"
      :key="pen.id"
      :stroke="pen.color"
      :stroke-width="pen.lineWidth ?? 1.5"
      :fill="pen.background || 'none'"
    >
      <image
        v-if="pen.image"
        :href="pen.image"
        :x
        :y
        :width
        :height
        preserveAspectRatio="none"
      />
      <polyline v-else-if="pen.type === 1" :points :stroke-dasharray="pen.lineDash?.join(' ')" fill="none" />
      <rect
        v-else-if="pen.name === 'rectangle'"
        :x
        :y
        :width
        :height
        :rx="(pen.borderRadius || 0) * height"
      />
      <circle v-else-if="pen.name === 'circle'" :cx :cy :r="width / 2" />
      <polygon v-else-if="pen.name === 'diamond'" :points="[cx, y, x + width, cy, cx, y + height, x, cy].join(' ')" />
      <text
        v-if="pen.text"
        :fill="pen.textColor || 'currentColor'"
        :stroke="pen.type === 1 ? diagram.background : 'none'"
        stroke-width="6"
        paint-order="stroke"
        :style="{ fontSize: `${pen.fontSize || 14}px`, fontWeight: pen.fontWeight }"
        :x="cx"
        :y="cy + (pen.textTop || 0)"
      >
        <tspan v-for="(line, i) in String(pen.text).split('\n')" :key="i" :x="cx" :dy="i ? '1.25em' : String(pen.text).includes('\n') ? '-0.6em' : 0">{{ line }}</tspan>
      </text>
    </g>
  </svg>
</template>
