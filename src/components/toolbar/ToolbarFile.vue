<script setup lang="ts">
import type { Meta2dData } from '@meta2d/core';
import dayjs from 'dayjs';
import FileSaver from 'file-saver';

const { t } = useI18n();
const { createProject, importJsonDiagram } = useProjects();

function newFile() {
  createProject();
}

function readFile(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(reader.result as string);
    };
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

function openFile() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.onchange = async (event) => {
    const elem = event.target as HTMLInputElement;
    if (elem.files && elem.files[0]) {
      const text = await readFile(elem.files[0]);
      try {
        const parsed = JSON.parse(text) as Meta2dData;
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.pens)) {
          Message.error(t('msg.importJsonError'));
          return;
        }
        const fallbackName = elem.files[0].name.replace(/\.json$/i, '');
        importJsonDiagram(parsed, fallbackName);
      }
      catch (e) {
        console.error(e);
        Message.error(t('msg.importJsonError'));
      }
    }
  };
  input.click();
}

function exportFile() {
  const data: any = meta2d.data();
  const defaultFileName = `meta2d-${dayjs().format('YYYYMMDDHHmmss')}`;
  FileSaver.saveAs(
    new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json;charset=utf-8',
    }),
    `${data.name || defaultFileName}.json`,
  );
}

function exportPng() {
  let name = (meta2d.store.data as any).name;
  if (name)
    name += '.png';

  meta2d.downloadPng(name);
}

/**
 * 判断该画笔是否是组合为状态中展示的画笔
 */
function isShowChild(pen: any, store: any) {
  let selfPen = pen;
  while (selfPen && selfPen.parentId) {
    const oldPen = selfPen;
    selfPen = store.pens[selfPen.parentId];
    const showChildIndex = selfPen?.calculative?.showChild;
    if (showChildIndex !== undefined) {
      const showChildId = selfPen.children[showChildIndex];
      if (showChildId !== oldPen.id)
        return false;
    }
  }
  return true;
}

function exportSvg() {
  if (typeof C2S === 'undefined' || !C2S) {
    Message.error(t('msg.exportSvgMissing'));
    return;
  }

  const rect: any = meta2d.getRect();
  rect.x -= 10;
  rect.y -= 10;
  const ctx = new C2S(rect.width + 20, rect.height + 20);
  ctx.textBaseline = 'middle';
  for (const pen of meta2d.store.data.pens) {
    if (pen.visible === false || !isShowChild(pen, meta2d.store))
      continue;

    meta2d.renderPenRaw(ctx, pen, rect);
  }

  let mySerializedSVG = ctx.getSerializedSvg();
  if (meta2d.store.data.background) {
    mySerializedSVG = mySerializedSVG.replace('{{bk}}', '');
    mySerializedSVG = mySerializedSVG.replace(
      '{{bkRect}}',
      `<rect x="0" y="0" width="100%" height="100%" fill="${meta2d.store.data.background}"></rect>`,
    );
  }
  else {
    mySerializedSVG = mySerializedSVG.replace('{{bk}}', '');
    mySerializedSVG = mySerializedSVG.replace('{{bkRect}}', '');
  }

  mySerializedSVG = mySerializedSVG.replace(/--le5le--/g, '&#x');

  const urlObject: any = (window as any).URL || window;
  const export_blob = new Blob([mySerializedSVG]);
  const url = urlObject.createObjectURL(export_blob);

  const a = document.createElement('a');
  a.setAttribute(
    'download',
    `${(meta2d.store.data as any).name || 'le5le.meta2d'}.svg`,
  );
  a.setAttribute('href', url);
  const evt = document.createEvent('MouseEvents');
  evt.initEvent('click', true, true);
  a.dispatchEvent(evt);
}

function openImageFile() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = async (event) => {
    const elem = event.target as HTMLInputElement;
    if (!elem.files || !elem.files[0])
      return;
    const file = elem.files[0];
    const REGEX = /image/;
    if (!REGEX.test(file.type)) {
      Message.error(t('msg.uploadImageOnly'));
      return;
    }

    const imageUrl = await getFileBase64(file);
    const image = new Image();
    image.src = imageUrl;
    image.onload = () => {
      const width = image.width;
      const height = image.height;
      const radioWidth = 300;
      const radioHeight = radioWidth * height / width;
      try {
        meta2d.canvas.addCaches = [
          {
            width: radioWidth,
            height: radioHeight,
            image: imageUrl,
            name: 'image',
            imageRatio: true,
          },
        ];
        Message.success(t('msg.importImageHint'));
      }
      catch (e) {
        console.error(e);
      }
    };
  };
  input.click();
}
</script>

<template>
  <a-dropdown trigger="hover" :popup-max-height="false">
    <a-tooltip :content="t('toolbar.file')">
      <button type="button" class="toolbar-btn">
        <div i-lucide:folder-open w-15px h-15px />
      </button>
    </a-tooltip>

    <template #content>
      <a-doption @click="newFile">
        <template #icon>
          <div i-lucide:file-plus />
        </template>
        {{ t('toolbar.newFile') }}
      </a-doption>
      <a-doption @click="openFile">
        <template #icon>
          <div i-lucide:folder-open />
        </template>
        {{ t('toolbar.openJson') }}
      </a-doption>
      <a-doption @click="exportFile">
        <template #icon>
          <div i-lucide:download />
        </template>
        {{ t('toolbar.exportJson') }}
      </a-doption>

      <a-divider class="!my-1" />

      <a-doption @click="openImageFile">
        <template #icon>
          <div i-lucide:image />
        </template>
        {{ t('toolbar.importImage') }}
      </a-doption>
      <a-doption @click="exportPng">
        <template #icon>
          <div i-lucide:file-image />
        </template>
        {{ t('toolbar.exportPng') }}
      </a-doption>
      <a-doption @click="exportSvg">
        <template #icon>
          <div i-lucide:file-code />
        </template>
        {{ t('toolbar.exportSvg') }}
      </a-doption>
    </template>
  </a-dropdown>
</template>
