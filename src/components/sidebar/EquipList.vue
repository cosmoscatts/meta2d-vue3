<script setup lang="ts">
import type { FileItem } from '@arco-design/web-vue/es/upload/interfaces'
import { s8 } from '@meta2d/core'

import { DEFAULT_EQUIPMENT } from '~/graphics/equipment'
import type { CustomEquipItem } from '~/types'
import { embedded } from '~/utils/editorHost'

defineOptions({ name: 'EquipList' })

const STORAGE_KEY = 'meta2d-custom-equips'
const { t, graphicLabel } = useI18n()

function loadCustomEquips(): CustomEquipItem[] {
  if (embedded) return []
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

function persistCustomEquips(next: CustomEquipItem[]) {
  try {
    if (!embedded) localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    customEquips.value = next
    return true
  } catch {
    Message.error(t('msg.saveQuotaError'))
    return false
  }
}

async function onImageChange(_: FileItem[], currentFile: FileItem) {
  if (!currentFile.file) {
    return
  }
  const imageUrl = (await readImage(currentFile.file))?.src
  if (!imageUrl) return
  const baseName = currentFile.file.name.replace(/\.[^.]+$/, '').slice(0, 12) || getRandomStr(6)
  const next = [
    ...customEquips.value,
    {
      id: getRandomStr(6),
      name: baseName,
      image: imageUrl,
    },
  ]
  if (persistCustomEquips(next)) Message.success(t('sidebar.uploadSuccess'))
}

function removeCustomEquip(id: string) {
  useConfirm({
    title: t('msg.clearTitle'),
    content: t('sidebar.deleteEquipConfirm'),
    ok() {
      if (persistCustomEquips(customEquips.value.filter(item => item.id !== id))) Message.success(t('sidebar.deleteSuccess'))
    },
  })
}

const equips = computed(() => {
  const builtins = DEFAULT_EQUIPMENT.map(({ name, image, machineKind }) => ({
    name: graphicLabel(name),
    image,
    icon: '',
    id: s8(),
    customId: '',
    data: {
      width: 120,
      height: 90,
      machineKind,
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
    class="equip-scroll"
    h-full
    w-full
    box-border
    of-y-auto
    px-3
    py-3
    of-x-hidden
  >
    <EquipmentImport />
    <div grid="~ cols-2 gap-2.5" w-full>
      <div
        v-for="elem in equips"
        :key="elem.customId || elem.name"
        class="group equip-card"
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
        py-2
        transition
        :draggable="true"
        @dragstart="dragStart($event, elem)"
        @click.prevent="dragStart($event, elem)"
      >
        <img :src="elem.image" alt="" :draggable="false" class="equipment-preview">
        <div
          mt-1.5
          text-center
          text-12px
          truncate
          :title="elem.name"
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
.equip-scroll {
  scrollbar-gutter: stable;
}

.equip-card {
  cursor: grab;
  transition:
    background-color 140ms ease,
    border-color 140ms ease,
    transform 120ms var(--ease-out-expo);
}

.equip-card:active {
  cursor: grabbing;
  transform: scale(0.97);
}

.equipment-preview {
  display: block;
  width: 64px;
  max-width: 100%;
  height: 48px;
  object-fit: contain;
  pointer-events: none;
  transition: transform 160ms var(--ease-out-expo);
}

.equip-card:hover .equipment-preview {
  transform: translateY(-1px) scale(1.03);
}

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
