import type { UserTemplate } from '~/types'
import { embedded } from '~/utils/editorHost'

const STORAGE_KEY = 'meta2d-templates'

const templates = shallowRef<UserTemplate[]>([])

function readTemplates(): UserTemplate[] {
  if (embedded) return templates.value
  if (typeof window === 'undefined') {
    return []
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return []
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeTemplates(list: UserTemplate[]): boolean {
  try {
    if (!embedded) localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
    templates.value = list
    return true
  } catch (err) {
    console.warn('Failed to persist user templates:', err)
    return false
  }
}

export function useUserComponents() {
  function loadTemplates() {
    templates.value = readTemplates()
  }

  function addTemplate(item: Omit<UserTemplate, 'id'>): boolean {
    const next: UserTemplate[] = [
      ...readTemplates(),
      { id: getRandomStr(6), ...item },
    ]
    return writeTemplates(next)
  }

  function removeTemplate(id: string): boolean {
    const next = readTemplates().filter(item => item.id !== id)
    return writeTemplates(next)
  }

  return {
    templates,
    loadTemplates,
    addTemplate,
    removeTemplate,
  }
}
