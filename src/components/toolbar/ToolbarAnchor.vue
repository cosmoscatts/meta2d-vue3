<script setup lang="ts">
const { t } = useI18n();
const isViewMounted = inject('isViewMounted') as Ref<boolean>;

const selected = ref(false);

function clear() {
  if (!selected.value)
    return;

  selected.value = false;
}

function onClick() {
  if (selected.value) {
    clear();
    return;
  }
  selected.value = true;
  meta2d.toggleAnchorMode();
}

onMounted(async () => {
  await until(isViewMounted);
  meta2d.on('click', clear);
});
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
