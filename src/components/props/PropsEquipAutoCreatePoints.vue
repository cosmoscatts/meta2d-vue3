<script setup lang="ts">
import type { Pen } from '@meta2d/core'
import { deepClone, EditType, s8 } from '@meta2d/core'

import { SIGNAL_INFO_MAP, SIGNAL_KEYS, SIGNAL_REGISTRY } from '~/constants/signals'
import type { PointGroupItem } from '~/graphics/measurementPoint'
import { computePointGroupSize, createBaseCombinePoint, createPointGroupCard, LONG_SIGNAL_LAYOUT, POINT_GROUP_COLORS } from '~/graphics/measurementPoint'
import { designPen } from '~/runtime/design'
import { isPointCard, isPointCombine, isPointGroup, resolvePointParts } from '~/runtime/identity'
import { getDefaultPenColor, getPointBorder } from '~/themes/palette'
import type { ExtendedPen, PointAlertConfig } from '~/types'
import { connectEquipToPoint } from '~/utils/meta2d/point/connect'
import type { AnchorSide, PointLayoutMode } from '~/utils/meta2d/point/layout'
import { computeSmartPointPositions, inferPointLayout } from '~/utils/meta2d/point/layout'

defineOptions({
  name: 'PropsEquipAutoCreatePoints',
})

type PointDisplayMode = 'device' | 'point' | 'signal'

const { equipId, hasSelectedEquip } = defineProps<{
  equipId: string
  hasSelectedEquip: boolean
}>()

const { catalog, catalogPoint, createPointOptions, equipOptions } = useDeviceCatalog()
const { isDark } = useTheme()
const { t, isZh, graphicLabel } = useI18n()
const { selections } = useSelection()
const { refreshCanvasStats } = useEditorState()

const DEFAULT_ACTIVE_SIGNALS = ['A', 'V', 'D', 'T']
const activeSignalKeys = ref<string[]>([...DEFAULT_ACTIVE_SIGNALS])
const catalogDevice = computed(() => catalog.find(d => d.id === equipId))
const visibleSignalKeys = computed<string[]>(() =>
  SIGNAL_KEYS.filter(key => activeSignalKeys.value.includes(key)),
)
const visibleSignals = computed(() =>
  visibleSignalKeys.value.map(key => SIGNAL_INFO_MAP[key]).filter(Boolean),
)
const useCompactRowChips = computed(() => visibleSignals.value.length > 4)
const matrixGridStyle = computed(() => ({
  gridTemplateColumns: `minmax(68px, 1.45fr) repeat(${Math.max(1, visibleSignals.value.length)}, minmax(0, 1fr))`,
}))

function clearSignalAcrossPoints(key: string) {
  const next: Record<string, string[]> = {}
  let changed = false
  for (const [pointId, list] of Object.entries(signalCheckData.value)) {
    if (list.includes(key)) {
      next[pointId] = list.filter(item => item !== key)
      changed = true
    } else {
      next[pointId] = list
    }
  }
  if (changed) signalCheckData.value = next
}

function toggleActiveSignal(key: string) {
  if (activeSignalKeys.value.includes(key)) {
    // 取消启用信号胶囊时同步清除该信号在各测点下的勾选，保证所见即所得、无隐形残留
    clearSignalAcrossPoints(key)
    if (activeSignalKeys.value.length <= 1) return
    activeSignalKeys.value = activeSignalKeys.value.filter(k => k !== key)
  } else {
    activeSignalKeys.value = [...activeSignalKeys.value, key]
  }
}

function hasCheckedSignal(key: string) {
  return Object.values(signalCheckData.value).some(list => list.includes(key))
}

function toggleSinglePointSignal(pointId: string, sigKey: string) {
  const current = signalCheckData.value[pointId] || []
  const next = current.includes(sigKey)
    ? current.filter(k => k !== sigKey)
    : [...current, sigKey]
  signalCheckData.value = {
    ...signalCheckData.value,
    [pointId]: next,
  }
}

function resolveSignalDisplay(signalType: string, customUnit?: string) {
  const builtin = SIGNAL_INFO_MAP[signalType]
  if (builtin) {
    return {
      label: graphicLabel(builtin.nameText),
      valueText: graphicLabel(builtin.valueText),
      unit: builtin.unit,
      lightBg: builtin.lightBg,
      darkBg: builtin.darkBg,
    }
  }
  return {
    label: signalType || graphicLabel('测点'),
    valueText: customUnit ? `-- ${customUnit}` : '--',
    unit: '',
    lightBg: POINT_GROUP_COLORS.lightBg,
    darkBg: POINT_GROUP_COLORS.darkBg,
  }
}

// 生成配置：支持「按设备 / 按测点 / 按信号」三种粒度自由选择与一键互转
const displayMode = ref<PointDisplayMode>('device')
const existingMode = ref<PointDisplayMode | null>(null)
const layoutMode = ref<PointLayoutMode>('bottom')
const existingLayout = ref<PointLayoutMode | null>(null)
const autoConnect = ref(true)
const autoAlert = ref(true)

// 已经创建的测点 { [pointId]: ['A', 'V', ...] }
const createdPointInfo = ref<Record<string, string[]>>({})
const pointOptions = ref<{ value: string; label: string }[]>([])
const signalCheckData = ref<Record<string, string[]>>({})
const pointIdKeyMap = ref<Record<string, string[]>>({})

const modeChoices = [
  ['device', 'equip.modeDevice'],
  ['point', 'equip.modePoint'],
  ['signal', 'equip.modeSignal'],
] as const

const modeHintKey = computed(() => {
  if (displayMode.value === 'device') return 'equip.modeDeviceHint'
  if (displayMode.value === 'point') return 'equip.modePointHint'
  return 'equip.modeSignalHint'
})

const modeLabelKey = computed(() => {
  if (displayMode.value === 'device') return 'equip.modeDevice'
  if (displayMode.value === 'point') return 'equip.modePoint'
  return 'equip.modeSignal'
})

const layoutLabelKey = computed(() => {
  if (layoutMode.value === 'right') return 'equip.layoutRight'
  if (layoutMode.value === 'sides') return 'equip.layoutSides'
  return 'equip.layoutBottom'
})

const layoutChoices = computed(() =>
  displayMode.value === 'device'
    ? ([['bottom', 'equip.layoutBottom'], ['right', 'equip.layoutRight']] as const)
    : ([['bottom', 'equip.layoutBottom'], ['sides', 'equip.layoutSides'], ['right', 'equip.layoutRight']] as const),
)

watch(displayMode, (mode) => {
  if (mode === 'device' && layoutMode.value === 'sides') {
    layoutMode.value = 'bottom'
  }
})

function isPointScopedGroup(pen: ExtendedPen) {
  return isPointGroup(pen.name) && (pen.tags?.length ?? 0) >= 3 && pen.tags?.[2] === 'hasPointGroup'
}

function isRowAllChecked(pointId: string) {
  const selected = signalCheckData.value[pointId] || []
  return visibleSignalKeys.value.every(key => selected.includes(key))
}

function isRowIndeterminate(pointId: string) {
  const selected = signalCheckData.value[pointId] || []
  const count = visibleSignalKeys.value.filter(key => selected.includes(key)).length
  return count > 0 && count < visibleSignalKeys.value.length
}

function toggleRowSignals(pointId: string) {
  const visibleSet = new Set(visibleSignalKeys.value)
  const others = (signalCheckData.value[pointId] || []).filter(key => !visibleSet.has(key))
  const next = isRowAllChecked(pointId) ? others : [...others, ...visibleSignalKeys.value]
  signalCheckData.value = {
    ...signalCheckData.value,
    [pointId]: next,
  }
}

function isCatalogPointChecked(pointId: string) {
  return (signalCheckData.value[pointId]?.length || 0) > 0
}

function toggleCatalogPoint(pointId: string, signal?: string) {
  const next = isCatalogPointChecked(pointId) ? [] : [signal || 'T']
  signalCheckData.value = {
    ...signalCheckData.value,
    [pointId]: next,
  }
}

const catalogCheckedCount = computed(() =>
  (catalogDevice.value?.points ?? []).filter(p => isCatalogPointChecked(p.id)).length,
)

const isAllCatalogChecked = computed(() => {
  const list = catalogDevice.value?.points ?? []
  return list.length > 0 && catalogCheckedCount.value === list.length
})

const isCatalogIndeterminate = computed(() => {
  const list = catalogDevice.value?.points ?? []
  return catalogCheckedCount.value > 0 && catalogCheckedCount.value < list.length
})

function toggleAllCatalogPoints() {
  const list = catalogDevice.value?.points ?? []
  const selectAll = !isAllCatalogChecked.value
  const next: Record<string, string[]> = {}
  for (const pt of list) {
    next[pt.id] = selectAll ? [pt.signal || 'T'] : []
  }
  signalCheckData.value = next
}

function catalogPointBadge(signal?: string, unit?: string) {
  const spec = signal ? SIGNAL_INFO_MAP[signal] : undefined
  const sigText = spec ? graphicLabel(spec.nameText) : (signal || '')
  const unitText = unit || spec?.unit || ''
  return [sigText, unitText].filter(Boolean).join(' · ')
}

const isAllPointsChecked = computed(() => {
  if (!pointOptions.value.length) {
    return false
  }
  return pointOptions.value.every(({ value }) => isRowAllChecked(value))
})

const isAllPointsIndeterminate = computed(() => {
  if (!pointOptions.value.length || isAllPointsChecked.value) {
    return false
  }
  return pointOptions.value.some(({ value }) => {
    const selected = signalCheckData.value[value] || []
    return visibleSignalKeys.value.some(key => selected.includes(key))
  })
})

function toggleAllPoints() {
  const shouldSelectAll = !isAllPointsChecked.value
  const visibleSet = new Set(visibleSignalKeys.value)
  const nextSignals: Record<string, string[]> = {}
  pointOptions.value.forEach(({ value }) => {
    const others = (signalCheckData.value[value] || []).filter(key => !visibleSet.has(key))
    nextSignals[value] = shouldSelectAll ? [...others, ...visibleSignalKeys.value] : others
  })
  signalCheckData.value = nextSignals
}

function findEquipmentGroupCards(): ExtendedPen[] {
  if (!meta2d || !equipId) return []
  return (meta2d.find('hasPointGroup') as ExtendedPen[])
    .filter(pen => pen.tags?.[0] === equipId && isPointGroup(pen.name))
}

function findEquipmentPoints(): ExtendedPen[] {
  if (!meta2d || !equipId) return []
  const pointPens = meta2d.find('hasPointId') as ExtendedPen[]
  if (!pointPens.length) return []
  const pointPenIds = new Set(pointPens.map(pen => pen.id))
  return (meta2d.find(equipId) as ExtendedPen[]).filter(pen => pointPenIds.has(pen.id))
}

function getAllCreatedPoints() {
  if (!meta2d || !hasSelectedEquip) {
    existingMode.value = null
    existingLayout.value = null
    return
  }

  const currentEquipPoints = findEquipmentPoints()
  const groupCards = findEquipmentGroupCards()
  const separateCards = currentEquipPoints.filter(pen => isPointCombine(pen.name))
  const hasSeparate = separateCards.length > 0
  const hasPointGroups = groupCards.some(isPointScopedGroup)
  const hasDeviceGroups = groupCards.some(pen => !isPointScopedGroup(pen))

  if (hasDeviceGroups && !hasPointGroups && !hasSeparate) {
    existingMode.value = 'device'
  } else if (hasPointGroups && !hasDeviceGroups && !hasSeparate) {
    existingMode.value = 'point'
  } else if (hasSeparate || groupCards.length) {
    existingMode.value = 'signal'
  } else {
    existingMode.value = null
  }

  const equipPen = selections.pen as Pen | undefined
  const equipRect = equipPen ? meta2d.getPenRect(equipPen) : undefined
  const topCards = [...groupCards, ...separateCards]
  if (equipRect && topCards.length) {
    const cardRects = topCards
      .map(pen => meta2d.getPenRect(pen as Pen))
      .filter((r): r is NonNullable<typeof r> => Boolean(r && Number.isFinite(r.x) && Number.isFinite(r.y)))
      .map(r => ({ x: r.x, y: r.y, width: r.width || 140, height: r.height || 98 }))
    existingLayout.value = inferPointLayout(
      { x: equipRect.x ?? 0, y: equipRect.y ?? 0, width: equipRect.width || 150, height: equipRect.height || 110 },
      cardRects,
    )
  } else {
    existingLayout.value = null
  }

  if (!currentEquipPoints.length) {
    createdPointInfo.value = {}
    pointIdKeyMap.value = {}
    return
  }

  createdPointInfo.value = currentEquipPoints.reduce((prev, cur) => {
    const tags = cur.tags || []
    const pointId = tags.length >= 2 ? tags[1] : ''
    if (!pointId) {
      return prev
    }
    const o = prev[pointId] || []
    const sig = getSignalTypeValue(cur)
      || (cur.dataId?.startsWith(`${pointId}-`) ? cur.dataId.slice(pointId.length + 1) : '')
    if (sig && !o.includes(sig)) {
      prev[pointId] = [...o, sig]
    }
    return prev
  }, {} as Record<string, string[]>)

  pointIdKeyMap.value = currentEquipPoints.reduce((prev, cur) => {
    const dataId = cur.dataId
    if (!dataId) {
      return prev
    }
    const o = prev[dataId] || []
    prev[dataId] = [...o, cur.id].filter(Boolean) as string[]
    return prev
  }, {} as Record<string, string[]>)
}

function setSignalData() {
  getAllCreatedPoints()
  if (existingMode.value) {
    displayMode.value = existingMode.value
  }
  if (existingLayout.value) {
    layoutMode.value = displayMode.value === 'device' && existingLayout.value === 'sides'
      ? 'bottom'
      : existingLayout.value
  }
  const currentCreated = createdPointInfo.value
  const createdPointIds = Object.keys(currentCreated)
  const usedSignals = new Set(Object.values(currentCreated).flat().filter(k => Boolean(SIGNAL_INFO_MAP[k])))
  if (usedSignals.size) {
    activeSignalKeys.value = SIGNAL_KEYS.filter(k => usedSignals.has(k))
  }
  const nextSignalCheckData: Record<string, string[]> = {}
  pointOptions.value.forEach(({ value }) => {
    nextSignalCheckData[value] = createdPointIds.includes(value)
      ? [...currentCreated[value]]
      : []
  })
  signalCheckData.value = nextSignalCheckData
}

// 必须 immediate: true，否则选中已绑定设备时测点列表不会立刻回显
watch(() => createPointOptions(equipId), (options) => {
  if (equipId) {
    pointOptions.value = options
    setSignalData()
  } else {
    pointOptions.value = []
    createdPointInfo.value = {}
    signalCheckData.value = {}
    existingMode.value = null
    existingLayout.value = null
  }
}, { immediate: true })

function formatSignKeys(obj: Record<string, string[]>) {
  const ordered: string[] = []
  const seen = new Set<string>()
  for (const { value: pointId } of pointOptions.value) {
    const list = obj[pointId]
    if (!list?.length) continue
    for (const sig of SIGNAL_KEYS) {
      if (list.includes(sig)) {
        const key = `${pointId}-${sig}`
        seen.add(key)
        ordered.push(key)
      }
    }
    for (const sig of list) {
      const key = `${pointId}-${sig}`
      if (!seen.has(key)) {
        seen.add(key)
        ordered.push(key)
      }
    }
  }
  for (const [key, value] of Object.entries(obj)) {
    if (!value?.length) continue
    for (const sig of value) {
      const full = `${key}-${sig}`
      if (!seen.has(full)) ordered.push(full)
    }
  }
  return ordered
}

const checkedKeys = computed(() => formatSignKeys(signalCheckData.value))

const checkedPointCount = computed(() => {
  const ids = new Set<string>()
  for (const key of checkedKeys.value) {
    ids.add(parseKey(key).pointId)
  }
  return ids.size
})

const pendingDiff = computed(() => {
  const oldSigns = formatSignKeys(createdPointInfo.value)
  const currentSigns = checkedKeys.value
  const add = currentSigns.filter(i => !oldSigns.includes(i))
  const remove = oldSigns.filter(i => !currentSigns.includes(i))
  return { add, remove }
})

const modeChanged = computed(() =>
  existingMode.value !== null && existingMode.value !== displayMode.value && checkedKeys.value.length > 0,
)

const layoutChanged = computed(() =>
  existingLayout.value !== null && existingLayout.value !== layoutMode.value && checkedKeys.value.length > 0,
)

const hasChanges = computed(() =>
  pendingDiff.value.add.length > 0 || pendingDiff.value.remove.length > 0 || modeChanged.value || layoutChanged.value,
)

function selectRecommended() {
  const nextSignals: Record<string, string[]> = {}
  if (catalogDevice.value) {
    catalogDevice.value.points.forEach((pt, idx) => {
      nextSignals[pt.id] = idx < 6 ? [pt.signal || 'T'] : []
    })
    signalCheckData.value = nextSignals
    return
  }
  const picks = visibleSignalKeys.value.slice(0, 3)
  pointOptions.value.slice(0, 3).forEach(({ value }, idx) => {
    nextSignals[value] = [picks[idx] || picks[0] || 'T']
  })
  pointOptions.value.slice(3).forEach(({ value }) => {
    nextSignals[value] = []
  })
  signalCheckData.value = nextSignals
}

function clearSelection() {
  const nextSignals: Record<string, string[]> = {}
  pointOptions.value.forEach(({ value }) => {
    nextSignals[value] = []
  })
  signalCheckData.value = nextSignals
}

function snapshotBatch(deviceId: string, ids: Set<string>): Pen[] {
  const snapshot: Pen[] = []
  meta2d.store.data.pens.forEach((pen, layer) => {
    if (!pen.id || (pen.id !== deviceId && !ids.has(pen.id))) return
    const copy = deepClone(pen, true) as Pen
    if (copy.calculative) copy.calculative.layer = layer
    snapshot.push(copy)
  })
  // 内核按逆序插回原图层。
  return snapshot.reverse()
}

interface PreservedPointConfig {
  label?: string
  sourceKey?: string
  unit?: string
  precision?: number
  staleTimeout?: number
  alertConfig?: PointAlertConfig
  sampleRange?: [number, number]
}

interface PreservedCardStyle {
  x?: number
  y?: number
  title?: string
  background?: string
  borderColor?: string
  hasBorder?: boolean
  borderRadius?: number
  globalAlpha?: number
}

function readCardStyle(group?: ExtendedPen): PreservedCardStyle | undefined {
  if (!group) return undefined
  const rect = meta2d.getPenRect(group as Pen)
  const bg = group.children?.[0] ? designPen(meta2d, meta2d.store.pens[group.children[0]]) : undefined
  const header = group.children?.[1] ? designPen(meta2d, meta2d.store.pens[group.children[1]]) : undefined
  return {
    x: rect && Number.isFinite(rect.x) ? rect.x : undefined,
    y: rect && Number.isFinite(rect.y) ? rect.y : undefined,
    title: header?.text || undefined,
    background: bg?.background,
    borderColor: bg?.color,
    hasBorder: bg ? bg.lineWidth !== 0 : true,
    borderRadius: bg?.borderRadius,
    globalAlpha: bg?.globalAlpha,
  }
}

function collectExistingConfigs(): Map<string, PreservedPointConfig> {
  const map = new Map<string, PreservedPointConfig>()
  const pens = meta2d.store.pens as Record<string, ExtendedPen>
  for (const pen of findEquipmentPoints()) {
    if (!pen.dataId || map.has(pen.dataId)) continue
    const base = designPen(meta2d, pen)
    const parts = resolvePointParts(pens, pen)
    map.set(pen.dataId, {
      label: parts.label?.text || undefined,
      sourceKey: base.sourceKey,
      unit: base.unit,
      precision: base.precision,
      staleTimeout: base.staleTimeout,
      alertConfig: base.alertConfig ? deepClone(base.alertConfig) : undefined,
      sampleRange: base.sampleRange ? [...base.sampleRange] : undefined,
    })
  }
  return map
}

function parseKey(key: string) {
  const lastDividerIndex = key.lastIndexOf('-')
  return {
    pointId: key.slice(0, lastDividerIndex),
    signalType: key.slice(lastDividerIndex + 1),
  }
}

function defaultAlertConfig(): PointAlertConfig | undefined {
  if (!autoAlert.value) return undefined
  return {
    enabled: true,
    min: 30,
    max: 85,
    alertColor: '#F53F3F',
    normalColor: '#00B42A',
  }
}

function buildGroupItem(
  key: string,
  defaultLabel: string,
  preserved: PreservedPointConfig | undefined,
  keepLabel: boolean,
): PointGroupItem {
  const { pointId, signalType } = parseKey(key)
  const spec = catalogPoint(equipId, pointId)
  const display = resolveSignalDisplay(signalType, preserved?.unit ?? spec?.unit)
  const matchedSpec = spec && (spec.signal ?? 'T') === signalType ? spec : undefined
  const unit = preserved?.unit ?? matchedSpec?.unit ?? display.unit
  const placeholder = unit ? `-- ${unit}` : '--'

  return {
    pointId,
    signalType,
    dataId: key,
    label: (keepLabel && preserved?.label) || defaultLabel,
    placeholder,
    sourceKey: preserved?.sourceKey ?? matchedSpec?.id,
    unit: preserved?.unit ?? matchedSpec?.unit,
    precision: preserved?.precision ?? matchedSpec?.precision,
    staleTimeout: preserved?.staleTimeout,
    alertConfig: preserved?.alertConfig ?? defaultAlertConfig(),
    sampleRange: preserved?.sampleRange,
  }
}

function buildStandalonePoint(
  key: string,
  placement: { x: number; y: number; width: number; height: number },
  preserved: PreservedPointConfig | undefined,
  keepLabel: boolean,
  scale: number,
  origin: { x: number; y: number },
) {
  const { pointId, signalType } = parseKey(key)
  const pointName = (keepLabel && preserved?.label) || pointOptions.value.find(i => i.value === pointId)?.label || graphicLabel('测点')
  const spec = catalogPoint(equipId, pointId)
  const display = resolveSignalDisplay(signalType, preserved?.unit ?? spec?.unit)
  const textColor = getDefaultPenColor()
  const id = s8()

  const pointObj = createBaseCombinePoint(
    pointName,
    display.label,
    display.valueText,
    graphicLabel('实时在线'),
    { id, dataId: key, tags: [equipId, pointId, 'hasPointId'] },
  ) as ExtendedPen[]

  const root = pointObj[0]
  if (preserved?.sourceKey !== undefined) {
    root.sourceKey = preserved.sourceKey
    root.unit = preserved.unit
    root.precision = preserved.precision
    root.staleTimeout = preserved.staleTimeout
    root.sampleRange = preserved.sampleRange
  } else if (spec && (spec.signal ?? 'T') === signalType) {
    root.sourceKey = spec.id
    root.unit = spec.unit
    root.precision = spec.precision
  }
  root.layerName = `${pointName} (${display.label})`
  // addPens(pens, false) 接收缩放后的画布坐标；子图元保持 0..1 相对比例。
  root.x = Math.round(placement.x * scale + origin.x)
  root.y = Math.round(placement.y * scale + origin.y)
  root.width = Math.round(placement.width * scale)
  root.height = Math.round(placement.height * scale)

  const alertConfig = preserved?.alertConfig ?? defaultAlertConfig()
  if (alertConfig) root.alertConfig = alertConfig

  // 统一亮/暗色主题卡片外观与正圆指示灯
  const border = getPointBorder()
  pointObj[1].background = isDark.value ? display.darkBg : display.lightBg
  pointObj[1].color = border
  pointObj[1].globalAlpha = 0.92
  pointObj[1].borderRadius = 0.08
  pointObj[6].color = border
  pointObj[6].activeColor = border
  pointObj[6].hoverColor = border
  pointObj[2].fontWeight = 'bold'
  pointObj[2].textColor = textColor
  pointObj[3].textColor = textColor
  pointObj[4].fontWeight = 'bold'
  pointObj[4].textColor = textColor
  pointObj[5].fontSize = 11
  pointObj[5].textColor = isDark.value ? '#A9B7CA' : '#52647D'
  if (!isZh.value) {
    Object.assign(pointObj[3], LONG_SIGNAL_LAYOUT.label)
    Object.assign(pointObj[7], LONG_SIGNAL_LAYOUT.dot)
  }
  pointObj[7].y = 0.325
  pointObj[7].width = 0.068
  pointObj[7].height = 0.097
  if (alertConfig?.normalColor) {
    pointObj[7].background = alertConfig.normalColor
    pointObj[7].color = alertConfig.normalColor
    pointObj[7].activeColor = alertConfig.normalColor
    pointObj[7].hoverColor = alertConfig.normalColor
  }

  pointObj.forEach((o, i) => {
    if (o.name === 'text') {
      o.activeTextColor = o.hoverTextColor = o.textColor
    }
    if (i > 0) {
      o.parentId = id
    }
  })

  return { pens: pointObj, rootId: id, pointName }
}

function collectRemovedIds(keysToRemove: string[], removeAllGroups: boolean, removeAllSeparate: boolean) {
  const removed = new Set<string>()
  const addTree = (pen?: Pen) => {
    if (!pen?.id) return
    removed.add(pen.id)
    for (const childId of pen.children ?? []) removed.add(childId)
  }

  if (removeAllGroups) {
    for (const group of findEquipmentGroupCards()) addTree(group)
    // 清理该设备对应的所有聚合连线（按设备 & 按测点）
    for (const pen of meta2d.store.data.pens) {
      if (pen.id && pen.tags?.includes(equipId) && pen.tags.some(tag => tag.startsWith('point-link-group-'))) {
        removed.add(pen.id)
      }
    }
  }

  if (removeAllSeparate) {
    for (const pen of findEquipmentPoints()) {
      if (!isPointCombine(pen.name)) continue
      addTree(pen)
      if (pen.dataId) {
        for (const link of meta2d.find('point-link-' + pen.dataId)) {
          if (link.id && link.tags?.includes(equipId)) removed.add(link.id)
        }
      }
    }
  } else {
    for (const key of keysToRemove) {
      for (const id of pointIdKeyMap.value[key] ?? []) {
        const pen = meta2d.store.pens[id]
        if (pen && isPointCombine(pen.name)) addTree(pen)
      }
      for (const link of meta2d.find('point-link-' + key)) {
        if (link.id && link.tags?.includes(equipId)) removed.add(link.id)
      }
    }
  }

  return removed
}

function collectOccupiedRects(removed: Set<string>) {
  return meta2d.store.data.pens
    .filter(p => isPointCard(p.name) && p.id && !removed.has(p.id))
    .map(pen => meta2d.getPenRect(pen))
    .filter((r): r is NonNullable<typeof r> => Boolean(r && Number.isFinite(r.x) && Number.isFinite(r.y)))
    .map(r => ({ x: r.x, y: r.y, width: r.width || 140, height: r.height || 98 }))
}

/**
 * 智能批量生成/同步测点：
 * - 支持「按设备（整机 1 卡）/ 按测点（每测点 1 卡）/ 按信号（每信号 1 卡）」三种粒度及一键互转
 * - 围绕当前选中设备自动排布，支持自动连线与默认阈值告警
 * - 全程单条 Replace 历史记录，可一步完整撤销/重做
 */
function autoGeneratePoints() {
  const { add, remove } = pendingDiff.value
  if (!hasChanges.value) {
    return
  }

  const equipPen = selections.pen as ExtendedPen | undefined
  if (!equipPen?.id) {
    Message.warning(t('equip.layoutFailed'))
    return
  }

  const equipRect = meta2d.getPenRect(equipPen as Pen) || { x: 240, y: 180, width: 150, height: 110 }
  const normalizedEquipRect = {
    x: equipRect.x ?? 240,
    y: equipRect.y ?? 180,
    width: equipRect.width || 150,
    height: equipRect.height || 110,
  }
  const { scale = 1, origin = { x: 0, y: 0 } } = meta2d.store.data
  const existingConfigs = collectExistingConfigs()
  const wasModeChange = modeChanged.value
  const wasLayoutChange = layoutChanged.value
  const keepLabel = existingMode.value === displayMode.value
  const notifyApplied = () => {
    if (wasModeChange && !add.length && !remove.length) {
      Message.success(t('equip.modeSwitched', { mode: t(modeLabelKey.value) }))
    } else if (wasLayoutChange && !add.length && !remove.length) {
      Message.success(t('equip.layoutSwitched', { layout: t(layoutLabelKey.value) }))
    } else {
      Message.success(t('equip.pointsApplied', { add: add.length, remove: remove.length }))
    }
  }

  // 1. 按设备合并：整台设备所有勾选测点与信号合为 1 张卡片
  if (displayMode.value === 'device') {
    const existingDeviceCard = findEquipmentGroupCards().find(pen => !isPointScopedGroup(pen))
    const preservedCard = readCardStyle(existingDeviceCard)
    const removed = collectRemovedIds(remove, true, true)
    const keys = checkedKeys.value
    const before = snapshotBatch(equipPen.id, removed)
    const added = new Set<string>()

    if (keys.length) {
      const size = computePointGroupSize(keys.length, false)
      let placement: { x: number; y: number; width: number; height: number }
      if (!wasLayoutChange && preservedCard?.x !== undefined && preservedCard.y !== undefined) {
        placement = { x: preservedCard.x, y: preservedCard.y, width: size.width, height: size.height }
      } else {
        const occupied = collectOccupiedRects(removed)
        const groupLayout: PointLayoutMode = layoutMode.value === 'right' ? 'right' : 'bottom'
        const placements = computeSmartPointPositions(
          normalizedEquipRect,
          1,
          groupLayout,
          { width: size.width, height: size.height },
          { x: 18, y: 18 },
          occupied,
        )
        if (!placements.length) {
          Message.warning(t('equip.layoutFailed'))
          return
        }
        placement = placements[0]
      }

      const signalCountByPoint = new Map<string, number>()
      for (const key of keys) {
        const { pointId } = parseKey(key)
        signalCountByPoint.set(pointId, (signalCountByPoint.get(pointId) ?? 0) + 1)
      }

      const items: PointGroupItem[] = keys.map((key) => {
        const { pointId, signalType } = parseKey(key)
        const spec = catalogPoint(equipId, pointId)
        const pointName = pointOptions.value.find(i => i.value === pointId)?.label || graphicLabel('测点')
        const signalText = resolveSignalDisplay(signalType, spec?.unit).label
        const needsSignalSuffix = !spec || (signalCountByPoint.get(pointId) ?? 0) > 1
        const defaultLabel = needsSignalSuffix ? `${pointName}·${signalText}` : pointName
        return buildGroupItem(key, defaultLabel, existingConfigs.get(key), keepLabel)
      })

      const equipLabel = preservedCard?.title
        || equipOptions.value.find(i => i.value === equipId)?.label
        || equipPen.layerName
        || equipId

      const groupId = s8()
      const groupPens = createPointGroupCard(items, {
        id: groupId,
        equipId,
        title: equipLabel,
        dark: isDark.value,
        background: preservedCard?.background,
        borderColor: preservedCard?.borderColor,
        hasBorder: preservedCard?.hasBorder ?? true,
        borderRadius: preservedCard?.borderRadius,
        globalAlpha: preservedCard?.globalAlpha,
      })

      const root = groupPens[0]
      root.x = Math.round(placement.x * scale + origin.x)
      root.y = Math.round(placement.y * scale + origin.y)
      root.width = Math.round(placement.width * scale)
      root.height = Math.round(placement.height * scale)

      groupPens.forEach(p => p.id && added.add(p.id))
      meta2d.addPens(groupPens, false)

      if (autoConnect.value) {
        const groupPen = meta2d.store.pens[groupId]
        if (groupPen) {
          const groupLayout: PointLayoutMode = layoutMode.value === 'right' ? 'right' : 'bottom'
          const line = connectEquipToPoint(equipPen as Pen, groupPen, groupLayout, {
            layerName: `${equipLabel} ${t('equip.link')}`,
            tags: ['point-link-group-' + equipId, equipId],
          })
          if (line?.id) added.add(line.id)
        }
      }
    }

    const roots = meta2d.store.data.pens.filter(p => p.id && removed.has(p.id) && !p.parentId)
    if (roots.length) meta2d.delete(roots, true, false)
    meta2d.pushHistory({ type: EditType.Replace, initPens: before, pens: snapshotBatch(equipPen.id, added) })
    meta2d.active([meta2d.store.pens[equipPen.id]], true)
    meta2d.render()
    refreshCanvasStats(meta2d)
    setSignalData()
    notifyApplied()
    return
  }

  // 2. 按测点合并：每个物理测点生成 1 张紧凑卡片，汇总该测点下的多个信号
  if (displayMode.value === 'point') {
    const existingByPoint = new Map<string, PreservedCardStyle>()
    for (const card of findEquipmentGroupCards()) {
      if (!isPointScopedGroup(card)) continue
      const pointId = card.tags?.[1]
      const style = readCardStyle(card)
      if (pointId && style && !existingByPoint.has(pointId)) {
        existingByPoint.set(pointId, style)
      }
    }

    const keysByPoint = new Map<string, string[]>()
    for (const key of checkedKeys.value) {
      const { pointId } = parseKey(key)
      const list = keysByPoint.get(pointId) ?? []
      list.push(key)
      keysByPoint.set(pointId, list)
    }

    const removed = collectRemovedIds(remove, true, true)
    const occupied = collectOccupiedRects(removed)

    // 先为保留原位置的测点卡片登记占位，再为新增测点卡片智能分配无重叠槽位
    const placedByPoint = new Map<string, { x: number; y: number; width: number; height: number; fromSide?: AnchorSide; toSide?: AnchorSide }>()
    const needAutoPlace: { pointId: string; width: number; height: number }[] = []
    for (const [pointId, keys] of keysByPoint) {
      const size = computePointGroupSize(keys.length, true)
      const prev = existingByPoint.get(pointId)
      if (!wasLayoutChange && prev?.x !== undefined && prev.y !== undefined) {
        const rect = { x: prev.x, y: prev.y, width: size.width, height: size.height }
        placedByPoint.set(pointId, rect)
        occupied.push(rect)
      } else {
        needAutoPlace.push({ pointId, width: size.width, height: size.height })
      }
    }

    if (needAutoPlace.length) {
      const slotW = Math.max(...needAutoPlace.map(item => item.width))
      const slotH = Math.max(...needAutoPlace.map(item => item.height))
      const placements = computeSmartPointPositions(
        normalizedEquipRect,
        needAutoPlace.length,
        layoutMode.value,
        { width: slotW, height: slotH },
        { x: 18, y: 18 },
        occupied,
      )
      if (placements.length !== needAutoPlace.length) {
        Message.warning(t('equip.layoutFailed'))
        return
      }
      needAutoPlace.forEach((item, idx) => {
        placedByPoint.set(item.pointId, {
          x: placements[idx].x,
          y: placements[idx].y,
          width: item.width,
          height: item.height,
          fromSide: placements[idx].fromSide,
          toSide: placements[idx].toSide,
        })
      })
    }

    const before = snapshotBatch(equipPen.id, removed)
    const addPens: ExtendedPen[] = []
    const createdGroups: { rootId: string; pointId: string; title: string; fromSide?: AnchorSide; toSide?: AnchorSide }[] = []

    for (const [pointId, keys] of keysByPoint) {
      const placement = placedByPoint.get(pointId)
      if (!placement) continue
      const prev = existingByPoint.get(pointId)
      const pointLabel = prev?.title || pointOptions.value.find(i => i.value === pointId)?.label || graphicLabel('测点')
      const items: PointGroupItem[] = keys.map((key) => {
        const { signalType } = parseKey(key)
        const spec = catalogPoint(equipId, pointId)
        return buildGroupItem(key, resolveSignalDisplay(signalType, spec?.unit).label, existingConfigs.get(key), keepLabel)
      })

      const groupId = s8()
      const groupPens = createPointGroupCard(items, {
        id: groupId,
        equipId,
        pointId,
        title: pointLabel,
        compact: true,
        dark: isDark.value,
        background: prev?.background,
        borderColor: prev?.borderColor,
        hasBorder: prev?.hasBorder ?? true,
        borderRadius: prev?.borderRadius,
        globalAlpha: prev?.globalAlpha,
      })

      const root = groupPens[0]
      root.x = Math.round(placement.x * scale + origin.x)
      root.y = Math.round(placement.y * scale + origin.y)
      root.width = Math.round(placement.width * scale)
      root.height = Math.round(placement.height * scale)

      addPens.push(...groupPens)
      createdGroups.push({ rootId: groupId, pointId, title: pointLabel, fromSide: placement.fromSide, toSide: placement.toSide })
    }

    const added = new Set(addPens.flatMap(p => p.id ? [p.id] : []))
    if (addPens.length) meta2d.addPens(addPens, false)
    if (autoConnect.value) {
      for (const { rootId, pointId, title, fromSide, toSide } of createdGroups) {
        const groupPen = meta2d.store.pens[rootId]
        if (!groupPen) continue
        const line = connectEquipToPoint(equipPen as Pen, groupPen, layoutMode.value, {
          layerName: `${title} ${t('equip.link')}`,
          tags: ['point-link-group-' + pointId, equipId],
          fromSide,
          toSide,
        })
        if (line?.id) added.add(line.id)
      }
    }

    const roots = meta2d.store.data.pens.filter(p => p.id && removed.has(p.id) && !p.parentId)
    if (roots.length) meta2d.delete(roots, true, false)
    meta2d.pushHistory({ type: EditType.Replace, initPens: before, pens: snapshotBatch(equipPen.id, added) })
    meta2d.active([meta2d.store.pens[equipPen.id]], true)
    meta2d.render()
    refreshCanvasStats(meta2d)
    setSignalData()
    notifyApplied()
    return
  }

  // 3. 按信号独立：若此前为聚合卡片或切换了排布方式则整体重排，否则按增量差值同步
  const convertingFromGroup = findEquipmentGroupCards().length > 0
  const rebuildAll = convertingFromGroup || wasLayoutChange
  const keysToCreate = rebuildAll ? checkedKeys.value : add
  const removed = collectRemovedIds(remove, convertingFromGroup, rebuildAll)
  const occupiedRects = collectOccupiedRects(removed)

  const placements = computeSmartPointPositions(
    normalizedEquipRect,
    keysToCreate.length,
    layoutMode.value,
    { width: 140, height: 98 },
    { x: 18, y: 18 },
    occupiedRects,
  )

  if (placements.length !== keysToCreate.length) {
    Message.warning(t('equip.layoutFailed'))
    return
  }

  const addPens: ExtendedPen[] = []
  const createdPoints: { rootId: string; key: string; pointName: string; fromSide: AnchorSide; toSide: AnchorSide }[] = []

  keysToCreate.forEach((key, idx) => {
    const placement = placements[idx]
    const built = buildStandalonePoint(key, placement, existingConfigs.get(key), keepLabel, scale, origin)
    addPens.push(...built.pens)
    createdPoints.push({ rootId: built.rootId, key, pointName: built.pointName, fromSide: placement.fromSide, toSide: placement.toSide })
  })

  const before = snapshotBatch(equipPen.id, removed)
  const added = new Set(addPens.flatMap(p => p.id ? [p.id] : []))
  if (addPens.length) meta2d.addPens(addPens, false)
  if (autoConnect.value) {
    for (const { rootId, key, pointName, fromSide, toSide } of createdPoints) {
      const pointPen = meta2d.store.pens[rootId]
      if (!pointPen) continue
      const line = connectEquipToPoint(equipPen as Pen, pointPen, layoutMode.value, {
        layerName: pointName + ' ' + t('equip.link'),
        tags: ['point-link-' + key, equipId],
        fromSide,
        toSide,
      })
      if (line?.id) added.add(line.id)
    }
  }
  const roots = meta2d.store.data.pens.filter(p => p.id && removed.has(p.id) && !p.parentId)
  if (roots.length) meta2d.delete(roots, true, false)
  meta2d.pushHistory({ type: EditType.Replace, initPens: before, pens: snapshotBatch(equipPen.id, added) })
  meta2d.active([meta2d.store.pens[equipPen.id]], true)
  meta2d.render()
  refreshCanvasStats(meta2d)
  setSignalData()
  notifyApplied()
}
</script>

<template>
  <div
    rounded-lg
    border="1 solid"
    border-base
    bg-surface
    p-2.5
  >
    <div
      v-if="!hasSelectedEquip"
      py-6
      flex="~ col"
      gap-2
      items-center
      justify-center
      op55
      text-xs
    >
      <div i-lucide:plug text-3xl text-accent op70 />
      <span>{{ t('equip.bindFirst') }}</span>
    </div>

    <div v-else flex="~ col" gap-2.5>
      <!-- 标题与快捷操作 -->
      <div flex items-center justify-between>
        <span text-11px font-semibold op75>{{ t('equip.batchTitle') }}</span>
        <div flex items-center gap-1>
          <button
            type="button"
            text-11px
            px-2
            py-0.5
            rounded-md
            bg-accent-soft
            text-accent
            border="1 solid"
            border-accent
            hover:op90
            cursor-pointer
            transition
            @click="selectRecommended"
          >
            {{ t('equip.presetRecommended') }}
          </button>
          <button
            type="button"
            text-11px
            px-2
            py-0.5
            rounded-md
            hover:bg-active
            op65
            hover:op100
            cursor-pointer
            transition
            @click="clearSelection"
          >
            {{ t('equip.clearAll') }}
          </button>
        </div>
      </div>

      <!-- 点表设备：直接展示测点清单（自带信号与单位徽标） -->
      <div v-if="catalogDevice" max-h-210px of-y-auto pr-0.5>
        <div
          flex
          items-center
          justify-between
          pb-1.5
          mb-1
          border-b="1 solid"
          border-base
          text-11px
          op75
          font-semibold
        >
          <a-checkbox
            :model-value="isAllCatalogChecked"
            :indeterminate="isCatalogIndeterminate"
            @change="toggleAllCatalogPoints"
          >
            <span text-11px font-semibold>
              {{ t('equip.catalogPoints', { selected: catalogCheckedCount, total: catalogDevice.points.length }) }}
            </span>
          </a-checkbox>
        </div>

        <div flex="~ col" gap-0.5>
          <div
            v-for="pt in catalogDevice.points"
            :key="pt.id"
            flex
            items-center
            justify-between
            gap-2
            py-1
            px-1
            rounded
            hover:bg-hover
          >
            <a-checkbox
              :model-value="isCatalogPointChecked(pt.id)"
              min-w-0
              flex-1
              @change="toggleCatalogPoint(pt.id, pt.signal)"
            >
              <span text-11px truncate>{{ pt.name }}</span>
            </a-checkbox>
            <span
              v-if="catalogPointBadge(pt.signal, pt.unit)"
              shrink-0
              px-1.5
              py-0.5
              rounded
              text-10px
              font-mono
              op70
              bg="[var(--c-field)]"
            >
              {{ catalogPointBadge(pt.signal, pt.unit) }}
            </span>
          </div>
        </div>
      </div>

      <!-- 内置演示设备：顶部 10 种信号全显胶囊 + 下方自适应矩阵/行内胶囊 -->
      <template v-else>
        <div flex="~ col" gap-1.5>
          <div
            flex
            items-center
            justify-between
            text-10px
            op65
          >
            <span>{{ t('equip.signalPicker') }}</span>
            <span tabular-nums>{{ t('equip.selectedTotal', { count: checkedKeys.length }) }}</span>
          </div>
          <div flex flex-wrap gap-1>
            <button
              v-for="sig in SIGNAL_REGISTRY"
              :key="sig.key"
              type="button"
              class="sig-chip"
              :class="{ active: activeSignalKeys.includes(sig.key) }"
              :title="`${graphicLabel(sig.nameText)} (${sig.unit})`"
              @click="toggleActiveSignal(sig.key)"
            >
              <span>{{ isZh ? sig.nameText : sig.key }}</span>
              <span v-if="hasCheckedSignal(sig.key)" class="sig-dot" />
            </button>
          </div>
        </div>

        <!-- >4 种信号时：按测点逐行平铺紧凑胶囊，不挤表头、无需翻 Tab -->
        <div v-if="useCompactRowChips" max-h-210px of-y-auto pr-0.5>
          <div
            flex
            items-center
            justify-between
            pb-1.5
            mb-1
            border-b="1 solid"
            border-base
            text-11px
            op75
            font-semibold
          >
            <a-checkbox
              :model-value="isAllPointsChecked"
              :indeterminate="isAllPointsIndeterminate"
              @change="toggleAllPoints"
            >
              <span text-11px font-semibold>{{ t('equip.pointCol') }}</span>
            </a-checkbox>
          </div>

          <div flex="~ col" gap-1.5>
            <div
              v-for="item in pointOptions"
              :key="item.value"
              py-1
              px-1
              rounded
              hover:bg-hover
            >
              <a-checkbox
                :model-value="isRowAllChecked(item.value)"
                :indeterminate="isRowIndeterminate(item.value)"
                @change="toggleRowSignals(item.value)"
              >
                <span text-11px font-medium>{{ item.label }}</span>
              </a-checkbox>
              <div
                flex
                flex-wrap
                gap-1
                mt-1
                pl-5
              >
                <button
                  v-for="sig in visibleSignals"
                  :key="sig.key"
                  type="button"
                  class="row-sig-pill"
                  :class="{ checked: (signalCheckData[item.value] || []).includes(sig.key) }"
                  :title="`${item.label} · ${graphicLabel(sig.nameText)} (${sig.unit})`"
                  @click="toggleSinglePointSignal(item.value, sig.key)"
                >
                  {{ isZh ? sig.nameText : sig.key }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- ≤4 种信号时：宽敞 N 列勾选矩阵 -->
        <div v-else max-h-210px of-y-auto pr-0.5>
          <div
            grid
            items-center
            gap-1
            pb-1.5
            mb-1
            border-b="1 solid"
            border-base
            text-11px
            op75
            font-semibold
            :style="matrixGridStyle"
          >
            <div truncate>
              <a-checkbox
                :model-value="isAllPointsChecked"
                :indeterminate="isAllPointsIndeterminate"
                @change="toggleAllPoints"
              >
                <span text-11px font-semibold>{{ t('equip.pointCol') }}</span>
              </a-checkbox>
            </div>
            <div
              v-for="sig in visibleSignals"
              :key="sig.key"
              text-center
              truncate
              :title="`${graphicLabel(sig.nameText)} (${sig.unit})`"
            >
              {{ isZh ? sig.nameText : sig.key }}
            </div>
          </div>

          <div w-full>
            <div
              v-for="item in pointOptions"
              :key="item.value"
              grid
              items-center
              gap-1
              py-1
              rounded
              hover:bg-hover
              :style="matrixGridStyle"
            >
              <div truncate>
                <a-checkbox
                  :model-value="isRowAllChecked(item.value)"
                  :indeterminate="isRowIndeterminate(item.value)"
                  @change="toggleRowSignals(item.value)"
                >
                  <span text-11px>{{ item.label }}</span>
                </a-checkbox>
              </div>
              <div v-for="sig in visibleSignals" :key="sig.key" flex justify-center>
                <a-checkbox
                  :model-value="(signalCheckData[item.value] || []).includes(sig.key)"
                  :aria-label="`${item.label} ${graphicLabel(sig.nameText)}`"
                  @change="toggleSinglePointSignal(item.value, sig.key)"
                />
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- 卡片粒度、智能排布与联动选项 -->
      <div
        pt-2
        border-t="1 solid"
        border-base
        flex="~ col"
        gap-2
      >
        <div flex="~ col" gap-1>
          <div flex items-center justify-between text-11px>
            <span op70>{{ t('equip.displayMode') }}</span>
            <div class="seg-track" role="radiogroup" :aria-label="t('equip.displayMode')">
              <button
                v-for="m in modeChoices"
                :key="m[0]"
                type="button"
                role="radio"
                :aria-checked="displayMode === m[0]"
                class="seg-btn"
                :class="{ active: displayMode === m[0] }"
                @click="displayMode = m[0]"
              >
                {{ t(m[1]) }}
              </button>
            </div>
          </div>
          <div text-10px op55 leading-snug>
            {{ t(modeHintKey) }}
          </div>
        </div>

        <div flex items-center justify-between text-11px>
          <span op70>{{ t('equip.layoutMode') }}</span>
          <div class="seg-track" role="radiogroup" :aria-label="t('equip.layoutMode')">
            <button
              v-for="m in layoutChoices"
              :key="m[0]"
              type="button"
              role="radio"
              :aria-checked="layoutMode === m[0]"
              class="seg-btn"
              :class="{ active: layoutMode === m[0] }"
              @click="layoutMode = m[0]"
            >
              {{ t(m[1]) }}
            </button>
          </div>
        </div>

        <div flex items-center justify-between text-11px>
          <span op70>{{ t('equip.autoConnect') }}</span>
          <a-switch v-model="autoConnect" size="small" />
        </div>

        <div flex items-center justify-between text-11px>
          <span op70>{{ t('equip.autoAlert') }}</span>
          <a-switch v-model="autoAlert" size="small" />
        </div>
      </div>

      <div
        v-if="hasChanges"
        role="status"
        text-xs
        leading-relaxed
        :class="pendingDiff.remove.length ? 'text-red-500' : 'text-accent'"
      >
        <template v-if="modeChanged">
          {{ t('equip.changesConvert', { mode: t(modeLabelKey), total: checkedKeys.length }) }}
        </template>
        <template v-else-if="layoutChanged && !pendingDiff.add.length && !pendingDiff.remove.length">
          {{ t('equip.changesLayout', { layout: t(layoutLabelKey), total: checkedKeys.length }) }}
        </template>
        <template v-else-if="displayMode === 'device' && checkedKeys.length">
          {{ t('equip.changesDevice', { total: checkedKeys.length, add: pendingDiff.add.length, remove: pendingDiff.remove.length }) }}
        </template>
        <template v-else-if="displayMode === 'point' && checkedKeys.length">
          {{ t('equip.changesPoint', { cards: checkedPointCount, total: checkedKeys.length, add: pendingDiff.add.length, remove: pendingDiff.remove.length }) }}
        </template>
        <template v-else>
          {{ t('equip.changes', { add: pendingDiff.add.length, links: autoConnect ? pendingDiff.add.length : 0, remove: pendingDiff.remove.length }) }}
        </template>
      </div>
      <div flex items-center gap-1.5 pt-1>
        <a-button
          type="primary"
          size="mini"
          flex-1
          :disabled="!hasChanges"
          @click="autoGeneratePoints"
        >
          {{ t('equip.applyPoints') }}
        </a-button>
        <a-button size="mini" @click="setSignalData">
          {{ t('equip.reset') }}
        </a-button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 同心圆角分段轨道：外层 7px - padding 2px = 内按钮 5px */
.seg-track {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  background: var(--c-field);
  border: 1px solid var(--c-border-base);
  border-radius: 7px;
}

.seg-btn {
  padding: 2px 7px;
  font-size: 11px;
  line-height: 1.45;
  color: var(--c-secondary);
  background: transparent;
  border-radius: 5px;
  cursor: pointer;
  transition:
    color 140ms ease,
    background-color 140ms ease,
    box-shadow 140ms ease,
    transform 100ms var(--ease-out-expo);
}

.seg-btn:active {
  transform: scale(0.96);
}

.seg-btn:hover:not(.active) {
  color: var(--c-text);
  background: var(--c-hover);
}

.seg-btn.active {
  font-weight: 600;
  color: var(--c-accent);
  background: var(--c-bg-base);
  box-shadow: 0 1px 2px rgb(15 23 42 / 10%);
}

.sig-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  font-size: 11px;
  line-height: 1.45;
  color: var(--c-secondary);
  background: var(--c-bg-base);
  border: 1px solid var(--c-border-base);
  border-radius: 6px;
  cursor: pointer;
  transition:
    color 140ms ease,
    background-color 140ms ease,
    border-color 140ms ease,
    transform 100ms var(--ease-out-expo);
}

.sig-chip:active {
  transform: scale(0.95);
}

.sig-chip:hover {
  color: var(--c-text);
  border-color: var(--c-accent-border);
}

.sig-chip.active {
  font-weight: 500;
  color: var(--c-accent);
  background: var(--c-accent-soft);
  border-color: var(--c-accent-border);
}

.sig-dot {
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: var(--c-accent);
}

.row-sig-pill {
  padding: 1px 6px;
  font-size: 10.5px;
  line-height: 1.5;
  color: var(--c-secondary);
  background: var(--c-bg-base);
  border: 1px solid var(--c-border-base);
  border-radius: 5px;
  cursor: pointer;
  transition:
    color 120ms ease,
    background-color 120ms ease,
    border-color 120ms ease,
    transform 90ms var(--ease-out-expo);
}

.row-sig-pill:active {
  transform: scale(0.95);
}

.row-sig-pill:hover {
  border-color: var(--c-accent-border);
}

.row-sig-pill.checked {
  font-weight: 500;
  color: #fff;
  background: var(--c-primary-action);
  border-color: var(--c-primary-action);
}
</style>
