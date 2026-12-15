<script setup lang="ts">
import dayjs from 'dayjs'

import type { ProjectRecord } from '~/types'

defineOptions({ name: 'ProjectModal' })

const { t } = useI18n()
const { projectModalVisible } = useEditorState()
const {
  projects,
  activeProjectId,
  createProject,
  switchProject,
  renameProject,
  duplicateProject,
  deleteProject,
} = useProjects()

const editingId = ref<string | null>(null)
const editingName = ref('')

function startRename(project: ProjectRecord) {
  editingId.value = project.id
  editingName.value = project.name
}

function confirmRename(id: string) {
  if (editingName.value.trim()) {
    renameProject(id, editingName.value)
  }
  editingId.value = null
}

function handleCreate() {
  createProject()
  projectModalVisible.value = false
}

function handleSwitch(id: string) {
  switchProject(id)
  projectModalVisible.value = false
}

function handleDelete(project: ProjectRecord) {
  useConfirm({
    title: t('msg.clearTitle'),
    content: t('projects.deleteConfirm', { name: project.name }),
    ok() {
      deleteProject(project.id)
    },
  })
}

function formatTime(ts: number) {
  return dayjs(ts).format('YYYY-MM-DD HH:mm')
}
</script>

<template>
  <a-modal
    v-model:visible="projectModalVisible"
    :title="t('projects.title')"
    :footer="false"
    width="640px"
  >
    <div flex items-center justify-between mb-4>
      <div text-xs op60>
        {{ projects.length }} {{ t('app.projects') }}
      </div>
      <a-button type="primary" size="small" @click="handleCreate">
        <template #icon>
          <div i-lucide:plus />
        </template>
        {{ t('projects.create') }}
      </a-button>
    </div>

    <div
      flex="~ col"
      gap-2
      max-h-420px
      of-y-auto
      pr-1
    >
      <div
        v-for="item in projects"
        :key="item.id"
        border-box
        p-3
        flex
        items-center
        gap-3
        transition
        :class="item.id === activeProjectId ? 'border-primary bg-primary/5' : 'hover:bg-hover'"
      >
        <!-- 缩略图 -->
        <div
          w-72px
          h-48px
          rounded
          border-box
          shrink-0
          bg="gray/5"
          flex
          items-center
          justify-center
          of-hidden
          cursor-pointer
          @click="handleSwitch(item.id)"
        >
          <img
            v-if="item.thumbnail"
            :src="item.thumbnail"
            max-w-full
            max-h-full
            object-contain
          >
          <div v-else i-lucide:layout-template text-2xl op35 />
        </div>

        <!-- 标题与时间 -->
        <div flex-1 min-w-0>
          <div v-if="editingId === item.id" flex items-center gap-1.5>
            <a-input
              v-model="editingName"
              size="mini"
              @keyup.enter="confirmRename(item.id)"
              @blur="confirmRename(item.id)"
            />
          </div>
          <div
            v-else
            flex
            items-center
            gap-2
            cursor-pointer
            @click="handleSwitch(item.id)"
          >
            <span font-medium text-sm truncate>{{ item.name }}</span>
            <a-tag v-if="item.id === activeProjectId" color="purple" size="small">
              {{ t('projects.current') }}
            </a-tag>
          </div>
          <div text-11px op55 mt-1 font-mono>
            {{ t('projects.updatedAt') }}: {{ formatTime(item.updatedAt) }}
          </div>
        </div>

        <!-- 操作 -->
        <div flex items-center gap-1 shrink-0>
          <a-tooltip :content="t('projects.rename')">
            <button icon-button-sm op65 hover:op100 @click="startRename(item)">
              <div i-lucide:pencil />
            </button>
          </a-tooltip>
          <a-tooltip :content="t('projects.duplicate')">
            <button icon-button-sm op65 hover:op100 @click="duplicateProject(item.id)">
              <div i-lucide:copy />
            </button>
          </a-tooltip>
          <a-tooltip :content="t('projects.delete')">
            <button
              icon-button-sm
              op65
              hover:text-red-500
              hover:op100
              :disabled="projects.length <= 1"
              @click="handleDelete(item)"
            >
              <div i-lucide:trash-2 />
            </button>
          </a-tooltip>
        </div>
      </div>
    </div>
  </a-modal>
</template>
