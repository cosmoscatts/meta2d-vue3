import type { Meta2dData } from '@meta2d/core'
import { deepClone } from '@meta2d/core'

import { restoreMachineImages } from '~/graphics/machineSvg'
import { designData, restorePointColor } from '~/runtime/design'
import { bindSocketHandler } from '~/runtime/dispatch'
import { checkVersion, DiagramVersionError, SCHEMA_VERSION } from '~/runtime/schema'
import { disposeRuntime, isApplyingTelemetry, startRuntime } from '~/runtime/telemetry'
import { getDefaultTemplateData, getTemplateById } from '~/templates'
import { getDotColor } from '~/themes/palette'
import type { ExtendedMeta2dData, ExtendedPen, ProjectRecord } from '~/types'
import { parseCatalog } from '~/utils/deviceCatalog'
import { parseDiagramFile, projectSnapshot, withoutConnections } from '~/utils/diagramFile'
import { connectHost, embedded, reportDirty, requestSave } from '~/utils/editorHost'

const PROJECTS_STORAGE_KEY = 'meta2d-projects'
const ACTIVE_PROJECT_KEY = 'meta2d-active-project-id'
const LEGACY_DATA_KEY = 'meta2d'
const AUTOSAVE_KEY = 'meta2d-autosave'

// 当前版本不认识的本地图纸原样保留，避免下次保存时被丢弃。
let unsupported: ProjectRecord[] = []
const projects = shallowRef<ProjectRecord[]>([])
const activeProjectId = ref<string>('')
const isDirty = ref(false)
const lastSavedAt = ref<number | null>(null)
const lastSaveFailed = ref(false)
const autoSaveEnabled = ref<boolean>(
  embedded
    ? false
    : typeof window !== 'undefined'
      ? localStorage.getItem(AUTOSAVE_KEY) !== 'false'
      : true,
)

const saving = ref(false)
let revision = 0
let autoSaveTimer: ReturnType<typeof setTimeout> | null = null
let suppressDirty = false
const leavePrompt = ref(false)
let resolveLeave: ((decision: 'save' | 'discard' | 'cancel') => void) | undefined

function decideLeave(decision: 'save' | 'discard' | 'cancel') {
  leavePrompt.value = false
  resolveLeave?.(decision)
  resolveLeave = undefined
}
let pendingView: number | undefined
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
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify([...list, ...unsupported]))
  } catch {
    // 尝试清理缩略图以释放 localStorage 空间后再重试一次
    const stripped = list.map(item => ({ ...item, thumbnail: undefined }))
    try {
      localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify([...stripped, ...unsupported]))
      list.splice(0, list.length, ...stripped)
    } catch (err) {
      console.error('Failed to persist projects to localStorage:', err)
      return false
    }
  }
  // 图纸已写入。仅上次打开的图纸偏好写入失败时，保留保存结果。
  try {
    localStorage.setItem(ACTIVE_PROJECT_KEY, activeId)
  } catch {
    // 重载时将从已有图纸中选择。
  }
  return true
}

function readStoredProjects(): ProjectRecord[] {
  unsupported = []
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY)
    if (!raw) {
      return []
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item): item is ProjectRecord => Boolean(
        item
        && typeof item === 'object'
        && typeof item.id === 'string'
        && item.data
        && typeof item.data === 'object'
        && Array.isArray(item.data.pens),
      ))
      .filter((item) => {
        try {
          checkVersion(item.data as ExtendedMeta2dData)
          return true
        } catch {
          unsupported.push(item)
          return false
        }
      })
      .map(item => ({ ...item, data: projectSnapshot(item.data) }))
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
  const { select } = useSelection()

  const activeProject = computed(() =>
    projects.value.find(p => p.id === activeProjectId.value) || projects.value[0],
  )

  function setAutoSave(enabled: boolean) {
    if (embedded) return
    autoSaveEnabled.value = enabled
    clearAutoSaveTimer()
    if (enabled && isDirty.value) markDirty()
    try {
      localStorage.setItem(AUTOSAVE_KEY, String(enabled))
    } catch {
      // ignore storage quota for preference flag
    }
  }

  function openDataInCanvas(data: Meta2dData, autoFit = false) {
    if (!meta2d) {
      return
    }
    clearAutoSaveTimer()
    stopEditorConnections(meta2d)
    disposeRuntime(meta2d)
    suppressDirty = true
    // 切换/打开新图纸前清理旧选中状态，避免右侧属性面板残留上一个图纸的图元
    meta2d.inactive()
    select([])

    const cloned = deepClone(projectSnapshot(data))
    // 老版本导入的本地记录也不得执行初始化脚本或自动连接。
    for (const key of ['events', 'triggers', 'globalTriggers', 'mockData', 'networkInterval']) Reflect.deleteProperty(cloned, key)
    // 迁移旧缓存中的 pen.title 到 layerName，避免触发 Meta2d 默认大块灰底悬浮框
    if (Array.isArray(cloned.pens)) {
      restoreMachineImages(cloned.pens)
      cloned.pens.forEach((pen) => {
        const extPen = pen as ExtendedPen
        restorePointColor(extPen)
        for (const key of ['events', 'triggers', 'iframe', 'video', 'audio', 'externElement', 'inputType', 'dropdownList', 'calculative', 'form', 'dataMock']) Reflect.deleteProperty(extPen, key)
        if (extPen?.title) {
          extPen.layerName ||= extPen.title
          delete extPen.title
        }
      })
    }
    cloned.locked = 0
    if (pendingView !== undefined) cancelAnimationFrame(pendingView)
    try {
      meta2d.open(cloned)
      restoreConnectionForm(meta2d)
      startRuntime(meta2d)
      bindSocketHandler(meta2d)
      useScale().syncScale(meta2d)
    } finally {
      suppressDirty = false
    }

    // 只对新模板、导入图纸和未保存视口的旧图纸做首次适配。
    if (cloned.pens?.length && (autoFit || cloned.x == null || cloned.y == null)) {
      pendingView = requestAnimationFrame(() => {
        pendingView = undefined
        runWithoutDirty(() => fitDiagram(meta2d, 1))
      })
    }
  }

  function attachHost() {
    const { importCatalog } = useDeviceCatalog()
    const unwatch = watch(isDirty, dirty => reportDirty(activeProjectId.value, dirty))
    const disconnect = connectHost(async ({ documentId, diagram, catalog }) => {
      // 校验完成后才询问是否离开，避免非法输入覆盖当前工作。
      const data = parseDiagramFile(JSON.stringify(diagram))
      const devices = catalog == null || (Array.isArray(catalog) && !catalog.length) ? [] : parseCatalog(JSON.stringify(catalog))
      if (saving.value || !await mayLeave()) return false
      openDataInCanvas(data, true)
      importCatalog(devices)
      revision++
      projects.value = [{ id: documentId, name: data.name || documentId, data, updatedAt: Date.now() }]
      activeProjectId.value = documentId
      isDirty.value = lastSaveFailed.value = false
      lastSavedAt.value = null
      return true
    })
    return () => {
      unwatch()
      disconnect()
    }
  }

  async function initWorkspace() {
    if (embedded) return
    let list = readStoredProjects()
    if (unsupported.length) Message.warning(t('msg.versionSkipped'))
    let saved = true
    let migrated = false

    if (!list.length) {
      // 迁移旧版单图纸数据，若完全无数据则默认加载工业 SCADA 示例模板
      const legacyStr = localStorage.getItem(LEGACY_DATA_KEY)
      let initialData: Meta2dData
      let initialName: string

      if (legacyStr) {
        try {
          initialData = projectSnapshot(JSON.parse(legacyStr) as Meta2dData)
          if (!Array.isArray(initialData.pens)) throw new Error('Invalid legacy data')
          migrated = true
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
        data: projectSnapshot(initialData),
      }
      list = [first]
      projects.value = list
      activeProjectId.value = first.id
      saved = persistProjectsToStorage(projects.value, activeProjectId.value)
      // 迁移成功后清理旧版重复缓存键，节省一半本地存储配额
      if (saved && migrated) {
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

    const url = new URL(window.location.href)
    const template = url.searchParams.get('edit')
    if (template && getTemplateById(template)) {
      url.searchParams.delete('edit')
      window.history.replaceState(null, '', url)
      if (saved && await applyTemplate(template)) return
    }

    const current = projects.value.find(p => p.id === activeProjectId.value) || projects.value[0]
    if (current) {
      openDataInCanvas(current.data)
      lastSavedAt.value = saved ? current.updatedAt : null
      isDirty.value = !saved
      lastSaveFailed.value = !saved
      if (!saved) Message.error(t('msg.saveQuotaError'))
    }
  }

  async function saveToHost(silent: boolean) {
    if (saving.value || !activeProjectId.value) return false
    const savedRevision = revision
    saving.value = true
    try {
      const snapshot = withoutConnections(designData(meta2d))
      const ok = await requestSave(activeProjectId.value, snapshot)
      if (!ok) throw new Error('save')
      lastSaveFailed.value = false
      if (revision !== savedRevision) return false
      isDirty.value = false
      lastSavedAt.value = Date.now()
      if (!silent) Message.success(t('msg.saveSuccess'))
      return true
    } catch {
      isDirty.value = lastSaveFailed.value = true
      Message.error(t('host.failed'))
      return false
    } finally {
      saving.value = false
    }
  }

  function saveCurrentProject(silent = false) {
    if (embedded) return saveToHost(silent)
    clearAutoSaveTimer()
    if (!meta2d) {
      return false
    }

    const data = projectSnapshot(designData(meta2d))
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

  function flushPendingAutoSave() {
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
    if (suppressDirty || isApplyingTelemetry(meta2d)) {
      return
    }
    revision++
    isDirty.value = true

    if (autoSaveEnabled.value) {
      clearAutoSaveTimer()
      autoSaveTimer = setTimeout(() => {
        saveCurrentProject(true)
      }, 1800)
    }
  }

  async function mayLeave() {
    if (!projects.value.length || !isDirty.value) return true
    if (autoSaveEnabled.value) return saveCurrentProject(true)
    if (resolveLeave) return false
    const decision = await new Promise<'save' | 'discard' | 'cancel'>((resolve) => {
      resolveLeave = resolve
      leavePrompt.value = true
    })
    return decision === 'discard' || (decision === 'save' && saveCurrentProject(true))
  }

  async function createProject(name?: string, data?: Meta2dData, silent = false) {
    if (embedded || !await mayLeave()) return

    const projectName = name?.trim() || `${t('projects.defaultName')} ${projects.value.length + 1}`
    const nextData: ExtendedMeta2dData = data
      ? projectSnapshot(deepClone(data))
      : {
          schemaVersion: SCHEMA_VERSION,
          name: projectName,
          pens: [],
          rule: true,
          grid: true,
          gridStyle: 'dots',
          gridSize: 20,
          gridColor: getDotColor(),
          x: 0,
          y: 0,
          scale: 1,
          origin: { x: 0, y: 0 },
          center: { x: 0, y: 0 },
        }
    nextData.name = projectName

    const record: ProjectRecord = {
      id: getRandomStr(8),
      name: projectName,
      updatedAt: Date.now(),
      data: nextData,
    }

    const nextList = [record, ...projects.value]
    if (!persistProjectsToStorage(nextList, record.id)) {
      Message.error(t('msg.saveQuotaError'))
      return
    }
    projects.value = nextList
    activeProjectId.value = record.id
    openDataInCanvas(nextData, true)
    isDirty.value = false
    lastSaveFailed.value = false
    lastSavedAt.value = record.updatedAt
    if (!silent) {
      Message.success(t('msg.projectCreated', { name: projectName }))
    }
    return record
  }

  /**
   * 外部导入 JSON 默认新建独立图纸，避免不可逆地覆盖用户当前正在编辑的图纸
   */
  async function importJsonDiagram(file: File) {
    try {
      const data = parseDiagramFile(await file.text())
      const name = data.name || file.name.replace(/\.json$/i, '') || t('projects.defaultName')
      const created = await createProject(name, data, true)
      if (created) {
        Message.success(t('msg.importJsonNewProject', { name: created.name }))
        Message.info(t('msg.staticImport'))
      }
      return created
    } catch (error) {
      Message.error(t(error instanceof DiagramVersionError && error.message === 'future' ? 'msg.versionFuture' : 'msg.importJsonError'))
    }
  }

  async function switchProject(id: string) {
    if (embedded) return false
    if (id === activeProjectId.value) return true
    if (!projects.value.some(p => p.id === id) || !await mayLeave()) return false
    const target = projects.value.find(p => p.id === id)
    if (!target) return false
    try {
      localStorage.setItem(ACTIVE_PROJECT_KEY, id)
    } catch {
      Message.error(t('msg.saveQuotaError'))
      return false
    }
    activeProjectId.value = id
    lastSaveFailed.value = false
    openDataInCanvas(target.data)
    isDirty.value = false
    lastSavedAt.value = target.updatedAt
    Message.success(t('msg.projectSwitched', { name: target.name }))
    return true
  }

  function renameProject(id: string, name: string) {
    if (embedded) return
    const trimmed = name.trim()
    if (!trimmed) {
      return
    }
    const nextList = projects.value.map(p =>
      p.id === id ? { ...p, name: trimmed, data: { ...p.data, name: trimmed }, updatedAt: Date.now() } : p,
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

  async function duplicateProject(id: string) {
    if (embedded) return
    const source = projects.value.find(p => p.id === id)
    if (!source) {
      return
    }
    const snapshot = id === activeProjectId.value ? designData(meta2d) : source.data
    const copyName = `${source.name} (Copy)`
    // 手动保存模式下复制当前草稿，保留原画布与未保存状态。
    if (id === activeProjectId.value && isDirty.value && !autoSaveEnabled.value) {
      const record = { id: getRandomStr(8), name: copyName, updatedAt: Date.now(), data: { ...projectSnapshot(snapshot), name: copyName } }
      const next = [record, ...projects.value]
      if (!persistProjectsToStorage(next, id)) {
        Message.error(t('msg.saveQuotaError'))
        return
      }
      projects.value = next
      Message.success(t('msg.projectCreated', { name: copyName }))
      return record
    }
    return createProject(copyName, snapshot)
  }

  function deleteProject(id: string) {
    if (embedded) return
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
      lastSavedAt.value = nextList[0].updatedAt
      isDirty.value = lastSaveFailed.value = false
    }

    Message.success(t('msg.projectDeleted'))
  }

  /**
   * 应用预设模板时新建独立图纸，保留用户原有图纸不被覆盖
   */
  async function applyTemplate(templateId: string) {
    const tpl = getTemplateById(templateId)
    if (!tpl) {
      return
    }
    const tplData = tpl.build()
    const tplName = t(tpl.nameKey)
    if (!await createProject(tplName, tplData, true)) return false
    Message.success(t('msg.templateApplied', { name: tplName }))
    return true
  }

  return {
    projects,
    activeProjectId,
    activeProject,
    isDirty,
    lastSavedAt,
    lastSaveFailed,
    autoSaveEnabled,
    leavePrompt,
    decideLeave,
    setAutoSave,
    initWorkspace,
    attachHost,
    saving,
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
