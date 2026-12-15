import type { GraphicGroup } from '~/types'

import { activity } from './activity'
import { baseShape } from './baseShape'
import { errorTree } from './errorTree'
import { flow } from './flow'
import { mind } from './mind'
import { point } from './point'
import { sequenceAndClass } from './sequenceAndClass'

export * from './activity'
export * from './baseShape'
export * from './equip'
export * from './errorTree'
export * from './flow'
export * from './mind'
export * from './point'
export * from './sequenceAndClass'

export const defaultGraphicsDataKey = [
  'baseShape',
  'point',
  'activity',
  'errorTree',
  'flow',
  'mind',
  'sequenceAndClass',
]

export const commonGraphicsDataMap: Record<string, GraphicGroup> = {
  activity,
  baseShape,
  point,
  errorTree,
  flow,
  mind,
  sequenceAndClass,
} as unknown as Record<string, GraphicGroup>

export const fixedGraphicsDataKey = ['baseShape']

export const allGraphicsDataNameMap: Record<string, string> = {
  baseShape: '基本形状',
  point: '监测信号',
  activity: '活动图',
  errorTree: '故障树',
  flow: '流程图',
  mind: '脑图',
  sequenceAndClass: '时序图和类图',
}

export const allGraphicsDataKey = Object.keys(allGraphicsDataNameMap)
