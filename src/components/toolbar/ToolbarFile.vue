<script setup lang="ts">
import type { Meta2dData, Meta2dStore, Pen } from '@meta2d/core'
import dayjs from 'dayjs'

import type { ExtendedMeta2dData } from '~/types'

defineOptions({ name: 'ToolbarFile' })

const { t } = useI18n()
const { createProject, importJsonDiagram } = useProjects()

function newFile() {
  createProject()
}

function readFile(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      resolve(reader.result as string)
    }
    reader.onerror = reject
    reader.readAsText(file)
  })
}

function openFile() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json,application/json'
  input.onchange = async (event) => {
    const elem = event.target as HTMLInputElement
    if (elem.files && elem.files[0]) {
      const text = await readFile(elem.files[0])
      try {
        const parsed = JSON.parse(text) as Meta2dData
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.pens)) {
          Message.error(t('msg.importJsonError'))
          return
        }
        const fallbackName = elem.files[0].name.replace(/\.json$/i, '')
        importJsonDiagram(parsed, fallbackName)
      } catch (e) {
        console.error(e)
        Message.error(t('msg.importJsonError'))
      }
    }
  }
  input.click()
}

function exportFile() {
  if (!meta2d) {
    return
  }
  const data = meta2d.data() as ExtendedMeta2dData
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
  ctx.textBaseline = 'middle'
  for (const pen of meta2d.store.data.pens) {
    if (pen.visible === false || !isShowChild(pen, meta2d.store)) {
      continue
    }

    meta2d.renderPenRaw(ctx, pen, svgRect)
  }

  let mySerializedSVG = ctx.getSerializedSvg()
  if (meta2d.store.data.background) {
    mySerializedSVG = mySerializedSVG.replace('{{bk}}', '')
    mySerializedSVG = mySerializedSVG.replace(
      '{{bkRect}}',
      `<rect x="0" y="0" width="100%" height="100%" fill="${meta2d.store.data.background}"></rect>`,
    )
  } else {
    mySerializedSVG = mySerializedSVG.replace('{{bk}}', '')
    mySerializedSVG = mySerializedSVG.replace('{{bkRect}}', '')
  }

  mySerializedSVG = mySerializedSVG.replace(/--le5le--/g, '&#x')

  const exportBlob = new Blob([mySerializedSVG], { type: 'image/svg+xml;charset=utf-8' })
  downloadBlob(
    exportBlob,
    `${(meta2d.store.data as ExtendedMeta2dData).name || 'le5le.meta2d'}.svg`,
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
    if (!file.type.startsWith('image/')) {
      Message.error(t('msg.uploadImageOnly'))
      return
    }

    const imageUrl = await getFileBase64(file)
    const image = new Image()
    image.src = imageUrl
    image.onload = () => {
      if (!meta2d) {
        return
      }
      const scaledWidth = 300
      const scaledHeight = Math.max(40, Math.round(scaledWidth * image.height / (image.width || 1)))
      try {
        meta2d.canvas.addCaches = [
          {
            width: scaledWidth,
            height: scaledHeight,
            image: imageUrl,
            name: 'image',
            imageRatio: true,
          },
        ]
        Message.success(t('msg.importImageHint'))
      } catch (e) {
        console.error(e)
      }
    }
  }
  input.click()
}
</script>

<template>
  <a-dropdown trigger="hover" :popup-max-height="false">
    <a-tooltip :content="t('toolbar.file')">
      <button type="button" class="toolbar-btn">
        <div i-lucide:folder-open w-15px h-15px />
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
    </template>
  </a-dropdown>
</template>
