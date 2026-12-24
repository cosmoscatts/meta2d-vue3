<script setup lang="ts">
import type { Ref } from 'vue'

import { syncDiagramTheme } from '~/composables/editor/useDiagramTheme'
import { diagramTheme } from '~/themes/diagram'
import {
  getDefaultActiveColor,
  getDefaultGridColor,
  getDefaultHoverColor,
  getDefaultRuleColor,
  getDotColor,
} from '~/themes/palette'
import type { ExtendedMeta2dData, ExtendedMeta2dStore, FileProps } from '~/types'

defineOptions({ name: 'PropsFile' })

const { isDark } = useTheme()
const { t } = useI18n()
const isViewMounted = inject('isViewMounted') as Ref<boolean>

const { updateDisableScale } = useScale()
const { activeProjectId, markDirty } = useProjects()

const defaultTimeout = ref(0)
function updateTimeout() {
  const data = meta2d.store.data as ExtendedMeta2dData
  data.defaultStaleTimeout = defaultTimeout.value || 0
  markDirty()
}

const followsTheme = ref(true)
const hasBackgroundImage = ref(false)
const form = reactive<FileProps>({
  grid: undefined,
  gridSize: undefined,
  gridColor: '',
  rule: undefined,
  ruleColor: '',
  background: '',
  disableScale: undefined,
  activeColor: '', // 选中颜色
  hoverColor: '', // 悬浮颜色
})

function setForm() {
  if (!meta2d) {
    return
  }
  const options = meta2d.getOptions()
  form.hoverColor = options.hoverColor
  form.activeColor = options.activeColor

  const data = meta2d.store.data as ExtendedMeta2dData
  defaultTimeout.value = data.defaultStaleTimeout ?? 0
  form.disableScale = data.disableScale ?? false
  form.gridStyle = data.gridStyle || 'lines'
  let gridColor = data.gridColor
  // 初次加载时覆盖默认颜色
  if (gridColor && ['#AAAAAA', '#AAA3'].includes(gridColor.toUpperCase())) {
    gridColor = options.gridColor
  }
  form.grid = data.grid ?? options.grid
  form.gridSize = data.gridSize ?? options.gridSize
  form.background = data.background
  followsTheme.value = diagramTheme(data, isDark.value).follows
  hasBackgroundImage.value = Boolean(data.bkImage)
  form.rule = data.rule ?? options.rule
  form.ruleColor = data.ruleColor ?? options.ruleColor
  form.gridColor = gridColor ?? options.gridColor
}

let syncTimer: ReturnType<typeof setTimeout> | null = null

onMounted(async () => {
  await until(isViewMounted).toBe(true)

  setForm()
  meta2d?.on('opened', setForm)
})

onUnmounted(() => {
  if (syncTimer) {
    clearTimeout(syncTimer)
    syncTimer = null
  }
  meta2d?.off('opened', setForm)
})

watch([isDark, activeProjectId], () => {
  if (syncTimer) {
    clearTimeout(syncTimer)
  }
  syncTimer = setTimeout(() => {
    syncTimer = null
    setForm()
  }, 80)
})

function updateBackground(follow: boolean) {
  const data = meta2d.store.data as ExtendedMeta2dData
  const theme = diagramTheme(data, isDark.value)
  if (follow && data.bkImage) return
  const color = follow ? theme.defaultBackground : form.background
  if (follow === theme.follows && color?.toLowerCase() === data.background?.toLowerCase()) return
  if (follow) delete data.fixedBackground
  else data.fixedBackground = true
  meta2d.setBackgroundColor(color)
  if (follow) syncDiagramTheme()
  else meta2d.render()
  setForm()
  markDirty()
}

function defaultGridColor() {
  return form.gridStyle === 'dots' ? getDotColor() : getDefaultGridColor()
}

function changeGridStyle() {
  const data = meta2d.store.data as ExtendedMeta2dData
  data.gridStyle = form.gridStyle
  if ([getDotColor(), getDefaultGridColor()].includes(form.gridColor?.toUpperCase() || '')) {
    form.gridColor = defaultGridColor()
  }
  onChangeOptions()
}

function resetColor(key: 'activeColor' | 'hoverColor' | 'gridColor' | 'ruleColor', value: string) {
  form[key] = value.toUpperCase()
  onChangeOptions()
}

function onChangeOptions() {
  const {
    grid,
    gridSize,
    gridColor,
    rule,
    ruleColor,
    disableScale,
    activeColor,
    hoverColor,
  } = form
  const changeRuleColor = !(form.ruleColor
    && meta2d.store.data.ruleColor
    && form.ruleColor.toLowerCase() === meta2d.store.data.ruleColor.toLowerCase())
  const changeGridColor = !(form.gridColor
    && meta2d.store.data.gridColor
    && form.gridColor.toLowerCase() === meta2d.store.data.gridColor.toLowerCase())
  meta2d.setRule({
    rule,
    ruleColor: changeRuleColor ? ruleColor : undefined,
  })
  const data = meta2d.store.data as ExtendedMeta2dData
  data.editorActiveColor = activeColor?.toLowerCase() === getDefaultActiveColor().toLowerCase() ? undefined : activeColor
  data.editorHoverColor = hoverColor?.toLowerCase() === getDefaultHoverColor().toLowerCase() ? undefined : hoverColor
  data.disableScale = disableScale
  meta2d.setOptions({
    activeColor,
    hoverColor,
  })
  meta2d.setGrid({
    grid,
    gridSize,
    gridColor: changeGridColor ? gridColor : undefined,
  })
  meta2d.store.patchFlagsTop = true
  ;(meta2d.store as ExtendedMeta2dStore).patchFlagsBackground = true
  meta2d.render()
  updateDisableScale(isViewMounted)
  markDirty()
}
</script>

<template>
  <div py-2>
    <a-tabs default-active-key="canvas" size="small">
      <a-tab-pane key="canvas" :title="t('props.canvas')">
        <a-form
          :model="form"
          label-align="left"
          auto-label-width
          size="small"
          pt-2
        >
          <InspectorSection :title="t('props.sectionCanvas')">
            <a-form-item :label="t('props.grid')" name="grid">
              <a-switch v-model="form.grid" size="small" @change="onChangeOptions" />
            </a-form-item>

            <a-form-item v-if="form.grid" :label="t('props.gridStyle')">
              <a-radio-group v-model="form.gridStyle" type="button" size="small" @change="changeGridStyle">
                <a-radio value="dots">{{ t('props.dots') }}</a-radio>
                <a-radio value="lines">{{ t('props.lines') }}</a-radio>
              </a-radio-group>
            </a-form-item>
            <a-form-item v-if="form.grid" :label="t('props.gridSize')" name="gridSize">
              <a-input-number
                v-model="form.gridSize"
                :min="4"
                :max="500"
                hide-button
                class="w-full"
                @change="onChangeOptions"
              />
            </a-form-item>

            <a-form-item v-if="form.grid" :label="t('props.gridColor')" name="gridColor">
              <ColorPicker v-model="form.gridColor" @change="onChangeOptions" @reset="resetColor('gridColor', defaultGridColor())" />
            </a-form-item>

            <a-divider class="!my-2" />

            <a-form-item :label="t('props.rule')" name="rule">
              <a-switch v-model="form.rule" size="small" @change="onChangeOptions" />
            </a-form-item>

            <a-form-item v-if="form.rule" :label="t('props.ruleColor')" name="ruleColor">
              <ColorPicker v-model="form.ruleColor" @change="onChangeOptions" @reset="resetColor('ruleColor', getDefaultRuleColor())" />
            </a-form-item>

            <a-form-item :label="t('props.enableScale')" name="disableScale">
              <a-switch
                v-model="form.disableScale"
                size="small"
                :checked-value="false"
                :unchecked-value="true"
                @change="onChangeOptions"
              />
            </a-form-item>
          </InspectorSection>
          <InspectorSection :title="t('props.sectionColors')">
            <a-form-item :label="t('props.followTheme')">
              <a-switch v-model="followsTheme" size="small" :disabled="hasBackgroundImage" @change="updateBackground(followsTheme)" />
            </a-form-item>
            <a-form-item :label="t('props.background')" name="background">
              <ColorPicker
                v-model="form.background"
                :hide-reset="hasBackgroundImage"
                emit-same
                @change="updateBackground(false)"
                @reset="updateBackground(true)"
              />
            </a-form-item>

            <a-form-item :label="t('props.activeColor')" name="activeColor">
              <ColorPicker v-model="form.activeColor" @change="onChangeOptions" @reset="resetColor('activeColor', getDefaultActiveColor())" />
            </a-form-item>

            <a-form-item :label="t('props.hoverColor')" name="hoverColor">
              <ColorPicker v-model="form.hoverColor" @change="onChangeOptions" @reset="resetColor('hoverColor', getDefaultHoverColor())" />
            </a-form-item>
          </InspectorSection>
          <InspectorSection :title="t('state.quality')">
            <a-form-item :label="t('state.timeout')">
              <a-input-number
                v-model="defaultTimeout"
                :min="0"
                :max="86400"
                :precision="0"
                @change="updateTimeout"
              />
            </a-form-item>
            <div text-11px text-secondary>{{ t('state.timeoutHint') }}</div>
          </InspectorSection>
        </a-form>
      </a-tab-pane>

      <a-tab-pane key="comm" :title="t('props.communication')">
        <div pt-2>
          <PropsCommunication />
        </div>
      </a-tab-pane>
    </a-tabs>
  </div>
</template>
