<script lang="ts" setup>
import type { Pen } from '@meta2d/core'

import type { ExtendedPen } from '~/types'

defineOptions({ name: 'PropsLine' })

const { t, graphicLabel } = useI18n()
const { selections } = useSelection()

const lineDashes = [undefined, [5, 5]]
const animateLineDash = [undefined, [5, 5], undefined] // 虚线段，lineAnimateType : 1 有效

const arrowOptions = [
  { label: '无 / None', value: '' },
  { label: '实心三角', value: 'triangleSolid' },
  { label: '空心三角', value: 'triangle' },
  { label: '实心菱形', value: 'diamondSolid' },
  { label: '空心菱形', value: 'diamond' },
  { label: '实心圆', value: 'circleSolid' },
  { label: '空心圆', value: 'circle' },
  { label: '单线箭头', value: 'line' },
]

interface LineForm {
  id: string
  x: number
  y: number
  width: number
  height: number
  lineName: string
  fromArrow: string
  toArrow: string
  color: string
  lineWidth: number
  dash: number
  globalAlpha: number
  text: string
  textColor: string
  lineAnimateType?: number
  animateSpan?: number
  animateColor: string
  animateLineWidth?: number
  animateDotSize?: number
  animateReverse?: boolean
  animateCycle?: number
  autoPlay?: boolean
}

const form = reactive<LineForm>({
  id: '',
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  // 连线样式
  lineName: 'curve',
  fromArrow: '',
  toArrow: '',
  color: '',
  lineWidth: 1,
  dash: 0,
  globalAlpha: 1,
  text: '',
  textColor: '',
  // 动画
  lineAnimateType: undefined,
  animateSpan: undefined,
  animateColor: '',
  animateLineWidth: undefined,
  animateDotSize: undefined,
  animateReverse: undefined,
  animateCycle: undefined,
  autoPlay: undefined,
})

function getPen() {
  const pen = selections.pen
  if (!pen) {
    return
  }

  form.id = pen.id || ''
  form.lineName = pen.lineName || 'curve'
  form.fromArrow = pen.fromArrow || ''
  form.toArrow = pen.toArrow || ''
  form.color = pen.color || ''
  form.lineWidth = pen.lineWidth ?? 1
  form.dash = (pen as ExtendedPen).dash || (pen.lineDash?.length ? 1 : 0)
  form.globalAlpha = pen.globalAlpha ?? 1
  form.text = pen.text || ''
  form.textColor = pen.textColor || ''
  // 动画
  form.lineAnimateType = pen.lineAnimateType
  form.animateSpan = pen.animateSpan || 1
  form.animateColor = pen.animateColor || ''
  form.animateDotSize = pen.animateDotSize
  form.animateReverse = pen.animateReverse ?? false
  form.animateCycle = pen.animateCycle === Number.POSITIVE_INFINITY ? undefined : pen.animateCycle
  form.animateLineWidth = pen.animateLineWidth
  form.autoPlay = pen.autoPlay ?? false

  const rect = meta2d.getPenRect(pen as Pen)
  if (rect) {
    form.x = Math.round(rect.x || 0)
    form.y = Math.round(rect.y || 0)
    form.width = Math.round(rect.width || 0)
    form.height = Math.round(rect.height || 0)
  }
}

watch(() => selections.pen?.id, getPen)

function changeLineType() {
  if (!selections.pen || !meta2d) {
    return
  }
  meta2d.updateLineType(selections.pen as Pen, form.lineName)
  meta2d.render()
}

function changeValue(prop: keyof LineForm) {
  const v: Record<string, unknown> = { id: form.id }
  v[prop] = form[prop]

  if (prop === 'dash') {
    v.lineDash = lineDashes[form.dash]
  }

  if (prop === 'lineAnimateType') {
    // 圆点需要清除动画线宽，不然会影响圆点大小
    if (form.lineAnimateType === 2) {
      v.animateLineWidth = undefined
    }

    if (form.lineAnimateType !== undefined) {
      v.animateLineDash = animateLineDash[form.lineAnimateType]
    }
  }

  meta2d.setValue(v as Pen, { render: true })
}

function changeRect(prop: keyof LineForm) {
  const v: Record<string, unknown> = { id: form.id }
  v[prop] = form[prop]
  meta2d.setValue(v as Pen, { render: true })
}

function startAnimate() {
  if (selections.pen) {
    meta2d.startAnimate(selections.pen.id)
  }
}

function pauseAnimate() {
  if (selections.pen) {
    meta2d.pauseAnimate(selections.pen.id)
  }
}

function stopAnimate() {
  if (selections.pen) {
    meta2d.stopAnimate(selections.pen.id)
  }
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
      <div i-lucide:spline text-accent text-base />
      <span>{{ t('props.lineTitle') }}</span>
    </div>

    <!-- 连线样式 -->
    <InspectorSection :title="t('props.sectionLine')">
      <a-form :model="form" auto-label-width label-align="left" size="mini">
        <a-form-item :label="t('props.lineType')" name="lineName">
          <a-select v-model="form.lineName" @change="changeLineType">
            <a-option value="curve" :label="graphicLabel('曲线')" />
            <a-option value="polyline" :label="graphicLabel('折线')" />
            <a-option value="line" :label="graphicLabel('直线')" />
            <a-option value="mind" :label="graphicLabel('脑图线')" />
          </a-select>
        </a-form-item>

        <a-form-item :label="t('props.fromArrow')" name="fromArrow">
          <a-select v-model="form.fromArrow" @change="changeValue('fromArrow')">
            <a-option v-for="opt in arrowOptions" :key="opt.value" :value="opt.value" :label="graphicLabel(opt.label)" />
          </a-select>
        </a-form-item>

        <a-form-item :label="t('props.toArrow')" name="toArrow">
          <a-select v-model="form.toArrow" @change="changeValue('toArrow')">
            <a-option v-for="opt in arrowOptions" :key="opt.value" :value="opt.value" :label="graphicLabel(opt.label)" />
          </a-select>
        </a-form-item>

        <a-form-item :label="t('props.borderColor')" name="color">
          <ColorPicker v-model="form.color" hide-reset @change="changeValue('color')" />
        </a-form-item>

        <a-form-item :label="t('props.lineStyle')" name="dash">
          <a-select v-model="form.dash" @change="changeValue('dash')">
            <a-option :key="0" :value="0" :label="t('props.solid')" />
            <a-option :key="1" :value="1" :label="t('props.dashed')" />
          </a-select>
        </a-form-item>

        <a-form-item :label="t('props.lineWidth')" name="lineWidth">
          <a-input-number
            v-model="form.lineWidth"
            hide-button
            :min="0"
            :max="20"
            @change="changeRect('lineWidth')"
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

        <a-form-item :label="t('props.textContent')" name="text">
          <a-input v-model="form.text" allow-clear @change="changeValue('text')" />
        </a-form-item>

        <a-form-item :label="t('props.textColor')" name="textColor">
          <ColorPicker v-model="form.textColor" hide-reset @change="changeValue('textColor')" />
        </a-form-item>
      </a-form>
    </InspectorSection>

    <!-- 流动动画 -->
    <InspectorSection :title="t('props.sectionAnimate')">
      <a-form :model="form" auto-label-width label-align="left" size="mini">
        <a-form-item :label="t('props.animateType')" name="lineAnimateType">
          <a-select v-model="form.lineAnimateType" @change="changeValue('lineAnimateType')">
            <a-option :key="0" :value="0" :label="t('props.animateWater')" />
            <a-option :key="1" :value="1" :label="t('props.animateDroplet')" />
            <a-option :key="2" :value="2" :label="t('props.animateDot')" />
          </a-select>
        </a-form-item>

        <a-form-item v-if="form.lineAnimateType === 2" :label="t('props.dotSize')" name="animateDotSize">
          <a-input-number
            v-model="form.animateDotSize"
            hide-button
            :min="6"
            placeholder=">= 6"
            @change="changeRect('animateDotSize')"
          />
        </a-form-item>

        <a-form-item v-else :label="t('props.animateLineWidth')" name="animateLineWidth">
          <a-input-number v-model="form.animateLineWidth" hide-button :min="0" @change="changeRect('animateLineWidth')" />
        </a-form-item>

        <a-form-item :label="t('props.animateSpeed')" name="animateSpan">
          <a-slider
            v-model="form.animateSpan"
            :min="0"
            :max="5"
            :step="1"
            @change="changeValue('animateSpan')"
          />
        </a-form-item>

        <a-form-item :label="t('props.animateColor')" name="animateColor">
          <ColorPicker v-model="form.animateColor" hide-reset @change="changeValue('animateColor')" />
        </a-form-item>

        <a-form-item :label="t('props.animateReverse')" name="animateReverse">
          <a-switch v-model="form.animateReverse" size="small" @change="changeValue('animateReverse')" />
        </a-form-item>

        <a-form-item :label="t('props.animateCycle')" name="animateCycle">
          <a-input-number
            v-model="form.animateCycle"
            hide-button
            :min="0"
            :placeholder="t('props.animateCyclePlaceholder')"
            @change="changeRect('animateCycle')"
          />
        </a-form-item>

        <a-form-item :label="t('props.autoPlay')" name="autoPlay">
          <a-switch v-model="form.autoPlay" size="small" @change="changeValue('autoPlay')" />
        </a-form-item>

        <div grid="~ cols-3 gap-1.5" mb-2>
          <a-button status="success" type="dashed" size="mini" @click="startAnimate">
            {{ t('props.play') }}
          </a-button>
          <a-button status="warning" type="dashed" size="mini" @click="pauseAnimate">
            {{ t('props.pause') }}
          </a-button>
          <a-button status="danger" type="dashed" size="mini" @click="stopAnimate">
            {{ t('props.stop') }}
          </a-button>
        </div>
      </a-form>
    </InspectorSection>

    <!-- 位置与尺寸 -->
    <InspectorSection :title="t('props.sectionLayout')" collapsed>
      <div grid="~ cols-2 gap-2">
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
        <a-input-number v-model="form.width" size="mini" hide-button @change="changeRect('width')">
          <template #prefix>
            <span op50 text-11px font-mono>W</span>
          </template>
        </a-input-number>
        <a-input-number v-model="form.height" size="mini" hide-button @change="changeRect('height')">
          <template #prefix>
            <span op50 text-11px font-mono>H</span>
          </template>
        </a-input-number>
      </div>
    </InspectorSection>
  </div>
</template>
