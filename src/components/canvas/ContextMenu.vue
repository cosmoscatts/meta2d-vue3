<script setup lang="ts">
import type { Pen } from '@meta2d/core'
import type { Ref } from 'vue'

import { isMacPlatform, modKeyLabel } from '~/composables/editor/useEditorShortcuts'
import {
  copyPensToClipboard,
  cutPensToClipboard,
  duplicatePens,
  hasClipboardPens,
  pastePensFromClipboard,
} from '~/utils/meta2d/drag'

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
  if (!meta2d || !hasPen.value) {
    return
  }
  cutPensToClipboard(selections.pens as Pen[])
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
  if (!meta2d || !hasPen.value) {
    return
  }
  copyPensToClipboard(selections.pens as Pen[])
}

function paste() {
  closeContextMenu()
  if (hasClipboardPens()) {
    pastePensFromClipboard()
    return
  }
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

const deleteKeyLabel = isMacPlatform ? '⌫' : 'Del'
const canPaste = ref(false)

function onPopupVisibleChange(visible: boolean) {
  if (!visible) return
  setLockedState()
  canPaste.value = hasClipboardPens()
}

function selectAll() {
  closeContextMenu()
  if (!meta2d) return
  const all = meta2d.store.data.pens.filter(pen => !pen.parentId && pen.visible !== false && pen.locked !== 2)
  meta2d.active(all)
  meta2d.render()
}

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
  <a-trigger
    v-model:popup-visible="show"
    trigger="contextMenu"
    align-point
    @popup-visible-change="onPopupVisibleChange"
  >
    <slot />
    <template #content>
      <div class="ctx-menu" role="menu">
        <!-- 选中图元时的专属操作 -->
        <template v-if="hasPen">
          <button
            type="button"
            class="ctx-item"
            :disabled="hasLockedFile"
            @click="duplicate"
          >
            <span class="ctx-item-left">
              <span class="ctx-icon i-lucide:copy-plus" />
              <span>{{ t('menu.duplicate') }}</span>
            </span>
            <span class="ctx-kbd">{{ modKeyLabel }}+D</span>
          </button>
          <button
            type="button"
            class="ctx-item"
            :disabled="hasLockedFile"
            @click="cut"
          >
            <span class="ctx-item-left">
              <span class="ctx-icon i-lucide:scissors" />
              <span>{{ t('menu.cut') }}</span>
            </span>
            <span class="ctx-kbd">{{ modKeyLabel }}+X</span>
          </button>
          <button
            type="button"
            class="ctx-item"
            @click="copy"
          >
            <span class="ctx-item-left">
              <span class="ctx-icon i-lucide:copy" />
              <span>{{ t('menu.copy') }}</span>
            </span>
            <span class="ctx-kbd">{{ modKeyLabel }}+C</span>
          </button>
          <button
            type="button"
            class="ctx-item"
            :disabled="hasLockedFile || !canPaste"
            @click="paste"
          >
            <span class="ctx-item-left">
              <span class="ctx-icon i-lucide:clipboard-paste" />
              <span>{{ t('menu.paste') }}</span>
            </span>
            <span class="ctx-kbd">{{ modKeyLabel }}+V</span>
          </button>

          <div class="ctx-divider" />

          <!-- 单选：层级排序 -->
          <template v-if="!isPens">
            <button type="button" class="ctx-item" @click="top">
              <span class="ctx-item-left">
                <span class="ctx-icon i-lucide:bring-to-front" />
                <span>{{ t('menu.top') }}</span>
              </span>
            </button>
            <button type="button" class="ctx-item" @click="bottom">
              <span class="ctx-item-left">
                <span class="ctx-icon i-lucide:send-to-back" />
                <span>{{ t('menu.bottom') }}</span>
              </span>
            </button>
            <button type="button" class="ctx-item" @click="up">
              <span class="ctx-item-left">
                <span class="ctx-icon i-lucide:arrow-up-to-line" />
                <span>{{ t('menu.up') }}</span>
              </span>
            </button>
            <button type="button" class="ctx-item" @click="down">
              <span class="ctx-item-left">
                <span class="ctx-icon i-lucide:arrow-down-to-line" />
                <span>{{ t('menu.down') }}</span>
              </span>
            </button>
          </template>

          <!-- 多选：快速对齐 -->
          <template v-else>
            <button type="button" class="ctx-item" @click="alignQuick('left')">
              <span class="ctx-item-left">
                <span class="ctx-icon i-lucide:align-start-vertical" />
                <span>{{ t('menu.alignLeft') }}</span>
              </span>
            </button>
            <button type="button" class="ctx-item" @click="alignQuick('center')">
              <span class="ctx-item-left">
                <span class="ctx-icon i-lucide:align-center-vertical" />
                <span>{{ t('menu.alignCenter') }}</span>
              </span>
            </button>
            <button type="button" class="ctx-item" @click="alignQuick('right')">
              <span class="ctx-item-left">
                <span class="ctx-icon i-lucide:align-end-vertical" />
                <span>{{ t('menu.alignRight') }}</span>
              </span>
            </button>
          </template>

          <div class="ctx-divider" />

          <button
            v-if="showCombine"
            type="button"
            class="ctx-item"
            :disabled="hasLockedFile"
            @click="combine"
          >
            <span class="ctx-item-left">
              <span class="ctx-icon i-lucide:group" />
              <span>{{ t('menu.combine') }}</span>
            </span>
            <span class="ctx-kbd">{{ modKeyLabel }}+G</span>
          </button>
          <button
            v-if="showUncombine"
            type="button"
            class="ctx-item"
            :disabled="hasLockedFile"
            @click="uncombine"
          >
            <span class="ctx-item-left">
              <span class="ctx-icon i-lucide:ungroup" />
              <span>{{ t('menu.uncombine') }}</span>
            </span>
            <span class="ctx-kbd">{{ modKeyLabel }}+⇧+G</span>
          </button>
          <button
            v-if="!hasLocked"
            type="button"
            class="ctx-item"
            :disabled="hasLockedFile"
            @click="lock"
          >
            <span class="ctx-item-left">
              <span class="ctx-icon i-lucide:lock" />
              <span>{{ t('menu.lock') }}</span>
            </span>
          </button>
          <button
            v-else
            type="button"
            class="ctx-item"
            :disabled="hasLockedFile"
            @click="unlock"
          >
            <span class="ctx-item-left">
              <span class="ctx-icon i-lucide:unlock" />
              <span>{{ t('menu.unlock') }}</span>
            </span>
          </button>

          <div class="ctx-divider" />

          <button
            type="button"
            class="ctx-item ctx-item-danger"
            :disabled="hasLockedFile"
            @click="remove"
          >
            <span class="ctx-item-left">
              <span class="ctx-icon i-lucide:trash-2" />
              <span>{{ t('menu.delete') }}</span>
            </span>
            <span class="ctx-kbd">{{ deleteKeyLabel }}</span>
          </button>
        </template>

        <!-- 画布空白处右键：仅展示当前可用画布操作 -->
        <template v-else>
          <button
            type="button"
            class="ctx-item"
            :disabled="hasLockedFile || !canPaste"
            @click="paste"
          >
            <span class="ctx-item-left">
              <span class="ctx-icon i-lucide:clipboard-paste" />
              <span>{{ t('menu.paste') }}</span>
            </span>
            <span class="ctx-kbd">{{ modKeyLabel }}+V</span>
          </button>
          <button type="button" class="ctx-item" @click="selectAll">
            <span class="ctx-item-left">
              <span class="ctx-icon i-lucide:box-select" />
              <span>{{ t('menu.selectAll') }}</span>
            </span>
            <span class="ctx-kbd">{{ modKeyLabel }}+A</span>
          </button>

          <div class="ctx-divider" />

          <button
            type="button"
            class="ctx-item"
            :disabled="hasLockedFile"
            @click="undo"
          >
            <span class="ctx-item-left">
              <span class="ctx-icon i-lucide:undo-2" />
              <span>{{ t('menu.undo') }}</span>
            </span>
            <span class="ctx-kbd">{{ modKeyLabel }}+Z</span>
          </button>
          <button
            type="button"
            class="ctx-item"
            :disabled="hasLockedFile"
            @click="redo"
          >
            <span class="ctx-item-left">
              <span class="ctx-icon i-lucide:redo-2" />
              <span>{{ t('menu.redo') }}</span>
            </span>
            <span class="ctx-kbd">{{ modKeyLabel }}+⇧+Z</span>
          </button>

          <div class="ctx-divider" />

          <button
            v-if="!hasLockedFile"
            type="button"
            class="ctx-item"
            @click="lockFile"
          >
            <span class="ctx-item-left">
              <span class="ctx-icon i-lucide:lock" />
              <span>{{ t('menu.lockFile') }}</span>
            </span>
          </button>
          <button
            v-else
            type="button"
            class="ctx-item"
            @click="unlockFile"
          >
            <span class="ctx-item-left">
              <span class="ctx-icon i-lucide:unlock" />
              <span>{{ t('menu.unlockFile') }}</span>
            </span>
          </button>
        </template>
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
.ctx-menu {
  min-width: 212px;
  padding: 4px;
  background: var(--c-bg-base);
  border: 1px solid var(--c-border-base);
  border-radius: 10px;
  box-shadow: var(--c-popup-shadow), var(--c-popup-highlight);
  user-select: none;
  animation: popup-enter 110ms var(--ease-out-expo);
}

.ctx-divider {
  height: 1px;
  margin: 4px 6px;
  background: var(--c-border-base);
  opacity: 0.7;
}

.ctx-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  width: 100%;
  height: 30px;
  padding: 0 8px;
  font-size: 12.5px;
  font-weight: 450;
  color: var(--c-text);
  background: transparent;
  border: 0;
  border-radius: 6px;
  cursor: pointer;
  transition:
    background-color 120ms ease,
    color 120ms ease,
    transform 90ms var(--ease-out-expo);
}

.ctx-item:disabled {
  color: var(--c-text);
  cursor: not-allowed;
  opacity: 0.36;
}

.ctx-item:hover:not(:disabled) {
  background: var(--c-hover);
}

.ctx-item:active:not(:disabled) {
  background: var(--c-accent-soft);
  transform: scale(0.985);
}

.ctx-item-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.ctx-icon {
  flex-shrink: 0;
  width: 14px;
  height: 14px;
  opacity: 0.72;
}

.ctx-kbd {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  letter-spacing: 0.02em;
  color: var(--c-secondary);
  opacity: 0.78;
}

.ctx-item-danger:not(:disabled) {
  color: #f53f3f;
}

.ctx-item-danger:not(:disabled) .ctx-icon {
  opacity: 0.9;
}

.ctx-item-danger:not(:disabled) .ctx-kbd {
  color: #f53f3f;
  opacity: 0.72;
}

.ctx-item-danger:hover:not(:disabled) {
  background: rgb(245 63 63 / 10%);
}
</style>
