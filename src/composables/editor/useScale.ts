import type { Meta2d } from '@meta2d/core'
import type { Ref } from 'vue'

const scale = ref(100)
const disableScale = ref(true)

let boundInstance: Meta2d | null = null

function scaleSubscriber(val = 1) {
  scale.value = Math.round(val * 100)
}

export function useScale() {
  function updateDisableScale(isViewMounted: Ref<boolean> | boolean) {
    const isMounted = unref(isViewMounted)
    if (!isMounted || typeof meta2d === 'undefined' || !meta2d) {
      disableScale.value = true
      return
    }
    disableScale.value = meta2d.getOptions()?.disableScale || false
  }

  function syncScale(instance: Meta2d = meta2d) {
    if (!instance) {
      return
    }
    scaleSubscriber(instance.store.data.scale ?? 1)
    disableScale.value = instance.getOptions()?.disableScale || false
  }

  function bindScaleListener(instance: Meta2d = meta2d) {
    if (!instance) {
      return () => {}
    }
    if (boundInstance && boundInstance !== instance) {
      boundInstance.off('scale', scaleSubscriber)
    }
    instance.off('scale', scaleSubscriber)
    instance.on('scale', scaleSubscriber)
    boundInstance = instance
    syncScale(instance)

    return () => {
      instance.off('scale', scaleSubscriber)
      if (boundInstance === instance) {
        boundInstance = null
      }
    }
  }

  return {
    scale,
    disableScale,
    updateDisableScale,
    syncScale,
    bindScaleListener,
  }
}
