import { HotkeyType } from '@meta2d/core'

type Tool = 'select' | 'line' | 'text' | 'pen' | 'pencil' | 'anchor' | 'drawLine'

export function useShapeInsertTool() {
  const { activeProjectId } = useProjects()
  const activeTool = ref<Tool>('select')

  function resetTool() {
    if (activeTool.value === 'select') return
    const canvas = meta2d.canvas
    if (canvas.drawingLineName) {
      meta2d.finishDrawLine()
      meta2d.drawLine()
    }
    if (canvas.pencil) meta2d.stopPencil()
    if (canvas.hotkeyType === HotkeyType.AddAnchor) meta2d.toggleAnchorMode()
    canvas.addCaches = []
    activeTool.value = 'select'
  }

  function switchTool(tool: Tool, event: MouseEvent) {
    const cancel = activeTool.value === tool
    resetTool()
    if (cancel || meta2d.store.data.locked) return
    switch (tool) {
      case 'text':
      case 'line':
        addMeta2dShape(event, tool)
        break
      case 'pencil':
        meta2d.drawingPencil()
        break
      case 'pen':
        meta2d.drawLine('curve')
        break
      case 'drawLine':
        meta2d.drawLine(meta2d.store.options.drawingLineName || 'curve')
        break
      case 'anchor':
        meta2d.toggleAnchorMode()
        if (meta2d.canvas.hotkeyType !== HotkeyType.AddAnchor) return
        break
    }
    activeTool.value = tool
  }

  // 置入、连线与锚点模式由引擎结束，工具栏只同步显示状态。
  function syncTool() {
    const canvas = meta2d.canvas
    if (!canvas.drawingLineName && !canvas.pencil && !canvas.addCaches?.length && canvas.hotkeyType !== HotkeyType.AddAnchor) {
      activeTool.value = 'select'
    }
  }
  function onPointerUp() {
    if (activeTool.value !== 'select') nextTick(syncTool)
  }

  watch(activeProjectId, resetTool, { flush: 'sync' })

  useEventListener('mouseup', onPointerUp)
  return { activeTool, resetTool, switchTool }
}
