<script setup lang="ts">
import {
  DEFAULT_GRAPHICS_KEYS,
  FIXED_GRAPHICS_KEYS,
  GRAPHICS_MAP,
  GRAPHICS_NAMES,
} from '~/graphics'
import type { GraphicItem } from '~/types'

defineOptions({ name: 'GraphicsPanel' })

const { t, graphicLabel } = useI18n()
const groupNames = computed(() => Object.fromEntries(Object.entries(GRAPHICS_NAMES).map(([key, name]) => [key, graphicLabel(name)])))
const graphicsDataKey = ref(DEFAULT_GRAPHICS_KEYS)
const keyword = ref('')

const graphicsData = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  return graphicsDataKey.value
    .map(key => GRAPHICS_MAP[key])
    .filter(Boolean)
    .map(group => ({
      ...group,
      name: graphicLabel(group.name),
      list: group.list.map(item => ({ ...item, name: graphicLabel(item.name) })),
    }))
    .map((group) => {
      if (!q) {
        return group
      }
      const groupMatch = group.name.toLowerCase().includes(q)
      const list = groupMatch
        ? group.list
        : group.list.filter((item: GraphicItem) => item.name.toLowerCase().includes(q))
      return { ...group, list }
    })
    .filter(group => group.list.length > 0)
})

const expanded = ref([...DEFAULT_GRAPHICS_KEYS])
const expandKeys = computed({
  get: () => keyword.value.trim() ? graphicsData.value.map(group => group.key) : expanded.value,
  set: (keys: string[]) => {
    expanded.value = keys
  },
})
watch(graphicsDataKey, (keys, previous) => {
  expanded.value = keys.filter(key => expanded.value.includes(key) || !previous.includes(key))
})
const filterVisible = ref(false)
</script>

<template>
  <div h-full w-full of-hidden flex="~ col">
    <!-- 搜索框 -->
    <div px-2.5 pt-2.5 pb-2 shrink-0>
      <a-input
        v-model="keyword"
        size="small"
        allow-clear
        :placeholder="t('sidebar.searchShapes')"
      >
        <template #prefix>
          <div i-lucide:search op50 text-xs />
        </template>
      </a-input>
    </div>

    <!-- 图元列表 -->
    <div
      class="graphics-scroll"
      w-full
      flex-1
      min-h-0
      of-y-auto
    >
      <div
        v-if="!graphicsData.length"
        py-10
        flex="~ col"
        items-center
        justify-center
        gap-2
        op50
        text-xs
      >
        <div i-lucide:search-x text-3xl />
        <span>{{ t('sidebar.noMatchingShapes') }}</span>
      </div>

      <a-collapse v-else v-model:active-key="expandKeys" :bordered="false">
        <a-collapse-item v-for="item in graphicsData" :key="item.key" :header="`${item.name} (${item.list.length})`">
          <div class="shape-grid" :class="{ 'signal-grid': item.key === 'point' }">
            <button
              v-for="elem in item.list"
              :key="elem.name"
              class="group shape-item"
              type="button"
              :title="`${elem.name} · ${t('sidebar.insertHint')}`"
              :aria-label="elem.name"
              flex
              items-center
              justify-center
              rounded-lg
              border="1 solid transparent"
              hover:bg-accent-soft
              hover:border-accent
              col-span-1
              min-w-0
              transition
              :draggable="true"
              @dragstart="dragStart($event, elem)"
              @click.prevent="dragStart($event, elem)"
            >
              <div v-if="elem?.point" flex items-center justify-center>
                <div
                  :class="`${elem.icon}`"
                  size-22px
                  text-slate-500
                  dark:text-slate-300
                  group-hover:text-accent
                  transition
                />
              </div>
              <svg
                v-else
                aria-hidden="true"
                h-22px
                w-full
                text-slate-600
                dark:text-slate-300
                group-hover:text-accent
                transition
                fill-current
              >
                <use :xlink:href="`#${elem.icon}`" />
              </svg>
              <div
                v-if="elem.point"
                text-xs
                truncate
                op75
                group-hover:op100
              >
                {{ elem.name }}
              </div>
            </button>
          </div>
        </a-collapse-item>
      </a-collapse>
    </div>

    <!-- 底部图形库管理按钮 -->
    <div
      border-t="1 solid"
      box-border
      h-44px
      w-full
      shrink-0
      flex
      items-center
      justify-center
      border-base
      px-2.5
      py-1.5
    >
      <div
        class="group"
        border="1 solid"
        h-full
        w-full
        flex
        cursor-pointer
        items-center
        justify-center
        gap-2
        border-base
        rounded-lg
        text-xs
        bg-surface
        hover:bg-accent-soft
        hover:border-accent
        transition
        @click="filterVisible = true"
      >
        <div i-lucide:layout-grid text-14px text-accent />
        <span>{{ t('sidebar.manageLibraries') }}</span>
      </div>
    </div>

    <GraphicsFilter
      v-model:visible="filterVisible"
      v-model:graphics-data-key="graphicsDataKey"
      :fixed="FIXED_GRAPHICS_KEYS"
      :name-map="groupNames"
    />
  </div>
</template>

<style scoped>
.graphics-scroll {
  scrollbar-gutter: stable;
}

:deep(.arco-collapse-item-content) {
  padding: 6px 10px 10px;
}

.shape-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
}

.shape-item {
  height: 40px;
  color: var(--c-secondary);
  background: var(--c-bg-base);
  border-color: var(--c-border-base);
  border-radius: 6px;
  cursor: grab;
  transition:
    color 140ms ease,
    border-color 140ms ease,
    background-color 140ms ease,
    transform 110ms var(--ease-out-expo);
}

.shape-item svg {
  width: 23px;
  pointer-events: none;
  transition: transform 140ms var(--ease-out-expo);
}

.shape-item:hover {
  color: var(--c-accent);
  border-color: var(--c-accent-border);
  background: var(--c-accent-soft);
}

.shape-item:active {
  cursor: grabbing;
  transform: scale(0.96);
}

.shape-item:hover svg,
.shape-item:hover > div:first-child {
  transform: translateY(-1px);
}

.signal-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.signal-grid .shape-item {
  gap: 6px;
}
</style>
