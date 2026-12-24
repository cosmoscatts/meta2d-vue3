<script setup lang="ts">
import { isPointGroup } from '~/runtime/identity'
import { dataReferences } from '~/utils/bindings'

defineOptions({ name: 'DataReferences' })
const { t } = useI18n()
const { layersVersion } = useEditorState()
const { catalog } = useDeviceCatalog()
const keyword = ref('')
const unbound = ref(false)
const references = computed(() => {
  void layersVersion.value
  if (typeof meta2d === 'undefined' || !meta2d?.store?.pens) {
    return { rows: [], counts: new Map<string, number>() }
  }
  return dataReferences(meta2d.store.pens, catalog)
})
const rows = computed(() => {
  const query = keyword.value.trim().toLowerCase()
  return references.value.rows.filter(row => (!unbound.value || !row.key)
    && [row.label, row.key, row.equipmentId, row.pointId].some(value => value?.toLowerCase().includes(query)))
})
function locate(id: string) {
  const pen = meta2d.store.pens[id]
  if (!pen) return
  const parent = pen.parentId ? meta2d.store.pens[pen.parentId] : undefined
  const target = parent && isPointGroup(parent.name) ? parent : pen
  meta2d.active([target], true)
  meta2d.gotoView(target)
}
</script>

<template>
  <div px-2.5 pt-2 shrink-0>
    <a-input v-model="keyword" size="small" allow-clear :placeholder="t('refs.search')">
      <template #prefix><span i-lucide:search /></template>
    </a-input>
    <div
      flex
      items-center
      justify-between
      my-2
      text-xs
    >
      <span op70>{{ t('refs.total', { count: references.counts.size }) }}</span>
      <a-checkbox v-model="unbound">{{ t('refs.unbound') }}</a-checkbox>
    </div>
  </div>
  <div of-y-auto px-2 flex-1>
    <div
      v-if="!rows.length"
      py-5
      text-center
      text-xs
      op60
    >
      {{ t('sidebar.noMatchingShapes') }}
    </div>
    <button
      v-for="row in rows"
      :key="`${row.id}:${row.status}`"
      type="button"
      class="reference-row"
      hover:bg-accent-soft
      :title="t('refs.locate')"
      @click="locate(row.id)"
    >
      <span flex justify-between items-center gap-2>
        <strong text-accent truncate>{{ row.key || t('refs.unbound') }}</strong>
        <small v-if="row.key" shrink-0>{{ t('refs.count', { count: references.counts.get(row.key) ?? 0 }) }}</small>
      </span>
      <span op75>{{ row.label }} · {{ row.status ? t('state.statusKey') : t('data.key') }}</span>
      <small v-if="row.missing">{{ t('refs.custom') }}</small>
    </button>
  </div>
</template>

<style scoped>
.reference-row {
  display: grid;
  gap: 4px;
  width: 100%;
  padding: 10px 8px;
  font-size: 12px;
  text-align: left;
  color: inherit;
  background: transparent;
  border: 0;
  cursor: pointer;
  border-bottom: 1px solid var(--c-border-base);
  overflow-wrap: anywhere;

  small {
    color: var(--c-secondary);
  }
}
</style>
