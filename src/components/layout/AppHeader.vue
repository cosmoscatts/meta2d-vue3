<script setup lang="ts">
import type { FormInstance } from '@arco-design/web-vue'
import type { Pen } from '@meta2d/core'

import { designPen } from '~/runtime/design'
import { disposeRuntime, startRuntime } from '~/runtime/telemetry'
import { embedded } from '~/utils/editorHost'

defineOptions({ name: 'AppHeader' })

const { t, isZh, toggleLocale } = useI18n()
const { toggleDark } = useTheme()
const compact = useMediaQuery('(max-width: 1100px)')
const REPOSITORY_URL = 'https://github.com/cosmoscatts/meta2d-vue3'

const { syncScale } = useScale()
const { select } = useSelection()
const { activeProject, isDirty, saving, saveCurrentProject, markDirty } = useProjects()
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
      disposeRuntime(meta2d)
      meta2d.clear()
      startRuntime(meta2d)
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
  const data = meta2d.toComponent(meta2d.store.data.pens.map(pen => designPen(meta2d, pen))) as Pen | Pen[]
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
    class="editor-header"
    h-52px
    shrink-0
    items-center
    border-b="1 solid"
    border-base
    px-3
    bg-base
    z-20
  >
    <div
      class="workspace-controls"
      flex
      items-center
      gap-1
      min-w-0
    >
      <div class="brand">
        <img
          src="/logo.svg"
          width="28"
          height="28"
          alt="Meta2d"
          draggable="false"
        >
        <span class="hidden xl:inline">Meta2d Vue3</span>
      </div>

      <a-tooltip :mouse-enter-delay="300">
        <template #content>
          <span class="tooltip-shortcut">
            <span>{{ t('app.toggleLeftPanel') }}</span>
            <kbd class="tooltip-kbd">[</kbd>
          </span>
        </template>
        <button
          icon-button
          text-base
          class="panel-toggle"
          :aria-expanded="!leftCollapsed"
          :aria-label="t('app.toggleLeftPanel')"
          @click="toggleLeftSidebar"
        >
          <div i-lucide:panel-left text-16px />
        </button>
      </a-tooltip>

      <ToolbarFile @clear="clear" @save-component="openModal" />
      <span v-if="embedded" text-sm font-medium truncate>{{ activeProject?.name || t('host.wait') }}</span>
      <a-tooltip v-else :content="t('app.projects')" :mouse-enter-delay="300">
        <button
          action-button
          class="project-button"
          bg-surface
          text-base
          :aria-label="t('app.projects')"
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

      <a-tooltip v-if="!embedded" :content="t('app.templates')" :mouse-enter-delay="300">
        <button
          class="template-button toolbar-btn"
          :aria-label="t('app.templates')"
          @click="templateModalVisible = true"
        >
          <div i-lucide:layout-template text-14px />
          <span text-xs>{{ t('app.templates') }}</span>
        </button>
      </a-tooltip>
    </div>

    <!-- 绘图工具始终在窗口中线，两侧按可用空间收缩。 -->
    <EditorToolbar />

    <div class="header-actions" flex items-center gap-1>
      <ToolbarPreview />
      <a-tooltip :mouse-enter-delay="300">
        <template #content>
          <span class="tooltip-shortcut">
            <span>{{ t('app.save') }}</span>
            <kbd class="tooltip-kbd">{{ modKeyLabel }}+S</kbd>
          </span>
        </template>
        <button
          class="toolbar-btn save-button"
          :disabled="saving || (embedded && !activeProject)"
          relative
          :aria-label="t('app.save')"
          @click="save"
        >
          <div i-lucide:save text-15px />
          <span text-xs class="hidden xl:inline">{{ t('app.save') }}</span>
          <span
            v-if="isDirty"
            w-6px
            h-6px
            rounded-full
            bg-amber-500
            absolute
            class="top-0.5 right-0.5"
          />
        </button>
      </a-tooltip>

      <div w-1px h-16px bg="[var(--c-border-base)]" mx-0.5 />

      <a-tooltip v-if="!compact" :content="t('app.toggleLang')" :mouse-enter-delay="300">
        <button
          icon-button
          text-base
          text-xs
          font-mono
          font-semibold
          op75
          hover:op100
          :aria-label="t('app.toggleLang')"
          @click="toggleLocale"
        >
          {{ isZh ? 'EN' : '中' }}
        </button>
      </a-tooltip>

      <a-tooltip :content="t('app.toggleTheme')" :mouse-enter-delay="300">
        <button
          icon-button
          text-base
          op70
          hover:op100
          :aria-label="t('app.toggleTheme')"
          @click="toggleDark()"
        >
          <div i-lucide:sun dark:i-lucide:moon text-16px />
        </button>
      </a-tooltip>

      <a
        v-if="!compact"
        :href="REPOSITORY_URL"
        aria-label="GitHub"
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
      <a-dropdown v-else trigger="click" position="br">
        <button icon-button text-base :aria-label="t('app.preferences')">
          <div i-lucide:settings text-15px />
        </button>
        <template #content>
          <a-doption @click="toggleLocale">
            <template #icon><div i-lucide:languages /></template>
            {{ isZh ? 'English' : '简体中文' }}
          </a-doption>
          <a-doption>
            <a
              :href="REPOSITORY_URL"
              target="_blank"
              rel="noopener noreferrer"
              flex
              items-center
              gap-2
              text-base
              no-underline
            >
              <div i-lucide:github /> GitHub ↗
            </a>
          </a-doption>
        </template>
      </a-dropdown>

      <a-tooltip :mouse-enter-delay="300">
        <template #content>
          <span class="tooltip-shortcut">
            <span>{{ t('app.toggleRightPanel') }}</span>
            <kbd class="tooltip-kbd">]</kbd>
          </span>
        </template>
        <button
          icon-button
          text-base
          class="panel-toggle"
          :aria-expanded="!rightCollapsed"
          :aria-label="t('app.toggleRightPanel')"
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

<style scoped>
.editor-header {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  gap: 12px;
  white-space: nowrap;
}

.header-actions {
  justify-self: end;
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-right: 4px;
  font-size: 14px;
  font-weight: 650;
  color: var(--c-text);
}

.brand::after {
  content: "";
  width: 1px;
  height: 18px;
  margin-left: 4px;
  background: var(--c-border-base);
}

.panel-toggle {
  color: var(--c-secondary);
}

.panel-toggle[aria-expanded="true"] {
  color: var(--c-text);
  background: var(--c-field);
}

.panel-toggle:hover {
  background: var(--c-hover);
}

.workspace-controls > * {
  flex-shrink: 0;
}

.workspace-controls .project-button {
  flex-shrink: 1;
  min-width: 70px;
  max-width: clamp(120px, 14vw, 220px);
}

.template-button,
.save-button {
  gap: 6px;
  width: auto;
  padding-inline: 7px;
}

@media (width <= 1200px) {
  .editor-header {
    gap: 6px;
    padding-inline: 8px;
  }

  .template-button span {
    display: none;
  }
}
</style>
