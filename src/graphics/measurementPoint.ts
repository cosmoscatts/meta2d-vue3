/**
 * 自定义测量点组合图元
 */

import { s8 } from '@meta2d/core'

import { SIGNAL_INFO_MAP } from '~/constants/signals'

interface Option {
  id?: string
  dataId?: string
  tags?: string[]
  background?: string
}

export const SIGNAL_CARD_COLORS: Record<string, { lightBg: string; darkBg: string }> = {
  A: { lightBg: '#F5E8FF', darkBg: '#271A38' },
  V: { lightBg: '#E8F3FF', darkBg: '#17253B' },
  D: { lightBg: '#E8FFEA', darkBg: '#132A1C' },
  T: { lightBg: '#FFF7E8', darkBg: '#2C2214' },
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
