<script setup lang="ts">
const { t } = useI18n();
const showMagnifier = ref(false);

function toggle() {
  showMagnifier.value = !showMagnifier.value;
}

watch(showMagnifier, (n) => {
  if (n)
    meta2d.showMagnifier();
  else
    meta2d.hideMagnifier();
});
</script>

<template>
  <a-tooltip :content="t('toolbar.magnifier')">
    <button
      type="button"
      class="toolbar-btn"
      :class="{ 'toolbar-btn-active': showMagnifier }"
      @click="toggle"
    >
      <div i-lucide:zoom-in w-15px h-15px />
    </button>
  </a-tooltip>
</template>
