import type { Meta2dData } from '@meta2d/core'
import { deepClone } from '@meta2d/core'

import { getDefaultOptions } from '~/themes/palette'
import { withoutConnections } from '~/utils/diagramFile'

const visible = ref(false)
const previewData = shallowRef<Meta2dData | null>(null)
const snapshotDisableScale = ref<boolean>(getDefaultOptions().disableScale) // 保存是否缩放

export function usePreview() {
  function preview() {
    // 先停止动画，避免数据波动
    meta2d.stopAnimate()
    // 直接在内存中截取当前画布数据快照，预览不改变保存状态
    const snapshot = withoutConnections(deepClone(meta2d.data()))
    previewData.value = snapshot
    snapshotDisableScale.value = meta2d.getOptions().disableScale ?? getDefaultOptions().disableScale
    visible.value = true
  }

  return {
    visible,
    previewData,
    preview,
    snapshotDisableScale,
  }
}
