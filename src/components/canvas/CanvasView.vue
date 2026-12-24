<script setup lang="ts">
import { Meta2d } from '@meta2d/core'

import { bindSocketHandler } from '~/runtime/dispatch'
import { disposeRuntime } from '~/runtime/telemetry'
import { getDefaultOptions } from '~/themes/palette'
import { embedded } from '~/utils/editorHost'
import { resizeDiagram } from '~/utils/meta2d/viewport'

defineOptions({ name: 'CanvasView' })

const el = useTemplateRef<HTMLElement>('el')
const { width, height } = useElementSize(el)

const { bindEditorStatusListeners } = useEditorState()
const { initWorkspace, attachHost } = useProjects()
const { bindScaleListener } = useScale()

// rAF 节流画布尺寸更新，避免拖拽侧边栏时高频重建离屏画布造成卡顿
let resizeRafId: number | null = null
watch([width, height], ([w, h]) => {
  if (w <= 0 || h <= 0 || !meta2d) {
    return
  }
  if (resizeRafId !== null) {
    cancelAnimationFrame(resizeRafId)
  }
  resizeRafId = requestAnimationFrame(() => {
    resizeRafId = null
    if (meta2d && el.value && el.value.clientWidth > 0 && el.value.clientHeight > 0) {
      resizeDiagram(meta2d, w, h)
    }
  })
})

// 空格键 + 左键拖动画布平移（对齐 Figma / Excalidraw 触控板与鼠标手感）
const spacePressed = ref(false)
const isPanning = ref(false)
let panLastX = 0
let panLastY = 0

function isEditableEl(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  const tag = target.tagName.toLowerCase()
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable
}

function onKeyDown(e: KeyboardEvent) {
  if (e.code === 'Space' && !e.repeat && !isEditableEl(e.target)) {
    e.preventDefault()
    spacePressed.value = true
  }
}

function onKeyUp(e: KeyboardEvent) {
  if (e.code === 'Space') {
    spacePressed.value = false
    isPanning.value = false
  }
}

function onWindowBlur() {
  spacePressed.value = false
  isPanning.value = false
}

function onPanMouseDown(e: MouseEvent) {
  if (!spacePressed.value || e.button !== 0 || !meta2d) {
    return
  }
  e.preventDefault()
  e.stopPropagation()
  isPanning.value = true
  panLastX = e.clientX
  panLastY = e.clientY
}

function onPanMouseMove(e: MouseEvent) {
  if (!isPanning.value || !meta2d) {
    return
  }
  const dx = e.clientX - panLastX
  const dy = e.clientY - panLastY
  panLastX = e.clientX
  panLastY = e.clientY
  const scale = meta2d.store.data.scale || 1
  meta2d.translate(dx / scale, dy / scale)
}

function onPanMouseUp() {
  if (isPanning.value) {
    isPanning.value = false
  }
}

const cleanups: (() => void)[] = []

onMounted(() => {
  const instance = new Meta2d('meta2d', getDefaultOptions())
  cleanups.push(installDotGrid(instance))
  registerMeta2dPlugins()
  bindSocketHandler(instance)
  if (embedded) cleanups.push(attachHost())
  else initWorkspace()
  cleanups.push(
    bindMeta2dActive(instance),
    bindEditorStatusListeners(instance),
    bindScaleListener(instance),
    useDiagramTheme(),
  )

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', onWindowBlur)
  window.addEventListener('mousemove', onPanMouseMove)
  window.addEventListener('mouseup', onPanMouseUp)
})

onUnmounted(() => {
  if (resizeRafId !== null) {
    cancelAnimationFrame(resizeRafId)
  }
  cleanups.splice(0).forEach(stop => stop())
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('keyup', onKeyUp)
  window.removeEventListener('blur', onWindowBlur)
  window.removeEventListener('mousemove', onPanMouseMove)
  window.removeEventListener('mouseup', onPanMouseUp)
  disposeRuntime(meta2d)
  stopEditorConnections(meta2d)
  meta2d?.destroy()
})
</script>

<template>
  <div relative h-full w-full>
    <div id="meta2d" ref="el" h-full w-full />
    <!-- 空格平移透明拦截层：仅在按住 Space 时激活，完全不干扰正常画布操作 -->
    <div
      v-if="spacePressed"
      absolute
      inset-0
      z-15
      :class="isPanning ? 'cursor-grabbing' : 'cursor-grab'"
      @mousedown="onPanMouseDown"
    />
  </div>
</template>
