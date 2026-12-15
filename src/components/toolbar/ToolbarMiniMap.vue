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
  <a-tooltip :content="t('toolbar.minimap')">
    <button
      type="button"
      class="toolbar-btn"
      :class="{ 'toolbar-btn-active': showMiniMap }"
      @click="toggle"
    >
      <div i-lucide:map w-15px h-15px />
    </button>
  </a-tooltip>
</template>
