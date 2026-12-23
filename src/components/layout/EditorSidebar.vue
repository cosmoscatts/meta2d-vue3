<script setup lang="ts">
defineOptions({ name: 'EditorSidebar' })

const { t } = useI18n()
const currentTab = ref(1)
</script>

<template>
  <div h-full w-full flex="~ col" of-hidden>
    <a-tabs v-model:active-key="currentTab" size="small" class="sidebar-tabs flex-1 min-h-0 flex flex-col">
      <a-tab-pane :key="1" :title="t('sidebar.shapes')">
        <GraphicsPanel />
      </a-tab-pane>
      <a-tab-pane :key="2" :title="t('sidebar.equipment')">
        <EquipList />
      </a-tab-pane>
      <a-tab-pane :key="3" :title="t('sidebar.components')">
        <UserComponents />
      </a-tab-pane>
      <a-tab-pane :key="4" :title="t('sidebar.layers')">
        <LayersPanel />
      </a-tab-pane>
    </a-tabs>
  </div>
</template>

<style scoped>
.sidebar-tabs :deep(.arco-tabs-nav-tab) {
  justify-content: space-around;
}

.sidebar-tabs :deep(.arco-tabs-tab) {
  margin-inline: 10px;
}

.sidebar-tabs :deep(.arco-tabs-content) {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.sidebar-tabs :deep(.arco-tabs-content-list),
.sidebar-tabs :deep(.arco-tabs-pane) {
  height: 100%;
}
</style>
