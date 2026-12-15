<script setup lang="ts">
import type { FormInstance } from '@arco-design/web-vue'
import type { Pen } from '@meta2d/core'

import { version } from '../../../package.json'

defineOptions({ name: 'AppHeader' })

const { t, isZh, toggleLocale } = useI18n()
const toggleTheme = toggleDark

const { syncScale } = useScale()
const { select } = useMeta2dSelection()
const { activeProject, isDirty, saveCurrentProject, markDirty } = useProjects()
const {
  leftCollapsed,
  rightCollapsed,
  toggleLeftSidebar,
  toggleRightSidebar,
  refreshCanvasStats,
  templateModalVisible,
  projectModalVisible,
} = useEditorState()

function save() {
  saveCurrentProject(false)
}

function clear() {
  useConfirm({
    title: t('msg.clearTitle'),
    content: t('msg.clearConfirm'),
    ok() {
      if (!meta2d) {
        return
      }
      meta2d.clear()
      meta2d.inactive()
      select([])
      refreshCanvasStats(meta2d)
      markDirty()
      Message.success(t('msg.clearSuccess'))
      syncScale(meta2d)
    },
  })
}

const refForm = useTemplateRef<FormInstance>('refForm')
const visible = ref(false)
const form = reactive({
  name: '',
})
const { addTemplate } = useUserComponents()

function openModal() {
  form.name = ''
  visible.value = true
}

async function handleBeforeOk() {
  const errors = await refForm.value?.validate()
  if (errors) {
    return false
  }
  return true
}

function saveAsTemplate() {
  if (!meta2d) {
    return
  }
  const isInvalidNumber = (val?: number) => !Number.isFinite(val)
  const data = meta2d.toComponent() as Pen | Pen[]
  if (Array.isArray(data)) {
    const first = data[0]
    if (!first || [first.width, first.height].some(isInvalidNumber)) {
      Message.error(t('msg.emptyCanvas'))
      return
    }
  }
  const image = meta2d.toPng(10)
  const ok = addTemplate({ name: form.name, data, image })
  if (!ok) {
    Message.error(t('msg.saveQuotaError'))
    return
  }
  Message.success(t('msg.saveComponentSuccess'))
  visible.value = false
}
</script>

<template>
  <header
    h-52px
    shrink-0
    flex
    justify-between
    items-center
    border-b="1 solid"
    border-base
    px-3
    bg-base
    z-20
  >
    <!-- 左侧：折叠 + 品牌徽标 + 图纸切换 + 模板中心 -->
    <div flex items-center gap-2 min-w-0>
      <a-tooltip :content="`${t('app.toggleLeftPanel')} ([)`">
        <button
          icon-button
          text-base
          :class="leftCollapsed ? 'op55' : 'text-accent bg-accent-soft'"
          @click="toggleLeftSidebar"
        >
          <div i-lucide:panel-left text-16px />
        </button>
      </a-tooltip>

      <!-- 极简矢量拓扑品牌徽标，完美适配亮/暗双模式 -->
      <div flex items-center gap-2 mr-0.5>
        <div
          h-26px
          w-26px
          rounded-lg
          shrink-0
          flex
          items-center
          justify-center
          shadow-xs
          :style="{ background: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)' }"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="white"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <rect
              x="3"
              y="3"
              width="6"
              height="6"
              rx="1.5"
            />
            <rect
              x="15"
              y="15"
              width="6"
              height="6"
              rx="1.5"
            />
            <circle cx="18" cy="6" r="3" />
            <path d="M9 6h6" />
            <path d="M6 9v6a3 3 0 0 0 3 3h6" />
          </svg>
        </div>
        <span
          font-semibold
          text-sm
          tracking-tight
          text-base
          class="hidden xl:inline"
        >
          {{ t('app.title') }}
        </span>
        <span op45 font-mono text-11px class="hidden 2xl:inline">v{{ version }}</span>
      </div>

      <a-tooltip :content="t('app.projects')">
        <button
          action-button
          max-w-210px
          bg-surface
          text-base
          @click="projectModalVisible = true"
        >
          <span
            w-6px
            h-6px
            rounded-full
            shrink-0
            :class="isDirty ? 'bg-amber-500' : 'bg-emerald-500'"
          />
          <span truncate text-xs font-medium>{{ activeProject?.name || t('projects.defaultName') }}</span>
          <div i-lucide:chevron-down text-xs op55 shrink-0 />
        </button>
      </a-tooltip>

      <a-tooltip :content="t('app.templates')">
        <button
          action-button
          text-base
          class="hidden lg:flex"
          @click="templateModalVisible = true"
        >
          <div i-lucide:layout-template text-14px text-accent />
          <span text-xs>{{ t('app.templates') }}</span>
        </button>
      </a-tooltip>
    </div>

    <!-- 中间：一体化平滑工具栏轨道 -->
    <EditorToolbar />

    <!-- 右侧：操作按钮 + 语言/主题/面板控制 -->
    <div flex items-center gap-1.5 shrink-0>
      <a-tooltip :content="`${t('app.save')} (${modKeyLabel}+S)`">
        <button action-button-active relative @click="save">
          <div i-lucide:save text-14px />
          <span text-xs class="hidden xl:inline">{{ t('app.save') }}</span>
          <span
            v-if="isDirty"
            w-6px
            h-6px
            rounded-full
            bg-amber-500
            absolute
            class="-top-2px -right-2px"
          />
        </button>
      </a-tooltip>

      <a-tooltip :content="t('app.saveAsComponent')">
        <button
          icon-button
          text-base
          op70
          hover:op100
          @click="openModal"
        >
          <div i-lucide:box text-16px />
        </button>
      </a-tooltip>

      <a-tooltip :content="t('app.clear')">
        <button
          icon-button
          text-base
          op70
          hover:op100
          hover:text-red-500
          @click="clear"
        >
          <div i-lucide:trash-2 text-16px />
        </button>
      </a-tooltip>

      <div w-1px h-16px bg="[var(--c-border-base)]" mx-0.5 />

      <a-tooltip :content="t('app.toggleLang')">
        <button
          icon-button
          text-base
          text-xs
          font-mono
          font-semibold
          op75
          hover:op100
          @click="toggleLocale"
        >
          {{ isZh ? 'EN' : '中' }}
        </button>
      </a-tooltip>

      <a-tooltip :content="t('app.toggleTheme')">
        <button
          icon-button
          text-base
          op70
          hover:op100
          @click="toggleTheme"
        >
          <div i-lucide:sun dark:i-lucide:moon text-16px />
        </button>
      </a-tooltip>

      <a
        href="https://github.com/cosmoscatts/meta2d-vue3"
        rel="noopener noreferrer"
        target="_blank"
        icon-button
        text-base
        no-underline
        op70
        hover:op100
      >
        <div i-lucide:github text-16px />
      </a>

      <a-tooltip :content="`${t('app.toggleRightPanel')} (])`">
        <button
          icon-button
          text-base
          :class="rightCollapsed ? 'op55' : 'text-accent bg-accent-soft'"
          @click="toggleRightSidebar"
        >
          <div i-lucide:panel-right text-16px />
        </button>
      </a-tooltip>

      <a-modal
        v-model:visible="visible"
        :title="t('msg.componentTitle')"
        @cancel="visible = false"
        @before-ok="handleBeforeOk"
        @ok="saveAsTemplate"
      >
        <a-form ref="refForm" :model="form">
          <a-form-item
            field="name"
            :label="t('msg.componentName')"
            :rules="[
              { required: true, message: t('msg.componentNameRequired') },
              { maxLength: 12, message: t('msg.componentNameMax') },
            ]"
          >
            <a-input v-model="form.name" />
          </a-form-item>
        </a-form>
      </a-modal>
    </div>
  </header>
</template>
