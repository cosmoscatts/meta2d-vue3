import type { GraphicGroup } from '~/types'

import { point } from './measurementPoint'
import { activity } from './shapes/activity'
import { baseShape } from './shapes/baseShape'
import { errorTree } from './shapes/faultTree'
import { flow } from './shapes/flowchart'
import { mind } from './shapes/mindMap'
import { sequenceAndClass } from './shapes/sequenceAndClass'

export const DEFAULT_GRAPHICS_KEYS = [
  'point',
  'baseShape',
  'activity',
  'errorTree',
  'flow',
  'mind',
  'sequenceAndClass',
]

export const GRAPHICS_MAP: Record<string, GraphicGroup> = {
  activity,
  baseShape,
  point,
  errorTree,
  flow,
  mind,
  sequenceAndClass,
}

export const FIXED_GRAPHICS_KEYS = ['baseShape']

export const GRAPHICS_NAMES: Record<string, string> = {
  point: '监测信号',
  baseShape: '基本形状',
  activity: '活动图',
  errorTree: '故障树',
  flow: '流程图',
  mind: '脑图',
  sequenceAndClass: '时序图和类图',
}
