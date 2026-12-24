import type { Meta2dData } from '@meta2d/core'
import { deepClone } from '@meta2d/core'

import { designData } from '~/runtime/design'
import { withoutConnections } from '~/utils/diagramFile'

const visible = ref(false)
const previewData = shallowRef<Meta2dData | null>(null)

export function usePreview() {
  function preview() {
    // 直接在内存中截取当前画布数据快照，预览不改变保存状态
    const snapshot = withoutConnections(deepClone(designData(meta2d)))
    previewData.value = snapshot
    visible.value = true
  }

  return {
    visible,
    previewData,
    preview,
  }
}
