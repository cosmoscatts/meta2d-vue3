<script setup lang="ts">
import type { FileItem } from '@arco-design/web-vue/es/upload/interfaces'
import { s8 } from '@meta2d/core'

import { DEFAULT_EQUIPS } from '~/constants'
import type { CustomEquipItem } from '~/types'

defineOptions({ name: 'EquipList' })

const STORAGE_KEY = 'meta2d-custom-equips'
const { t } = useI18n()

function loadCustomEquips(): CustomEquipItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return []
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const customEquips = ref<CustomEquipItem[]>(loadCustomEquips())

function persistCustomEquips() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customEquips.value))
  } catch (err) {
    console.warn('Failed to persist custom equipment:', err)
  }
}

async function onImageChange(_: FileItem[], currentFile: FileItem) {
  if (!currentFile.file) {
    return
  }
  const imageUrl = await getFileBase64(currentFile.file)
  const baseName = currentFile.file.name.replace(/\.[^.]+$/, '').slice(0, 12) || getRandomStr(6)
  customEquips.value = [
    ...customEquips.value,
    {
      id: getRandomStr(6),
      name: baseName,
      image: imageUrl,
    },
  ]
  persistCustomEquips()
  Message.success(t('sidebar.uploadSuccess'))
}

function removeCustomEquip(id: string) {
  useConfirm({
    title: t('msg.clearTitle'),
    content: t('sidebar.deleteEquipConfirm'),
    ok() {
      customEquips.value = customEquips.value.filter(item => item.id !== id)
      persistCustomEquips()
      Message.success(t('sidebar.deleteSuccess'))
    },
  })
}

const equips = computed(() => {
  const builtins = DEFAULT_EQUIPS.map(({ name, image }) => ({
    name,
    image,
    icon: '',
    id: s8(),
    customId: '',
    data: {
      width: 120,
      height: 80,
      image,
      name: 'image',
      disableInput: true,
    },
  }))

  const customs = customEquips.value.map(item => ({
    name: item.name,
    image: item.image,
    icon: '',
    id: s8(),
    customId: item.id,
    data: {
      width: 120,
      height: 80,
      image: item.image,
      name: 'image',
      disableInput: true,
    },
  }))

  return [...builtins, ...customs]
})
</script>

<template>
  <div
    h-full
    w-full
    box-border
    of-y-auto
    px-3
    py-3
    of-x-hidden
  >
    <div grid="~ cols-2 gap-2.5" w-full>
      <div
        v-for="elem in equips"
        :key="elem.customId || elem.name"
        class="group"
        flex="~ col"
        items-center
        justify-center
        relative
        min-h-92px
        bg-surface
        rounded-lg
        border="1 solid transparent"
        hover:bg-accent-soft
        hover:border-accent
        col-span-1
        px-2
        py-3
        cursor-pointer
        transition
        :draggable="true"
        @dragstart="dragStart($event, elem)"
        @click.prevent="dragStart($event, elem)"
      >
        <img :src="elem?.image" h-36px max-w-full object-contain>
        <div
          mt-2.5
          text-center
          text-11px
          truncate
          w-full
          op85
        >
          {{ elem.name }}
        </div>
        <button
          v-if="elem.customId"
          border-0
          bg-transparent
          absolute
          top-1
          right-1
          p-0.5
          rounded
          op0
          group-hover:op75
          hover:op100
          hover:text-red-500
          cursor-pointer
          @click.stop="removeCustomEquip(elem.customId)"
        >
          <div i-lucide:x text-xs />
        </button>
      </div>

      <div col-span-1 min-h-92px>
        <a-upload
          :auto-upload="false"
          w-full
          h-full
          list-type="picture-card"
          :show-file-list="false"
          @change="onImageChange"
          @before-upload="checkImageBeforeUpload"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
:deep(.arco-upload-wrapper),
:deep(.arco-upload),
:deep(.arco-upload-list),
:deep(.arco-upload-list-picture-card) {
  display: block;
  width: 100%;
  height: 100%;
}

:deep(.arco-upload-picture-card) {
  width: 100% !important;
  height: 100% !important;
  min-width: 0 !important;
  min-height: 92px;
  margin: 0 !important;
  border-radius: 8px;
  border: 1px dashed var(--c-border-base);
  background-color: var(--c-bg-surface);
  transition: all 0.15s ease;
}

:deep(.arco-upload-picture-card:hover) {
  border-color: var(--c-accent-border);
  background-color: var(--c-accent-soft);
}

:deep(.arco-upload-picture-card .arco-icon) {
  width: 1.5em;
  height: 1.5em;
  color: var(--c-accent);
  opacity: 0.85;
}
</style>
