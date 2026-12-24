<script setup lang="ts">
import type { Pen } from '@meta2d/core'

import { isPointCard, isPointGroup } from '~/runtime/identity'
import type { ExtendedPen } from '~/types'

defineOptions({ name: 'LayersPanel' })

const { t } = useI18n()
const { selections } = useSelection()
const { layersVersion, refreshCanvasStats } = useEditorState()

const keyword = ref('')
const showData = ref(false)

interface LayerItem {
  id: string
  label: string
  typeIcon: string
  visible: boolean
  locked: boolean
  childrenCount: number
  pen: Pen
}

function getPenIcon(pen: Pen): string {
  const name = pen.name || ''
  if (pen.type === 1) {
    return 'i-lucide:spline'
  }
  if (name === 'image') {
    return 'i-lucide:cpu'
  }
  if (isPointGroup(name)) {
    return 'i-lucide:list-checks'
  }
  if (isPointCard(name)) {
    return 'i-lucide:activity'
  }
  if (name === 'text') {
    return 'i-lucide:type'
  }
  if (pen.children?.length) {
    return 'i-lucide:layers'
  }
  return 'i-lucide:hexagon'
}

function getPenLabel(pen: Pen): string {
  const layerName = (pen as ExtendedPen).layerName?.trim()
  if (layerName) {
    return layerName
  }
  const text = pen.text?.trim().replace(/\s+/g, ' ')
  if (text) {
    return text
  }
  if (isPointCard(pen.name) && pen.children?.length) {
    const titleChild = meta2d?.findOne(pen.children[1])
    if (titleChild?.text) {
      return titleChild.text
    }
  }
  return pen.name || pen.id || 'Pen'
}

const layers = computed<LayerItem[]>(() => {
  void layersVersion.value
  if (typeof meta2d === 'undefined' || !meta2d?.store?.data?.pens) {
    return []
  }

  const q = keyword.value.trim().toLowerCase()
  const topLevel = meta2d.store.data.pens
    .filter(p => !p.parentId)
    .slice()
    .reverse()

  return topLevel
    .map(pen => ({
      id: pen.id || '',
      label: getPenLabel(pen),
      typeIcon: getPenIcon(pen),
      visible: pen.visible !== false,
      locked: Boolean(pen.locked && pen.locked > 0),
      childrenCount: pen.children?.length || 0,
      pen,
    }))
    .filter((item) => {
      if (!q) {
        return true
      }
      return item.label.toLowerCase().includes(q)
        || item.id.toLowerCase().includes(q)
        || (item.pen.name || '').toLowerCase().includes(q)
    })
})

const selectedIds = computed(() => new Set((selections.pens || []).map(p => p.id)))

function selectLayer(item: LayerItem) {
  if (!meta2d) {
    return
  }
  meta2d.active([item.pen], true)
  meta2d.render()
}

function focusLayer(item: LayerItem) {
  if (!meta2d) {
    return
  }
  meta2d.active([item.pen], true)
  meta2d.gotoView(item.pen)
}

function toggleVisible(item: LayerItem) {
  if (!meta2d) {
    return
  }
  meta2d.setVisible(item.pen, !item.visible, true)
  refreshCanvasStats(meta2d)
}

function toggleLock(item: LayerItem) {
  if (!meta2d) {
    return
  }
  meta2d.setValue({ id: item.id, locked: item.locked ? 0 : 2 }, { render: true })
  refreshCanvasStats(meta2d)
}

function removeLayer(item: LayerItem) {
  if (!meta2d) {
    return
  }
  meta2d.delete([item.pen], true)
  refreshCanvasStats(meta2d)
}
</script>

<template>
  <div h-full w-full of-hidden flex="~ col">
    <div grid="~ cols-2 gap-1" px-2.5 pt-2.5>
      <a-button size="mini" :type="showData ? 'text' : 'secondary'" @click="showData = false">{{ t('sidebar.layers') }}</a-button>
      <a-button size="mini" :type="showData ? 'secondary' : 'text'" @click="showData = true">{{ t('refs.title') }}</a-button>
    </div>
    <DataReferences v-if="showData" />
    <template v-else>
      <div px-2.5 pt-2.5 pb-2 shrink-0>
        <a-input
          v-model="keyword"
          size="small"
          allow-clear
          :placeholder="t('sidebar.searchLayers')"
        >
          <template #prefix>
            <div i-lucide:search op50 text-xs />
          </template>
        </a-input>
      </div>

      <div
        px-3
        py-1.5
        mb-1
        text-11px
        op60
        border-b="1 solid"
        border-base
        flex
        items-center
        justify-between
        shrink-0
      >
        <span>{{ t('sidebar.layersCount', { count: layers.length }) }}</span>
        <span text-10px op70>{{ t('sidebar.layerDblClick') }}</span>
      </div>

      <div
        flex-1
        min-h-0
        of-y-auto
        px-2
        py-1.5
      >
        <div
          v-if="!layers.length"
          py-12
          flex="~ col"
          items-center
          justify-center
          gap-2
          op45
          text-xs
        >
          <div i-lucide:layers text-3xl />
          <span>{{ t('sidebar.layersEmpty') }}</span>
        </div>

        <div v-else flex="~ col" gap-1>
          <div
            v-for="item in layers"
            :key="item.id"
            class="group"
            flex
            items-center
            gap-2
            px-2.5
            py-1.5
            rounded-lg
            cursor-pointer
            transition
            text-xs
            :class="[
              selectedIds.has(item.id)
                ? 'bg-accent-soft text-accent font-medium'
                : 'hover:bg-hover text-base',
              !item.visible ? 'op45' : '',
            ]"
            @click="selectLayer(item)"
            @dblclick="focusLayer(item)"
          >
            <div :class="item.typeIcon" text-sm shrink-0 op80 />
            <span flex-1 truncate :title="`${item.label} (${item.id})`">
              {{ item.label }}
            </span>
            <a-tooltip v-if="item.childrenCount > 0" :content="t('sidebar.layerChildren', { count: item.childrenCount })">
              <span
                text-10px
                font-mono
                px-1.5
                py-0.2
                rounded-full
                bg-accent-soft
                text-accent
                shrink-0
              >
                {{ item.childrenCount }}
              </span>
            </a-tooltip>

            <div
              flex
              items-center
              gap-0.5
              shrink-0
              transition
              :class="(!item.visible || item.locked) ? 'op100' : 'op0 group-hover:op100'"
            >
              <a-tooltip :content="item.visible ? t('sidebar.layerHide') : t('sidebar.layerShow')">
                <button
                  border-0
                  bg-transparent
                  p-1
                  rounded-md
                  hover:bg-active
                  cursor-pointer
                  op70
                  hover:op100
                  @click.stop="toggleVisible(item)"
                >
                  <div :class="item.visible ? 'i-lucide:eye' : 'i-lucide:eye-off text-amber-500'" text-xs />
                </button>
              </a-tooltip>

              <a-tooltip :content="item.locked ? t('sidebar.layerUnlock') : t('sidebar.layerLock')">
                <button
                  border-0
                  bg-transparent
                  p-1
                  rounded-md
                  hover:bg-active
                  cursor-pointer
                  op70
                  hover:op100
                  @click.stop="toggleLock(item)"
                >
                  <div :class="item.locked ? 'i-lucide:lock text-amber-500' : 'i-lucide:lock-open'" text-xs />
                </button>
              </a-tooltip>

              <a-tooltip :content="t('sidebar.layerDelete')">
                <button
                  border-0
                  bg-transparent
                  p-1
                  rounded-md
                  hover:bg-active
                  hover:text-red-500
                  cursor-pointer
                  op70
                  hover:op100
                  @click.stop="removeLayer(item)"
                >
                  <div i-lucide:trash-2 text-xs />
                </button>
              </a-tooltip>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
