import type { Meta2d } from '@meta2d/core'

import { bindDesignHistory } from '~/runtime/design'
import { isApplyingTelemetry, resetBinding } from '~/runtime/telemetry'

const LEFT_WIDTH_KEY = 'meta2d-left-width'
const RIGHT_WIDTH_KEY = 'meta2d-right-width'

function readWidth(key: string, fallback: number) {
  if (typeof window === 'undefined') {
    return fallback
  }
  const val = Number(localStorage.getItem(key))
  return Number.isFinite(val) && val >= 200 && val <= 420 ? val : fallback
}

const leftSidebarWidth = ref(readWidth(LEFT_WIDTH_KEY, 256))
const rightSidebarWidth = ref(readWidth(RIGHT_WIDTH_KEY, 276))
const leftCollapsed = ref(false)
const rightCollapsed = ref(false)

const penCount = ref(0)
const selectedCount = ref(0)
const cursorPos = reactive({ x: 0, y: 0 })
const layersVersion = ref(0)

const inspectorTarget = ref('')
const shortcutModalVisible = ref(false)
const templateModalVisible = ref(false)
const projectModalVisible = ref(false)

export function useEditorState() {
  function setLeftSidebarWidth(width: number) {
    const clamped = Math.max(210, Math.min(400, Math.round(width)))
    leftSidebarWidth.value = clamped
    localStorage.setItem(LEFT_WIDTH_KEY, String(clamped))
  }

  function setRightSidebarWidth(width: number) {
    const clamped = Math.max(240, Math.min(420, Math.round(width)))
    rightSidebarWidth.value = clamped
    localStorage.setItem(RIGHT_WIDTH_KEY, String(clamped))
  }

  function toggleLeftSidebar() {
    leftCollapsed.value = !leftCollapsed.value
  }

  function toggleRightSidebar() {
    rightCollapsed.value = !rightCollapsed.value
  }

  function refreshCanvasStats(instance: Meta2d = meta2d) {
    if (!instance?.store?.data) {
      return
    }
    const topLevelPens = (instance.store.data.pens || []).filter(p => !p.parentId)
    penCount.value = topLevelPens.length
    selectedCount.value = instance.store.active?.length || 0
    layersVersion.value += 1
  }

  function bindEditorStatusListeners(instance: Meta2d = meta2d) {
    if (!instance) {
      return () => {}
    }
    const unbindHistory = bindDesignHistory(instance, resetBinding)
    const { markDirty } = useProjects()

    // 结构变更（增删/撤销重做）防抖刷新图层树，避免批量操作重复重算
    let statsTimer: ReturnType<typeof setTimeout> | null = null
    const scheduleStatsRefresh = () => {
      if (statsTimer) {
        clearTimeout(statsTimer)
      }
      statsTimer = setTimeout(() => {
        statsTimer = null
        refreshCanvasStats(instance)
      }, 100)
    }

    const onStructureChange = () => {
      if (isApplyingTelemetry(instance)) {
        return
      }
      scheduleStatsRefresh()
      markDirty()
    }

    // 拖动/缩放/旋转图元属于高频几何变更：仅标记脏状态，不每帧重建图层树 DOM
    const onGeometryChange = () => {
      if (isApplyingTelemetry(instance)) {
        return
      }
      markDirty()
    }

    const onSelectionChange = () => {
      selectedCount.value = instance.store.active?.length || 0
    }

    const onOpened = () => {
      refreshCanvasStats(instance)
    }

    // 鼠标坐标使用 rAF 合并更新，避免 mousemove 阻塞画布拖拽帧率
    let moveRafId: number | null = null
    let pendingX = 0
    let pendingY = 0
    const onMove = (e: unknown) => {
      if (e && typeof e === 'object' && 'x' in e && 'y' in e && typeof e.x === 'number' && typeof e.y === 'number') {
        pendingX = Math.round(e.x)
        pendingY = Math.round(e.y)
        if (moveRafId === null) {
          moveRafId = requestAnimationFrame(() => {
            moveRafId = null
            cursorPos.x = pendingX
            cursorPos.y = pendingY
          })
        }
      }
    }

    instance.on('add', onStructureChange)
    instance.on('delete', onStructureChange)
    instance.on('undo', onStructureChange)
    instance.on('redo', onStructureChange)
    instance.on('valueUpdate', onStructureChange)
    instance.on('update', onGeometryChange)
    instance.on('resizePens', onGeometryChange)
    instance.on('rotatePens', onGeometryChange)
    instance.on('opened', onOpened)
    instance.on('active', onSelectionChange)
    instance.on('inactive', onSelectionChange)
    instance.on('mousemove', onMove)

    refreshCanvasStats(instance)

    return () => {
      if (statsTimer) {
        clearTimeout(statsTimer)
        statsTimer = null
      }
      if (moveRafId !== null) {
        cancelAnimationFrame(moveRafId)
        moveRafId = null
      }
      unbindHistory()
      instance.off('add', onStructureChange)
      instance.off('delete', onStructureChange)
      instance.off('undo', onStructureChange)
      instance.off('redo', onStructureChange)
      instance.off('valueUpdate', onStructureChange)
      instance.off('update', onGeometryChange)
      instance.off('resizePens', onGeometryChange)
      instance.off('rotatePens', onGeometryChange)
      instance.off('opened', onOpened)
      instance.off('active', onSelectionChange)
      instance.off('inactive', onSelectionChange)
      instance.off('mousemove', onMove)
    }
  }

  return {
    leftSidebarWidth,
    rightSidebarWidth,
    leftCollapsed,
    rightCollapsed,
    penCount,
    selectedCount,
    cursorPos,
    layersVersion,
    inspectorTarget,
    shortcutModalVisible,
    templateModalVisible,
    projectModalVisible,
    setLeftSidebarWidth,
    setRightSidebarWidth,
    toggleLeftSidebar,
    toggleRightSidebar,
    refreshCanvasStats,
    bindEditorStatusListeners,
  }
}
