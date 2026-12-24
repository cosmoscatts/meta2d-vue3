/**
 * 自定义测量点组合图元
 */

import { s8 } from '@meta2d/core'

import { SIGNAL_INFO_MAP } from '~/constants/signals'
import type { ExtendedPen, PointAlertConfig } from '~/types'

interface Option {
  id?: string
  dataId?: string
  tags?: string[]
  background?: string
}

export interface PointGroupItem {
  pointId: string
  signalType: string
  dataId: string
  label: string
  placeholder: string
  sourceKey?: string
  unit?: string
  precision?: number
  staleTimeout?: number
  alertConfig?: PointAlertConfig
  sampleRange?: [number, number]
}

export interface PointGroupOptions {
  id?: string
  equipId: string
  pointId?: string
  title: string
  compact?: boolean
  dark?: boolean
  background?: string
  borderColor?: string
  hasBorder?: boolean
  borderRadius?: number
  globalAlpha?: number
}

export const POINT_GROUP_COLORS = {
  lightBg: '#F8FAFC',
  darkBg: '#162032',
} as const

export const POINT_GROUP_HEADER_CHILDREN = 3
export const POINT_GROUP_ROW_CHILDREN = 3

export const SIGNAL_CARD_COLORS: Record<string, { lightBg: string; darkBg: string }> = {
  A: { lightBg: '#F5E8FF', darkBg: '#271A38' },
  V: { lightBg: '#E8F3FF', darkBg: '#17253B' },
  D: { lightBg: '#E8FFEA', darkBg: '#132A1C' },
  T: { lightBg: '#FFF7E8', darkBg: '#2C2214' },
}

export function computePointGroupSize(itemCount: number, compact = false) {
  const count = Math.max(1, itemCount)
  const cols = count > 8 ? 2 : 1
  const rowsPerCol = Math.ceil(count / cols)
  const width = cols === 1 ? (compact ? 204 : 240) : (compact ? 396 : 452)
  const headerH = 34
  const padTop = 6
  const rowH = 28
  const padBottom = 8
  const height = headerH + padTop + rowsPerCol * rowH + padBottom
  return { width, height, cols, rowsPerCol, headerH, padTop, rowH }
}

/**
 * 创建「一框多测点」聚合卡片：
 * - 按设备模式：tags 为 [equipId, 'hasPointGroup']，汇总整台设备所有测点与信号
 * - 按测点模式：tags 为 [equipId, pointId, 'hasPointGroup']，汇总单个物理测点下的多个信号
 * - 单层组合结构，保证 Meta2d 原生缩放、移动、复制、撤销与连线完全一致
 * - 子图元顺序固定：[0: bg, 1: header, 2: divider, ...(3 + i*3): dot, label, value(带 hasPointId)]
 */
export function createPointGroupCard(items: PointGroupItem[], opts: PointGroupOptions): ExtendedPen[] {
  const parentId = opts.id || s8()
  const groupName = `point-group-${getRandomStr(6)}`
  const { width: cardW, height: cardH, cols, rowsPerCol, headerH, padTop, rowH } = computePointGroupSize(items.length, Boolean(opts.compact))
  const dark = Boolean(opts.dark)
  const bg = opts.background || (dark ? POINT_GROUP_COLORS.darkBg : POINT_GROUP_COLORS.lightBg)
  const border = opts.borderColor || (dark ? '#3B4E6B' : '#A9B7CA')
  const titleColor = dark ? '#E5E7EB' : '#1E293B'
  const labelColor = dark ? '#A9B7CA' : '#52647D'
  const valueColor = titleColor
  const radius = opts.borderRadius ?? Math.min(0.12, Number((10 / Math.min(cardW, cardH)).toFixed(3)))
  const alpha = opts.globalAlpha ?? 0.95
  const lineWidth = opts.hasBorder === false ? 0 : 1

  const bgId = s8()
  const headerId = s8()
  const dividerId = s8()
  const childIds: string[] = [bgId, headerId, dividerId]

  const children: ExtendedPen[] = [
    {
      id: bgId,
      parentId,
      x: 0,
      y: 0,
      width: 1,
      height: 1,
      name: 'rectangle',
      disableInput: true,
      disableAnchor: true,
      borderRadius: radius,
      color: border,
      lineWidth,
      background: bg,
      globalAlpha: alpha,
    },
    {
      id: headerId,
      parentId,
      x: 12 / cardW,
      y: 0,
      width: (cardW - 24) / cardW,
      height: headerH / cardH,
      name: 'text',
      text: opts.title,
      fontSize: 12,
      fontWeight: 'bold',
      textAlign: 'left',
      textBaseline: 'middle',
      ellipsis: true,
      whiteSpace: 'nowrap',
      textColor: titleColor,
      activeTextColor: titleColor,
      hoverTextColor: titleColor,
      disableInput: true,
      disableRotate: true,
      disableSize: true,
      disableAnchor: true,
    },
    {
      id: dividerId,
      parentId,
      x: 0,
      y: headerH / cardH,
      width: 1,
      height: 0.001,
      name: 'line',
      color: border,
      activeColor: border,
      hoverColor: border,
      lineWidth,
      disableRotate: true,
      disableSize: true,
      disableAnchor: true,
    },
  ]

  const colPadX = 12
  const colGap = 16
  const colW = cols === 1 ? cardW - colPadX * 2 : (cardW - colPadX * 2 - colGap) / 2
  const dotSize = 8

  items.forEach((item, index) => {
    const col = cols === 1 ? 0 : Math.floor(index / rowsPerCol)
    const row = cols === 1 ? index : index % rowsPerCol
    const colLeft = colPadX + col * (colW + colGap)
    const rowTop = headerH + padTop + row * rowH
    const labelLeft = colLeft + 14
    const labelW = Math.round(colW * 0.54)
    const valueLeft = labelLeft + labelW + 4
    const valueW = Math.max(48, colLeft + colW - valueLeft)
    const dotColor = item.alertConfig?.normalColor || '#00B42A'

    const dotId = s8()
    const labelId = s8()
    const valueId = s8()
    childIds.push(dotId, labelId, valueId)

    children.push(
      {
        id: dotId,
        parentId,
        x: colLeft / cardW,
        y: (rowTop + (rowH - dotSize) / 2) / cardH,
        width: dotSize / cardW,
        height: dotSize / cardH,
        name: 'circle',
        background: dotColor,
        color: dotColor,
        activeColor: dotColor,
        hoverColor: dotColor,
        disableInput: true,
        disableRotate: true,
        disableSize: true,
        disableAnchor: true,
      },
      {
        id: labelId,
        parentId,
        x: labelLeft / cardW,
        y: rowTop / cardH,
        width: labelW / cardW,
        height: rowH / cardH,
        name: 'text',
        text: item.label,
        fontSize: 12,
        textAlign: 'left',
        textBaseline: 'middle',
        ellipsis: true,
        whiteSpace: 'nowrap',
        textColor: labelColor,
        activeTextColor: labelColor,
        hoverTextColor: labelColor,
        disableInput: true,
        disableRotate: true,
        disableSize: true,
        disableAnchor: true,
      },
      {
        id: valueId,
        parentId,
        x: valueLeft / cardW,
        y: rowTop / cardH,
        width: valueW / cardW,
        height: rowH / cardH,
        name: 'text',
        text: item.placeholder,
        fontSize: 12,
        fontWeight: 'bold',
        textAlign: 'right',
        textBaseline: 'middle',
        ellipsis: true,
        whiteSpace: 'nowrap',
        textColor: valueColor,
        activeTextColor: valueColor,
        hoverTextColor: valueColor,
        disableInput: true,
        disableRotate: true,
        disableSize: true,
        disableAnchor: true,
        dataId: item.dataId,
        sourceKey: item.sourceKey,
        unit: item.unit,
        precision: item.precision,
        staleTimeout: item.staleTimeout,
        alertConfig: item.alertConfig,
        sampleRange: item.sampleRange,
        layerName: item.label,
        tags: [opts.equipId, item.pointId, 'hasPointId', `${item.dataId}__value`],
      },
    )
  })

  const root: ExtendedPen = {
    id: parentId,
    name: groupName,
    layerName: opts.title,
    tags: opts.pointId ? [opts.equipId, opts.pointId, 'hasPointGroup'] : [opts.equipId, 'hasPointGroup'],
    width: cardW,
    height: cardH,
    children: childIds,
    anchors: [
      { id: s8(), x: 0.5, y: 0 },
      { id: s8(), x: 1, y: 0.5 },
      { id: s8(), x: 0.5, y: 1 },
      { id: s8(), x: 0, y: 0.5 },
    ],
  }

  return [root, ...children]
}

/**
 * 创建测量点组合图元工具方法，参数为占位符显示名称
 */
export function createBaseCombinePoint(
  pointNameText: string, // 测点名称
  signalNameText: string, // 信号名称
  signalValueText: string, // 信号状态 / 值
  timeText: string,
  opts: Option = {}, // 用于直接自动生成测点，给定 id, dataId 和 tags, dataId 为 `point-signalType`, tags 为 ['equipId', 'pointId', 'hasPointId']
) {
  const parentId = opts?.id || s8()
  const parentDataId = opts?.dataId || ''
  const parentTags = opts?.tags || []

  const [s1, s2, s3, s4, s5, s6, s7] = Array.from({ length: 7 }, () => s8())
  const parentName = `point-combine-${getRandomStr(6)}`
  const createTag = (prop: string) => `__${parentName}_${prop}`

  const defaultValueTags = [
    createTag('textColor'),
    createTag('fontFamily'),
    createTag('fontSize'),
    createTag('fontWeight'),
    createTag('fontStyle'),
    createTag('textAlign'),
    createTag('textBaseline'),
    createTag('valueTextColor'),
  ]
  const valueTags = parentDataId
    ? [...defaultValueTags, `${parentDataId}__value`]
    : defaultValueTags

  const defaultTimeTags = [
    createTag('textColor'),
    createTag('fontFamily'),
    createTag('fontSize'),
    createTag('fontWeight'),
    createTag('fontStyle'),
    createTag('textAlign'),
    createTag('textBaseline'),
  ]
  const timeTags = parentDataId
    ? [...defaultTimeTags, `${parentDataId}__time`]
    : defaultTimeTags

  const result = [
    {
      id: parentId,
      dataId: parentDataId,
      tags: parentTags,
      width: 140,
      height: 98,
      name: parentName,
      children: [s1, s2, s3, s4, s5, s6, s7],
      anchors: [
        { id: s8(), x: 0.5, y: 0 },
        { id: s8(), x: 1, y: 0.5 },
        { id: s8(), x: 0.5, y: 1 },
        { id: s8(), x: 0, y: 0.5 },
      ],
    },
    {
      id: s1,
      tags: [
        createTag('color'),
        createTag('background'),
        createTag('dash'),
        createTag('borderRadius'),
        createTag('globalAlpha'),
        createTag('border'),
      ],
      x: 0,
      y: 0,
      width: 1,
      height: 1,
      name: 'rectangle',
      disableInput: true,
      disableAnchor: true,
      borderRadius: 0.08,
      color: '#A9B7CA',
      background: opts.background || '#E8F3FF',
      globalAlpha: 0.92,
    },
    {
      x: 0,
      y: 0,
      width: 1,
      height: 0.25,
      id: s2,
      tags: [
        createTag('textColor'),
        createTag('fontFamily'),
        createTag('fontSize'),
        createTag('fontWeight'),
        createTag('fontStyle'),
        createTag('textAlign'),
        createTag('textBaseline'),
      ],
      name: 'text',
      text: pointNameText,
      fontSize: 12,
      fontWeight: 'bold',
      textColor: '#1E293B',
      activeTextColor: '#1E293B',
      hoverTextColor: '#1E293B',
      disableInput: true,
      disableRotate: true,
      disableSize: true,
      disableAnchor: true,
    },
    {
      x: 0,
      y: 0.25,
      width: 1,
      height: 0.25,
      id: s3,
      tags: [
        createTag('textColor'),
        createTag('fontFamily'),
        createTag('fontSize'),
        createTag('fontWeight'),
        createTag('fontStyle'),
        createTag('textAlign'),
        createTag('textBaseline'),
      ],
      name: 'text',
      text: signalNameText,
      fontSize: 12,
      textColor: '#1E293B',
      activeTextColor: '#1E293B',
      hoverTextColor: '#1E293B',
      disableInput: true,
      disableRotate: true,
      disableSize: true,
      disableAnchor: true,
    },
    {
      x: 0,
      y: 0.5,
      width: 1,
      height: 0.25,
      id: s4,
      tags: valueTags,
      name: 'text',
      text: signalValueText,
      fontSize: 13,
      fontWeight: 'bold',
      textColor: '#1E293B',
      activeTextColor: '#1E293B',
      hoverTextColor: '#1E293B',
      disableInput: true,
      disableRotate: true,
      disableSize: true,
      disableAnchor: true,
    },
    {
      x: 0,
      y: 0.75,
      width: 1,
      height: 0.25,
      id: s5,
      tags: timeTags,
      name: 'text',
      text: timeText,
      fontSize: 11,
      textColor: '#52647D',
      activeTextColor: '#52647D',
      hoverTextColor: '#52647D',
      disableInput: true,
      disableRotate: true,
      disableSize: true,
      disableAnchor: true,
    },
    {
      x: 0,
      y: 0.24,
      width: 1,
      height: 0.001,
      id: s6,
      tags: [
        createTag('color'),
        createTag('border'),
      ],
      name: 'line',
      color: '#A9B7CA',
      activeColor: '#A9B7CA',
      hoverColor: '#A9B7CA',
      lineWidth: 1,
      disableRotate: true,
      disableSize: true,
      disableAnchor: true,
    },
    {
      x: 0.16,
      y: 0.325,
      width: 0.068,
      height: 0.097,
      id: s7,
      tags: [createTag('signalBackground')],
      name: 'circle',
      background: '#00B42A',
      color: '#00B42A',
      activeColor: '#00B42A',
      hoverColor: '#00B42A',
      disableInput: true,
      disableRotate: true,
      disableSize: true,
      disableAnchor: true,
    },
  ]

  return result.map((pen, index) => index === 0 ? pen : { ...pen, parentId })
}

// 英文信号名较长，为状态灯单独留出左边距。
export const LONG_SIGNAL_LAYOUT = {
  label: { x: 0.14, width: 0.84 },
  dot: { x: 0.05 },
}

export const point = {
  key: 'point',
  name: '监测信号',
  show: true,
  list: [
    {
      name: '加速度',
      icon: 'i-lucide:gauge',
      id: s8(),
      point: true,
      data: createBaseCombinePoint('测点名称', SIGNAL_INFO_MAP.A.nameText, SIGNAL_INFO_MAP.A.valueText, '实时在线', { background: SIGNAL_CARD_COLORS.A.lightBg }),
    },
    {
      name: '速度',
      icon: 'i-lucide:wind',
      id: s8(),
      point: true,
      data: createBaseCombinePoint('测点名称', SIGNAL_INFO_MAP.V.nameText, SIGNAL_INFO_MAP.V.valueText, '实时在线', { background: SIGNAL_CARD_COLORS.V.lightBg }),
    },
    {
      name: '位移',
      icon: 'i-lucide:waves',
      id: s8(),
      point: true,
      data: createBaseCombinePoint('测点名称', SIGNAL_INFO_MAP.D.nameText, SIGNAL_INFO_MAP.D.valueText, '实时在线', { background: SIGNAL_CARD_COLORS.D.lightBg }),
    },
    {
      name: '温度',
      icon: 'i-lucide:thermometer',
      id: s8(),
      point: true,
      data: createBaseCombinePoint('测点名称', SIGNAL_INFO_MAP.T.nameText, SIGNAL_INFO_MAP.T.valueText, '实时在线', { background: SIGNAL_CARD_COLORS.T.lightBg }),
    },
  ],
}
