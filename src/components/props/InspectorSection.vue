<script setup lang="ts">
defineOptions({ name: 'InspectorSection' })
defineSlots<{ default: () => unknown }>()
const { title, collapsed = false } = defineProps<{ title: string; collapsed?: boolean }>()
const expanded = ref(!collapsed)
const contentId = useId()
const { t } = useI18n()
const { inspectorTarget } = useEditorState()
const trigger = useTemplateRef('trigger')
watch(inspectorTarget, (key) => {
  if (!key || title !== t(key)) return
  expanded.value = true
  inspectorTarget.value = ''
  nextTick(() => {
    trigger.value?.focus({ preventScroll: true })
    trigger.value?.scrollIntoView({ block: 'start' })
  })
})
</script>

<template>
  <section class="inspector-section">
    <button
      ref="trigger"
      type="button"
      :aria-controls="contentId"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      <span i-lucide:chevron-right />
      {{ title }}
    </button>
    <div v-show="expanded" :id="contentId" class="section-content">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.inspector-section {
  width: 100%;
  border-top: 1px solid var(--c-border-base);
}

button {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 10px 0;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

button:hover {
  color: var(--c-accent);
}

button span {
  color: var(--c-secondary);
  transition: transform 150ms;
}

button[aria-expanded="true"] span {
  transform: rotate(90deg);
}

.section-content {
  padding-block: 2px 8px;
}
</style>
