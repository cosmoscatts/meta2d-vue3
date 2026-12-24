<script setup lang="ts">
import { MACHINE_STATES, MAX_RULES, readRules } from '~/runtime/schema'
import { resetBinding } from '~/runtime/telemetry'
import type { ExtendedPen, StateRule } from '~/types'

defineOptions({ name: 'StateRules' })
const { target } = defineProps<{ target: 'machine' | 'line' | 'shape' }>()
const { t } = useI18n()
const { selections } = useSelection()
const source = ref('')
const rules = ref<StateRule[]>([])
const operators = ['eq', 'gt', 'lt', 'between', 'default'] as const
const error = ref(false)

function load() {
  const pen: ExtendedPen | undefined = selections.pen?.id ? meta2d.store.pens[selections.pen.id] : undefined
  source.value = (target === 'machine' ? pen?.statusKey : pen?.sourceKey) || ''
  rules.value = (pen?.stateRules || []).map(rule => ({ ...rule }))
  error.value = false
}
watch(() => selections.pen?.id, load, { immediate: true })
onMounted(() => {
  meta2d.on('undo', load)
  meta2d.on('redo', load)
})
onBeforeUnmount(() => {
  meta2d.off('undo', load)
  meta2d.off('redo', load)
})

function save() {
  const pen = selections.pen?.id && meta2d.store.pens[selections.pen.id]
  if (!pen) return
  source.value = source.value.trim()
  let next: StateRule[]
  try {
    next = readRules(rules.value, target)
  } catch {
    error.value = true
    return
  }
  error.value = false
  const key = target === 'machine' ? 'statusKey' : 'sourceKey'
  const patch: ExtendedPen = { id: pen.id, [key]: source.value || undefined, stateRules: next.length ? next : undefined }
  resetBinding(meta2d, pen)
  meta2d.setValue(patch, { history: true })
}

function add() {
  const item: StateRule = { op: 'eq', value: 1 }
  if (target === 'machine') item.machineStatus = 'running'
  if (target === 'line') item.flow = true
  if (target === 'shape') item.color = '#722ed1'
  const index = rules.value.length - Number(rules.value.at(-1)?.op === 'default')
  rules.value.splice(index, 0, item)
  save()
}

function preset() {
  rules.value = MACHINE_STATES.map((machineStatus, value) => ({ op: 'eq', value, machineStatus }))
  save()
}

function changeOperator(rule: StateRule) {
  rule.value ??= 0
  if (rule.op === 'between') rule.max ??= rule.value
  save()
}
</script>

<template>
  <InspectorSection :title="t('state.section')" collapsed>
    <div class="rule-list">
      <label>{{ t(target === 'machine' ? 'state.statusKey' : 'data.key') }}</label>
      <a-input
        v-model="source"
        size="small"
        allow-clear
        placeholder="P102.STATUS"
        @change="save"
      />
      <small>{{ t(`state.hint.${target}`) }}</small>
      <a-button v-if="target === 'machine' && !rules.length" size="small" type="outline" @click="preset">
        {{ t('state.preset') }}
      </a-button>
      <div v-for="(rule, index) in rules" :key="index" class="rule-item">
        <div class="rule-row">
          <a-select v-model="rule.op" size="mini" @change="changeOperator(rule)">
            <a-option v-for="op in operators" :key="op" :value="op" :disabled="op === 'default' && index !== rules.length - 1">
              {{ t(`state.${op}`) }}
            </a-option>
          </a-select>
          <a-input-number
            v-if="rule.op !== 'default'"
            v-model="rule.value"
            size="mini"
            hide-button
            @change="save"
          />
          <a-input-number
            v-if="rule.op === 'between'"
            v-model="rule.max"
            size="mini"
            hide-button
            @change="save"
          />
          <button type="button" icon-button-sm :aria-label="t('state.delete')" @click="rules.splice(index, 1); save()">
            <span i-lucide:trash-2 />
          </button>
        </div>
        <a-select v-if="target === 'machine'" v-model="rule.machineStatus" size="mini" @change="save">
          <a-option v-for="status in MACHINE_STATES" :key="status" :value="status">{{ t(`state.${status}`) }}</a-option>
        </a-select>
        <label v-if="target === 'line'" class="rule-row">
          <a-switch v-model="rule.flow" size="small" @change="save" />
          {{ t(rule.flow ? 'state.flow' : 'state.stop') }}
        </label>
        <a-input
          v-if="target === 'shape'"
          v-model="rule.text"
          size="mini"
          :max-length="160"
          :placeholder="t('state.replace')"
          @change="rule.text ||= undefined; save()"
        />
        <template v-if="target !== 'machine'">
          <div class="rule-row">
            <span>{{ t('props.borderColor') }}</span>
            <ColorPicker v-model="rule.color" @change="save" @reset="rule.color = undefined; save()" />
          </div>
          <template v-if="target === 'shape'">
            <div class="rule-row">
              <span>{{ t('props.fillBg') }}</span>
              <ColorPicker v-model="rule.background" @change="save" @reset="rule.background = undefined; save()" />
            </div>
            <div class="rule-row">
              <span>{{ t('props.textColor') }}</span>
              <ColorPicker v-model="rule.textColor" @change="save" @reset="rule.textColor = undefined; save()" />
            </div>
          </template>
        </template>
      </div>
      <small v-if="error" role="alert">{{ t('state.error') }}</small>
      <a-button v-if="rules.length < MAX_RULES" size="small" @click="add">
        <template #icon><span i-lucide:plus /></template>
        {{ t('state.add') }}
      </a-button>
    </div>
  </InspectorSection>
</template>

<style scoped>
.rule-list,
.rule-item {
  display: grid;
  gap: 8px;
  min-width: 0;
  font-size: 12px;
}

.rule-item {
  padding: 8px;
  border: 1px solid var(--c-border-base);
  border-radius: 8px;
  background: var(--c-bg-surface);
}

.rule-row {
  display: flex;
  align-items: center;
  gap: 6px;

  > span {
    flex-shrink: 0;
    white-space: nowrap;
  }

  > div {
    min-width: 0;
  }
}

.rule-row :deep(.arco-input-number) {
  flex: 1;
  min-width: 0;
}

.rule-row :deep(.arco-select) {
  width: 80px;
}

small {
  color: var(--c-secondary);
  line-height: 1.5;
  font-size: 11px;
}

[role="alert"] {
  color: rgb(var(--danger-6));
}
</style>
