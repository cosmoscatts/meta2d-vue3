import type { Ref } from 'vue'

/**
 * 文本/直线等工具栏拖拽或点选置入图元的共用逻辑（自动清理 click 监听）
 */
export function useShapeInsertTool(shapeName: 'text' | 'line') {
  const isViewMounted = inject('isViewMounted') as Ref<boolean>
  const selected = ref(false)
  let bound = false

  function clear() {
    if (!selected.value) {
      return
    }
    selected.value = false
    if (meta2d?.canvas) {
      meta2d.canvas.addCaches = []
    }
  }

  function onClick(event: MouseEvent) {
    if (selected.value) {
      clear()
      return
    }
    selected.value = true
    addMeta2dShape(event, shapeName)
  }

  function onDrag(event: DragEvent) {
    addMeta2dShape(event, shapeName)
    clear()
  }

  onMounted(async () => {
    await until(isViewMounted).toBe(true)
    if (meta2d) {
      meta2d.on('click', clear)
      bound = true
    }
  })

  onUnmounted(() => {
    if (bound && meta2d) {
      meta2d.off('click', clear)
      bound = false
    }
  })

  return {
    selected,
    onClick,
    onDrag,
  }
}
