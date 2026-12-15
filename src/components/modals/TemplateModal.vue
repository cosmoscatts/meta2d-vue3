<script setup lang="ts">
import { diagramTemplates } from '~/constants/templates'

defineOptions({ name: 'TemplateModal' })

const { t } = useI18n()
const { templateModalVisible } = useEditorState()
const { applyTemplate } = useProjects()

function selectTemplate(id: string) {
  applyTemplate(id)
  templateModalVisible.value = false
}
</script>

<template>
  <a-modal
    v-model:visible="templateModalVisible"
    :title="t('templates.title')"
    :footer="false"
    width="680px"
  >
    <div text-xs op65 mb-4>
      {{ t('templates.subtitle') }}
    </div>

    <div grid="~ cols-1 sm:cols-3 gap-3">
      <div
        v-for="tpl in diagramTemplates"
        :key="tpl.id"
        border-box
        p-4
        flex="~ col"
        justify-between
        gap-3
        hover:border-primary
        hover:bg="primary/5"
        transition
        cursor-pointer
        @click="selectTemplate(tpl.id)"
      >
        <div>
          <div
            w-40px
            h-40px
            rounded-lg
            flex
            items-center
            justify-center
            mb-3
            :style="{ backgroundColor: `${tpl.accent}1a`, color: tpl.accent }"
          >
            <div :class="tpl.icon" text-2xl />
          </div>
          <div font-semibold text-sm mb-1.5 text-base>
            {{ t(tpl.nameKey) }}
          </div>
          <div text-xs op65 leading-relaxed>
            {{ t(tpl.descKey) }}
          </div>
        </div>

        <a-button type="primary" size="mini" long>
          {{ t('templates.use') }}
        </a-button>
      </div>
    </div>
  </a-modal>
</template>
