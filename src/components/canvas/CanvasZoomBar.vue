<script setup lang="ts">
defineOptions({ name: 'CanvasZoomBar' })

const { t } = useI18n()
const { scale, disableScale } = useScale()

const presets = [50, 75, 100, 125, 150, 200]

function applyScale(percent: number) {
  if (!meta2d) {
    return
  }
  const clamped = Math.max(20, Math.min(500, percent))
  meta2d.scale(clamped / 100)
}

function zoomOut() {
  applyScale(scale.value - 10)
}

function zoomIn() {
  applyScale(scale.value + 10)
}

function resetZoom() {
  meta2d?.scale(1)
  meta2d?.centerView()
}

function fitView() {
  fitDiagram(meta2d)
}
</script>

<template>
  <div
    class="zoom-bar"
    absolute
    bottom-4
    right-4
    z-20
    flex
    items-center
    gap-0.5
    p-1
    rounded-xl
    bg-glass
    border="1 solid"
    border-base
    text-xs
    text-base
  >
    <a-tooltip :mouse-enter-delay="300">
      <template #content>
        <span class="tooltip-shortcut">
          <span>{{ t('toolbar.zoomOut') }}</span>
          <kbd class="tooltip-kbd">{{ modKeyLabel }}-</kbd>
        </span>
      </template>
      <button
        type="button"
        class="zoom-btn"
        :aria-label="t('toolbar.zoomOut')"
        @click="zoomOut"
      >
        <div i-lucide:minus w-14px h-14px />
      </button>
    </a-tooltip>

    <a-dropdown trigger="click" position="top">
      <button
        type="button"
        class="zoom-btn zoom-value"
        :title="disableScale ? t('toolbar.scaleDisabled') : `${scale}%`"
      >
        {{ scale || 100 }}%
      </button>
      <template #content>
        <a-doption v-for="p in presets" :key="p" @click="applyScale(p)">
          <span font-mono tabular-nums>{{ p }}%</span>
        </a-doption>
      </template>
    </a-dropdown>

    <a-tooltip :mouse-enter-delay="300">
      <template #content>
        <span class="tooltip-shortcut">
          <span>{{ t('toolbar.zoomIn') }}</span>
          <kbd class="tooltip-kbd">{{ modKeyLabel }}+</kbd>
        </span>
      </template>
      <button
        type="button"
        class="zoom-btn"
        :aria-label="t('toolbar.zoomIn')"
        @click="zoomIn"
      >
        <div i-lucide:plus w-14px h-14px />
      </button>
    </a-tooltip>

    <div w-1px h-14px bg="[var(--c-border-base)]" mx-1 />

    <a-tooltip :content="t('toolbar.fitView')" :mouse-enter-delay="300">
      <button
        type="button"
        class="zoom-btn"
        :aria-label="t('toolbar.fitView')"
        @click="fitView"
      >
        <div i-lucide:maximize-2 w-13px h-13px />
      </button>
    </a-tooltip>

    <a-tooltip :mouse-enter-delay="300">
      <template #content>
        <span class="tooltip-shortcut">
          <span>{{ t('toolbar.scaleDefault') }}</span>
          <kbd class="tooltip-kbd">{{ modKeyLabel }}0</kbd>
        </span>
      </template>
      <button
        type="button"
        class="zoom-btn"
        :aria-label="t('toolbar.scaleDefault')"
        @click="resetZoom"
      >
        <div i-lucide:crosshair w-14px h-14px />
      </button>
    </a-tooltip>

    <span
      v-if="disableScale"
      ml-1
      px-1.5
      py-0.5
      rounded-md
      bg="amber/15"
      text-amber-600
      dark:text-amber-400
      text-10px
    >
      {{ t('toolbar.scaleDisabled') }}
    </span>
  </div>
</template>

<style scoped>
.zoom-bar {
  box-shadow: var(--c-popup-shadow), var(--c-popup-highlight);
}

/* 同心圆角：外层 12px - padding 4px = 内按钮 8px */
.zoom-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 8px;
  cursor: pointer;
  opacity: 0.76;
  transition:
    background-color 140ms ease,
    opacity 140ms ease,
    transform 100ms var(--ease-out-expo);
}

.zoom-btn:hover {
  background: var(--c-hover);
  opacity: 1;
}

.zoom-btn:active {
  transform: scale(0.94);
}

.zoom-value {
  width: auto;
  min-width: 48px;
  padding-inline: 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  opacity: 0.92;
}
</style>
