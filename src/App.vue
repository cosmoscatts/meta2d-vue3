<script setup lang="ts">
import type { Meta2dData, Pen } from '@meta2d/core'

defineOptions({ name: 'App' })

createPrimaryColor('purple')

const { t } = useI18n()
const { visible } = usePreview()
const {
  leftSidebarWidth,
  rightSidebarWidth,
  leftCollapsed,
  rightCollapsed,
  setLeftSidebarWidth,
  setRightSidebarWidth,
} = useEditorState()
const { importJsonDiagram } = useProjects()

useEditorShortcuts()

const isViewMounted = useMounted()
provide('isViewMounted', isViewMounted)

// 拖拽调节左右侧边栏宽度
const draggingSide = ref<'left' | 'right' | null>(null)
let startX = 0
let startWidth = 0
let stopResizeListeners: (() => void) | null = null

function startResize(side: 'left' | 'right', e: MouseEvent) {
  e.preventDefault()
  stopResizeListeners?.()
  draggingSide.value = side
  startX = e.clientX
  startWidth = side === 'left' ? leftSidebarWidth.value : rightSidebarWidth.value

  const onMove = (ev: MouseEvent) => {
    const delta = ev.clientX - startX
    if (side === 'left') {
      setLeftSidebarWidth(startWidth + delta)
    } else {
      setRightSidebarWidth(startWidth - delta)
    }
  }

  const cleanup = () => {
    draggingSide.value = null
    window.removeEventListener('mousemove', onMove)
    window.removeEventListener('mouseup', cleanup)
    stopResizeListeners = null
  }

  stopResizeListeners = cleanup
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', cleanup)
}

onBeforeUnmount(() => {
  stopResizeListeners?.()
})

// 支持将 JSON 图纸或图片文件直接拖放到画布导入
const isFileDragging = ref(false)
let dragCounter = 0

function isFileDragEvent(e: DragEvent) {
  return Array.from(e.dataTransfer?.types || []).includes('Files')
}

function onCanvasDragEnter(e: DragEvent) {
  if (!isFileDragEvent(e)) {
    return
  }
  e.preventDefault()
  e.stopPropagation()
  dragCounter += 1
  isFileDragging.value = true
}

function onCanvasDragOver(e: DragEvent) {
  if (!isFileDragEvent(e)) {
    return
  }
  e.preventDefault()
  e.stopPropagation()
}

function onCanvasDragLeave(e: DragEvent) {
  if (!isFileDragEvent(e)) {
    return
  }
  e.stopPropagation()
  dragCounter = Math.max(0, dragCounter - 1)
  if (dragCounter === 0) {
    isFileDragging.value = false
  }
}

async function onCanvasDrop(e: DragEvent) {
  if (!isFileDragEvent(e)) {
    return
  }
  e.preventDefault()
  e.stopPropagation()
  dragCounter = 0
  isFileDragging.value = false

  const file = e.dataTransfer?.files?.[0]
  if (!file || !meta2d) {
    return
  }

  if (file.name.toLowerCase().endsWith('.json') || file.type === 'application/json') {
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as Meta2dData
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.pens)) {
        Message.error(t('msg.importJsonError'))
        return
      }
      const fallbackName = file.name.replace(/\.json$/i, '')
      importJsonDiagram(parsed, fallbackName)
    } catch {
      Message.error(t('msg.importJsonError'))
    }
    return
  }

  if (file.type.startsWith('image/')) {
    const imageUrl = await getFileBase64(file)
    const img = new Image()
    img.src = imageUrl
    img.onload = () => {
      const targetWidth = 240
      const targetHeight = Math.max(40, Math.round(targetWidth * img.height / (img.width || 1)))
      const rect = meta2d.canvas.canvas.getBoundingClientRect()
      const x = Math.round(e.clientX - rect.left - targetWidth / 2)
      const y = Math.round(e.clientY - rect.top - targetHeight / 2)
      meta2d.addPens([{
        name: 'image',
        x,
        y,
        width: targetWidth,
        height: targetHeight,
        image: imageUrl,
        imageRatio: true,
        disableInput: true,
      } satisfies Partial<Pen> as Pen], true)
      Message.success(t('msg.importImageDrop'))
    }
  }
}

// 中小屏自动收起两侧面板，保证画布可用
const { width: windowWidth } = useWindowSize()
watch(windowWidth, (w) => {
  if (w > 0 && w < 1100) {
    leftCollapsed.value = true
    rightCollapsed.value = true
  }
}, { immediate: true })
</script>

<template>
  <div
    h-screen
    w-screen
    bg-base
    flex="~ col"
    select-none
    of-hidden
  >
    <AppHeader />

    <div flex-1 min-h-0 flex of-hidden>
      <!-- 左侧边栏 -->
      <aside
        v-show="!leftCollapsed"
        :style="{ width: `${leftSidebarWidth}px` }"
        shrink-0
        h-full
        of-hidden
        bg-base
      >
        <EditorSidebar />
      </aside>

      <!-- 左侧拖拽调宽手柄 -->
      <div
        v-show="!leftCollapsed"
        w-4px
        shrink-0
        cursor-col-resize
        relative
        z-10
        border-l="1 solid"
        border-base
        hover:bg="primary/30"
        :class="{ 'bg-primary/40': draggingSide === 'left' }"
        @mousedown="startResize('left', $event)"
      />

      <!-- 中央画布区（使用捕获阶段拦截外部文件拖放，避免被 Meta2d 内部 stopPropagation 吞掉） -->
      <main
        flex-1
        min-w-320px
        h-full
        relative
        bg="#f6f8fc"
        dark:bg="#0b1120"
        @dragenter.capture="onCanvasDragEnter"
        @dragover.capture="onCanvasDragOver"
        @dragleave.capture="onCanvasDragLeave"
        @drop.capture="onCanvasDrop"
      >
        <ContextMenu>
          <div h-full w-full>
            <!-- 隐藏时保留尺寸，避免主画布在预览期间被重绘为 0 × 0。 -->
            <CanvasView :class="{ invisible: visible }" />
          </div>
        </ContextMenu>

        <!-- 画布右下角浮动缩放条 -->
        <CanvasZoomBar />

        <!-- 文件拖放导入蒙层 -->
        <div
          v-if="isFileDragging"
          pointer-events-none
          absolute
          inset-3
          z-50
          rounded-xl
          border="2 dashed primary"
          bg="primary/10"
          backdrop-blur-2
          flex="~ col"
          items-center
          justify-center
          gap-2
        >
          <div i-lucide:file-down text-4xl text-accent />
          <div text-base font-medium text-primary>
            {{ t('status.dropHint') }}
          </div>
        </div>
      </main>

      <!-- 右侧拖拽调宽手柄 -->
      <div
        v-show="!rightCollapsed"
        w-4px
        shrink-0
        cursor-col-resize
        relative
        z-10
        border-r="1 solid"
        border-base
        hover:bg="primary/30"
        :class="{ 'bg-primary/40': draggingSide === 'right' }"
        @mousedown="startResize('right', $event)"
      />

      <!-- 右侧属性面板 -->
      <aside
        v-show="!rightCollapsed"
        :style="{ width: `${rightSidebarWidth}px` }"
        shrink-0
        h-full
        of-hidden
        bg-base
      >
        <PropsPanel />
      </aside>
    </div>

    <!-- 窄屏遮罩层：避免隐藏底层画布容器导致 OffscreenCanvas 尺寸为 0 报错 -->
    <div
      md:hidden
      fixed
      inset-0
      z-2000
      bg-base
      flex="~ col"
      justify-center
      items-center
      gap-3
      px-6
      text-center
      op-90
    >
      <div i-lucide:monitor text-5xl text-accent />
      <div font-semibold text-lg>
        {{ t('app.windowTooSmall') }}
      </div>
    </div>

    <AppFooter />

    <!-- 全局弹窗 -->
    <TemplateModal />
    <ProjectModal />
    <ShortcutModal />
  </div>
</template>
