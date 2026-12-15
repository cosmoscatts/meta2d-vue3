<script setup lang="ts">
import type { Ref } from 'vue'

defineOptions({ name: 'EditorToolbar' })

const isViewMounted = inject('isViewMounted') as Ref<boolean>
const { updateDisableScale } = useScale()

onMounted(async () => {
  await until(isViewMounted).toBe(true)
  updateDisableScale(isViewMounted)
})
</script>

<template>
  <div
    class="toolbar-track"
    flex
    items-center
    gap-1
    px-2
    py-1
    rounded-xl
    bg-surface
    border="1 solid"
    border-base
  >
    <div class="toolbar-group">
      <ToolbarUndo />
      <ToolbarRedo />
    </div>

    <div w-1px h-16px bg="[var(--c-border-base)]" mx-1 />

    <div class="toolbar-group">
      <ToolbarText />
      <ToolbarPen />
      <ToolbarPencil />
      <ToolbarLine />
      <ToolbarDrawLine />
      <ToolbarAnchor />
    </div>

    <div w-1px h-16px bg="[var(--c-border-base)]" mx-1 />

    <div class="toolbar-group">
      <ToolbarLineType />
      <ToolbarFromArrow />
      <ToolbarToArrow />
    </div>

    <div w-1px h-16px bg="[var(--c-border-base)]" mx-1 />

    <div class="toolbar-group">
      <ToolbarMiniMap />
      <ToolbarMagnifier />
      <ToolbarPreview />
      <ToolbarFile />
    </div>

    <div
      w-1px
      h-16px
      bg="[var(--c-border-base)]"
      mx-1
      class="hidden xl:block"
    />

    <div class="toolbar-group hidden! xl:inline-flex!">
      <ToolbarScaleDefault />
      <ToolbarFocus />
      <ToolbarTopView />
      <ToolbarLayout />
    </div>
  </div>
</template>
