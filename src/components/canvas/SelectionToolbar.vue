<script setup lang="ts">
defineOptions({ name: 'SelectionToolbar' })
const emit = defineEmits<{
  duplicate: []
  remove: []
  combine: []
  align: [direction: 'left' | 'center' | 'right']
  top: []
  bottom: []
}>()

const { t } = useI18n()
const { selections } = useSelection()
const { rightCollapsed, inspectorTarget } = useEditorState()
const bar = useTemplateRef('bar')
const position = ref<{ left: string; top: string }>()
const multi = computed(() => selections.mode === SelectionMode.Multi)
const inspectLabel = computed(() => {
  switch (selections.mode) {
    case SelectionMode.Equip: return t('equip.batchTitle')
    case SelectionMode.Point:
    case SelectionMode.PointGroup: return t('props.sectionBinding')
    case SelectionMode.Line: return t('props.sectionAnimate')
    default: return t('toolbar.inspect')
  }
})

let frame = 0
function place() {
  frame = 0
  if (!bar.value || !meta2d.store.active?.length || meta2d.store.data.locked) {
    position.value = undefined
    return
  }
  const { x = 0, y = 0, width = 0, height = 0 } = meta2d.getRect(meta2d.store.active)
  const { offsetWidth: w, offsetHeight: h } = meta2d.canvas.canvas
  const left = x + meta2d.store.data.x
  const top = y + meta2d.store.data.y
  const barWidth = bar.value.offsetWidth
  // 避开旋转柄和底部缩放条，选区移出视口时不显示悬空工具。
  const above = top - 84
  const below = top + height + 14
  if (left > w || top > h || left + width < 0 || top + height < 0 || w < barWidth + 40 || (above < 24 && below + 46 > h - 60)) {
    position.value = undefined
    return
  }
  position.value = {
    left: Math.round(Math.min(w - barWidth - 12, Math.max(26, left + width / 2 - barWidth / 2))) + 'px',
    top: Math.round(below + 46 <= h - 60 ? below : above) + 'px',
  }
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(place)
}
function hide() {
  cancelAnimationFrame(frame)
  frame = 0
  position.value = undefined
}

const events = ['scale', 'translate', 'translatePens', 'rotatePens', 'resizePens', 'update', 'mouseup', 'undo', 'redo']
onMounted(() => {
  events.forEach(name => meta2d.on(name, schedule))
  meta2d.on('mousedown', hide)
  schedule()
})
useEventListener('mouseup', schedule)
useResizeObserver(bar, schedule)
useResizeObserver(computed(() => bar.value?.parentElement), schedule)
watch(() => selections.pens, schedule, { flush: 'post' })
onBeforeUnmount(() => {
  hide()
  events.forEach(name => meta2d.off(name, schedule))
  meta2d.off('mousedown', hide)
})

function ungroup() {
  if (canUncombine(selections.pen)) meta2d.uncombine(selections.pen as import('@meta2d/core').Pen)
}

function inspect() {
  rightCollapsed.value = false
  inspectorTarget.value = {
    [SelectionMode.Line]: 'props.sectionAnimate',
    [SelectionMode.Point]: 'props.sectionBinding',
    [SelectionMode.PointGroup]: 'props.sectionBinding',
    [SelectionMode.Equip]: 'props.sectionBinding',
    [SelectionMode.Pen]: 'props.sectionStyle',
    [SelectionMode.Multi]: 'props.sectionAlign',
    [SelectionMode.File]: 'props.sectionCanvas',
  }[selections.mode]
  schedule()
}
</script>

<template>
  <div
    ref="bar"
    class="selection-bar"
    :style="position"
    :class="{ 'is-hidden': !position }"
    @mousedown.stop
  >
    <a-tooltip v-if="rightCollapsed" :content="inspectLabel" mini>
      <button
        type="button"
        class="toolbar-btn"
        :aria-label="inspectLabel"
        @click="inspect"
      >
        <span i-lucide:panel-right-open />
      </button>
    </a-tooltip>
    <template v-if="multi">
      <a-tooltip :content="t('menu.alignLeft')" mini>
        <button type="button" class="toolbar-btn" :aria-label="t('menu.alignLeft')" @click="emit('align', 'left')"><span i-lucide:align-start-vertical /></button>
      </a-tooltip>
      <a-tooltip :content="t('menu.alignCenter')" mini>
        <button type="button" class="toolbar-btn" :aria-label="t('menu.alignCenter')" @click="emit('align', 'center')"><span i-lucide:align-center-vertical /></button>
      </a-tooltip>
      <a-tooltip :content="t('menu.alignRight')" mini>
        <button type="button" class="toolbar-btn" :aria-label="t('menu.alignRight')" @click="emit('align', 'right')"><span i-lucide:align-end-vertical /></button>
      </a-tooltip>
      <a-tooltip :content="t('menu.combine')" mini>
        <button type="button" class="toolbar-btn" :aria-label="t('menu.combine')" @click="emit('combine')"><span i-lucide:group /></button>
      </a-tooltip>
    </template>
    <template v-else>
      <a-tooltip v-if="canUncombine(selections.pen)" :content="t('menu.uncombine')" mini>
        <button
          type="button"
          class="toolbar-btn"
          :aria-label="t('menu.uncombine')"
          @click="ungroup"
        >
          <span i-lucide:ungroup />
        </button>
      </a-tooltip>
      <a-tooltip :content="t('menu.top')" mini>
        <button type="button" class="toolbar-btn" :aria-label="t('menu.top')" @click="emit('top')"><span i-lucide:bring-to-front /></button>
      </a-tooltip>
      <a-tooltip :content="t('menu.bottom')" mini>
        <button type="button" class="toolbar-btn" :aria-label="t('menu.bottom')" @click="emit('bottom')"><span i-lucide:send-to-back /></button>
      </a-tooltip>
    </template>
    <span class="tool-divider" />
    <a-tooltip :content="t('menu.duplicate')" mini>
      <button type="button" class="toolbar-btn" :aria-label="t('menu.duplicate')" @click="emit('duplicate')"><span i-lucide:copy-plus /></button>
    </a-tooltip>
    <a-tooltip :content="t('menu.delete')" mini>
      <button type="button" class="toolbar-btn hover:text-red-500!" :aria-label="t('menu.delete')" @click="emit('remove')"><span i-lucide:trash-2 /></button>
    </a-tooltip>
  </div>
</template>

<style scoped>
.selection-bar {
  position: absolute;
  z-index: 10;
  display: flex;
  gap: 2px;
  align-items: center;
  padding: 3px;
  border-radius: 10px;
  background: var(--c-bg-base);
  box-shadow: var(--c-popup-shadow), var(--c-popup-highlight);
  border: 1px solid var(--c-border-base);
  transition:
    opacity 130ms var(--ease-out-expo),
    transform 130ms var(--ease-out-expo);
}

.selection-bar.is-hidden {
  pointer-events: none;
  opacity: 0;
  transform: translateY(4px) scale(0.97);
}

.toolbar-btn {
  width: 29px;
  height: 29px;
  font-size: 15px;
  border-radius: 7px;
}
</style>
