const isDark = useDark()

function toggleDark() {
  isDark.value = !isDark.value
}

function createArcoTheme() {
  if (typeof document === 'undefined') {
    return
  }
  if (isDark.value) {
    document.body.setAttribute('arco-theme', 'dark')
  } else {
    document.body.removeAttribute('arco-theme')
  }
}

watch(isDark, createArcoTheme, { immediate: true })

export function useTheme() {
  return { isDark, toggleDark }
}
