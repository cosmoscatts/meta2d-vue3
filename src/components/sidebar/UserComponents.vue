<script setup lang="ts">
import { s8 } from '@meta2d/core'

defineOptions({ name: 'UserComponents' })

const { t } = useI18n()
const { templates, loadTemplates, removeTemplate: deleteStoredTemplate } = useUserComponents()

loadTemplates()

const templateComponents = computed(() => {
  return templates.value.map(({ id, image, name, data }, idx) => {
    return {
      name: name || `Component ${idx + 1}`,
      image,
      icon: '',
      id: s8(),
      data,
      template: true,
      templateId: id,
    }
  })
})

function removeTemplate(id: string) {
  useConfirm({
    title: t('msg.clearTitle'),
    content: t('sidebar.deleteComponentConfirm'),
    ok() {
      deleteStoredTemplate(id)
      Message.success(t('sidebar.deleteSuccess'))
    },
  })
}
</script>

<template>
  <div
    h-full
    w-full
    box-border
    of-y-auto
    px-3
    py-3
    of-x-hidden
  >
    <div
      v-if="!templateComponents.length"
      h-full
      flex="~ col"
      items-center
      justify-center
      text-center
      px-4
      gap-2
      op55
    >
      <div i-lucide:box text-4xl text-accent op60 />
      <div text-xs font-medium>
        {{ t('sidebar.noComponents') }}
      </div>
      <div text-11px op75 leading-relaxed>
        {{ t('sidebar.noComponentsHint') }}
      </div>
    </div>

    <div v-else grid="~ cols-2 gap-2.5" w-full>
      <div
        v-for="elem in templateComponents"
        :key="elem.templateId"
        class="group"
        flex="~ col"
        items-center
        justify-center
        relative
        min-h-92px
        bg-surface
        rounded-lg
        border="1 solid transparent"
        hover:bg-accent-soft
        hover:border-accent
        col-span-1
        px-2
        py-3
        cursor-pointer
        transition
        :draggable="true"
        @dragstart="dragStart($event, elem)"
        @click.prevent="dragStart($event, elem)"
      >
        <img :src="elem?.image" h-36px max-w-full object-contain>
        <div
          mt-2.5
          text-center
          text-11px
          truncate
          w-full
          op85
        >
          {{ elem.name }}
        </div>
        <button
          border-0
          bg-transparent
          absolute
          top-1
          right-1
          p-0.5
          rounded
          op0
          group-hover:op75
          hover:op100
          hover:text-red-500
          cursor-pointer
          @click.stop="removeTemplate(elem.templateId)"
        >
          <div i-lucide:x text-xs />
        </button>
      </div>
    </div>
  </div>
</template>
