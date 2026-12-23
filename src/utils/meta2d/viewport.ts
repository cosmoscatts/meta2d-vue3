import type { Meta2d } from '@meta2d/core'

import type { ExtendedMeta2dData } from '~/types'

// 记录最后一次主动适配的视口。用户手动缩放、平移或换图后不再跟随容器缩放。
const fittedViews = new WeakMap<Meta2d, { data: ExtendedMeta2dData; scale: number; x: number; y: number; maxZoom: number; padding?: number }>()

export function resizeDiagram(instance: Meta2d, width: number, height: number) {
  const view = fittedViews.get(instance)
  const { data } = instance.store
  const follow = view && view.data === data && view.scale === data.scale && view.x === data.x && view.y === data.y
  instance.resize(width, height)
  if (follow) fitDiagram(instance, view.maxZoom, view.padding)
}

// 适配时给标尺和浮动工具留出空间，避免单个小图元被放大到全屏。
export function fitDiagram(instance: Meta2d, maxZoom = 5, padding?: number) {
  if (!instance.hasView()) return
  const { canvas } = instance.canvas
  const rect = instance.getRect()
  const width = canvas.offsetWidth - (padding ?? 80)
  const height = canvas.offsetHeight - (padding ?? 112)
  if (width <= 0 || height <= 0) return
  const { data, options } = instance.store
  const ratio = Math.min(width / (rect.width || 1), height / (rect.height || 1))
  const zoom = Math.max(data.minScale || options.minScale || 0.1, Math.min(
    maxZoom,
    data.maxScale || options.maxScale || 5,
    ratio * (data.scale || 1),
  ))
  if (Number.isFinite(zoom) && zoom !== data.scale) instance.scale(zoom)
  instance.centerView()
  fittedViews.set(instance, { data, scale: data.scale, x: data.x, y: data.y, maxZoom, padding })
}

// 仅替换当前编辑实例的网格绘制。旧图纸、旋转网格和有页面边界的图纸保留原生行为。
export function installDotGrid(instance: Meta2d) {
  const layer = instance.canvas.canvasTemplate
  const drawLines = layer.renderGrid
  layer.renderGrid = function (ctx) {
    const data = instance.store.data as ExtendedMeta2dData
    const { options, dpiRatio = 1 } = instance.store
    if (!(data.grid ?? options.grid)) return
    if (data.gridStyle !== 'dots' || data.gridRotate || data.width || data.height) {
      drawLines.call(layer, ctx)
      return
    }
    let step = (data.gridSize || options.gridSize || 20) * data.scale
    if (!Number.isFinite(step) || step <= 0) return
    // 缩小时按整数倍抽样，网点仍然和画布原点对齐。
    step *= Math.max(1, Math.ceil(10 / step))
    const x = (data.x + (data.origin?.x || 0)) % step
    const y = (data.y + (data.origin?.y || 0)) % step
    const width = layer.canvas.width / dpiRatio
    const height = layer.canvas.height / dpiRatio
    ctx.save()
    ctx.fillStyle = data.gridColor || options.gridColor || '#CBD5E1'
    for (let i = x; i < width; i += step) {
      for (let j = y; j < height; j += step) {
        ctx.fillRect(Math.round(i) - 0.9, Math.round(j) - 0.9, 1.8, 1.8)
      }
    }
    ctx.restore()
  }
  return () => {
    layer.renderGrid = drawLines
  }
}
