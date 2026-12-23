<script setup lang="ts">
defineOptions({ name: 'ToolbarMiniMap' })

const { t } = useI18n()
const showMiniMap = ref(false)

function toggle() {
  showMiniMap.value = !showMiniMap.value
}

onMounted(() => {
  useTimeoutFn(() => {
    if (!meta2d) {
      return
    }
    if (showMiniMap.value) {
      meta2d.showMap()
    } else if (meta2d.map?.isShow) {
      meta2d.hideMap()
    }
  }, 500)
})

watch(showMiniMap, (n) => {
  if (!meta2d) {
    return
  }
  if (n) {
    meta2d.showMap()
  } else {
    meta2d.hideMap()
  }
})
</script>

<template>
  <button
    type="button"
    class="toolbar-btn"
    :aria-label="t('toolbar.minimap')"
    :class="{ 'toolbar-btn-active': showMiniMap }"
    @click="toggle"
  >
    <div i-lucide:map w-15px h-15px />
    <span>{{ t('toolbar.minimap') }}</span>
  </button>
</template>
