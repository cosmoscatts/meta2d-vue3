import type { Meta2dData } from '@meta2d/core'
import { deepClone } from '@meta2d/core'

import { getDefaultTemplateData, getTemplateById } from '~/constants/templates'
import type { ExtendedMeta2dData, ExtendedPen, ProjectRecord } from '~/types'

const PROJECTS_STORAGE_KEY = 'meta2d-projects'
const ACTIVE_PROJECT_KEY = 'meta2d-active-project-id'
const LEGACY_DATA_KEY = 'meta2d'
const AUTOSAVE_KEY = 'meta2d-autosave'

const projects = shallowRef<ProjectRecord[]>([])
const activeProjectId = ref<string>('')
const isDirty = ref(false)
const lastSavedAt = ref<number | null>(null)
const lastSaveFailed = ref(false)
const autoSaveEnabled = ref<boolean>(
  typeof window !== 'undefined'
    ? localStorage.getItem(AUTOSAVE_KEY) !== 'false'
    : true,
)

let autoSaveTimer: ReturnType<typeof setTimeout> | null = null
let suppressDirty = false
let lastQuotaWarnAt = 0

function clearAutoSaveTimer() {
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer)
    autoSaveTimer = null
  }
}

/**
 * 持久化多图纸列表；若因缩略图过大触发 QuotaExceededError，会先清理缓存缩略图再重试。
 * 严格返回是否真正写入成功，杜绝静默丢数据。
 */
export function persistProjectsToStorage(list: ProjectRecord[], activeId: string): boolean {
  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(list))
    localStorage.setItem(ACTIVE_PROJECT_KEY, activeId)
    return true
  } catch {
    // 尝试清理缩略图以释放 localStorage 空间后再重试一次
    const stripped = list.map(item => ({ ...item, thumbnail: undefined }))
    try {
      localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(stripped))
      localStorage.setItem(ACTIVE_PROJECT_KEY, activeId)
      projects.value = stripped
      return true
    } catch (err) {
      console.error('Failed to persist projects to localStorage:', err)
      return false
    }
  }
}

function readStoredProjects(): ProjectRecord[] {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY)
    if (!raw) {
      return []
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function captureThumbnail(): string | undefined {
  try {
    if (!meta2d?.store?.data?.pens?.length) {
      return undefined
    }
    return meta2d.toPng(10)
  } catch {
    return undefined
  }
}

export function useProjects() {
  const { t } = useI18n()
  const { select } = useMeta2dSelection()

  const activeProject = computed(() =>
    projects.value.find(p => p.id === activeProjectId.value) || projects.value[0],
  )

  function setAutoSave(enabled: boolean) {
    autoSaveEnabled.value = enabled
    try {
      localStorage.setItem(AUTOSAVE_KEY, String(enabled))
    } catch {
      // ignore storage quota for preference flag
    }
  }

  function openDataInCanvas(data: Meta2dData) {
    if (!meta2d) {
      return
    }
    clearAutoSaveTimer()
    suppressDirty = true
    // 切换/打开新图纸前清理旧选中状态，避免右侧属性面板残留上一个图纸的图元
    meta2d.inactive()
    select([])

    const cloned = deepClone(data)
    // 迁移旧缓存中的 pen.title 到 layerName，避免触发 Meta2d 默认大块灰底悬浮框
    if (Array.isArray(cloned.pens)) {
      cloned.pens.forEach((pen) => {
        const extPen = pen as ExtendedPen
        if (extPen?.title && !extPen.layerName) {
          extPen.layerName = extPen.title
          delete extPen.title
        }
      })
    }
    cloned.locked = 0
    meta2d.open(cloned)
    bindSocketHandler(meta2d)
    setTimeout(() => {
      try {
        if (cloned.pens?.length) {
          meta2d.centerView()
        }
      } catch {
        // ignore if canvas not ready
      }
      suppressDirty = false
    }, 60)
  }

  function initWorkspace() {
    let list = readStoredProjects()

    if (!list.length) {
      // 迁移旧版单图纸数据，若完全无数据则默认加载工业 SCADA 示例模板
      const legacyStr = localStorage.getItem(LEGACY_DATA_KEY)
      let initialData: Meta2dData
      let initialName: string

      if (legacyStr) {
        try {
          initialData = JSON.parse(legacyStr) as Meta2dData
          initialName = (initialData as ExtendedMeta2dData).name || t('projects.defaultName')
        } catch {
          initialData = getDefaultTemplateData()
          initialName = t('templates.scadaName')
        }
      } else {
        initialData = getDefaultTemplateData()
        initialName = t('templates.scadaName')
      }

      const first: ProjectRecord = {
        id: getRandomStr(8),
        name: initialName,
        updatedAt: Date.now(),
        data: initialData,
      }
      list = [first]
      projects.value = list
      activeProjectId.value = first.id
      const saved = persistProjectsToStorage(projects.value, activeProjectId.value)
      // 迁移成功后清理旧版重复缓存键，节省一半本地存储配额
      if (saved && legacyStr) {
        try {
          localStorage.removeItem(LEGACY_DATA_KEY)
        } catch {
          // ignore
        }
      }
    } else {
      projects.value = list
      const savedActiveId = localStorage.getItem(ACTIVE_PROJECT_KEY)
      const exists = Boolean(savedActiveId && list.some(p => p.id === savedActiveId))
      activeProjectId.value = exists && savedActiveId ? savedActiveId : list[0].id
    }

    const current = projects.value.find(p => p.id === activeProjectId.value) || projects.value[0]
    if (current) {
      openDataInCanvas(current.data)
      lastSavedAt.value = current.updatedAt
      isDirty.value = false
      lastSaveFailed.value = false
    }
  }

  function saveCurrentProject(silent = false): boolean {
    clearAutoSaveTimer()
    if (!meta2d) {
      return false
    }

    const data = deepClone(meta2d.data()) as Meta2dData
    const now = Date.now()
    // 后台自动保存跳过高开销的 toPng() 离屏编码，避免编辑时主线程偶发掉帧
    const thumbnail = silent ? undefined : captureThumbnail()

    const prevList = projects.value
    const prevActiveId = activeProjectId.value

    const nextList = prevList.slice()
    const targetIdx = nextList.findIndex(p => p.id === activeProjectId.value)
    let nextActiveId = activeProjectId.value

    if (targetIdx !== -1) {
      nextList[targetIdx] = {
        ...nextList[targetIdx],
        data,
        updatedAt: now,
        thumbnail: thumbnail ?? nextList[targetIdx].thumbnail,
      }
    } else {
      const created: ProjectRecord = {
        id: getRandomStr(8),
        name: (data as ExtendedMeta2dData).name || t('projects.defaultName'),
        updatedAt: now,
        thumbnail,
        data,
      }
      nextList.unshift(created)
      nextActiveId = created.id
    }

    const ok = persistProjectsToStorage(nextList, nextActiveId)
    if (!ok) {
      // 持久化失败：严格保留未保存状态，绝不误报保存成功
      projects.value = prevList
      activeProjectId.value = prevActiveId
      isDirty.value = true
      lastSaveFailed.value = true
      const nowMs = Date.now()
      if (!silent || nowMs - lastQuotaWarnAt > 8000) {
        lastQuotaWarnAt = nowMs
        Message.error(t('msg.saveQuotaError'))
      }
      return false
    }

    projects.value = nextList
    activeProjectId.value = nextActiveId
    isDirty.value = false
    lastSaveFailed.value = false
    lastSavedAt.value = now

    if (!silent) {
      Message.success(t('msg.saveSuccess'))
    }
    return true
  }

  function flushPendingAutoSave(): boolean {
    clearAutoSaveTimer()
    if (!isDirty.value || !autoSaveEnabled.value) {
      return !isDirty.value
    }
    return saveCurrentProject(true)
  }

  function runWithoutDirty(fn: () => void) {
    const prev = suppressDirty
    suppressDirty = true
    try {
      fn()
    } finally {
      suppressDirty = prev
    }
  }

  function markDirty() {
    if (suppressDirty || isApplyingTelemetry()) {
      return
    }
    isDirty.value = true

    if (autoSaveEnabled.value) {
      clearAutoSaveTimer()
      autoSaveTimer = setTimeout(() => {
        saveCurrentProject(true)
      }, 1800)
    }
  }

  function createProject(name?: string, data?: Meta2dData, silent = false) {
    if (projects.value.length && isDirty.value) {
      saveCurrentProject(true)
    }

    const projectName = name?.trim() || `${t('projects.defaultName')} ${projects.value.length + 1}`
    const nextData: ExtendedMeta2dData = data
      ? deepClone(data)
      : ({ name: projectName, pens: [] } as unknown as ExtendedMeta2dData)
    nextData.name = projectName

    const record: ProjectRecord = {
      id: getRandomStr(8),
      name: projectName,
      updatedAt: Date.now(),
      data: nextData,
    }

    const nextList = [record, ...projects.value]
    const ok = persistProjectsToStorage(nextList, record.id)
    projects.value = nextList
    activeProjectId.value = record.id
    openDataInCanvas(nextData)
    isDirty.value = !ok
    lastSaveFailed.value = !ok
    if (ok) {
      lastSavedAt.value = record.updatedAt
    } else {
      Message.error(t('msg.saveQuotaError'))
    }

    if (!silent && ok) {
      Message.success(t('msg.projectCreated', { name: projectName }))
    }
    return record
  }

  /**
   * 外部导入 JSON 默认新建独立图纸，避免不可逆地覆盖用户当前正在编辑的图纸
   */
  function importJsonDiagram(data: Meta2dData, fallbackName?: string) {
    const name = ((data as ExtendedMeta2dData).name || fallbackName || t('projects.defaultName')).trim()
    const created = createProject(name, data, true)
    Message.success(t('msg.importJsonNewProject', { name: created.name }))
    return created
  }

  function switchProject(id: string) {
    if (id === activeProjectId.value) {
      return
    }
    const target = projects.value.find(p => p.id === id)
    if (!target) {
      return
    }
    if (isDirty.value) {
      saveCurrentProject(true)
    }
    activeProjectId.value = target.id
    persistProjectsToStorage(projects.value, activeProjectId.value)
    openDataInCanvas(target.data)
    isDirty.value = false
    lastSavedAt.value = target.updatedAt
    Message.success(t('msg.projectSwitched', { name: target.name }))
  }

  function renameProject(id: string, name: string) {
    const trimmed = name.trim()
    if (!trimmed) {
      return
    }
    const nextList = projects.value.map(p =>
      p.id === id ? { ...p, name: trimmed, updatedAt: Date.now() } : p,
    )
    const ok = persistProjectsToStorage(nextList, activeProjectId.value)
    if (!ok) {
      Message.error(t('msg.saveQuotaError'))
      return
    }
    projects.value = nextList
    if (id === activeProjectId.value && meta2d?.store?.data) {
      (meta2d.store.data as ExtendedMeta2dData).name = trimmed
    }
  }

  function duplicateProject(id: string) {
    const source = projects.value.find(p => p.id === id)
    if (!source) {
      return
    }
    if (id === activeProjectId.value) {
      saveCurrentProject(true)
    }
    const copyName = `${source.name} (Copy)`
    createProject(copyName, source.data)
  }

  function deleteProject(id: string) {
    if (projects.value.length <= 1) {
      Message.warning(t('msg.projectKeepOne'))
      return
    }
    const nextList = projects.value.filter(p => p.id !== id)
    if (nextList.length === projects.value.length) {
      return
    }

    const nextActiveId = activeProjectId.value === id ? nextList[0].id : activeProjectId.value
    const ok = persistProjectsToStorage(nextList, nextActiveId)
    if (!ok) {
      Message.error(t('msg.saveQuotaError'))
      return
    }

    const switched = activeProjectId.value === id
    projects.value = nextList
    activeProjectId.value = nextActiveId
    if (switched) {
      openDataInCanvas(nextList[0].data)
    }

    Message.success(t('msg.projectDeleted'))
  }

  /**
   * 应用预设模板时新建独立图纸，保留用户原有图纸不被覆盖
   */
  function applyTemplate(templateId: string) {
    const tpl = getTemplateById(templateId)
    if (!tpl) {
      return
    }
    const tplData = tpl.build()
    const tplName = t(tpl.nameKey)
    createProject(tplName, tplData, true)
    Message.success(t('msg.templateApplied', { name: tplName }))
  }

  return {
    projects,
    activeProjectId,
    activeProject,
    isDirty,
    lastSavedAt,
    lastSaveFailed,
    autoSaveEnabled,
    setAutoSave,
    initWorkspace,
    openDataInCanvas,
    saveCurrentProject,
    flushPendingAutoSave,
    runWithoutDirty,
    markDirty,
    createProject,
    importJsonDiagram,
    switchProject,
    renameProject,
    duplicateProject,
    deleteProject,
    applyTemplate,
  }
}
