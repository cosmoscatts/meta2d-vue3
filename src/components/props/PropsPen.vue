<script lang="ts" setup>
import type { FileItem } from '@arco-design/web-vue/es/upload/interfaces'
import type { Pen } from '@meta2d/core'

import { designPen, editDesign } from '~/runtime/design'
import type { ExtendedPen } from '~/types'

defineOptions({ name: 'PropsPen' })

const { t } = useI18n()
const { selections } = useSelection()

interface PenForm {
  id: string
  x: number
  y: number
  width: number
  height: number
  rotate: number
  text: string
  color: string
  lineWidth: number
  textColor: string
  fontFamily: string
  fontSize: number
  lineHeight: number
  fontWeight: string
  fontStyle: string
  background: string
  dash: number
  borderRadius: number
  globalAlpha: number
  textAlign: 'left' | 'center' | 'right'
  textBaseline: 'top' | 'middle' | 'bottom'
  image: string
}

const form = reactive<PenForm>({
  id: '',
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  rotate: 0,
  // 样式
  text: '',
  color: '',
  lineWidth: 1,
  textColor: '',
  fontFamily: '',
  fontSize: 12,
  lineHeight: 1.5,
  fontWeight: '',
  fontStyle: '',
  background: '',
  dash: 0,
  borderRadius: 0,
  globalAlpha: 1,
  textAlign: 'center',
  textBaseline: 'middle',
  image: '',
})

const canAddBgImageNames = ['square', 'rectangle', 'circle', 'triangle', 'diamond', 'pentagon', 'hexagon', 'pentagram']
const showAddBgImage = computed(() => {
  const pen = selections.pen
  if (!pen || !pen.name?.length) {
    return false
  }
  return canAddBgImageNames.includes(pen.name)
})

function getPen() {
  const pen = selections.pen && designPen(meta2d, selections.pen as Pen)
  if (!pen) {
    return
  }
  form.id = pen.id || ''
  form.text = pen.text || ''
  form.color = pen.color || ''
  form.lineWidth = pen.lineWidth ?? 1
  form.rotate = Math.round(pen.rotate || 0)
  form.textColor = pen.textColor || ''
  form.fontFamily = pen.fontFamily || ''
  form.fontSize = pen.fontSize || 12
  form.lineHeight = pen.lineHeight || 1.5
  form.fontWeight = pen.fontWeight || ''
  form.fontStyle = pen.fontStyle || ''
  form.background = pen.background || ''
  form.dash = (pen as ExtendedPen).dash || 0
  form.borderRadius = pen.borderRadius || 0
  form.globalAlpha = pen.globalAlpha ?? 1
  form.textAlign = (pen.textAlign as PenForm['textAlign']) || 'center'
  form.textBaseline = (pen.textBaseline as PenForm['textBaseline']) || 'middle'

  const rect = meta2d.getPenRect(pen as Pen)
  if (rect) {
    form.x = Math.round(rect.x || 0)
    form.y = Math.round(rect.y || 0)
    form.width = Math.round(rect.width || 0)
    form.height = Math.round(rect.height || 0)
  }

  if (showAddBgImage.value) {
    form.image = pen.image || ''
  }
}

watch(() => selections.pen?.id, getPen)

const lineDashes = [undefined, [5, 5]]

function changeValue(prop: keyof PenForm) {
  const v: Record<string, unknown> = { id: form.id }
  v[prop] = form[prop]
  if (prop === 'dash') {
    v.lineDash = lineDashes[form.dash]
  }

  editDesign(meta2d, v as Pen)
  meta2d.render()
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

function setTextAlign(align: 'left' | 'center' | 'right') {
  form.textAlign = align
  changeValue('textAlign')
}

function setTextBaseline(baseline: 'top' | 'middle' | 'bottom') {
  form.textBaseline = baseline
  changeValue('textBaseline')
}

async function onBgImageChange(_: FileItem[], currentFile: FileItem) {
  if (!currentFile.file) {
    return
  }
  const imageUrl = (await readImage(currentFile.file))?.src
  if (!imageUrl) return
  form.image = imageUrl
  changeValue('image')
  Message.success(t('sidebar.uploadSuccess'))
}

function removeBgImage() {
  useConfirm({
    title: t('msg.clearTitle'),
    content: t('sidebar.deleteBgImageConfirm'),
    ok() {
      form.image = ''
      changeValue('image')
      Message.success(t('sidebar.deleteSuccess'))
    },
  })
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
      <div i-lucide:hexagon text-accent text-base />
      <span>{{ t('props.penTitle') }}</span>
    </div>

    <!-- 位置与尺寸 2x2 紧凑网格 -->
    <InspectorSection :title="t('props.sectionLayout')">
      <div grid="~ cols-2 gap-2" mb-2>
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
      <div mb-3>
        <a-input-number v-model="form.rotate" size="mini" hide-button @change="changeValue('rotate')">
          <template #prefix>
            <span op50 text-11px>{{ t('props.rotate') }}</span>
          </template>
          <template #suffix>
            <span op50 text-11px>°</span>
          </template>
        </a-input-number>
      </div>
    </InspectorSection>

    <!-- 外观样式 -->
    <StateRules v-if="!selections.pen?.children?.length" target="shape" />

    <InspectorSection :title="t('props.sectionStyle')">
      <a-form :model="form" auto-label-width label-align="left" size="mini">
        <a-form-item :label="t('props.borderColor')" name="color">
          <ColorPicker v-model="form.color" hide-reset @change="changeValue('color')" />
        </a-form-item>

        <a-form-item :label="t('props.fillBg')" name="background">
          <ColorPicker v-model="form.background" hide-reset @change="changeValue('background')" />
        </a-form-item>

        <a-form-item :label="t('props.lineWidth')" name="lineWidth">
          <a-input-number
            v-model="form.lineWidth"
            :min="0"
            :max="20"
            hide-button
            @change="changeValue('lineWidth')"
          />
        </a-form-item>

        <a-form-item :label="t('props.lineStyle')" name="dash">
          <a-select v-model="form.dash" @change="changeValue('dash')">
            <a-option :key="0" :value="0" :label="t('props.solid')" />
            <a-option :key="1" :value="1" :label="t('props.dashed')" />
          </a-select>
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

        <a-form-item v-if="showAddBgImage" :label="t('props.bgImage')" name="image">
          <a-avatar :size="84" shape="square" trigger-type="mask" border="1.5 [var(--color-neutral-5)] dashed">
            <template #trigger-icon>
              <a-upload
                :auto-upload="false"
                list-type="picture-card"
                :show-file-list="false"
                @change="onBgImageChange"
                @before-upload="checkImageBeforeUpload"
              >
                <template #upload-button>
                  <span i-lucide:camera mr3 text-16px hover:text-primary />
                </template>
              </a-upload>
              <span i-lucide:trash-2 text-16px hover:text-primary @click="removeBgImage" />
            </template>
            <img v-show="form.image" :src="form.image" h-full w-full>
          </a-avatar>
        </a-form-item>
      </a-form>
    </InspectorSection>

    <!-- 文本样式 -->
    <InspectorSection :title="t('props.sectionText')" collapsed>
      <a-form :model="form" auto-label-width label-align="left" size="mini">
        <a-form-item :label="t('props.textContent')" name="text">
          <a-textarea v-model="form.text" :auto-size="{ minRows: 2, maxRows: 4 }" @change="changeValue('text')" />
        </a-form-item>

        <a-form-item :label="t('props.textColor')" name="textColor">
          <ColorPicker v-model="form.textColor" hide-reset @change="changeValue('textColor')" />
        </a-form-item>

        <a-form-item :label="t('props.fontFamily')" name="fontFamily">
          <a-select v-model="form.fontFamily" @change="changeValue('fontFamily')">
            <a-option key="normal" value="" :label="t('props.defaultFont')" />
            <a-option key="Inter" value="Inter" label="Inter" />
            <a-option key="微软雅黑" value="微软雅黑" label="微软雅黑" />
            <a-option key="宋体" value="宋体" label="宋体" />
            <a-option key="黑体" value="黑体" label="黑体" />
            <a-option key="楷体" value="楷体" label="楷体" />
          </a-select>
        </a-form-item>

        <a-form-item :label="t('props.fontSize')" name="fontSize">
          <a-input-number
            v-model="form.fontSize"
            :min="8"
            :max="120"
            hide-button
            @change="changeValue('fontSize')"
          >
            <template #suffix>
              px
            </template>
          </a-input-number>
        </a-form-item>

        <!-- 字重 + 水平/垂直对齐图标按钮组 -->
        <a-form-item :label="t('props.fontStyle')">
          <div flex="~ col" gap-1.5 w-full>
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
              <div w-1px h-14px bg="gray/30" mx-0.5 />
              <button
                v-for="item in ([['left', 'i-lucide:align-left'], ['center', 'i-lucide:align-center'], ['right', 'i-lucide:align-right']] as const)"
                :key="item[0]"
                type="button"
                icon-button-sm
                flex
                items-center
                justify-center
                :class="{ 'bg-primary/15! text-primary border-primary!': form.textAlign === item[0] }"
                @click="setTextAlign(item[0])"
              >
                <div :class="item[1]" />
              </button>
            </div>
            <div flex items-center gap-1>
              <button
                v-for="item in ([['top', 'i-lucide:align-start-horizontal'], ['middle', 'i-lucide:align-center-horizontal'], ['bottom', 'i-lucide:align-end-horizontal']] as const)"
                :key="item[0]"
                type="button"
                icon-button-sm
                flex
                items-center
                justify-center
                :class="{ 'bg-primary/15! text-primary border-primary!': form.textBaseline === item[0] }"
                @click="setTextBaseline(item[0])"
              >
                <div :class="item[1]" />
              </button>
            </div>
          </div>
        </a-form-item>
      </a-form>
    </InspectorSection>
  </div>
</template>

<style scoped>
:deep(.arco-avatar) {
  background-color: transparent !important;
}
</style>
