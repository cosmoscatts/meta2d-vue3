<script setup lang="ts">
import type { Meta2d, Meta2dData } from '@meta2d/core'
import { deepClone } from '@meta2d/core'
import dayjs from 'dayjs'

import { getDefaultOptions } from '~/constants'
import type { ExtendedPen } from '~/types'

defineOptions({ name: 'PreviewModal' })

const { t } = useI18n()
const { previewData } = usePreview()
const { activeProject } = useProjects()
const visible = defineModel<boolean>('visible')

let previewMeta2d: Meta2d | null = null
const previewContainer = useTemplateRef<HTMLElement>('previewContainer')
const { width: previewW, height: previewH } = useElementSize(previewContainer)

watch([previewW, previewH], ([w, h]) => {
  if (w > 0 && h > 0 && previewMeta2d) {
    previewMeta2d.resize(w, h)
    previewMeta2d.centerView()
  }
})

const isMocking = ref(false)
const mockInterval = ref(800)
const debuggerOpen = ref(false)
const payloadInput = ref('')

function getBoundPointIds(): string[] {
  if (!previewMeta2d) {
    return []
  }
  return previewMeta2d.find('hasPointId')
    .map(pen => (pen as ExtendedPen).dataId)
    .filter((id): id is string => typeof id === 'string' && id.length > 0)
}

function buildSamplePayload(): string {
  const ids = getBoundPointIds()
  if (ids.length) {
    const sample = ids.map((id, idx) => ({
      id,
      value: idx === 0 ? 92.4 : Number((45 + idx * 18.5).toFixed(1)),
    }))
    return JSON.stringify(sample, null, 2)
  }
  return JSON.stringify([
    { id: 'point-1-equip-mock-1-T', value: 88.5 },
  ], null, 2)
}

function loadData() {
  if (!previewMeta2d) {
    return
  }

  let data: Meta2dData | null = null
  if (previewData.value) {
    data = deepClone(previewData.value) as Meta2dData
  } else if (activeProject.value?.data) {
    data = deepClone(activeProject.value.data) as Meta2dData
  }

  if (data) {
    data.locked = 1
    // 实时监控大屏隐藏编辑器网格与标尺，呈现纯净运行态视图
    data.grid = false
    data.rule = false
    previewMeta2d.open(data)
    // open() 会重置实例上的 socketFn，需在 open 后重新绑定
    bindSocketHandler(previewMeta2d)
    previewMeta2d.centerView()
    payloadInput.value = buildSamplePayload()
  }
}

const timer = shallowRef<ReturnType<typeof setInterval> | null>(null)

function clearTimer() {
  if (timer.value) {
    clearInterval(timer.value)
    timer.value = null
  }
  isMocking.value = false
}

function runMockTick() {
  const instance = previewMeta2d
  const pointPenKeys = getBoundPointIds()
  if (!instance || !pointPenKeys.length) {
    clearTimer()
    return
  }
  const now = dayjs().format('YY-MM-DD HH:mm:ss')
  pointPenKeys.forEach((tag) => {
    setPointData(
      { id: tag, value: getRandomInteger(25, 100), time: now },
      instance,
    )
  })
}

function startMock() {
  if (!getBoundPointIds().length) {
    Message.warning(t('preview.noPoints'))
    return
  }
  clearTimer()
  isMocking.value = true
  runMockTick()
  timer.value = setInterval(runMockTick, mockInterval.value)
}

function toggleMock() {
  if (isMocking.value) {
    clearTimer()
  } else {
    startMock()
  }
}

watch(mockInterval, () => {
  if (isMocking.value) {
    startMock()
  }
})

function toggleDebugger() {
  if (!debuggerOpen.value && !payloadInput.value.trim()) {
    payloadInput.value = buildSamplePayload()
  }
  debuggerOpen.value = !debuggerOpen.value
}

function injectPayload() {
  if (!previewMeta2d) {
    return
  }
  const raw = payloadInput.value.trim()
  if (!raw) {
    return
  }

  try {
    JSON.parse(raw)
  } catch {
    Message.error(t('preview.injectError'))
    return
  }

  const res = dispatchTelemetryPayload(raw, previewMeta2d)
  if (res && typeof res === 'object') {
    const items = (Array.isArray(res) ? res : [res]) as Parameters<Meta2d['setDatas']>[0]
    previewMeta2d.setDatas(items)
  }
  Message.success(t('preview.injectSuccess'))
}

function resetPreviewView() {
  previewMeta2d?.centerView()
}

function destroyInstance() {
  clearTimer()
  clearActiveAlerts()
  debuggerOpen.value = false
  if (previewMeta2d) {
    // Meta2d 的延迟 resize 在销毁后仍可能执行，此时容器尺寸已归零。
    clearTimeout(previewMeta2d.canvas.timer)
    // destroy 会断开通信。传 true 仅销毁预览实例，保留主画布依赖的全局绘图注册表。
    previewMeta2d.destroy(true)
    previewMeta2d = null
  }
}

async function openPreview() {
  if (!visible.value || previewMeta2d) {
    return
  }
  await nextTick()
  const el = document.getElementById('meta2d-preview')
  if (!el || !visible.value || previewMeta2d) {
    return
  }
  clearActiveAlerts()
  previewMeta2d = getExtraMeta2d(
    'meta2d-preview',
    { ...getDefaultOptions(), disableScale: false, grid: false, rule: false },
  )
  registerMeta2dPlugins()
  bindSocketHandler(previewMeta2d)
  loadData()
}

watch(visible, (isOpen) => {
  if (isOpen) {
    openPreview()
  } else {
    destroyInstance()
  }
})

onBeforeUnmount(destroyInstance)
</script>

<template>
  <a-modal
    v-model:visible="visible"
    :footer="false"
    fullscreen
    :body-style="{ padding: '0' }"
    @open="openPreview"
  >
    <template #title>
      <div
        flex
        justify-between
        items-center
        gap-3
        w-full
        pr-8
      >
        <div flex items-center gap-2.5>
          <div i-lucide:monitor text-base text-accent />
          <span font-semibold>{{ t('preview.title') }}</span>
          <a-tag v-if="activeAlerts.length > 0" color="red" size="small">
            <template #icon>
              <span i-lucide:circle-alert animate-pulse />
            </template>
            {{ t('preview.alertsActive', { count: activeAlerts.length }) }}
          </a-tag>
          <a-tag v-else color="green" size="small">
            {{ t('preview.noAlerts') }}
          </a-tag>
        </div>

        <div flex items-center gap-2>
          <a-select v-model="mockInterval" size="mini" class="!w-92px">
            <a-option :value="500" label="500 ms" />
            <a-option :value="800" label="800 ms" />
            <a-option :value="1500" label="1.5 s" />
            <a-option :value="3000" label="3.0 s" />
          </a-select>

          <a-button
            size="mini"
            :type="isMocking ? 'primary' : 'outline'"
            :status="isMocking ? 'danger' : 'warning'"
            @click="toggleMock"
          >
            <template #icon>
              <div :class="isMocking ? 'i-lucide:square' : 'i-lucide:play'" />
            </template>
            {{ isMocking ? t('preview.stopMock') : t('preview.startMock') }}
          </a-button>

          <a-button
            size="mini"
            :type="debuggerOpen ? 'primary' : 'outline'"
            @click="toggleDebugger"
          >
            <template #icon>
              <div i-lucide:terminal />
            </template>
            {{ t('preview.inject') }}
          </a-button>

          <a-button size="mini" type="secondary" @click="resetPreviewView">
            {{ t('preview.resetView') }}
          </a-button>
        </div>
      </div>
    </template>

    <div
      h="[calc(100vh-49px)]"
      w-full
      flex
      of-hidden
      bg="#f6f8fc"
      dark:bg="#0b1120"
    >
      <!-- 左侧：纯净运行态画布 -->
      <div
        ref="previewContainer"
        flex-1
        min-w-0
        h-full
        relative
        of-hidden
      >
        <div id="meta2d-preview" h-full w-full />

        <!-- 实时越限告警浮层 -->
        <div
          v-if="activeAlerts.length > 0"
          absolute
          top-4
          left-4
          z-20
          max-w-320px
          flex="~ col"
          gap-1.5
        >
          <div
            v-for="alert in activeAlerts"
            :key="alert.id"
            px-3
            py-2
            rounded-lg
            shadow-md
            border="1 solid"
            :class="alert.reason === 'invalid' ? 'border-amber-500/50 bg-amber-500/15' : 'border-red-500/40 bg-red-500/12'"
            backdrop-blur-8
            text-xs
            flex
            items-center
            justify-between
            gap-3
          >
            <div flex items-center gap-2 min-w-0>
              <div
                i-lucide:triangle-alert
                shrink-0
                animate-pulse
                :class="alert.reason === 'invalid' ? 'text-amber-500' : 'text-red-500'"
              />
              <div truncate>
                <span
                  font-semibold
                  :class="alert.reason === 'invalid' ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'"
                >
                  {{ alert.label }}
                </span>
                <span ml-1.5 font-mono>
                  <template v-if="alert.value !== null">
                    {{ alert.value.toFixed(1) }} {{ alert.unit }}
                  </template>
                  <template v-else>
                    {{ t('preview.invalidValue') }} ({{ alert.rawValue || 'NaN' }})
                  </template>
                </span>
              </div>
            </div>
            <span font-mono text-10px op75 shrink-0>
              <template v-if="alert.reason === 'high'">
                &gt; {{ alert.threshold }}
              </template>
              <template v-else-if="alert.reason === 'low'">
                &lt; {{ alert.threshold }}
              </template>
              <template v-else>
                INVALID
              </template>
            </span>
          </div>
        </div>
      </div>

      <!-- 右侧：分屏式遥测数据调试台（不遮挡画布内容） -->
      <aside
        v-if="debuggerOpen"
        w-360px
        shrink-0
        h-full
        border-l="1 solid"
        border-base
        bg-base
        p-4
        box-border
        flex="~ col"
        gap-3
      >
        <div flex items-center justify-between>
          <div
            text-xs
            font-semibold
            flex
            items-center
            gap-1.5
          >
            <div i-lucide:terminal text-accent text-sm />
            {{ t('preview.injectTitle') }}
          </div>
          <button icon-button-sm op60 hover:op100 @click="debuggerOpen = false">
            <div i-lucide:x text-xs />
          </button>
        </div>

        <div text-11px op60 leading-relaxed>
          {{ t('preview.injectPlaceholder') }}
        </div>

        <a-textarea
          v-model="payloadInput"
          :auto-size="{ minRows: 12, maxRows: 20 }"
          class="font-mono text-xs flex-1"
        />

        <div grid="~ cols-3 gap-2" pt-1>
          <a-button type="primary" size="small" col-span-2 @click="injectPayload">
            {{ t('preview.injectSend') }}
          </a-button>
          <a-button size="small" col-span-1 @click="payloadInput = buildSamplePayload()">
            Reset
          </a-button>
        </div>
      </aside>
    </div>
  </a-modal>
</template>
