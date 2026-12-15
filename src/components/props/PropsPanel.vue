<script setup lang="ts">
defineOptions({ name: 'PropsPanel' })

const { selections } = useMeta2dSelection()
</script>

<template>
  <div
    class="inspector-panel"
    h-full
    w-full
    of-y-auto
    px-3.5
    pb-4
    box-border
  >
    <PropsFile v-if="selections.mode === SelectionMode.File" />
    <PropsMulti v-else-if="selections.mode === SelectionMode.Multi" />
    <PropsPen v-else-if="selections.mode === SelectionMode.Pen" />
    <PropsEquip v-else-if="selections.mode === SelectionMode.Equip" />
    <PropsPoint v-else-if="selections.mode === SelectionMode.Point" />
    <PropsLine v-else-if="selections.mode === SelectionMode.Line" />
  </div>
</template>
