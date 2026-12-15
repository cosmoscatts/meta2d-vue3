<script setup lang="ts">
import type { Pen } from '@meta2d/core'

import { createPointOptions, equipOptions, signalInfoMap } from '~/constants'
import type { ExtendedPen, PointAlertConfig, SelectOption } from '~/types'

defineOptions({ name: 'PropsPoint' })

const { t } = useI18n()
const { selections } = useMeta2dSelection()
const { copy: copyText } = useClipboard()

interface PointForm {
  pointId: string
  equipId: string
  signalType: string
  pointLabel: string
  dataId: string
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
  if (tags.length && tags[0]) {
    if (equipOptions.some(i => i.value === tags[0])) {
      form.equipId = tags[0]
    }
  }
  if (tags.includes('hasPointId') && tags.length > 2) {
    form.pointId = tags[1] || ''
  }

  form.id = pen.id || ''
  form.dataId = (pen as ExtendedPen).dataId || ''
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

  const child = childIds.map(id => meta2d.findOne(id))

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
  form.signalBackground = child[6]?.background || '#00B42A'
  form.valueTextColor = child[3]?.textColor || ''
  form.signalType = signalOptions.find(i => i.label === child[2]?.text)?.value || ''

  form.hasBorder = child[0]?.lineWidth !== 0
}

watch(() => selections.pen?.id, getPen)

const pointOptions = ref<SelectOption[]>([])
watch(() => form.equipId, (n, o) => {
  if (equipOptions.some(i => i.value === n)) {
    pointOptions.value = createPointOptions(n) as SelectOption[]
    if (n && o) {
      form.pointId = ''
    }
  }
}, { immediate: true })

const hasSelectedEquip = computed(() => {
  const equipId = form.equipId || ''
  if (equipId === '') {
    return false
  }
  return equipOptions.some(i => i.value === equipId)
})

const lineDashes = [undefined, [5, 5]]

function copyDataId() {
  if (!form.dataId) {
    return
  }
  copyText(form.dataId)
  Message.success(t('props.dataIdCopied', { id: form.dataId }))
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
}

function updatePropByTag(prop: keyof PointForm) {
  const pen = selections.pen
  if (!pen) {
    return
  }
  const tagName = `__${pen.name}_${prop}`
  const pens = meta2d.find(tagName)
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

    if (prop === 'dash') {
      v.lineDash = lineDashes[form.dash]
    }

    meta2d.setValue(v as Pen)
  })
  meta2d.render()
}

function updateBorder(hasBorder: boolean) {
  const pen = selections.pen
  if (!pen) {
    return
  }
  const tagName = `__${pen.name}_border`
  const pens = meta2d.find(tagName)
  if (pens.length) {
    pens.forEach((p) => {
      const v = { id: p.id, lineWidth: hasBorder ? 1 : 0 }
      meta2d.setValue(v)
    })
  }
  meta2d.render()
}

function changeValue(prop: keyof PointForm) {
  const childIds = selections.pen?.children
  const child = (childIds ?? []).map(id => meta2d.findOne(id))
  if (prop === 'equipId') {
    meta2d.setValue({ id: form.id, tags: [form.equipId] }, { render: true })
    return
  }
  if (prop === 'hasBorder') {
    updateBorder(Boolean(form.hasBorder))
    return
  }
  if (prop === 'pointId') {
    const nextDataId = `${form.pointId}-${form.signalType}`
    form.dataId = nextDataId
    const label = pointOptions.value.find(i => i.value === form.pointId)?.label || ''
    form.pointLabel = label
    meta2d.setValue({
      id: form.id,
      dataId: nextDataId,
      layerName: label,
      tags: [form.equipId, form.pointId, 'hasPointId'],
    } as ExtendedPen)
    const labelChild = child[1]
    const valueChild = child[3]
    const timeChild = child[4]
    if (child.length === 7 && labelChild && valueChild && timeChild) {
      meta2d.setValue({ id: labelChild.id, text: label })
      meta2d.setValue({
        id: valueChild.id,
        tags: replaceTagBySuffix(valueChild.tags, '__value', `${nextDataId}__value`),
      })
      meta2d.setValue({
        id: timeChild.id,
        tags: replaceTagBySuffix(timeChild.tags, '__time', `${nextDataId}__time`),
      })
    }
    meta2d.render()
    return
  }
  if (prop === 'signalType') {
    const signalChild = child[2]
    const valueChild = child[3]
    const timeChild = child[4]
    const signalInfo = signalInfoMap[form.signalType]
    if (child.length !== 7 || !signalChild || !valueChild || !timeChild || !signalInfo) {
      return
    }
    const nextDataId = `${form.pointId}-${form.signalType}`
    form.dataId = nextDataId
    meta2d.setValue({ id: signalChild.id, text: signalInfo.nameText })
    meta2d.setValue({
      id: valueChild.id,
      text: signalInfo.valueText,
      tags: replaceTagBySuffix(valueChild.tags, '__value', `${nextDataId}__value`),
    })
    meta2d.setValue({
      id: timeChild.id,
      tags: replaceTagBySuffix(timeChild.tags, '__time', `${nextDataId}__time`),
    })
    meta2d.setValue({ id: form.id, dataId: nextDataId } as ExtendedPen)
    meta2d.render()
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
          :title="form.dataId"
        >
          {{ form.dataId }}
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
    <div
      text-11px
      font-semibold
      op60
      mb-2
      uppercase
      tracking-wider
    >
      {{ t('props.sectionBinding') }}
    </div>
    <a-form :model="form" auto-label-width label-align="left" size="mini">
      <a-form-item :label="t('props.pointLabel')" name="pointLabel">
        <a-input v-model="form.pointLabel" @change="updatePointLabel" />
      </a-form-item>

      <a-form-item :label="t('props.device')" name="equipId">
        <a-select v-model="form.equipId" @change="changeValue('equipId')">
          <a-option v-for="item in equipOptions" :key="item.value" :value="item.value" :label="item.label" />
        </a-select>
      </a-form-item>

      <a-form-item v-if="hasSelectedEquip" :label="t('props.point')" name="pointId">
        <a-select v-model="form.pointId" @change="changeValue('pointId')">
          <a-option v-for="item in pointOptions" :key="item.value" :value="item.value" :label="item.label" />
        </a-select>
      </a-form-item>

      <a-form-item :label="t('props.signalType')" name="signalType">
        <a-select v-model="form.signalType" @change="changeValue('signalType')">
          <a-option v-for="item in signalOptions" :key="item.value" :value="item.value" :label="item.label" />
        </a-select>
      </a-form-item>
    </a-form>

    <!-- 阈值告警规则 -->
    <div
      my-3
      p-2.5
      rounded-lg
      border="1 solid"
      :class="form.alertEnabled ? 'border-red-500/40 bg-red-500/5' : 'border-base bg-surface'"
    >
      <div flex items-center justify-between mb-2>
        <span
          text-xs
          font-semibold
          flex
          items-center
          gap-1.5
        >
          <span i-lucide:circle-alert :class="form.alertEnabled ? 'text-red-500' : 'op50'" />
          {{ t('props.sectionAlert') }}
        </span>
        <a-switch v-model="form.alertEnabled" size="small" @change="updateAlertConfig" />
      </div>

      <template v-if="form.alertEnabled">
        <div grid="~ cols-2 gap-2" mb-2>
          <a-input-number
            v-model="form.alertMin"
            size="mini"
            hide-button
            :placeholder="t('props.alertMin')"
            @change="updateAlertConfig"
          >
            <template #prefix>
              <span op50 text-10px>Min</span>
            </template>
          </a-input-number>
          <a-input-number
            v-model="form.alertMax"
            size="mini"
            hide-button
            :placeholder="t('props.alertMax')"
            @change="updateAlertConfig"
          >
            <template #prefix>
              <span op50 text-10px>Max</span>
            </template>
          </a-input-number>
        </div>

        <div
          flex
          items-center
          justify-between
          gap-3
          text-xs
          mb-2
        >
          <span op70 whitespace-nowrap shrink-0>{{ t('props.alertColor') }}</span>
          <ColorPicker v-model="form.alertColor" hide-reset @change="updateAlertConfig" />
        </div>

        <div text-10px op60 leading-relaxed>
          {{ t('props.alertHint') }}
        </div>
      </template>
    </div>

    <a-divider class="!my-2.5" />

    <!-- 外观样式 -->
    <div
      text-11px
      font-semibold
      op60
      mb-2
      uppercase
      tracking-wider
    >
      {{ t('props.sectionStyle') }}
    </div>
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

    <a-divider class="!my-2.5" />

    <!-- 位置与尺寸 -->
    <div
      text-11px
      font-semibold
      op60
      mb-2
      uppercase
      tracking-wider
    >
      {{ t('props.sectionLayout') }}
    </div>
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

    <a-divider class="!my-2.5" />

    <!-- 文本样式 -->
    <div
      text-11px
      font-semibold
      op60
      mb-2
      uppercase
      tracking-wider
    >
      {{ t('props.sectionText') }}
    </div>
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
  </div>
</template>
