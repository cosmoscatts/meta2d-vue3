<script setup lang="ts">
import type { FileItem } from '@arco-design/web-vue/es/upload/interfaces'
import type { Pen } from '@meta2d/core'

import { equipOptions } from '~/constants'
import type { ExtendedPen } from '~/types'

defineOptions({ name: 'PropsEquip' })

const { t } = useI18n()
const { selections } = useMeta2dSelection()

interface EquipForm {
  equipId: string
  id: string
  x: number
  y: number
  width: number
  height: number
  image: string
}

const form = reactive<EquipForm>({
  equipId: '',
  id: '',
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  image: '',
})

function getPen() {
  const pen = selections.pen as Pen
  if (!pen) {
    return
  }

  form.equipId = ''

  const tags = pen.tags || []
  if (tags.includes('hasEquipId') && tags.length === 2) {
    if (equipOptions.some(i => i.value === tags[0])) {
      form.equipId = tags[0] || ''
    }
  }

  form.id = pen.id || ''

  const rect = meta2d.getPenRect(pen)
  if (rect) {
    form.x = Math.round(rect.x || 0)
    form.y = Math.round(rect.y || 0)
    form.width = Math.round(rect.width || 0)
    form.height = Math.round(rect.height || 0)
  }

  form.image = pen.image || ''
}

watch(() => selections.pen?.id, getPen)

const hasSelectedEquip = computed(() => {
  const equipId = form.equipId || ''
  if (equipId === '') {
    return false
  }
  return equipOptions.some(i => i.value === equipId)
})

function changeValue(prop: keyof EquipForm) {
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
  const imageUrl = await getFileBase64(currentFile.file)
  form.image = imageUrl
  changeValue('image')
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
      <a-form-item :label="t('props.device')" name="equipId">
        <a-select v-model="form.equipId" @change="changeValue('equipId')">
          <a-option v-for="item in equipOptions" :key="item.value" :value="item.value" :label="item.label" />
        </a-select>
      </a-form-item>

      <PropsEquipAutoCreatePoints :equip-id="form.equipId" :has-selected-equip="hasSelectedEquip" />

      <a-divider class="!my-2.5" />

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
                <IconCamera text-16px hover:text-primary />
              </template>
            </a-upload>
          </template>
          <img v-show="form.image" :src="form.image" h-full w-full>
        </a-avatar>
      </a-form-item>
    </a-form>

    <a-divider class="!my-2.5" />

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
  </div>
</template>
