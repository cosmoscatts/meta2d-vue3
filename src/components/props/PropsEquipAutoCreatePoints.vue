<script setup lang="ts">
import type { Pen } from '@meta2d/core'
import { deepClone, EditType, s8 } from '@meta2d/core'

import { SIGNAL_INFO_MAP } from '~/constants/signals'
import { createBaseCombinePoint, LONG_SIGNAL_LAYOUT } from '~/graphics/measurementPoint'
import { getDefaultPenColor, getPointBorder } from '~/themes/palette'
import type { ExtendedPen, PointAlertConfig } from '~/types'
import { connectEquipToPoint } from '~/utils/meta2d/point/connect'
import type { PointLayoutMode } from '~/utils/meta2d/point/layout'
import { computeSmartPointPositions } from '~/utils/meta2d/point/layout'

defineOptions({
  name: 'PropsEquipAutoCreatePoints',
})

const { equipId, hasSelectedEquip } = defineProps<{
  equipId: string
  hasSelectedEquip: boolean
}>()

const { catalogPoint, createPointOptions } = useDeviceCatalog()
const { isDark } = useTheme()
const { t, isZh, graphicLabel } = useI18n()
const { selections } = useSelection()
const { refreshCanvasStats } = useEditorState()

const signalMeta: { key: 'A' | 'V' | 'D' | 'T'; label: string; lightBg: string; darkBg: string }[] = [
  { key: 'A', label: '加速度', lightBg: '#F5E8FF', darkBg: '#271A38' },
  { key: 'V', label: '速度', lightBg: '#E8F3FF', darkBg: '#17253B' },
  { key: 'D', label: '位移', lightBg: '#E8FFEA', darkBg: '#132A1C' },
  { key: 'T', label: '温度', lightBg: '#FFF7E8', darkBg: '#2C2214' },
]

// 生成配置
const layoutMode = ref<PointLayoutMode>('bottom')
const autoConnect = ref(true)
const autoAlert = ref(true)

const ALL_SIGNAL_KEYS: ('A' | 'V' | 'D' | 'T')[] = ['A', 'V', 'D', 'T']

// 已经创建的测点 { [pointId]: ['A', 'V', ...] }
const createdPointInfo = ref<Record<string, string[]>>({})
const pointOptions = ref<{ value: string; label: string }[]>([])
const signalCheckData = ref<Record<string, string[]>>({})
const pointIdKeyMap = ref<Record<string, string[]>>({})

function isRowAllChecked(pointId: string) {
  return (signalCheckData.value[pointId]?.length || 0) === ALL_SIGNAL_KEYS.length
}

function isRowIndeterminate(pointId: string) {
  const len = signalCheckData.value[pointId]?.length || 0
  return len > 0 && len < ALL_SIGNAL_KEYS.length
}

function toggleRowSignals(pointId: string) {
  const next = isRowAllChecked(pointId) ? [] : [...ALL_SIGNAL_KEYS]
  signalCheckData.value = {
    ...signalCheckData.value,
    [pointId]: next,
  }
}

function updateRowSignals(pointId: string, values: (string | number | boolean)[]) {
  signalCheckData.value = {
    ...signalCheckData.value,
    [pointId]: values.map(String),
  }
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
  return pointOptions.value.some(({ value }) => (signalCheckData.value[value]?.length || 0) > 0)
})

function toggleAllPoints() {
  const shouldSelectAll = !isAllPointsChecked.value
  const nextSignals: Record<string, string[]> = {}
  pointOptions.value.forEach(({ value }) => {
    nextSignals[value] = shouldSelectAll ? [...ALL_SIGNAL_KEYS] : []
  })
  signalCheckData.value = nextSignals
}

function getAllCreatedPoints() {
  if (!meta2d || !hasSelectedEquip) {
    return
  }
  const pointPens = meta2d.find('hasPointId')
  if (!pointPens.length) {
    createdPointInfo.value = {}
    pointIdKeyMap.value = {}
    return
  }

  const pointPenIds = new Set(pointPens.map(pen => pen.id))
  const currentEquipPoints = meta2d.find(equipId).filter(pen => pointPenIds.has(pen.id))
  createdPointInfo.value = currentEquipPoints.reduce((prev, cur) => {
    const tags = cur.tags || []
    const pointId = tags.length >= 2 ? tags[1] : ''
    if (!pointId) {
      return prev
    }
    const o = prev[pointId] || []
    const sig = getSignalTypeValue(cur)
    if (sig && !o.includes(sig)) {
      prev[pointId] = [...o, sig]
    }
    return prev
  }, {} as Record<string, string[]>)

  pointIdKeyMap.value = currentEquipPoints.reduce((prev, cur) => {
    const dataId = (cur as ExtendedPen).dataId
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
  const currentCreated = createdPointInfo.value
  const createdPointIds = Object.keys(currentCreated)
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
  }
}, { immediate: true })

function formatSignKeys(obj: Record<string, string[]>) {
  return Object.entries(obj).reduce((prev, [key, value]) => {
    if (value?.length) {
      value.forEach(val => prev.push(`${key}-${val}`))
    }
    return prev
  }, [] as string[])
}

const pendingDiff = computed(() => {
  const oldSigns = formatSignKeys(createdPointInfo.value)
  const currentSigns = formatSignKeys(signalCheckData.value)
  const add = currentSigns.filter(i => !oldSigns.includes(i))
  const remove = oldSigns.filter(i => !currentSigns.includes(i))
  return { add, remove }
})

function selectRecommended() {
  const nextSignals: Record<string, string[]> = {}
  pointOptions.value.slice(0, 3).forEach(({ value }, idx) => {
    const spec = catalogPoint(equipId, value)
    if (spec) {
      nextSignals[value] = [spec.signal || 'T']
      return
    }
    const preset: ('T' | 'V' | 'A')[] = idx === 0 ? ['T'] : idx === 1 ? ['V'] : ['A']
    nextSignals[value] = preset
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

/**
 * 智能批量生成/同步测点：
 * - 围绕当前选中设备自动排布（下方 / 右侧 / 网格），杜绝左上角叠罗汉
 * - 可选自动生成设备→测点虚线连线与默认阈值告警
 * - 移除未勾选测点时同步清理对应连线
 */
function autoGeneratePoints() {
  const { add, remove } = pendingDiff.value
  if (!add.length && !remove.length) {
    return
  }

  const equipPen = selections.pen as Pen | undefined
  const equipRect = equipPen ? meta2d.getPenRect(equipPen) : { x: 240, y: 180, width: 150, height: 110 }

  // 收集当前画布上已存在且不在本次移除列表中的测点占位区域，避免分批增量生成时互相重叠
  const removeKeySet = new Set(remove)
  const occupiedRects = meta2d.store.data.pens.filter(p => p.name?.startsWith('point-combine'))
    .filter(pen => !removeKeySet.has((pen as ExtendedPen).dataId ?? ''))
    .map(pen => meta2d.getPenRect(pen))
    .filter((r): r is NonNullable<typeof r> => Boolean(r && Number.isFinite(r.x) && Number.isFinite(r.y)))
    .map(r => ({ x: r.x, y: r.y, width: r.width || 140, height: r.height || 98 }))

  const placements = computeSmartPointPositions(
    {
      x: equipRect?.x ?? 240,
      y: equipRect?.y ?? 180,
      width: equipRect?.width || 150,
      height: equipRect?.height || 110,
    },
    add.length,
    layoutMode.value,
    { width: 140, height: 98 },
    { x: 18, y: 18 },
    occupiedRects,
  )

  if (!equipPen?.id || placements.length !== add.length) {
    Message.warning(t('equip.layoutFailed'))
    return
  }
  const textColor = getDefaultPenColor()
  const { scale = 1, origin = { x: 0, y: 0 } } = meta2d.store.data
  const addPens: ExtendedPen[] = []
  const createdPoints: { rootId: string; key: string; pointName: string }[] = []

  add.forEach((key, idx) => {
    const lastDividerIndex = key.lastIndexOf('-')
    const [pointId, signalType] = [key.slice(0, lastDividerIndex), key.slice(lastDividerIndex + 1)]
    const pointName = pointOptions.value.find(i => i.value === pointId)?.label || graphicLabel('测点')
    const signalInfo = SIGNAL_INFO_MAP[signalType] || SIGNAL_INFO_MAP.A
    const meta = signalMeta.find(m => m.key === signalType) || signalMeta[0]
    const placement = placements[idx]
    const id = s8()

    const pointObj = createBaseCombinePoint(
      pointName,
      graphicLabel(signalInfo.nameText),
      graphicLabel(signalInfo.valueText),
      graphicLabel('实时在线'),
      { id, dataId: key, tags: [equipId, pointId, 'hasPointId'] },
    ) as ExtendedPen[]

    const root = pointObj[0]
    const spec = catalogPoint(equipId, pointId)
    if (spec && (spec.signal ?? 'T') === signalType) {
      root.sourceKey = spec.id
      root.unit = spec.unit
      root.precision = spec.precision
    }
    root.layerName = `${pointName} (${signalInfo.nameText})`
    // addPens(pens, false) 接收缩放后的画布坐标；子图元保持 0..1 相对比例。
    root.x = Math.round(placement.x * scale + origin.x)
    root.y = Math.round(placement.y * scale + origin.y)
    root.width = Math.round(placement.width * scale)
    root.height = Math.round(placement.height * scale)

    if (autoAlert.value) {
      root.alertConfig = {
        enabled: true,
        min: 30,
        max: 85,
        alertColor: '#F53F3F',
        normalColor: '#00B42A',
      } satisfies PointAlertConfig
    }

    // 统一亮/暗色主题卡片外观与正圆指示灯
    const border = getPointBorder()
    pointObj[1].background = isDark.value ? meta.darkBg : meta.lightBg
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

    pointObj.forEach((o, i) => {
      if (o.name === 'text') {
        o.activeTextColor = o.hoverTextColor = o.textColor
      }
      if (i > 0) {
        o.parentId = id
      }
    })
    addPens.push(...pointObj)
    createdPoints.push({ rootId: id, key, pointName })
  })

  // 同步增删和连线只生成一条 Replace 历史，设备的 connectedLines 也必须随之还原。
  const removed = new Set<string>()
  for (const key of remove) {
    for (const id of pointIdKeyMap.value[key] ?? []) {
      removed.add(id)
      for (const child of meta2d.store.pens[id]?.children ?? []) removed.add(child)
    }
    for (const link of meta2d.find('point-link-' + key)) {
      if (link.id && link.tags?.includes(equipId)) removed.add(link.id)
    }
  }
  const before = snapshotBatch(equipPen.id, removed)
  const added = new Set(addPens.flatMap(p => p.id ? [p.id] : []))
  if (addPens.length) meta2d.addPens(addPens, false)
  if (autoConnect.value) {
    for (const { rootId, key, pointName } of createdPoints) {
      const pointPen = meta2d.store.pens[rootId]
      if (!pointPen) continue
      const line = connectEquipToPoint(equipPen, pointPen, layoutMode.value, {
        layerName: pointName + ' ' + t('equip.link'),
        tags: ['point-link-' + key, equipId],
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
  Message.success(t('equip.pointsApplied', { add: add.length, remove: remove.length }))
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

      <!-- 测点 × 信号矩阵 -->
      <div max-h-210px of-y-auto pr-0.5>
        <div
          grid="~ cols-12"
          items-center
          pb-1.5
          mb-1
          border-b="1 solid"
          border-base
          text-11px
          op75
          font-semibold
        >
          <div col-span-4 truncate>
            <a-checkbox
              :model-value="isAllPointsChecked"
              :indeterminate="isAllPointsIndeterminate"
              @change="toggleAllPoints"
            >
              <span text-11px font-semibold>{{ t('props.point') }}</span>
            </a-checkbox>
          </div>
          <div v-for="sig in signalMeta" :key="sig.key" col-span-2 text-center>
            <a-tooltip :content="graphicLabel(sig.label)">
              <span cursor-help>{{ isZh ? sig.label : sig.key }}</span>
            </a-tooltip>
          </div>
        </div>

        <div w-full>
          <div
            v-for="item in pointOptions"
            :key="item.value"
            grid="~ cols-12"
            items-center
            py-1
            rounded
            hover:bg-hover
          >
            <div col-span-4 truncate>
              <a-checkbox
                :model-value="isRowAllChecked(item.value)"
                :indeterminate="isRowIndeterminate(item.value)"
                @change="toggleRowSignals(item.value)"
              >
                <span text-11px>{{ item.label }}</span>
              </a-checkbox>
            </div>
            <div col-span-8>
              <a-checkbox-group
                :model-value="signalCheckData[item.value] || []"
                w-full
                @change="(vals: (string | number | boolean)[]) => updateRowSignals(item.value, vals)"
              >
                <div grid="~ cols-4" items-center>
                  <div v-for="sig in signalMeta" :key="sig.key" flex justify-center>
                    <a-checkbox :value="sig.key" :aria-label="`${item.label} ${graphicLabel(sig.label)}`" />
                  </div>
                </div>
              </a-checkbox-group>
            </div>
          </div>
        </div>
      </div>

      <!-- 智能排布与联动选项 -->
      <div
        pt-2
        border-t="1 solid"
        border-base
        flex="~ col"
        gap-2
      >
        <div flex items-center justify-between text-11px>
          <span op70>{{ t('equip.layoutMode') }}</span>
          <div flex items-center gap-1>
            <button
              v-for="m in ([['bottom', 'equip.layoutBottom'], ['right', 'equip.layoutRight'], ['grid', 'equip.layoutGrid']] as const)"
              :key="m[0]"
              type="button"
              px-2
              py-0.5
              rounded-md
              text-11px
              border="1 solid"
              cursor-pointer
              transition
              :class="layoutMode === m[0] ? 'border-accent bg-accent-soft text-accent font-medium' : 'border-base op70 hover:op100 hover:bg-hover'"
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
        v-if="pendingDiff.add.length || pendingDiff.remove.length"
        role="status"
        text-xs
        leading-relaxed
        :class="pendingDiff.remove.length ? 'text-red-500' : 'text-accent'"
      >
        {{ t('equip.changes', { add: pendingDiff.add.length, links: autoConnect ? pendingDiff.add.length : 0, remove: pendingDiff.remove.length }) }}
      </div>
      <div flex items-center gap-1.5 pt-1>
        <a-button
          type="primary"
          size="mini"
          flex-1
          :disabled="!pendingDiff.add.length && !pendingDiff.remove.length"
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
