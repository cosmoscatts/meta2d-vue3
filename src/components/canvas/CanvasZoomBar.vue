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
    absolute
    bottom-4
    right-4
    z-20
    flex
    items-center
    gap-0.5
    px-1.5
    py-1
    rounded-xl
    bg-glass
    border="1 solid"
    border-base
    shadow-lg
    text-xs
    text-base
  >
    <a-tooltip :content="`${t('toolbar.zoomOut')} (${modKeyLabel}-)`">
      <button
        type="button"
        w-26px
        h-26px
        rounded-md
        flex
        items-center
        justify-center
        hover:bg-active
        cursor-pointer
        op70
        hover:op100
        transition
        :aria-label="t('toolbar.zoomOut')"
        @click="zoomOut"
      >
        <div i-lucide:minus w-14px h-14px />
      </button>
    </a-tooltip>

    <a-dropdown trigger="click" position="top">
      <button
        type="button"
        h-26px
        px-2
        rounded-md
        hover:bg-active
        cursor-pointer
        font-mono
        text-11px
        font-medium
        min-w-48px
        text-center
        transition
        :title="disableScale ? t('toolbar.scaleDisabled') : `${scale}%`"
      >
        {{ scale || 100 }}%
      </button>
      <template #content>
        <a-doption v-for="p in presets" :key="p" @click="applyScale(p)">
          <span font-mono>{{ p }}%</span>
        </a-doption>
      </template>
    </a-dropdown>

    <a-tooltip :content="`${t('toolbar.zoomIn')} (${modKeyLabel}+)`">
      <button
        type="button"
        w-26px
        h-26px
        rounded-md
        flex
        items-center
        justify-center
        hover:bg-active
        cursor-pointer
        op70
        hover:op100
        transition
        :aria-label="t('toolbar.zoomIn')"
        @click="zoomIn"
      >
        <div i-lucide:plus w-14px h-14px />
      </button>
    </a-tooltip>

    <div w-1px h-14px bg="[var(--c-border-base)]" mx-1 />

    <a-tooltip :content="t('toolbar.fitView')">
      <button
        type="button"
        w-26px
        h-26px
        rounded-md
        flex
        items-center
        justify-center
        hover:bg-active
        cursor-pointer
        op70
        hover:op100
        transition
        :aria-label="t('toolbar.fitView')"
        @click="fitView"
      >
        <div i-lucide:maximize-2 w-13px h-13px />
      </button>
    </a-tooltip>

    <a-tooltip :content="`${t('toolbar.scaleDefault')} (${modKeyLabel}0)`">
      <button
        type="button"
        w-26px
        h-26px
        rounded-md
        flex
        items-center
        justify-center
        hover:bg-active
        cursor-pointer
        op70
        hover:op100
        transition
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
      rounded
      bg="amber/15"
      text-amber-600
      dark:text-amber-400
      text-10px
    >
      {{ t('toolbar.scaleDisabled') }}
    </span>
  </div>
</template>
