<script setup lang="ts">
import type { Pen } from '@meta2d/core'
import type { Ref } from 'vue'

import { duplicatePens } from '~/utils/meta2d/drag'

import SelectionToolbar from './SelectionToolbar.vue'

defineOptions({ name: 'ContextMenu' })

defineSlots<{ default: () => unknown }>()
const { visible: previewing } = usePreview()
const { t } = useI18n()
const { selections } = useSelection()

// 是否选中图元
const hasPen = computed(() => !!selections.pens?.length)
// 是否选中多个图元
const isPens = computed(() => {
  const length = selections.pens?.length || 0
  return hasPen.value && length > 1
})

const showContextMenu = ref(false)
function closeContextMenu() {
  showContextMenu.value = false
}

const hasLocked = ref(false)
const hasLockedFile = ref(false) // 是否锁定整张图纸
function setLockedState() {
  if (!meta2d) {
    return
  }

  const pens = selections.pens || []
  if (!pens.length) {
    const locked = meta2d.data().locked || 0
    hasLockedFile.value = locked > 0
    return
  }

  hasLocked.value = pens.map(pen => pen.locked || 0).filter(i => i > 0).length === pens.length
}

const showCombine = computed(() => isPens.value)
const showUncombine = computed(() => {
  if (!hasPen.value || isPens.value) {
    return false
  }
  return canUncombine(selections.pen)
})

function remove() {
  closeContextMenu()
  if (!meta2d) {
    return
  }
  const pens = selections.pens
  if (!pens?.length) {
    return
  }

  const hasLockedPen = pens.map(pen => pen.locked || 0).filter(i => i > 0).length
  if (!hasLockedPen) {
    meta2d.delete(pens as Pen[])
    return
  }

  useConfirm({
    title: t('msg.clearTitle'),
    content: t('menu.deleteLockedConfirm'),
    ok() {
      meta2d.delete(pens as Pen[], true)
    },
  })
}

function redo() {
  closeContextMenu()
  meta2d?.redo()
}

function undo() {
  closeContextMenu()
  meta2d?.undo()
}

function lock() {
  closeContextMenu()
  if (!meta2d || !hasPen.value) {
    return
  }
  const pens = selections.pens || []
  pens.forEach((pen) => {
    meta2d.setValue({ id: pen?.id, locked: 2 })
  })
  hasLocked.value = true
  meta2d.render()
}

function unlock() {
  closeContextMenu()
  if (!meta2d || !hasPen.value) {
    return
  }
  const pens = selections.pens || []
  pens.forEach((pen) => {
    meta2d.setValue({ id: pen?.id, locked: 0 })
  })
  hasLocked.value = false
  meta2d.render()
}

function lockFile() {
  closeContextMenu()
  if (!meta2d || hasPen.value) {
    return
  }
  useConfirm({
    title: t('msg.clearTitle'),
    content: t('menu.lockFileConfirm'),
    ok() {
      meta2d.lock(2)
      hasLockedFile.value = true
    },
  })
}

function unlockFile() {
  closeContextMenu()
  if (!meta2d || hasPen.value) {
    return
  }
  useConfirm({
    title: t('msg.clearTitle'),
    content: t('menu.unlockFileConfirm'),
    ok() {
      meta2d.lock(0)
      hasLockedFile.value = false
    },
  })
}

function combine() {
  closeContextMenu()
  if (!meta2d || !isPens.value) {
    return
  }
  meta2d.combine(selections.pens as Pen[])
}

function uncombine() {
  closeContextMenu()
  if (!meta2d || !selections.pen?.children?.length) {
    return
  }
  meta2d.uncombine(selections.pen as Pen)
}

function alignQuick(dir: 'left' | 'center' | 'right') {
  closeContextMenu()
  if (!meta2d || !isPens.value) {
    return
  }
  meta2d.alignNodes(dir, selections.pens as Pen[])
  meta2d.render()
}

function cut() {
  closeContextMenu()
  if (!meta2d) {
    return
  }
  if (!hasPen.value) {
    meta2d.cut()
  } else {
    meta2d.cut(selections.pens as Pen[])
  }
}

function duplicate() {
  closeContextMenu()
  if (!meta2d || !hasPen.value) {
    return
  }
  duplicatePens(selections.pens as Pen[])
}

function copy() {
  closeContextMenu()
  if (!meta2d) {
    return
  }
  if (!hasPen.value) {
    meta2d.copy()
  } else {
    meta2d.copy(selections.pens as Pen[])
  }
}

function paste() {
  closeContextMenu()
  meta2d?.paste()
}

function up() {
  closeContextMenu()
  if (!meta2d || !hasPen.value || isPens.value) {
    return
  }
  meta2d.up(selections.pen as Pen)
}

function down() {
  closeContextMenu()
  if (!meta2d || !hasPen.value || isPens.value) {
    return
  }
  meta2d.down(selections.pen as Pen)
}

function top() {
  closeContextMenu()
  if (!meta2d || !hasPen.value || isPens.value) {
    return
  }
  meta2d.top(selections.pen as Pen)
}

function bottom() {
  closeContextMenu()
  if (!meta2d || !hasPen.value || isPens.value) {
    return
  }
  meta2d.bottom(selections.pen as Pen)
}

const isViewMounted = inject('isViewMounted') as Ref<boolean>
const isTranslating = ref(false)
const show = computed({
  get() {
    return showContextMenu.value
  },
  set(val) {
    if (val && isTranslating.value) {
      return false
    }
    showContextMenu.value = val
  },
})

const timer = shallowRef<ReturnType<typeof setTimeout> | null>(null)
let translateBound = false

function onTranslate() {
  isTranslating.value = true
  if (timer.value) {
    clearTimeout(timer.value)
  }
  timer.value = setTimeout(() => {
    isTranslating.value = false
    timer.value = null
  }, 200)
}

onMounted(async () => {
  await until(isViewMounted).toBe(true)
  setLockedState()
  if (meta2d) {
    meta2d.on('translate', onTranslate)
    translateBound = true
  }
})

onUnmounted(() => {
  if (timer.value) {
    clearTimeout(timer.value)
    timer.value = null
  }
  if (translateBound && meta2d) {
    meta2d.off('translate', onTranslate)
    translateBound = false
  }
})
</script>

<template>
  <a-trigger v-model:popup-visible="show" trigger="contextMenu" align-point @popup-visible-change="setLockedState">
    <slot />
    <template #content>
      <div
        w-190px
        bg="[var(--color-bg-popup)]"
        border="1 base"
        rounded-lg
        py-1
        shadow-lg
      >
        <a-doption :disabled="!hasPen || isPens" @click="top">
          {{ t('menu.top') }}
        </a-doption>
        <a-doption :disabled="!hasPen || isPens" @click="bottom">
          {{ t('menu.bottom') }}
        </a-doption>
        <a-doption :disabled="!hasPen || isPens" @click="up">
          {{ t('menu.up') }}
        </a-doption>
        <a-doption :disabled="!hasPen || isPens" @click="down">
          {{ t('menu.down') }}
        </a-doption>

        <template v-if="isPens">
          <div my-1 border-t-1 border-base border-solid />
          <a-doption @click="alignQuick('left')">
            {{ t('menu.alignLeft') }}
          </a-doption>
          <a-doption @click="alignQuick('center')">
            {{ t('menu.alignCenter') }}
          </a-doption>
          <a-doption @click="alignQuick('right')">
            {{ t('menu.alignRight') }}
          </a-doption>
        </template>

        <div my-1 border-t-1 border-base border-solid />

        <a-doption v-if="!hasLockedFile && !hasPen" @click="lockFile">
          {{ t('menu.lockFile') }}
        </a-doption>
        <a-doption v-if="hasLockedFile && !hasPen" @click="unlockFile">
          {{ t('menu.unlockFile') }}
        </a-doption>
        <a-doption v-if="!hasLocked && hasPen" :disabled="hasLockedFile" @click="lock">
          {{ t('menu.lock') }}
        </a-doption>
        <a-doption v-if="hasLocked && hasPen" :disabled="hasLockedFile" @click="unlock">
          {{ t('menu.unlock') }}
        </a-doption>
        <a-doption v-if="showCombine" @click="combine">
          <div w-full flex items-center justify-between>
            <div>{{ t('menu.combine') }}</div>
            <div font-mono text-xs op60>
              {{ modKeyLabel }}+G
            </div>
          </div>
        </a-doption>
        <a-doption v-if="showUncombine" @click="uncombine">
          <div w-full flex items-center justify-between>
            <div>{{ t('menu.uncombine') }}</div>
            <div font-mono text-xs op60>
              {{ modKeyLabel }}+⇧+G
            </div>
          </div>
        </a-doption>

        <div my-1 border-t-1 border-base border-solid />

        <a-doption :disabled="!hasPen" @click="remove">
          {{ t('menu.delete') }}
        </a-doption>

        <div my-1 border-t-1 border-base border-solid />

        <a-doption @click="undo">
          <div w-full flex items-center justify-between>
            <div>{{ t('menu.undo') }}</div>
            <div font-mono text-xs op60>
              {{ modKeyLabel }}+Z
            </div>
          </div>
        </a-doption>
        <a-doption @click="redo">
          <div w-full flex items-center justify-between>
            <div>{{ t('menu.redo') }}</div>
            <div font-mono text-xs op60>
              {{ modKeyLabel }}+⇧+Z
            </div>
          </div>
        </a-doption>

        <div my-1 border-t-1 border-base border-solid />

        <a-doption @click="cut">
          <div w-full flex items-center justify-between>
            <div>{{ t('menu.cut') }}</div>
            <div font-mono text-xs op60>
              {{ modKeyLabel }}+X
            </div>
          </div>
        </a-doption>
        <a-doption @click="copy">
          <div w-full flex items-center justify-between>
            <div>{{ t('menu.copy') }}</div>
            <div font-mono text-xs op60>
              {{ modKeyLabel }}+C
            </div>
          </div>
        </a-doption>
        <a-doption @click="paste">
          <div w-full flex items-center justify-between>
            <div>{{ t('menu.paste') }}</div>
            <div font-mono text-xs op60>
              {{ modKeyLabel }}+V
            </div>
          </div>
        </a-doption>
      </div>
    </template>
  </a-trigger>
  <SelectionToolbar
    v-if="hasPen && !show && !previewing"
    @align="alignQuick"
    @combine="combine"
    @top="top"
    @bottom="bottom"
    @duplicate="duplicate"
    @remove="remove"
  />
</template>

<style scoped>
:deep(.arco-dropdown-option-content) {
  width: 100%;
}
</style>
