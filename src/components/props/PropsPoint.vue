<script setup lang="ts">
import type { Pen } from '@meta2d/core'

import { findSignalKeyByLabel, SIGNAL_INFO_MAP, SIGNAL_OPTIONS } from '~/constants/signals'
import { LONG_SIGNAL_LAYOUT } from '~/graphics/measurementPoint'
import { designPen, editDesign } from '~/runtime/design'
import { clearThresholdAlert } from '~/runtime/telemetry'
import type { ExtendedPen, PointAlertConfig } from '~/types'

import AlertRule from './point/AlertRule.vue'

defineOptions({ name: 'PropsPoint' })

const { catalogPoint, createPointOptions, equipOptions } = useDeviceCatalog()
const { t, graphicLabel, isZh } = useI18n()
const { selections } = useSelection()
const { copy: copyText } = useClipboard()

interface PointForm {
  pointId: string
  equipId: string
  signalType: string
  pointLabel: string
  dataId: string
  sourceKey: string
  staleTimeout?: number
  unit?: string
  precision: number
  id: string
  x: number
  y: number
  width: number
  height: number
  color: string
  textColor: string
  fontFamily: string
  fontSize: number
  fontWeight: string
  fontStyle: string
  textAlign: string
  textBaseline: string
  background: string
  dash: number
  borderRadius: number
  globalAlpha: number
  signalBackground: string
  valueTextColor: string
  hasBorder?: boolean
  alertEnabled: boolean
  alertMin?: number
  alertMax?: number
  alertColor: string
}

const form = reactive<PointForm>({
  pointId: '',
  equipId: '',
  signalType: '',
  pointLabel: '',
  dataId: '',
  sourceKey: '',
  precision: 1,
  // Parent Pen
  id: '',
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  // 样式
  color: '',
  textColor: '',
  fontFamily: '',
  fontSize: 12,
  fontWeight: '',
  fontStyle: '',
  textAlign: 'center',
  textBaseline: 'middle',
  background: '',
  dash: 0,
  borderRadius: 0,
  globalAlpha: 1,
  signalBackground: '',
  valueTextColor: '',
  hasBorder: undefined,
  // 阈值告警配置
  alertEnabled: false,
  alertMin: undefined as number | undefined,
  alertMax: undefined as number | undefined,
  alertColor: '#F53F3F',
})

function getPen() {
  const pen = selections.pen
  if (!pen) {
    return
  }

  form.equipId = ''
  form.pointId = ''

  const tags = pen.tags || []
  if (tags.length && tags[0] && tags[0] !== 'hasPointId') form.equipId = tags[0]
  if (tags.includes('hasPointId') && tags.length > 2) {
    form.pointId = tags[1] || ''
  }

  form.id = pen.id || ''
  form.dataId = (pen as ExtendedPen).dataId || ''
  form.staleTimeout = (pen as ExtendedPen).staleTimeout
  form.sourceKey = (pen as ExtendedPen).sourceKey || ''
  form.unit = (pen as ExtendedPen).unit
  form.precision = (pen as ExtendedPen).precision ?? 1
  const rect = meta2d.getPenRect(pen as Pen)
  if (rect) {
    form.x = Math.round(rect.x || 0)
    form.y = Math.round(rect.y || 0)
    form.width = Math.round(rect.width || 0)
    form.height = Math.round(rect.height || 0)
  }

  // 读取告警规则
  const alertCfg = (pen as ExtendedPen).alertConfig
  form.alertEnabled = Boolean(alertCfg?.enabled)
  form.alertMin = alertCfg?.min
  form.alertMax = alertCfg?.max
  form.alertColor = alertCfg?.alertColor || '#F53F3F'

  const childIds = pen.children
  if (!childIds?.length || childIds.length !== 7) {
    return
  }

  const child = childIds.map(id => meta2d.store.pens[id] && designPen(meta2d, meta2d.store.pens[id]))

  form.pointLabel = child[1]?.text || ''
  form.color = child[0]?.color || ''
  form.textColor = child[1]?.textColor || ''
  form.fontFamily = child[1]?.fontFamily || ''
  form.fontSize = child[1]?.fontSize || 12
  form.fontWeight = child[1]?.fontWeight || ''
  form.fontStyle = child[1]?.fontStyle || ''
  form.background = child[0]?.background || ''
  form.dash = (child[0] as ExtendedPen | undefined)?.dash || 0
  form.borderRadius = child[0]?.borderRadius || 0
  form.globalAlpha = child[0]?.globalAlpha ?? 1
  form.textAlign = child[1]?.textAlign || 'center'
  form.textBaseline = child[1]?.textBaseline || 'middle'
  form.signalBackground = alertCfg?.normalColor || child[6]?.background || '#00B42A'
  form.valueTextColor = child[3]?.textColor || ''
  const signalText = child[2]?.text || ''
  form.signalType = findSignalKeyByLabel(signalText) || signalText

  form.hasBorder = child[0]?.lineWidth !== 0
}

watch(() => selections.pen?.id, getPen)

const pointOptions = computed(() => createPointOptions(form.equipId))

const hasSelectedEquip = computed(() => {
  const equipId = form.equipId || ''
  if (equipId === '') {
    return false
  }
  return equipOptions.value.some(i => i.value === equipId)
})

const lineDashes = [undefined, [5, 5]]

function copyDataId() {
  if (!form.dataId) {
    return
  }
  copyText(form.sourceKey || form.dataId)
  Message.success(t('props.dataIdCopied', { id: form.sourceKey || form.dataId }))
}

function updatePointLabel() {
  const childIds = selections.pen?.children
  if (!childIds || childIds.length !== 7) {
    return
  }
  const label = form.pointLabel.trim()
  meta2d.setValue({ id: childIds[1], text: label }, { render: false })
  meta2d.setValue({ id: form.id, layerName: label } as ExtendedPen, { render: true })
}

function updateAlertConfig() {
  const alertConfig: PointAlertConfig = {
    enabled: Boolean(form.alertEnabled),
    min: typeof form.alertMin === 'number' ? form.alertMin : undefined,
    max: typeof form.alertMax === 'number' ? form.alertMax : undefined,
    alertColor: form.alertColor || '#F53F3F',
    normalColor: form.signalBackground || '#00B42A',
  }
  meta2d.setValue({ id: form.id, alertConfig } as ExtendedPen, { render: false })
  if (!alertConfig.enabled) clearThresholdAlert(meta2d, meta2d.store.pens[form.id] as ExtendedPen)
  meta2d.render()
}

function selectedChildren(tagName: string) {
  const pen = selections.pen
  if (!pen) return []
  return (pen.children ?? []).map(id => meta2d.store.pens[id]).filter(child => child?.parentId === pen.id && child.tags?.includes(tagName))
}

function updatePropByTag(prop: keyof PointForm) {
  const pen = selections.pen
  if (!pen) {
    return
  }
  const tagName = `__${pen.name}_${prop}`
  const pens = selectedChildren(tagName)
  if (!pens.length) {
    return
  }
  pens.forEach((p) => {
    const v: Record<string, unknown> = { id: p.id }
    if (prop === 'signalBackground') {
      v.background = form[prop]
    } else if (prop === 'valueTextColor') {
      v.textColor = form[prop]
    } else {
      v[prop] = form[prop]
    }

    if (v.textColor) {
      v.activeTextColor = v.textColor
      v.hoverTextColor = v.textColor
    }
    if (prop === 'dash') {
      v.lineDash = lineDashes[form.dash]
    }

    editDesign(meta2d, v as Pen)
  })
  meta2d.render()
}

function updateBorder(hasBorder: boolean) {
  const pen = selections.pen
  if (!pen) {
    return
  }
  const tagName = `__${pen.name}_border`
  const pens = selectedChildren(tagName)
  if (pens.length) {
    pens.forEach((p) => {
      const v = { id: p.id, lineWidth: hasBorder ? 1 : 0 }
      meta2d.setValue(v)
    })
  }
  meta2d.render()
}

function updateBinding() {
  const children = selections.pen?.children
  if (!children || children.length !== 7) return
  form.sourceKey = form.sourceKey.trim()
  const dataId = form.dataId || (form.sourceKey ? 'custom-' + form.id : '')
  const point = meta2d.store.pens[form.id] as ExtendedPen
  if ((point.sourceKey || point.dataId) !== (form.sourceKey || dataId)) {
    clearThresholdAlert(meta2d, point, true)
  }
  const tags = dataId ? [form.equipId, form.pointId, 'hasPointId'] : [form.equipId]
  const patch = { id: form.id, tags, dataId, sourceKey: form.sourceKey, staleTimeout: form.staleTimeout ?? undefined, unit: form.unit, precision: form.precision }
  form.dataId = dataId
  meta2d.setValue(patch, { render: false })
  for (const [index, suffix] of [[3, '__value'], [4, '__time']] as const) {
    const pen = meta2d.findOne(children[index])
    if (!pen) continue
    const nextTags = dataId ? replaceTagBySuffix(pen.tags, suffix, dataId + suffix) : pen.tags?.filter(tag => !tag.endsWith(suffix))
    meta2d.setValue({ id: pen.id, tags: nextTags }, { render: false })
  }
  meta2d.render()
}

function changeValue(prop: keyof PointForm) {
  const childIds = selections.pen?.children
  const child = (childIds ?? []).map(id => meta2d.findOne(id))
  if (prop === 'equipId') {
    form.pointId = ''
    form.dataId = form.sourceKey = ''
    form.unit = undefined
    form.precision = 1
    updateBinding()
    return
  }
  if (prop === 'hasBorder') {
    updateBorder(Boolean(form.hasBorder))
    return
  }
  if (prop === 'pointId' || prop === 'signalType') {
    const spec = catalogPoint(form.equipId, form.pointId)
    if (prop === 'pointId') {
      form.signalType = spec?.signal || (spec ? 'T' : form.signalType || 'T')
      form.pointLabel = pointOptions.value.find(i => i.value === form.pointId)?.label || ''
      updatePointLabel()
    }
    form.signalType = form.signalType.trim()
    const signal = SIGNAL_INFO_MAP[form.signalType]
    if (child[2] && child[3]) {
      if (signal) {
        meta2d.setValue({ id: child[2].id, text: graphicLabel(signal.nameText), ...(!isZh.value && LONG_SIGNAL_LAYOUT.label) })
        if (!isZh.value && child[6]) meta2d.setValue({ id: child[6].id, ...LONG_SIGNAL_LAYOUT.dot })
        meta2d.setValue({ id: child[3].id, text: graphicLabel(signal.valueText) })
      } else if (form.signalType) {
        meta2d.setValue({ id: child[2].id, text: form.signalType, ...(!isZh.value && LONG_SIGNAL_LAYOUT.label) })
        if (!isZh.value && child[6]) meta2d.setValue({ id: child[6].id, ...LONG_SIGNAL_LAYOUT.dot })
        const customPlaceholder = form.unit ? `-- ${form.unit}` : '--'
        meta2d.setValue({ id: child[3].id, text: customPlaceholder })
      }
    }
    if (form.pointId && form.equipId) {
      const matched = spec && (spec.signal ?? 'T') === form.signalType ? spec : undefined
      form.dataId = `${form.pointId}-${form.signalType || 'T'}`
      form.sourceKey = matched?.id || ''
      form.unit = matched?.unit
      form.precision = matched?.precision ?? 1
    }
    updateBinding()
    return
  }
  updatePropByTag(prop)
}

function changeRect(prop: 'x' | 'y' | 'width' | 'height') {
  const v: Record<string, unknown> = { id: form.id }
  v[prop] = form[prop]
  meta2d.setValue(v as Pen, { render: true })
}

function toggleBold() {
  form.fontWeight = form.fontWeight === 'bold' ? '' : 'bold'
  changeValue('fontWeight')
}

function toggleItalic() {
  form.fontStyle = form.fontStyle === 'italic' ? '' : 'italic'
  changeValue('fontStyle')
}

usePenLifecycleEvents(getPen)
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
      <div i-lucide:activity text-accent text-base />
      <span>{{ t('props.pointTitle') }}</span>
    </div>

    <!-- 实时绑定标识（一键复制对接后端 WS/MQTT/HTTP） -->
    <div
      v-if="form.dataId"
      mb-3
      px-2.5
      py-2
      rounded-lg
      border="1 solid"
      border-base
      bg-surface
      flex
      items-center
      justify-between
      gap-2
    >
      <div min-w-0>
        <div text-10px op50 uppercase tracking-wider>
          dataId
        </div>
        <div
          font-mono
          text-11px
          text-accent
          font-medium
          truncate
          :title="form.sourceKey || form.dataId"
        >
          {{ form.sourceKey || form.dataId }}
        </div>
      </div>
      <a-tooltip :content="t('props.copyDataId')">
        <button
          type="button"
          icon-button-sm
          shrink-0
          op70
          hover:op100
          @click="copyDataId"
        >
          <div i-lucide:copy text-xs />
        </button>
      </a-tooltip>
    </div>

    <!-- 数据绑定 -->
    <InspectorSection :title="t('props.sectionBinding')">
      <a-form :model="form" auto-label-width label-align="left" size="mini">
        <a-form-item :label="t('props.pointLabel')" name="pointLabel">
          <a-input v-model="form.pointLabel" @change="updatePointLabel" />
        </a-form-item>

        <a-form-item :label="t('props.device')" name="equipId">
          <a-select v-model="form.equipId" @change="changeValue('equipId')">
            <a-option v-if="form.equipId && !hasSelectedEquip" :value="form.equipId" :label="form.equipId" />
            <a-option v-for="item in equipOptions" :key="item.value" :value="item.value" :label="item.label" />
          </a-select>
        </a-form-item>

        <a-form-item v-if="hasSelectedEquip" :label="t('props.point')" name="pointId">
          <a-select v-model="form.pointId" @change="changeValue('pointId')">
            <a-option v-for="item in pointOptions" :key="item.value" :value="item.value" :label="item.label" />
          </a-select>
        </a-form-item>

        <a-form-item :label="t('props.signalType')" name="signalType">
          <a-select
            v-model="form.signalType"
            allow-create
            allow-search
            :placeholder="t('props.signalPlaceholder')"
            @change="changeValue('signalType')"
          >
            <a-option
              v-if="form.signalType && !SIGNAL_INFO_MAP[form.signalType]"
              :value="form.signalType"
              :label="form.signalType"
            />
            <a-option v-for="item in SIGNAL_OPTIONS" :key="item.value" :value="item.value" :label="graphicLabel(item.label)" />
          </a-select>
        </a-form-item>
        <a-form-item :label="t('data.key')">
          <a-input v-model="form.sourceKey" :placeholder="form.dataId || 'P101.T'" @change="updateBinding" />
        </a-form-item>
        <a-form-item :label="t('state.timeout')">
          <a-input-number
            v-model="form.staleTimeout"
            :min="0"
            :max="86400"
            :precision="0"
            allow-clear
            :placeholder="t('state.inherit')"
            @change="updateBinding"
          />
        </a-form-item>
        <a-form-item :label="t('data.unit')">
          <div grid="~ cols-[minmax(0,1fr)_52px] gap-1.5" w-full>
            <a-input
              v-model="form.unit"
              :placeholder="t('data.auto')"
              @change="updateBinding"
            />
            <a-input-number
              v-model="form.precision"
              hide-button
              :min="0"
              :max="6"
              :precision="0"
              :title="t('data.precision')"
              @change="updateBinding"
            />
          </div>
        </a-form-item>
      </a-form>

      <AlertRule
        v-model:enabled="form.alertEnabled"
        v-model:min="form.alertMin"
        v-model:max="form.alertMax"
        v-model:color="form.alertColor"
        @change="updateAlertConfig"
      />
    </InspectorSection>

    <!-- 外观样式 -->
    <InspectorSection :title="t('props.sectionStyle')" collapsed>
      <a-form :model="form" auto-label-width label-align="left" size="mini">
        <a-form-item :label="t('props.borderColor')" name="color">
          <ColorPicker v-model="form.color" hide-reset @change="changeValue('color')" />
        </a-form-item>

        <a-form-item :label="t('props.fillBg')" name="background">
          <ColorPicker v-model="form.background" hide-reset @change="changeValue('background')" />
        </a-form-item>

        <a-form-item :label="t('props.signalDotColor')" name="signalBackground">
          <ColorPicker v-model="form.signalBackground" hide-reset @change="changeValue('signalBackground')" />
        </a-form-item>

        <a-form-item :label="t('props.valueColor')" name="valueTextColor">
          <ColorPicker v-model="form.valueTextColor" hide-reset @change="changeValue('valueTextColor')" />
        </a-form-item>

        <a-form-item :label="t('props.showBorder')" name="hasBorder">
          <a-switch v-model="form.hasBorder" size="small" @change="changeValue('hasBorder')" />
        </a-form-item>

        <a-form-item :label="t('props.borderRadius')" name="borderRadius">
          <a-input-number
            v-model="form.borderRadius"
            :min="0"
            :max="1"
            :step="0.05"
            hide-button
            @change="changeValue('borderRadius')"
          />
        </a-form-item>

        <a-form-item :label="t('props.opacity')" name="globalAlpha">
          <a-slider
            v-model="form.globalAlpha"
            :min="0"
            :max="1"
            :step="0.01"
            @change="changeValue('globalAlpha')"
          />
        </a-form-item>
      </a-form>
    </InspectorSection>

    <!-- 位置与尺寸 -->
    <InspectorSection :title="t('props.sectionLayout')" collapsed>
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

    <!-- 文本样式 -->
    <InspectorSection :title="t('props.sectionText')" collapsed>
      <a-form :model="form" auto-label-width label-align="left" size="mini">
        <a-form-item :label="t('props.textColor')" name="textColor">
          <ColorPicker v-model="form.textColor" hide-reset @change="changeValue('textColor')" />
        </a-form-item>

        <a-form-item :label="t('props.fontSize')" name="fontSize">
          <a-input-number
            v-model="form.fontSize"
            :min="8"
            :max="72"
            hide-button
            @change="changeValue('fontSize')"
          >
            <template #suffix>
              px
            </template>
          </a-input-number>
        </a-form-item>

        <a-form-item :label="t('props.fontStyle')">
          <div flex items-center gap-1>
            <button
              type="button"
              icon-button-sm
              px-2
              font-bold
              :class="{ 'bg-primary/15! text-primary border-primary!': form.fontWeight === 'bold' }"
              @click="toggleBold"
            >
              B
            </button>
            <button
              type="button"
              icon-button-sm
              px-2
              italic
              font-serif
              :class="{ 'bg-primary/15! text-primary border-primary!': form.fontStyle === 'italic' }"
              @click="toggleItalic"
            >
              I
            </button>
          </div>
        </a-form-item>
      </a-form>
    </InspectorSection>
  </div>
</template>
