<script setup lang="ts">
import type { Ref } from 'vue'

defineOptions({ name: 'EditorToolbar' })

const isViewMounted = inject('isViewMounted') as Ref<boolean>
const { updateDisableScale } = useScale()

onMounted(async () => {
  await until(isViewMounted).toBe(true)
  updateDisableScale(isViewMounted)
})

const { t } = useI18n()
const historyTools = [
  { name: 'undo', icon: 'undo-2', shortcut: '+Z', run: () => meta2d.undo() },
  { name: 'redo', icon: 'redo-2', shortcut: '+⇧+Z', run: () => meta2d.redo() },
] as const
const drawingTools = [
  { name: 'text', icon: 'type' },
  { name: 'pen', icon: 'pen-tool' },
  { name: 'pencil', icon: 'pencil' },
  { name: 'line', icon: 'slash' },
  { name: 'drawLine', icon: 'spline' },
  { name: 'anchor', icon: 'anchor' },
] as const
const viewTools = [
  { name: 'scaleDefault', icon: 'i-lucide:rotate-ccw', run: () => {
    meta2d.scale(1)
    meta2d.centerView()
  } },
  { name: 'fitView', icon: 'i-lucide:maximize-2', run: () => fitDiagram(meta2d) },
  { name: 'topView', icon: 'i-lucide:align-start-horizontal', run: () => meta2d.topView() },
  { name: 'layout', icon: 'i-lucide:layout-grid', run: () => meta2d.layout((meta2d.store.active?.length ?? 0) > 1 ? meta2d.store.active : undefined) },
]
function startDrag(event: DragEvent, tool: string) {
  if (tool !== 'text' && tool !== 'line') return
  resetTool()
  addMeta2dShape(event, tool)
}
const lineOpen = ref(false)
const viewOpen = ref(false)
const { activeTool, resetTool, switchTool } = useShapeInsertTool()
onKeyStroke('Escape', () => {
  lineOpen.value = false
  viewOpen.value = false
  resetTool()
})
</script>

<template>
  <div class="toolbar-track" role="group" :aria-label="t('toolbar.more')">
    <a-tooltip v-for="tool in historyTools" :key="tool.name" :mouse-enter-delay="300">
      <template #content>
        <span class="tooltip-shortcut">
          <span>{{ t(`toolbar.${tool.name}`) }}</span>
          <kbd class="tooltip-kbd">{{ modKeyLabel }}{{ tool.shortcut }}</kbd>
        </span>
      </template>
      <button type="button" class="toolbar-btn" :aria-label="t(`toolbar.${tool.name}`)" @click="tool.run">
        <ToolbarIcon :name="tool.icon" />
      </button>
    </a-tooltip>
    <span class="tool-divider" />
    <a-tooltip :content="t('toolbar.cancel')" :mouse-enter-delay="300">
      <button
        type="button"
        class="toolbar-btn"
        :aria-label="t('toolbar.select')"
        :aria-pressed="activeTool === 'select'"
        @click="resetTool"
      >
        <ToolbarIcon name="mouse-pointer-2" />
      </button>
    </a-tooltip>
    <a-tooltip
      v-for="tool in drawingTools"
      :key="tool.name"
      :content="t(`toolbar.${tool.name}`)"
      :mouse-enter-delay="300"
    >
      <button
        type="button"
        class="toolbar-btn"
        :aria-pressed="activeTool === tool.name"
        :aria-label="t(`toolbar.${tool.name}`)"
        :draggable="tool.name === 'line' || tool.name === 'text'"
        @dragstart="startDrag($event, tool.name)"
        @click="switchTool(tool.name, $event)"
      >
        <ToolbarIcon :name="tool.icon" />
      </button>
    </a-tooltip>

    <a-trigger v-model:popup-visible="lineOpen" trigger="click" position="bottom" :popup-offset="10">
      <button
        type="button"
        class="toolbar-btn"
        :aria-label="t('toolbar.lineSettings')"
        :title="t('toolbar.lineSettings')"
        :aria-expanded="lineOpen"
      >
        <ToolbarIcon name="sliders-horizontal" />
      </button>
      <template #content>
        <div class="tool-popup connector-options">
          <ToolbarLineType />
          <ToolbarFromArrow />
          <ToolbarToArrow />
        </div>
      </template>
    </a-trigger>
    <span class="tool-divider" />
    <a-trigger
      v-model:popup-visible="viewOpen"
      trigger="click"
      position="br"
      :popup-offset="10"
      :unmount-on-close="false"
    >
      <button
        type="button"
        class="toolbar-btn"
        :title="t('toolbar.view')"
        :aria-label="t('toolbar.view')"
        :aria-expanded="viewOpen"
      >
        <ToolbarIcon name="ellipsis" />
      </button>
      <template #content>
        <div class="tool-popup view-options" @click="viewOpen = false">
          <ToolbarMiniMap />
          <ToolbarMagnifier />
          <button
            v-for="tool in viewTools"
            :key="tool.name"
            type="button"
            class="toolbar-btn"
            @click="tool.run"
          >
            <span :class="tool.icon" w-15px h-15px />
            <span>{{ t(`toolbar.${tool.name}`) }}</span>
          </button>
        </div>
      </template>
    </a-trigger>
  </div>
</template>
