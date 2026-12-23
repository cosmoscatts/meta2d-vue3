<script setup lang="ts">
defineOptions({ name: 'ToolbarMagnifier' })

const { t } = useI18n()
const showMagnifier = ref(false)

function toggle() {
  showMagnifier.value = !showMagnifier.value
}

watch(showMagnifier, (n) => {
  if (!meta2d) {
    return
  }
  if (n) {
    meta2d.showMagnifier()
  } else {
    meta2d.hideMagnifier()
  }
})
</script>

<template>
  <button
    type="button"
    class="toolbar-btn"
    :aria-label="t('toolbar.magnifier')"
    :class="{ 'toolbar-btn-active': showMagnifier }"
    @click="toggle"
  >
    <div i-lucide:zoom-in w-15px h-15px />
    <span>{{ t('toolbar.magnifier') }}</span>
  </button>
</template>
