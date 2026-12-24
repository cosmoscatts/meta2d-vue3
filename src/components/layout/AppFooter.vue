<script setup lang="ts">
import dayjs from 'dayjs'

import { embedded } from '~/utils/editorHost'

import { version } from '../../../package.json'

defineOptions({ name: 'AppFooter' })

const { t } = useI18n()
const { penCount, selectedCount, cursorPos, shortcutModalVisible } = useEditorState()
const { isDirty, saving, lastSavedAt, autoSaveEnabled, setAutoSave } = useProjects()
const { wsStatus, mqttStatus, httpStatus } = useCommunication()

const savedTimeText = computed(() => {
  if (!lastSavedAt.value) {
    return ''
  }
  return dayjs(lastSavedAt.value).format('HH:mm:ss')
})

const channels = computed(() => [
  { name: 'WS', state: wsStatus.value },
  { name: 'MQTT', state: mqttStatus.value },
  { name: 'HTTP', state: httpStatus.value },
].filter(item => item.state !== 'disconnected'))
const activeChannels = computed(() => channels.value.map(({ name, state }) =>
  state === 'connected' ? name : name + ' ' + t('comm.' + state)))
const indicator = computed(() => {
  if (!channels.value.length) return 'bg-gray-400'
  if (channels.value.some(c => c.state === 'failed')) return 'bg-red-500'
  return channels.value.every(c => c.state === 'connected') ? 'bg-emerald-500' : 'bg-amber-500'
})
</script>

<template>
  <footer
    z-1000
    h-30px
    w-full
    box-border
    shrink-0
    flex
    items-center
    justify-between
    px-3
    border-base
    border-t="1 solid"
    bg-base
    text-base
    text-11px
  >
    <!-- 左侧：画布统计与坐标 -->
    <div
      flex
      items-center
      gap-3
      op80
      font-mono
      tabular-nums
    >
      <span flex items-center gap-1.5>
        <span i-lucide:shapes text-xs text-accent />
        {{ t('status.pens') }}: {{ penCount }}
      </span>

      <span
        v-if="selectedCount > 0"
        flex
        items-center
        gap-1
        text-accent
        font-semibold
      >
        {{ t('status.selected') }}: {{ selectedCount }}
      </span>

      <span op75 class="hidden sm:inline">
        {{ t('status.coords') }}: ({{ cursorPos.x }}, {{ cursorPos.y }})
      </span>
    </div>

    <!-- 右侧：保存状态、通信状态、快捷键与版本 -->
    <div flex items-center gap-3>
      <div flex items-center gap-1.5>
        <span
          w-6px
          h-6px
          rounded-full
          :class="isDirty ? 'bg-amber-500' : 'bg-emerald-500'"
        />
        <span op75 tabular-nums>
          {{ saving ? t('host.saving') : isDirty ? t('app.unsaved') : t('app.saved') }}
          <template v-if="!isDirty && savedTimeText">
            ({{ savedTimeText }})
          </template>
        </span>
      </div>

      <label
        v-if="!embedded"
        items-center
        gap-1
        cursor-pointer
        op70
        hover:op100
        class="hidden md:flex"
      >
        <a-switch
          :model-value="autoSaveEnabled"
          size="small"
          @change="(val) => setAutoSave(Boolean(val))"
        />
        <span>{{ t('app.autoSave') }}</span>
      </label>

      <div items-center gap-1.5 op80 class="hidden sm:flex">
        <span
          w-6px
          h-6px
          rounded-full
          :class="indicator"
        />
        <span>
          {{ t('status.comm') }}: {{ activeChannels.length ? activeChannels.join(' / ') : t('status.commIdle') }}
        </span>
      </div>

      <button
        px-1.5
        py-0.5
        rounded
        hover:bg-active
        active:scale-96
        cursor-pointer
        op70
        hover:op100
        flex
        items-center
        gap-1
        transition
        @click="shortcutModalVisible = true"
      >
        <span i-lucide:keyboard text-xs />
        <span class="hidden sm:inline">{{ t('status.shortcuts') }}</span>
      </button>

      <span op50 font-mono class="hidden lg:inline">
        cosmoscatts · v{{ version }}
      </span>
    </div>
  </footer>
</template>
