<script setup lang="ts">
import type { FileItem } from '@arco-design/web-vue/es/upload/interfaces'
import type { Pen } from '@meta2d/core'

import { designPen } from '~/runtime/design'
import { resetBinding } from '~/runtime/telemetry'
import type { ExtendedPen } from '~/types'

defineOptions({ name: 'PropsEquip' })

const { equipOptions } = useDeviceCatalog()
const { t } = useI18n()
const { selections } = useSelection()

interface EquipForm {
  equipId: string
  id: string
  x: number
  y: number
  width: number
  height: number
  image: string
  sourceKey: string
}

const form = reactive<EquipForm>({
  equipId: '',
  id: '',
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  image: '',
  sourceKey: '',
})

function getPen() {
  const pen = selections.pen as Pen
  if (!pen) {
    return
  }

  form.equipId = ''

  const tags = pen.tags || []
  if (tags.includes('hasEquipId') && tags.length === 2) {
    form.equipId = tags[0] || ''
  }

  form.id = pen.id || ''

  const rect = meta2d.getPenRect(pen)
  if (rect) {
    form.x = Math.round(rect.x || 0)
    form.y = Math.round(rect.y || 0)
    form.width = Math.round(rect.width || 0)
    form.height = Math.round(rect.height || 0)
  }

  form.sourceKey = (pen as ExtendedPen).sourceKey || ''
  form.image = designPen(meta2d, pen).image || ''
}

watch(() => selections.pen?.id, getPen)

const hasSelectedEquip = computed(() => {
  const equipId = form.equipId || ''
  if (equipId === '') {
    return false
  }
  return equipOptions.value.some(i => i.value === equipId)
})

function changeValue(prop: keyof EquipForm) {
  if (prop === 'sourceKey') {
    form.sourceKey = form.sourceKey.trim()
    resetBinding(meta2d, meta2d.store.pens[form.id])
  }
  if (prop === 'equipId') {
    meta2d.setValue({ id: form.id, dataId: form.equipId, tags: [form.equipId, 'hasEquipId'] } as ExtendedPen, { render: true })
    return
  }
  const v: Record<string, unknown> = { id: form.id }
  v[prop] = form[prop]
  meta2d.setValue(v as Pen, { render: true })
}

function changeRect(prop: 'x' | 'y' | 'width' | 'height') {
  const v: Record<string, unknown> = { id: form.id }
  v[prop] = form[prop]
  meta2d.setValue(v as Pen, { render: true })
}

async function onBgImageChange(_: FileItem[], currentFile: FileItem) {
  if (!currentFile.file) {
    return
  }
  const imageUrl = (await readImage(currentFile.file))?.src
  if (!imageUrl) return
  form.sourceKey = ''
  resetBinding(meta2d, meta2d.store.pens[form.id])
  form.image = imageUrl
  meta2d.setValue({ id: form.id, image: imageUrl, machineKind: undefined, sourceKey: undefined, statusKey: undefined, stateRules: undefined } as ExtendedPen)
  Message.success(t('sidebar.uploadSuccess'))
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
      <div i-lucide:cpu text-accent text-base />
      <span>{{ t('props.equipTitle') }}</span>
    </div>

    <a-form :model="form" auto-label-width label-align="left" size="mini">
      <InspectorSection :title="t('props.sectionBinding')">
        <a-form-item :label="t('props.device')" name="equipId">
          <a-select v-model="form.equipId" @change="changeValue('equipId')">
            <a-option v-if="form.equipId && !hasSelectedEquip" :value="form.equipId" :label="form.equipId" />
            <a-option v-for="item in equipOptions" :key="item.value" :value="item.value" :label="item.label" />
          </a-select>
        </a-form-item>

        <a-form-item v-if="(selections.pen as ExtendedPen)?.machineKind" :label="t('data.key')">
          <a-input v-model="form.sourceKey" placeholder="P101" @change="changeValue('sourceKey')" />
        </a-form-item>
        <PropsEquipAutoCreatePoints v-if="!form.equipId || hasSelectedEquip" :equip-id="form.equipId" :has-selected-equip="hasSelectedEquip" />
      </InspectorSection>
      <InspectorSection :title="t('props.sectionStyle')" collapsed>
        <a-form-item :label="t('props.bgImage')" name="image">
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
                  <span i-lucide:camera text-16px hover:text-primary />
                </template>
              </a-upload>
            </template>
            <img v-show="form.image" :src="form.image" h-full w-full>
          </a-avatar>
        </a-form-item>
      </InspectorSection>
    </a-form>

    <StateRules v-if="(selections.pen as ExtendedPen)?.machineKind" target="machine" />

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
