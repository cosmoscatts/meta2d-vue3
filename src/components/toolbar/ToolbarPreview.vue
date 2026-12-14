<script setup lang="ts">
defineOptions({ name: 'ToolbarPreview' });

const { visible, preview } = usePreview();
</script>

<template>
  <a-tooltip content="预览">
    <div cursor-pointer text-lg op50 hover:op75 i-ph:eye @click="preview" />
    <Preview v-model:visible="visible" />
  </a-tooltip>
</template>
