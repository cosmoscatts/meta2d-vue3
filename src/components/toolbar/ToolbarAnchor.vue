<script setup lang="ts">
import type { Ref } from 'vue'

defineOptions({ name: 'ToolbarAnchor' })

const { t } = useI18n()
const isViewMounted = inject('isViewMounted') as Ref<boolean>

const selected = ref(false)
let bound = false

function clear() {
  if (!selected.value) {
    return
  }
  selected.value = false
}

function onClick() {
  if (!meta2d) {
    return
  }
  selected.value = !selected.value
  meta2d.toggleAnchorMode()
}

onMounted(async () => {
  await until(isViewMounted).toBe(true)
  if (meta2d) {
    meta2d.on('click', clear)
    bound = true
  }
})

onUnmounted(() => {
  if (bound && meta2d) {
    meta2d.off('click', clear)
    bound = false
  }
})
</script>

<template>
  <a-tooltip :content="t('toolbar.anchor')">
    <button
      type="button"
      class="toolbar-btn"
      :class="{ 'toolbar-btn-active': selected }"
      @click="onClick"
    >
      <div i-lucide:anchor w-15px h-15px />
    </button>
  </a-tooltip>
</template>
