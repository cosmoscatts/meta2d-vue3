<script setup lang="ts">
import {
  allGraphicsDataNameMap,
  commonGraphicsDataMap,
  defaultGraphicsDataKey,
  fixedGraphicsDataKey,
} from '~/constants/graphics'
import type { GraphicItem } from '~/types'

defineOptions({ name: 'GraphicsPanel' })

const { t } = useI18n()
const graphicsDataKey = ref(defaultGraphicsDataKey)
const keyword = ref('')

const graphicsData = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  return graphicsDataKey.value
    .map(key => commonGraphicsDataMap[key])
    .filter(Boolean)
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

const expandKeys = computed(() => graphicsData.value.map(i => i.key))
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
    <div w-full flex-1 min-h-0 of-y-auto>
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

      <a-collapse v-else :default-active-key="expandKeys" :bordered="false">
        <a-collapse-item v-for="item in graphicsData" :key="item.key" :header="`${item.name} (${item.list.length})`">
          <div grid="~ cols-2 gap-2.5" w-full>
            <div
              v-for="elem in item.list"
              :key="elem.name"
              class="group"
              flex="~ col"
              items-center
              justify-center
              bg-surface
              rounded-lg
              border="1 solid transparent"
              hover:bg-accent-soft
              hover:border-accent
              col-span-1
              cursor-pointer
              px-2
              py-2.5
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
                mt-2
                text-center
                text-11px
                truncate
                w-full
                op75
                group-hover:op100
              >
                {{ elem.name }}
              </div>
            </div>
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
      :fixed="fixedGraphicsDataKey"
      :name-map="allGraphicsDataNameMap"
    />
  </div>
</template>

<style scoped>
:deep(.arco-collapse-item-content) {
  padding: 6px 10px 10px;
}
</style>
