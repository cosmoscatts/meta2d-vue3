<script setup lang="ts">
import type { Meta2d, Meta2dData } from '@meta2d/core';
import dayjs from 'dayjs';

import { getDefaultOptions } from '~/const';

defineOptions({ name: 'Preview' });

const visible = defineModel<boolean>('visible');

let previewMeta2d: Meta2d | null = null;

function loadData() {
  if (!previewMeta2d)
    return;
  // 读取本地存储
  const json = localStorage.getItem('meta2d');
  if (json) {
    const data = JSON.parse(json) as Meta2dData;
    data.locked = 1;
    previewMeta2d.open(data);
    previewMeta2d.centerView();
  }
}

function checkHasPointData() {
  if (!previewMeta2d)
    return false;
  const pens = previewMeta2d.find('hasPointId');
  return pens && pens.length > 0;
}

const timer = shallowRef<NodeJS.Timeout | null>(null);

function clearTimer() {
  if (!timer.value)
    return;
  clearInterval(timer.value);
  timer.value = null;
}

function updatePointValue() {
  if (timer.value)
    clearTimer();
  timer.value = setInterval(() => {
    const instance = previewMeta2d;
    if (!instance || !checkHasPointData()) {
      clearTimer();
      return;
    }
    const pointPenKeys = instance.find('hasPointId')
      .map(pen => 'dataId' in pen ? pen.dataId : undefined)
      .filter((id): id is string => typeof id === 'string' && id.length > 0);
    pointPenKeys.forEach((tag) => {
      setPointData(
        { id: tag, value: getRandomInteger(30, 100), time: dayjs().format('YY-MM-DD HH:mm:ss') },
        instance,
      );
    });
  }, 500);
}

function mock() {
  if (!checkHasPointData()) {
    Message.warning('当前没有添加监测信号，无法模拟');
    return;
  }
  updatePointValue();
}

function destroyInstance() {
  clearTimer();
  if (previewMeta2d) {
    // Meta2d 的延迟 resize 在销毁后仍可能执行，此时容器尺寸已归零。
    clearTimeout(previewMeta2d.canvas.timer);
    // destroy 会断开通信。传 true 仅销毁预览实例，保留主画布依赖的全局绘图注册表。
    previewMeta2d.destroy(true);
    previewMeta2d = null;
  }
}

function openPreview() {
  if (!visible.value || previewMeta2d)
    return;
  previewMeta2d = getExtraMeta2d(
    'meta2d-preview',
    { ...getDefaultOptions(), disableScale: false },
  );
  registerMeta2dPlugins();
  bindSocketHandler(previewMeta2d);
  loadData();
}

watch(visible, (isOpen) => {
  if (!isOpen)
    destroyInstance();
});

onBeforeUnmount(destroyInstance);
</script>

<template>
  <a-modal v-model:visible="visible" :footer="false" fullscreen @open="openPreview">
    <template #title>
      <div flex justify-center items-center gap-2 w-full relative>
        <div>图纸预览</div>
        <div absolute h-full top-0 right-100px>
          <a-button type="dashed" status="warning" size="mini" @click="mock">
            模拟实时数据
          </a-button>
        </div>
      </div>
    </template>

    <div h="[calc(100vh-100px)]" w-full>
      <div id="meta2d-preview" h-full w-full />
    </div>
  </a-modal>
</template>
