<script setup lang="ts">
defineOptions({ name: 'ShortcutModal' })

const { t } = useI18n()
const { shortcutModalVisible } = useEditorState()
const shortcuts = computed(() => getShortcutList())
</script>

<template>
  <a-modal
    v-model:visible="shortcutModalVisible"
    :title="t('shortcuts.title')"
    :footer="false"
    width="560px"
  >
    <div grid="~ cols-1 sm:cols-2 gap-2.5">
      <div
        v-for="item in shortcuts"
        :key="item.labelKey"
        flex
        items-center
        justify-between
        px-3
        py-2
        rounded-md
        bg="gray/5 dark:white/5"
        border="1 base"
      >
        <span text-xs op80>{{ t(item.labelKey) }}</span>
        <kbd
          font-mono
          text-11px
          px-1.5
          py-0.5
          rounded
          bg-base
          border="1 base"
          shadow-xs
          font-semibold
        >
          {{ item.keys }}
        </kbd>
      </div>
    </div>
  </a-modal>
</template>
