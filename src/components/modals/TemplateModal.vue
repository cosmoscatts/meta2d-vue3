<script setup lang="ts">
import type { DiagramTemplate } from '~/templates'
import { diagramTemplates } from '~/templates'

import TemplateThumbnail from './TemplateThumbnail.vue'

defineOptions({ name: 'TemplateModal' })

const { t } = useI18n()
const { templateModalVisible } = useEditorState()
const { applyTemplate } = useProjects()
const expanded = shallowRef<DiagramTemplate>()

async function selectTemplate(id: string) {
  if (await applyTemplate(id)) templateModalVisible.value = false
}
</script>

<template>
  <a-modal
    v-model:visible="templateModalVisible"
    :title="t(expanded?.nameKey ?? 'templates.title')"
    :footer="false"
    width="920px"
    :body-style="{ maxHeight: 'calc(95dvh - 60px)', overflowY: 'auto' }"
    @close="expanded = undefined"
  >
    <template v-if="expanded">
      <TemplateThumbnail :template="expanded" class="large-preview" />
      <div flex justify-between mt-4>
        <a-button @click="expanded = undefined">{{ t('templates.back') }}</a-button>
        <a-button type="primary" @click="selectTemplate(expanded.id)">{{ t('templates.use') }}</a-button>
      </div>
    </template>
    <template v-else>
      <div text-sm mb-4 flex justify-between>
        {{ t('templates.subtitle') }}
        <a href="?templates" target="_blank" rel="noopener" text-accent>{{ t('demo.gallery') }} ↗</a>
      </div>
      <div grid="~ cols-3 gap-4">
        <article
          v-for="tpl in diagramTemplates"
          :key="tpl.id"
          border-box
          flex="~ col"
          of-hidden
        >
          <button type="button" class="thumbnail" :aria-label="`${t('templates.expand')} · ${t(tpl.nameKey)}`" @click="expanded = tpl">
            <TemplateThumbnail :template="tpl" />
            <span><span i-lucide:expand /></span>
          </button>
          <div p-3.5 flex="~ col" gap-2 flex-1>
            <div
              flex
              items-center
              gap-2
              text-sm
              font-semibold
            >
              <span :class="tpl.icon" :style="{ color: tpl.accent }" />
              {{ t(tpl.nameKey) }}
            </div>
            <div
              flex-1
              text-xs
              leading-relaxed
              mb-2
              class="description"
            >
              {{ t(tpl.descKey) }}
            </div>
            <a-button type="primary" size="small" long @click="selectTemplate(tpl.id)">{{ t('templates.use') }}</a-button>
          </div>
        </article>
      </div>
    </template>
  </a-modal>
</template>

<style scoped>
.thumbnail {
  position: relative;
  cursor: zoom-in;
  border-bottom: 1px solid var(--c-border-base);
}

.thumbnail svg,
.large-preview {
  display: block;
  width: 100%;
  height: clamp(114px, 16.5vh, 166px);
}

.thumbnail > span {
  position: absolute;
  top: 6px;
  right: 6px;
  display: flex;
  padding: 5px;
  background: var(--c-bg-base);
  border: 1px solid var(--c-border-base);
  border-radius: 6px;
}

.thumbnail:hover > span {
  color: var(--c-accent);
}

.large-preview {
  height: min(60vh, 510px);
}

.description {
  color: var(--c-secondary);
}
</style>
