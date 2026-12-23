<script setup lang="ts">
import type { Meta2dStore, Pen } from '@meta2d/core'
import dayjs from 'dayjs'

import type { ExtendedMeta2dData, ExtendedPen } from '~/types'
import { withoutConnections } from '~/utils/diagramFile'

defineOptions({ name: 'ToolbarFile' })

const emit = defineEmits<{
  'save-component': []
  'clear': []
}>()
const { t } = useI18n()
const { createProject, importJsonDiagram } = useProjects()

function newFile() {
  createProject()
}

function openFile() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json,application/json'
  input.onchange = async (event) => {
    const elem = event.target as HTMLInputElement
    if (elem.files && elem.files[0]) {
      await importJsonDiagram(elem.files[0])
    }
  }
  input.click()
}

function exportFile() {
  if (!meta2d) {
    return
  }
  const data = withoutConnections(meta2d.data())
  // 导出时恢复告警前的文字颜色，避免把临时告警样式固化为默认值。
  for (const pen of data.pens as ExtendedPen[]) {
    if (!pen.__normalTextColor) continue
    pen.textColor = pen.activeTextColor = pen.hoverTextColor = pen.__normalTextColor
    delete pen.__normalTextColor
  }
  Message.info(t('msg.safeExport'))
  const defaultFileName = `meta2d-${dayjs().format('YYYYMMDDHHmmss')}`
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8',
  })
  downloadBlob(blob, `${data.name || defaultFileName}.json`)
}

function exportPng() {
  if (!meta2d) {
    return
  }
  let name = (meta2d.store.data as ExtendedMeta2dData).name
  if (name) {
    name += '.png'
  }

  meta2d.downloadPng(name)
}

/**
 * 判断该画笔是否是组合为状态中展示的画笔
 */
function isShowChild(pen: Pen, store: Meta2dStore) {
  let selfPen: Pen | undefined = pen
  while (selfPen && selfPen.parentId) {
    const oldPen = selfPen
    selfPen = store.pens[selfPen.parentId]
    const showChildIndex = selfPen?.calculative?.showChild
    if (showChildIndex !== undefined) {
      const showChildId = selfPen?.children?.[showChildIndex]
      if (showChildId !== oldPen.id) {
        return false
      }
    }
  }
  return true
}

function exportSvg() {
  if (typeof C2S === 'undefined' || !C2S) {
    Message.error(t('msg.exportSvgMissing'))
    return
  }

  const rect = meta2d.getRect()
  const svgRect = {
    ...rect,
    x: (rect.x ?? 0) - 10,
    y: (rect.y ?? 0) - 10,
  }
  const ctx = new C2S((svgRect.width ?? 0) + 20, (svgRect.height ?? 0) + 20)
  const background = meta2d.store.data.background
  if (background && CSS.supports('color', background)) {
    ctx.save()
    ctx.fillStyle = background
    ctx.fillRect(0, 0, (svgRect.width ?? 0) + 20, (svgRect.height ?? 0) + 20)
    ctx.restore()
  }
  ctx.textBaseline = 'middle'
  for (const pen of meta2d.store.data.pens) {
    if (pen.visible === false || !isShowChild(pen, meta2d.store)) {
      continue
    }

    meta2d.renderPenRaw(ctx, pen, svgRect)
  }

  const mySerializedSVG = ctx.getSerializedSvg().replace(/--le5le--/g, '&#x')

  const exportBlob = new Blob([mySerializedSVG], { type: 'image/svg+xml;charset=utf-8' })
  downloadBlob(
    exportBlob,
    `${(meta2d.store.data as ExtendedMeta2dData).name || 'meta2d'}.svg`,
  )
}

function openImageFile() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  input.onchange = async (event) => {
    const elem = event.target as HTMLInputElement
    if (!elem.files || !elem.files[0]) {
      return
    }
    const file = elem.files[0]
    const data = meta2d.store.data
    const image = await readImage(file)
    if (!image || data !== meta2d.store.data) return
    const width = 300
    meta2d.canvas.addCaches = [{
      width,
      height: Math.max(40, Math.round(width * image.naturalHeight / image.naturalWidth)),
      image: image.src,
      name: 'image',
      imageRatio: true,
    }]
    Message.success(t('msg.importImageHint'))
  }
  input.click()
}
</script>

<template>
  <a-dropdown trigger="click" position="bl" :popup-max-height="false">
    <a-tooltip :content="t('toolbar.file')">
      <button type="button" class="toolbar-btn file-trigger" :aria-label="t('toolbar.file')">
        <span>{{ t('toolbar.fileMenu') }}</span>
        <span i-lucide:chevron-down />
      </button>
    </a-tooltip>

    <template #content>
      <a-doption @click="newFile">
        <template #icon>
          <div i-lucide:file-plus />
        </template>
        {{ t('toolbar.newFile') }}
      </a-doption>
      <a-doption @click="openFile">
        <template #icon>
          <div i-lucide:folder-open />
        </template>
        {{ t('toolbar.openJson') }}
      </a-doption>
      <a-doption @click="exportFile">
        <template #icon>
          <div i-lucide:download />
        </template>
        {{ t('toolbar.exportJson') }}
      </a-doption>

      <a-divider class="!my-1" />

      <a-doption @click="openImageFile">
        <template #icon>
          <div i-lucide:image />
        </template>
        {{ t('toolbar.importImage') }}
      </a-doption>
      <a-doption @click="exportPng">
        <template #icon>
          <div i-lucide:file-image />
        </template>
        {{ t('toolbar.exportPng') }}
      </a-doption>
      <a-doption @click="exportSvg">
        <template #icon>
          <div i-lucide:file-code />
        </template>
        {{ t('toolbar.exportSvg') }}
      </a-doption>
      <a-divider class="!my-1" />
      <a-doption @click="emit('save-component')">
        <template #icon><span i-lucide:box /></template>
        {{ t('app.saveAsComponent') }}
      </a-doption>
      <a-doption class="!text-red-500" @click="emit('clear')">
        <template #icon><span i-lucide:trash-2 /></template>
        {{ t('app.clear') }}
      </a-doption>
    </template>
  </a-dropdown>
</template>
