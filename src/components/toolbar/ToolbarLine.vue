<script setup lang="ts">
const { t } = useI18n();
const isViewMounted = inject('isViewMounted') as Ref<boolean>;

const selected = ref(false);

function clear() {
  if (!selected.value)
    return;

  selected.value = false;
  meta2d.canvas.addCaches = [];
}

function onClick(event: DragEvent | MouseEvent, name: string) {
  if (selected.value) {
    clear();
    return;
  }

  selected.value = true;
  addMeta2dShape(event, name);
}

function onDrag(event: DragEvent | MouseEvent, name: string) {
  addMeta2dShape(event, name);
  clear();
}

onMounted(async () => {
  await until(isViewMounted);
  meta2d.on('click', clear);
});
</script>

<template>
  <a-tooltip :content="t('toolbar.line')">
    <button
      type="button"
      class="toolbar-btn"
      :class="{ 'toolbar-btn-active': selected }"
      :draggable="true"
      @dragstart="onDrag($event, 'line')"
      @click="onClick($event, 'line')"
    >
      <div i-lucide:slash w-15px h-15px />
    </button>
  </a-tooltip>
</template>
