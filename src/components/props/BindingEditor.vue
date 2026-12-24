<script setup lang="ts">
import { deepClone, EditType } from '@meta2d/core'

import { resetBinding } from '~/runtime/telemetry'
import { collectBindings, planRebind } from '~/utils/bindings'

defineOptions({ name: 'BindingEditor' })

const emit = defineEmits<{ applied: [] }>()
const { t } = useI18n()
const { selections } = useSelection()
const { layersVersion, refreshCanvasStats } = useEditorState()
const { markDirty } = useProjects()
const visible = ref(false)
const from = ref('')
const to = ref('')
const associate = ref(false)
const targets = computed(() => {
  void layersVersion.value
  if (!selections.pens?.length) return []
  const pens = meta2d.store.pens
  return collectBindings(selections.pens.flatMap(p => p.id && pens[p.id] ? [pens[p.id]] : []), pens)
})
const changes = computed(() => visible.value ? planRebind(targets.value, meta2d.store.pens, from.value.trim(), to.value.trim(), associate.value) : [])
const rows = computed(() => changes.value.filter(change => change.diffs.length))
watch(() => selections.pens, () => {
  visible.value = false
})

function open() {
  from.value = to.value = ''
  associate.value = false
  visible.value = true
}

function apply() {
  const batch = changes.value
  const count = rows.value.length
  if (!batch.length || batch.some(change => !meta2d.store.pens[change.id])) return false
  const pens = batch.map(change => meta2d.store.pens[change.id])
  for (const change of batch) {
    if (change.diffs.length) resetBinding(meta2d, meta2d.store.pens[change.id])
  }
  const initPens = deepClone(pens)
  for (const { patch } of batch) meta2d.setValue(patch, { history: false, render: false, doEvent: false })
  meta2d.pushHistory({ type: EditType.Update, initPens, pens: deepClone(pens) })
  meta2d.render()
  refreshCanvasStats()
  emit('applied')
  markDirty()
  Message.success(t('bind.applied', { count }))
  return true
}
</script>

<template>
  <a-button
    v-if="targets.length"
    size="small"
    long
    class="mt-3"
    @click="open"
  >
    <template #icon><span i-lucide:replace /></template>
    {{ t('bind.title') }}
  </a-button>
  <a-modal v-model:visible="visible" :title="t('bind.title')" :ok-button-props="{ disabled: !rows.length }" @before-ok="apply">
    <div flex items-end gap-3>
      <label flex-1>{{ t('bind.from') }}<a-input v-model="from" class="mt-2" placeholder="P101" /></label>
      <span i-lucide:arrow-right mb-2 />
      <label flex-1>{{ t('bind.to') }}<a-input v-model="to" class="mt-2" placeholder="P102" /></label>
    </div>
    <div my-3><a-checkbox v-model="associate">{{ t('bind.associate') }}</a-checkbox></div>
    <p text-xs op70>{{ t(associate ? 'bind.full' : 'bind.keys') }}</p>
    <strong text-sm>{{ t('bind.count', { count: rows.length }) }}</strong>
    <div max-h-64 of-y-auto mt-2>
      <div v-for="row in rows" :key="row.id" class="binding-row">
        <strong>{{ row.label }}</strong>
        <div v-for="diff in row.diffs" :key="diff.field" flex gap-2>
          <span op60>{{ diff.field }}</span><span>{{ diff.before }}</span> → <span text-accent>{{ diff.after }}</span>
        </div>
      </div>
    </div>
  </a-modal>
</template>

<style scoped>
.binding-row {
  padding: 8px 0;
  border-top: 1px solid var(--c-border-base);
  font-size: 12px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}
</style>
