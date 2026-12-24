<script setup lang="ts">
import type { Pen } from '@meta2d/core'

import { designPen, editDesign } from '~/runtime/design'
import { listPointGroupRows } from '~/runtime/identity'
import { clearThresholdAlert } from '~/runtime/telemetry'
import type { ExtendedPen, PointAlertConfig } from '~/types'

import AlertRule from './point/AlertRule.vue'

defineOptions({ name: 'PropsPointGroup' })

const { t } = useI18n()
const { selections } = useSelection()
const { copy: copyText } = useClipboard()

interface RowForm {
  valueId: string
  labelId: string
  dotId: string
  label: string
  dataId: string
  sourceKey: string
  staleTimeout?: number
  unit?: string
  precision: number
  normalColor: string
  alertEnabled: boolean
  alertMin?: number
  alertMax?: number
  alertColor: string
}

const form = reactive({
  id: '',
  title: '',
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  color: '',
  background: '',
  borderRadius: 0.08,
  globalAlpha: 0.95,
  hasBorder: true,
})

const rows = ref<RowForm[]>([])
const activeRowId = ref('')

const activeRow = computed(() => rows.value.find(r => r.valueId === activeRowId.value) || rows.value[0])

function loadGroup() {
  const pen = selections.pen as ExtendedPen | undefined
  if (!pen?.id) return

  form.id = pen.id
  const rect = meta2d.getPenRect(pen as Pen)
  if (rect) {
    form.x = Math.round(rect.x || 0)
    form.y = Math.round(rect.y || 0)
    form.width = Math.round(rect.width || 0)
    form.height = Math.round(rect.height || 0)
  }

  const pens = meta2d.store.pens as Record<string, ExtendedPen>
  const bg = pen.children?.[0] ? designPen(meta2d, pens[pen.children[0]]) : undefined
  const header = pen.children?.[1] ? designPen(meta2d, pens[pen.children[1]]) : undefined

  form.title = header?.text || pen.layerName || ''
  form.color = bg?.color || ''
  form.background = bg?.background || ''
  form.borderRadius = bg?.borderRadius ?? 0.08
  form.globalAlpha = bg?.globalAlpha ?? 0.95
  form.hasBorder = bg?.lineWidth !== 0

  rows.value = listPointGroupRows(pens, pen).map(({ dot, label, value }) => {
    const valDesign = designPen(meta2d, value)
    const dotDesign = designPen(meta2d, dot)
    const alertCfg = valDesign.alertConfig
    return {
      valueId: value.id || '',
      labelId: label.id || '',
      dotId: dot.id || '',
      label: label.text || '',
      dataId: valDesign.dataId || '',
      sourceKey: valDesign.sourceKey || '',
      staleTimeout: valDesign.staleTimeout,
      unit: valDesign.unit,
      precision: valDesign.precision ?? 1,
      normalColor: alertCfg?.normalColor || dotDesign.background || '#00B42A',
      alertEnabled: Boolean(alertCfg?.enabled),
      alertMin: alertCfg?.min,
      alertMax: alertCfg?.max,
      alertColor: alertCfg?.alertColor || '#F53F3F',
    }
  })

  if (!rows.value.some(r => r.valueId === activeRowId.value)) {
    activeRowId.value = rows.value[0]?.valueId || ''
  }
}

watch(() => selections.pen?.id, loadGroup, { immediate: true })
usePenLifecycleEvents(loadGroup)

function updateTitle() {
  const headerId = selections.pen?.children?.[1]
  const title = form.title.trim()
  if (headerId) meta2d.setValue({ id: headerId, text: title }, { render: false })
  meta2d.setValue({ id: form.id, layerName: title } as ExtendedPen, { render: true })
}

function updateCardStyle(prop: 'color' | 'background' | 'borderRadius' | 'globalAlpha' | 'hasBorder') {
  const children = selections.pen?.children
  if (!children?.length) return
  const bgId = children[0]
  const dividerId = children[2]
  if (prop === 'hasBorder') {
    const lineWidth = form.hasBorder ? 1 : 0
    if (bgId) meta2d.setValue({ id: bgId, lineWidth }, { render: false })
    if (dividerId) meta2d.setValue({ id: dividerId, lineWidth }, { render: false })
    meta2d.render()
    return
  }
  if (prop === 'color') {
    if (bgId) editDesign(meta2d, { id: bgId, color: form.color } as Pen)
    if (dividerId) editDesign(meta2d, { id: dividerId, color: form.color, activeColor: form.color, hoverColor: form.color } as Pen)
    meta2d.render()
    return
  }
  if (bgId) editDesign(meta2d, { id: bgId, [prop]: form[prop] } as Pen)
  meta2d.render()
}

function changeRect(prop: 'x' | 'y' | 'width' | 'height') {
  meta2d.setValue({ id: form.id, [prop]: form[prop] } as Pen, { render: true })
}

function copyRowKey(row: RowForm) {
  const key = row.sourceKey || row.dataId
  if (!key) return
  copyText(key)
  Message.success(t('props.dataIdCopied', { id: key }))
}

function updateRowLabel(row: RowForm) {
  const label = row.label.trim()
  if (row.labelId) meta2d.setValue({ id: row.labelId, text: label }, { render: false })
  meta2d.setValue({ id: row.valueId, layerName: label } as ExtendedPen, { render: true })
}

function updateRowBinding(row: RowForm) {
  row.sourceKey = row.sourceKey.trim()
  const point = meta2d.store.pens[row.valueId] as ExtendedPen | undefined
  if (!point) return
  if ((point.sourceKey || point.dataId) !== (row.sourceKey || row.dataId)) {
    clearThresholdAlert(meta2d, point, true)
  }
  meta2d.setValue({
    id: row.valueId,
    sourceKey: row.sourceKey,
    staleTimeout: row.staleTimeout ?? undefined,
    unit: row.unit,
    precision: row.precision,
  } as ExtendedPen, { render: true })
}

function updateRowAlert(row: RowForm) {
  const alertConfig: PointAlertConfig = {
    enabled: Boolean(row.alertEnabled),
    min: typeof row.alertMin === 'number' ? row.alertMin : undefined,
    max: typeof row.alertMax === 'number' ? row.alertMax : undefined,
    alertColor: row.alertColor || '#F53F3F',
    normalColor: row.normalColor || '#00B42A',
  }
  meta2d.setValue({ id: row.valueId, alertConfig } as ExtendedPen, { render: false })
  const point = meta2d.store.pens[row.valueId] as ExtendedPen | undefined
  if (!alertConfig.enabled && point) clearThresholdAlert(meta2d, point)
  meta2d.render()
}

function updateRowDotColor(row: RowForm) {
  if (row.dotId) {
    editDesign(meta2d, {
      id: row.dotId,
      background: row.normalColor,
      color: row.normalColor,
      activeColor: row.normalColor,
      hoverColor: row.normalColor,
    } as Pen)
  }
  updateRowAlert(row)
}
</script>

<template>
  <div py-3>
    <div
      mb-3
      text-sm
      font-bold
      flex
      items-center
      gap-2
    >
      <div i-lucide:list-checks text-accent text-base />
      <span>{{ t('props.pointGroupTitle') }}</span>
    </div>

    <a-form :model="form" auto-label-width label-align="left" size="mini">
      <a-form-item :label="t('props.cardTitle')">
        <a-input v-model="form.title" @change="updateTitle" />
      </a-form-item>
    </a-form>

    <!-- 测点逐行管理 -->
    <InspectorSection :title="t('props.pointRows', { count: rows.length })">
      <div
        class="group-row-list"
        flex="~ col"
        gap-1
        mb-2.5
        max-h-180px
        of-y-auto
      >
        <button
          v-for="row in rows"
          :key="row.valueId"
          type="button"
          class="group-row-item"
          :class="{ active: activeRow?.valueId === row.valueId }"
          @click="activeRowId = row.valueId"
        >
          <span
            w-2
            h-2
            rounded-full
            shrink-0
            :style="{ backgroundColor: row.normalColor }"
          />
          <span
            text-xs
            font-medium
            truncate
            flex-1
            text-left
          >{{ row.label || row.dataId }}</span>
          <span
            font-mono
            text-10px
            op60
            truncate
            max-w-92px
          >{{ row.sourceKey || row.dataId }}</span>
        </button>
      </div>

      <div
        v-if="activeRow"
        rounded-lg
        border="1 solid"
        border-base
        bg-surface
        p-2.5
      >
        <div
          flex
          items-center
          justify-between
          gap-2
          mb-2
          pb-1.5
          border-b="1 solid"
          border-base
        >
          <span
            font-mono
            text-11px
            text-accent
            truncate
            :title="activeRow.sourceKey || activeRow.dataId"
          >
            {{ activeRow.sourceKey || activeRow.dataId }}
          </span>
          <a-tooltip :content="t('props.copyDataId')">
            <button
              type="button"
              icon-button-sm
              shrink-0
              op70
              hover:op100
              @click="copyRowKey(activeRow)"
            >
              <div i-lucide:copy text-xs />
            </button>
          </a-tooltip>
        </div>

        <a-form :model="activeRow" auto-label-width label-align="left" size="mini">
          <a-form-item :label="t('props.pointLabel')">
            <a-input v-model="activeRow.label" @change="updateRowLabel(activeRow)" />
          </a-form-item>
          <a-form-item :label="t('data.key')">
            <a-input v-model="activeRow.sourceKey" :placeholder="activeRow.dataId" @change="updateRowBinding(activeRow)" />
          </a-form-item>
          <a-form-item :label="t('state.timeout')">
            <a-input-number
              v-model="activeRow.staleTimeout"
              :min="0"
              :max="86400"
              :precision="0"
              allow-clear
              :placeholder="t('state.inherit')"
              @change="updateRowBinding(activeRow)"
            />
          </a-form-item>
          <a-form-item :label="t('data.unit')">
            <div grid="~ cols-[minmax(0,1fr)_52px] gap-1.5" w-full>
              <a-input
                v-model="activeRow.unit"
                :placeholder="t('data.auto')"
                @change="updateRowBinding(activeRow)"
              />
              <a-input-number
                v-model="activeRow.precision"
                hide-button
                :min="0"
                :max="6"
                :precision="0"
                :title="t('data.precision')"
                @change="updateRowBinding(activeRow)"
              />
            </div>
          </a-form-item>
          <a-form-item :label="t('props.signalDotColor')">
            <ColorPicker v-model="activeRow.normalColor" hide-reset @change="updateRowDotColor(activeRow)" />
          </a-form-item>
        </a-form>

        <AlertRule
          v-model:enabled="activeRow.alertEnabled"
          v-model:min="activeRow.alertMin"
          v-model:max="activeRow.alertMax"
          v-model:color="activeRow.alertColor"
          @change="updateRowAlert(activeRow)"
        />
      </div>
    </InspectorSection>

    <!-- 卡片外观样式 -->
    <InspectorSection :title="t('props.sectionCardStyle')" collapsed>
      <a-form :model="form" auto-label-width label-align="left" size="mini">
        <a-form-item :label="t('props.borderColor')">
          <ColorPicker v-model="form.color" hide-reset @change="updateCardStyle('color')" />
        </a-form-item>
        <a-form-item :label="t('props.fillBg')">
          <ColorPicker v-model="form.background" hide-reset @change="updateCardStyle('background')" />
        </a-form-item>
        <a-form-item :label="t('props.showBorder')">
          <a-switch v-model="form.hasBorder" size="small" @change="updateCardStyle('hasBorder')" />
        </a-form-item>
        <a-form-item :label="t('props.borderRadius')">
          <a-input-number
            v-model="form.borderRadius"
            :min="0"
            :max="1"
            :step="0.02"
            hide-button
            @change="updateCardStyle('borderRadius')"
          />
        </a-form-item>
        <a-form-item :label="t('props.opacity')">
          <a-slider
            v-model="form.globalAlpha"
            :min="0"
            :max="1"
            :step="0.01"
            @change="updateCardStyle('globalAlpha')"
          />
        </a-form-item>
      </a-form>
    </InspectorSection>

    <!-- 卡片位置与尺寸 -->
    <InspectorSection :title="t('props.sectionCardLayout')" collapsed>
      <div grid="~ cols-2 gap-2" mb-3>
        <a-input-number v-model="form.x" size="mini" hide-button @change="changeRect('x')">
          <template #prefix>
            <span op50 text-11px font-mono>X</span>
          </template>
        </a-input-number>
        <a-input-number v-model="form.y" size="mini" hide-button @change="changeRect('y')">
          <template #prefix>
            <span op50 text-11px font-mono>Y</span>
          </template>
        </a-input-number>
        <a-input-number
          v-model="form.width"
          size="mini"
          hide-button
          :min="1"
          @change="changeRect('width')"
        >
          <template #prefix>
            <span op50 text-11px font-mono>W</span>
          </template>
        </a-input-number>
        <a-input-number
          v-model="form.height"
          size="mini"
          hide-button
          :min="1"
          @change="changeRect('height')"
        >
          <template #prefix>
            <span op50 text-11px font-mono>H</span>
          </template>
        </a-input-number>
      </div>
    </InspectorSection>
  </div>
</template>

<style scoped>
.group-row-list {
  scrollbar-gutter: stable;
}

.group-row-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  color: inherit;
  border: 1px solid var(--c-border-base);
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
  transition:
    background-color 140ms ease,
    border-color 140ms ease,
    transform 100ms var(--ease-out-expo);
}

.group-row-item:hover {
  background: var(--c-hover);
}

.group-row-item:active {
  transform: scale(0.99);
}

.group-row-item.active {
  border-color: var(--c-accent);
  background: var(--c-accent-soft);
}
</style>
