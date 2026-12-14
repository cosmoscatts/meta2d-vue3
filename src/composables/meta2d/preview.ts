import type { Meta2dData } from '@meta2d/core';
import { deepClone } from '@meta2d/core';
import { getDefaultOptions } from '~/const';

const visible = ref(false);
const previewData = shallowRef<Meta2dData | null>(null);
const snapshotDisableScale = ref<boolean>(getDefaultOptions().disableScale); // 保存是否缩放

export function usePreview() {
  const { saveCurrentProject } = useProjects();

  function preview() {
    // 先停止动画，避免数据波动
    meta2d.stopAnimate();
    // 直接在内存中截取当前画布数据快照，同时同步保存到本地项目
    const snapshot = deepClone(meta2d.data()) as Meta2dData;
    previewData.value = snapshot;
    saveCurrentProject(true);
    snapshotDisableScale.value = meta2d.getOptions().disableScale ?? getDefaultOptions().disableScale;
    visible.value = true;
  }

  return {
    visible,
    previewData,
    preview,
    snapshotDisableScale,
  };
}
