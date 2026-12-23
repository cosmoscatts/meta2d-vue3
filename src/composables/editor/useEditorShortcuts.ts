import type { Pen } from '@meta2d/core'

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

export function useEditorShortcuts() {
  const { saveCurrentProject, flushPendingAutoSave, isDirty, autoSaveEnabled, leavePrompt } = useProjects()
  const { selections } = useSelection()
  const { toggleLeftSidebar, toggleRightSidebar, shortcutModalVisible, projectModalVisible, templateModalVisible } = useEditorState()
  const { visible: previewVisible } = usePreview()

  function onKeyDown(e: KeyboardEvent) {
    const modalOpen = previewVisible.value || shortcutModalVisible.value || projectModalVisible.value || templateModalVisible.value || leavePrompt.value
    if (modalOpen || document.querySelector('.arco-modal-wrapper:not([style*="display: none"]) .arco-modal')) {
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
      saveCurrentProject()
      return
    }

    if (isEditableTarget(e.target)) {
      return
    }

    // ⌘/Ctrl + G / Shift+G 组合与取消组合
    if (mod && key === 'g') {
      e.preventDefault()
      if (!meta2d) {
        return
      }
      if (e.shiftKey) {
        if (canUncombine(selections.pen)) {
          meta2d.uncombine(selections.pen as Pen)
        }
      } else if (selections.pens && selections.pens.length > 1) {
        meta2d.combine(selections.pens as Pen[])
      }
      return
    }

    // ⌘/Ctrl + 0 重置缩放
    if (mod && key === '0') {
      e.preventDefault()
      meta2d?.scale(1)
      meta2d?.centerView()
      return
    }

    // ⌘/Ctrl + = / + 放大
    if (mod && (key === '=' || key === '+')) {
      e.preventDefault()
      if (meta2d) {
        const current = meta2d.store.data.scale || 1
        meta2d.scale(Math.min(5, +(current + 0.1).toFixed(2)))
      }
      return
    }

    // ⌘/Ctrl + - 缩小
    if (mod && key === '-') {
      e.preventDefault()
      if (meta2d) {
        const current = meta2d.store.data.scale || 1
        meta2d.scale(Math.max(0.2, +(current - 0.1).toFixed(2)))
      }
      return
    }

    if (!mod && !e.altKey) {
      if (e.key === '[') {
        e.preventDefault()
        toggleLeftSidebar()
      } else if (e.key === ']') {
        e.preventDefault()
        toggleRightSidebar()
      } else if (e.key === '?') {
        e.preventDefault()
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
    window.addEventListener('beforeunload', onBeforeUnload)
  })

  onUnmounted(() => {
    window.removeEventListener('keydown', onKeyDown, true)
    window.removeEventListener('beforeunload', onBeforeUnload)
  })
}
