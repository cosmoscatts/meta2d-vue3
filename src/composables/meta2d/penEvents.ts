/**
 * 统一管理属性面板的 Meta2d 画笔事件订阅：
 * - 通过 rAF 节流高频拖拽/缩放/旋转事件，保持画布 60fps 流畅度
 * - 组件卸载时自动解绑，防止监听器泄漏
 */
export function usePenLifecycleEvents(handler: () => void) {
  const events = ['update', 'resizePens', 'rotatePens', 'valueUpdate'] as const
  let rafId: number | null = null

  const throttledHandler = () => {
    if (rafId !== null) {
      return
    }
    rafId = requestAnimationFrame(() => {
      rafId = null
      handler()
    })
  }

  onMounted(() => {
    handler()
    if (!meta2d) {
      return
    }
    events.forEach(evt => meta2d.on(evt, throttledHandler))
  })

  onUnmounted(() => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    if (!meta2d) {
      return
    }
    events.forEach(evt => meta2d.off(evt, throttledHandler))
  })
}
