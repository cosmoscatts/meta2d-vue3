<script setup lang="ts">
import type { Pen } from '@meta2d/core'

defineOptions({ name: 'PropsMulti' })

const { t } = useI18n()
const { selections } = useMeta2dSelection()

const count = computed(() => selections.pens?.length || 0)

const batchForm = reactive({
  color: '',
  background: '',
  globalAlpha: 1,
})

function getPens(): Pen[] {
  return (selections.pens || []) as Pen[]
}

function align(direction: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') {
  const pens = getPens()
  if (pens.length < 2 || !meta2d) {
    return
  }
  meta2d.alignNodes(direction, pens)
  meta2d.render()
}

function distribute(axis: 'horizontal' | 'vertical') {
  const pens = getPens()
  if (pens.length < 3 || !meta2d) {
    return
  }
  if (axis === 'horizontal') {
    meta2d.spaceBetween(pens)
  } else {
    meta2d.spaceBetweenColumn(pens)
  }
  meta2d.render()
}

function sameSize(attr?: 'width' | 'height') {
  const pens = getPens()
  if (pens.length < 2 || !meta2d) {
    return
  }
  meta2d.beSameByFirst(pens, attr)
  meta2d.render()
}

function applyBatchStyle(prop: 'color' | 'background' | 'globalAlpha') {
  const pens = getPens()
  if (!pens.length || !meta2d) {
    return
  }
  pens.forEach((pen) => {
    meta2d.setValue({ id: pen.id, [prop]: batchForm[prop] }, { render: false })
  })
  meta2d.render()
}

function combineSelected() {
  const pens = getPens()
  if (pens.length < 2 || !meta2d) {
    return
  }
  meta2d.combine(pens)
}

function setLockAll(locked: number) {
  const pens = getPens()
  if (!pens.length || !meta2d) {
    return
  }
  pens.forEach((pen) => {
    meta2d.setValue({ id: pen.id, locked }, { render: false })
  })
  meta2d.render()
}

function deleteSelected() {
  const pens = getPens()
  if (!pens.length || !meta2d) {
    return
  }
  meta2d.delete(pens, true)
}
</script>

<template>
  <div py-3 flex="~ col" gap-4>
    <div
      text-sm
      font-bold
      flex
      items-center
      gap-2
    >
      <div i-lucide:group text-accent text-base />
      <span>{{ t('props.multiTitle', { count }) }}</span>
    </div>

    <!-- 对齐方式 -->
    <div>
      <div
        text-11px
        font-semibold
        op60
        mb-2
        uppercase
        tracking-wider
      >
        {{ t('props.sectionAlign') }}
      </div>
      <div grid="~ cols-6 gap-1">
        <a-tooltip :content="t('multi.alignLeft')">
          <button icon-button flex justify-center @click="align('left')">
            <div i-lucide:align-start-vertical text-15px />
          </button>
        </a-tooltip>
        <a-tooltip :content="t('multi.alignCenter')">
          <button icon-button flex justify-center @click="align('center')">
            <div i-lucide:align-center-vertical text-15px />
          </button>
        </a-tooltip>
        <a-tooltip :content="t('multi.alignRight')">
          <button icon-button flex justify-center @click="align('right')">
            <div i-lucide:align-end-vertical text-15px />
          </button>
        </a-tooltip>
        <a-tooltip :content="t('multi.alignTop')">
          <button icon-button flex justify-center @click="align('top')">
            <div i-lucide:align-start-horizontal text-15px />
          </button>
        </a-tooltip>
        <a-tooltip :content="t('multi.alignMiddle')">
          <button icon-button flex justify-center @click="align('middle')">
            <div i-lucide:align-center-horizontal text-15px />
          </button>
        </a-tooltip>
        <a-tooltip :content="t('multi.alignBottom')">
          <button icon-button flex justify-center @click="align('bottom')">
            <div i-lucide:align-end-horizontal text-15px />
          </button>
        </a-tooltip>
      </div>
    </div>

    <!-- 等距分布与等尺寸 -->
    <div>
      <div
        text-11px
        font-semibold
        op60
        mb-2
        uppercase
        tracking-wider
      >
        {{ t('props.sectionDistribute') }}
      </div>
      <div grid="~ cols-2 gap-1.5" mb-1.5>
        <a-button size="mini" :disabled="count < 3" @click="distribute('horizontal')">
          {{ t('multi.spaceH') }}
        </a-button>
        <a-button size="mini" :disabled="count < 3" @click="distribute('vertical')">
          {{ t('multi.spaceV') }}
        </a-button>
      </div>
      <div grid="~ cols-3 gap-1.5">
        <a-button size="mini" @click="sameSize('width')">
          {{ t('multi.sameWidth') }}
        </a-button>
        <a-button size="mini" @click="sameSize('height')">
          {{ t('multi.sameHeight') }}
        </a-button>
        <a-button size="mini" @click="sameSize()">
          {{ t('multi.sameSize') }}
        </a-button>
      </div>
    </div>

    <!-- 批量样式 -->
    <div>
      <div
        text-11px
        font-semibold
        op60
        mb-2
        uppercase
        tracking-wider
      >
        {{ t('props.sectionBatchStyle') }}
      </div>
      <a-form :model="batchForm" auto-label-width label-align="left" size="small">
        <a-form-item :label="t('props.borderColor')">
          <ColorPicker v-model="batchForm.color" hide-reset @change="applyBatchStyle('color')" />
        </a-form-item>
        <a-form-item :label="t('props.fillBg')">
          <ColorPicker v-model="batchForm.background" hide-reset @change="applyBatchStyle('background')" />
        </a-form-item>
        <a-form-item :label="t('props.opacity')">
          <a-slider
            v-model="batchForm.globalAlpha"
            :min="0"
            :max="1"
            :step="0.05"
            @change="applyBatchStyle('globalAlpha')"
          />
        </a-form-item>
      </a-form>
    </div>

    <!-- 快捷操作 -->
    <div
      flex="~ col"
      gap-2
      pt-2
      border-t="1 solid"
      border-base
    >
      <a-button type="primary" size="small" long @click="combineSelected">
        {{ t('multi.combine') }} ({{ modKeyLabel }}+G)
      </a-button>
      <div grid="~ cols-2 gap-2">
        <a-button size="small" @click="setLockAll(2)">
          {{ t('multi.lockAll') }}
        </a-button>
        <a-button size="small" @click="setLockAll(0)">
          {{ t('multi.unlockAll') }}
        </a-button>
      </div>
      <a-button
        status="danger"
        size="small"
        type="outline"
        long
        @click="deleteSelected"
      >
        {{ t('multi.deleteAll') }}
      </a-button>
    </div>
  </div>
</template>
