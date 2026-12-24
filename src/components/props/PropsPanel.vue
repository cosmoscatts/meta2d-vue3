<script setup lang="ts">
defineOptions({ name: 'PropsPanel' })

const { selections } = useSelection()
const bindingVersion = ref(0)
const inspector = useTemplateRef('inspector')
watch(() => [selections.mode, selections.pen?.id], () => inspector.value?.scrollTo(0, 0))
</script>

<template>
  <div
    ref="inspector"
    class="inspector-panel"
    h-full
    w-full
    of-y-auto
    px-3.5
    pb-4
    box-border
  >
    <BindingEditor v-if="selections.pens?.length" @applied="bindingVersion++" />
    <div :key="bindingVersion">
      <PropsFile v-if="selections.mode === SelectionMode.File" />
      <PropsMulti v-else-if="selections.mode === SelectionMode.Multi" />
      <PropsPen v-else-if="selections.mode === SelectionMode.Pen" />
      <PropsEquip v-else-if="selections.mode === SelectionMode.Equip" />
      <PropsPoint v-else-if="selections.mode === SelectionMode.Point" />
      <PropsPointGroup v-else-if="selections.mode === SelectionMode.PointGroup" />
      <PropsLine v-else-if="selections.mode === SelectionMode.Line" />
    </div>
  </div>
</template>

<style scoped>
.inspector-panel {
  scrollbar-gutter: stable;
}
</style>
