import type { Pen } from '@meta2d/core'

import { normalizeActivePens } from '~/composables/editor/useSelection'
import {
  copyPensToClipboard,
  cutPensToClipboard,
  dragStart,
  duplicatePens,
  hasClipboardPens,
  pastePensFromClipboard,
} from '~/utils/meta2d/drag'

export const isMacPlatform = typeof navigator !== 'undefined'
  && /Mac|iPod|iPhone|iPad/i.test(navigator.platform || navigator.userAgent)

export const modKeyLabel = isMacPlatform ? '⌘' : 'Ctrl'

export interface ShortcutItem {
  keys: string
  labelKey: string
}

export function getShortcutList(): ShortcutItem[] {
  const mod = modKeyLabel
  return [
    { keys: `${mod} + S`, labelKey: 'shortcuts.save' },
    { keys: `${mod} + Z`, labelKey: 'shortcuts.undo' },
    { keys: `${mod} + Shift + Z`, labelKey: 'shortcuts.redo' },
    { keys: `${mod} + C`, labelKey: 'shortcuts.copy' },
    { keys: `${mod} + X`, labelKey: 'shortcuts.cut' },
    { keys: `${mod} + V`, labelKey: 'shortcuts.paste' },
    { keys: `${mod} + D`, labelKey: 'shortcuts.duplicate' },
    { keys: `${mod} + A`, labelKey: 'shortcuts.selectAll' },
    { keys: 'Delete / Backspace', labelKey: 'shortcuts.delete' },
    { keys: `${mod} + G`, labelKey: 'shortcuts.combine' },
    { keys: `${mod} + Shift + G`, labelKey: 'shortcuts.uncombine' },
    { keys: `${mod} + +`, labelKey: 'shortcuts.zoomIn' },
    { keys: `${mod} + -`, labelKey: 'shortcuts.zoomOut' },
    { keys: `${mod} + 0`, labelKey: 'shortcuts.zoomReset' },
    { keys: '[', labelKey: 'shortcuts.toggleLeft' },
    { keys: ']', labelKey: 'shortcuts.toggleRight' },
    { keys: 'Space + Drag', labelKey: 'shortcuts.pan' },
    { keys: '?', labelKey: 'shortcuts.help' },
  ]
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  const tag = target.tagName.toLowerCase()
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable
}

export function hasVisibleModal(): boolean {
  if (typeof document === 'undefined') {
    return false
  }
  return Array.from(document.querySelectorAll<HTMLElement>('.arco-modal')).some((modal) => {
    const container = modal.closest<HTMLElement>('.arco-modal-container')
    if (modal.style.display === 'none' || container?.style.display === 'none') {
      return false
    }
    return typeof modal.getClientRects !== 'function' || modal.getClientRects().length > 0
  })
}

function hasNativeTextSelection(): boolean {
  return typeof window !== 'undefined' && Boolean(window.getSelection?.()?.toString())
}

export function useEditorShortcuts() {
  const { saveCurrentProject, flushPendingAutoSave, isDirty, autoSaveEnabled, leavePrompt } = useProjects()
  const { selections } = useSelection()
  const { toggleLeftSidebar, toggleRightSidebar, shortcutModalVisible, projectModalVisible, templateModalVisible } = useEditorState()
  const { visible: previewVisible } = usePreview()

  function getActivePens(): Pen[] {
    if (selections.pens?.length) {
      return normalizeActivePens(selections.pens as Pen[])
    }
    return (typeof meta2d !== 'undefined' && meta2d?.store?.active)
      ? normalizeActivePens(meta2d.store.active as Pen[])
      : []
  }

  function modalOpen() {
    return previewVisible.value || shortcutModalVisible.value || projectModalVisible.value
      || templateModalVisible.value || leavePrompt.value || hasVisibleModal()
  }

  function onCopyOrCut(e: ClipboardEvent) {
    if (isEditableTarget(e.target) || modalOpen() || hasNativeTextSelection()) return
    const active = getActivePens()
    if (!active.length) return
    const copied = e.type === 'cut' ? cutPensToClipboard(active) : copyPensToClipboard(active)
    if (!copied) return
    e.preventDefault()
    e.stopPropagation()
    // 系统剪贴板只写可读名称，覆盖之前的截图。完整图元留在编辑器内存。
    e.clipboardData?.setData('text/plain', active.map(pen => pen.text || pen.name || 'Meta2d').join('\n'))
  }

  // 到 paste 事件才能区分系统截图和图元粘贴，不在 keydown 阶段截断。
  async function onPaste(e: ClipboardEvent) {
    if (isEditableTarget(e.target) || modalOpen() || typeof meta2d === 'undefined' || !meta2d) return
    const data = meta2d.store.data
    if (data.locked) return
    const file = Array.from(e.clipboardData?.files ?? []).find(item => item.type.startsWith('image/'))
    if (!file && !hasClipboardPens()) return
    e.preventDefault()
    e.stopPropagation()
    if (!file) {
      pastePensFromClipboard()
      return
    }
    const image = await readImage(file)
    if (!image || meta2d.store.data !== data || data.locked || modalOpen()) return
    const width = 240
    dragStart(e, {
      name: file.name,
      data: { name: 'image', image: image.src, imageRatio: true, width, height: width * image.naturalHeight / image.naturalWidth },
    })
  }

  function onKeyDown(e: KeyboardEvent) {
    if (modalOpen()) {
      if (e.key !== 'Escape' && e.key !== 'Tab' && !isEditableTarget(e.target) && (e.target === document.body || !((e.target as HTMLElement)?.closest?.('.arco-modal')))) {
        e.stopPropagation()
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') e.preventDefault()
      }
      return
    }

    const mod = isMacPlatform ? e.metaKey : e.ctrlKey
    const key = e.key.toLowerCase()

    // ⌘/Ctrl + S 全局保存（即使焦点在输入框也拦截浏览器默认保存）
    if (mod && key === 's') {
      e.preventDefault()
      e.stopPropagation()
      saveCurrentProject()
      return
    }

    if (isEditableTarget(e.target)) {
      return
    }

    const hasMeta2d = typeof meta2d !== 'undefined' && Boolean(meta2d)
    const canvasLocked = hasMeta2d && Boolean(meta2d.store?.data?.locked)

    // Delete / Backspace 删除选中图元
    if (!mod && !e.altKey && (e.key === 'Delete' || e.key === 'Backspace')) {
      const active = getActivePens()
      if (hasMeta2d && !canvasLocked && active.length) {
        e.preventDefault()
        e.stopPropagation()
        meta2d.delete(active)
      } else if (e.key === 'Backspace') {
        e.preventDefault()
      }
      return
    }

    // ⌘/Ctrl + Z / Shift+Z / Y 撤销与重做（修复 @meta2d/core 中 ⌘+Shift+Z 误触发 undo 的问题）
    if (mod && (key === 'z' || key === 'y')) {
      if (!hasMeta2d || canvasLocked) return
      e.preventDefault()
      e.stopPropagation()
      if (key === 'y' || e.shiftKey) {
        meta2d.redo()
      } else {
        meta2d.undo()
      }
      return
    }

    // ⌘/Ctrl + D 原地创建副本（阻止浏览器加入书签）
    if (mod && key === 'd' && !e.shiftKey && !e.altKey) {
      const active = getActivePens()
      if (hasMeta2d && !canvasLocked && active.length) {
        e.preventDefault()
        e.stopPropagation()
        duplicatePens(active)
      }
      return
    }

    // ⌘/Ctrl + A 全选画布图元（避免全选侧边栏文本）
    if (mod && key === 'a' && !e.shiftKey && !e.altKey) {
      if (hasMeta2d) {
        e.preventDefault()
        e.stopPropagation()
        const all = meta2d.store.data.pens.filter(pen => !pen.parentId && pen.visible !== false && pen.locked !== 2)
        meta2d.active(all)
        meta2d.render()
      }
      return
    }

    // ⌘/Ctrl + G / Shift+G 组合与取消组合
    if (mod && key === 'g') {
      e.preventDefault()
      e.stopPropagation()
      if (!hasMeta2d || canvasLocked) {
        return
      }
      const active = getActivePens()
      if (e.shiftKey) {
        if (active.length === 1 && canUncombine(active[0])) {
          meta2d.uncombine(active[0])
        }
      } else if (active.length > 1) {
        meta2d.combine(active)
      }
      return
    }

    // ⌘/Ctrl + 0 重置缩放
    if (mod && key === '0') {
      e.preventDefault()
      e.stopPropagation()
      if (hasMeta2d) {
        meta2d.scale(1)
        meta2d.centerView()
      }
      return
    }

    // ⌘/Ctrl + = / + 放大
    if (mod && (key === '=' || key === '+')) {
      e.preventDefault()
      e.stopPropagation()
      if (hasMeta2d) {
        const current = meta2d.store.data.scale || 1
        meta2d.scale(Math.min(5, +(current + 0.1).toFixed(2)))
      }
      return
    }

    // ⌘/Ctrl + - 缩小
    if (mod && key === '-') {
      e.preventDefault()
      e.stopPropagation()
      if (hasMeta2d) {
        const current = meta2d.store.data.scale || 1
        meta2d.scale(Math.max(0.2, +(current - 0.1).toFixed(2)))
      }
      return
    }

    if (!mod && !e.altKey) {
      if (e.key === '[') {
        e.preventDefault()
        e.stopPropagation()
        toggleLeftSidebar()
      } else if (e.key === ']') {
        e.preventDefault()
        e.stopPropagation()
        toggleRightSidebar()
      } else if (e.key === '?') {
        e.preventDefault()
        e.stopPropagation()
        shortcutModalVisible.value = !shortcutModalVisible.value
      }
    }
  }

  function onBeforeUnload(e: BeforeUnloadEvent) {
    // 若开启了自动保存且存在防抖中的未保存修改，先尝试同步落盘；落盘失败或关闭自动保存时拦截退出
    if (isDirty.value && autoSaveEnabled.value) {
      flushPendingAutoSave()
    }

    if (isDirty.value) {
      e.preventDefault()
      e.returnValue = ''
    }
  }

  onMounted(() => {
    window.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('copy', onCopyOrCut, true)
    window.addEventListener('cut', onCopyOrCut, true)
    window.addEventListener('paste', onPaste, true)
    window.addEventListener('beforeunload', onBeforeUnload)
  })

  onUnmounted(() => {
    window.removeEventListener('keydown', onKeyDown, true)
    window.removeEventListener('copy', onCopyOrCut, true)
    window.removeEventListener('cut', onCopyOrCut, true)
    window.removeEventListener('paste', onPaste, true)
    window.removeEventListener('beforeunload', onBeforeUnload)
  })
}
