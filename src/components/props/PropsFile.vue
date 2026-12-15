<script lang="ts" setup>
import type { Ref } from 'vue'

import {
  getDefaultBackgroundColor,
  getDefaultGridColor,
  getDefaultRuleColor,
} from '~/constants'
import type { ExtendedMeta2dStore, FileProps } from '~/types'

defineOptions({ name: 'PropsFile' })

const { t } = useI18n()
const isViewMounted = inject('isViewMounted') as Ref<boolean>

const { updateDisableScale } = useScale()
const { activeProjectId, markDirty } = useProjects()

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
  form.disableScale = options.disableScale
  form.hoverColor = options.hoverColor
  form.activeColor = options.activeColor

  const data = meta2d.store.data
  let gridColor = data.gridColor
  // 初次加载时覆盖默认颜色
  if (gridColor && ['#AAAAAA', '#AAA3'].includes(gridColor.toUpperCase())) {
    gridColor = options.gridColor
  }
  form.grid = data.grid
  form.gridSize = data.gridSize
  form.background = data.background
  form.rule = data.rule
  form.ruleColor = data.ruleColor
  form.gridColor = gridColor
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

function onChangeBackground() {
  if (form.background
    && meta2d.store.data.background
    && form.background.toLowerCase() === meta2d.store.data.background.toLowerCase()) {
    return
  }

  meta2d.setBackgroundColor(form.background)
  ;(meta2d.store as ExtendedMeta2dStore).patchFlagsBackground = true
  meta2d.render()
  markDirty()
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
  meta2d.setOptions({
    disableScale,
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
          <a-form-item :label="t('props.grid')" name="grid">
            <a-switch v-model="form.grid" size="small" @change="onChangeOptions" />
          </a-form-item>

          <a-form-item :label="t('props.gridSize')" name="gridSize">
            <a-input-number v-model="form.gridSize" hide-button class="w-full" @change="onChangeOptions" />
          </a-form-item>

          <a-form-item :label="t('props.gridColor')" name="gridColor">
            <ColorPicker v-model="form.gridColor" @change="onChangeOptions" @reset="form.gridColor = getDefaultGridColor().toUpperCase()" />
          </a-form-item>

          <a-divider class="!my-2" />

          <a-form-item :label="t('props.rule')" name="rule">
            <a-switch v-model="form.rule" size="small" @change="onChangeOptions" />
          </a-form-item>

          <a-form-item :label="t('props.ruleColor')" name="ruleColor">
            <ColorPicker v-model="form.ruleColor" @change="onChangeOptions" @reset="form.ruleColor = getDefaultRuleColor().toUpperCase()" />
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

          <a-divider class="!my-2" />

          <a-form-item :label="t('props.background')" name="background">
            <ColorPicker v-model="form.background" @change="onChangeBackground" @reset="form.background = getDefaultBackgroundColor().toUpperCase()" />
          </a-form-item>

          <a-form-item :label="t('props.activeColor')" name="activeColor">
            <ColorPicker v-model="form.activeColor" @change="onChangeOptions" @reset="form.activeColor = '#722ED1'.toUpperCase()" />
          </a-form-item>

          <a-form-item :label="t('props.hoverColor')" name="hoverColor">
            <ColorPicker v-model="form.hoverColor" @change="onChangeOptions" @reset="form.hoverColor = '#A871E3'.toUpperCase()" />
          </a-form-item>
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
