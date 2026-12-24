import type { Meta2d, Meta2dData, Meta2dStore, Pen } from '@meta2d/core'

import type { MachineKind } from './graphics/machineSvg'

export type MachineStatus = 'stopped' | 'running' | 'fault' | 'maintenance'

export interface StateRule {
  op: 'eq' | 'gt' | 'lt' | 'between' | 'default'
  value?: number
  max?: number
  machineStatus?: MachineStatus
  flow?: boolean
  color?: string
  background?: string
  text?: string
  textColor?: string
}

export interface PayloadMapping {
  listPath: string
  idPath: string
  valuePath: string
  timePath: string
}

export interface SelectOption {
  value: string | number
  label: string
}

export interface UserTemplate {
  id: string
  image: string
  name: string
  data: Pen | Pen[]
}

export interface CustomEquipItem {
  id: string
  name: string
  image: string
}

export interface PointAlertConfig {
  enabled: boolean
  min?: number
  max?: number
  alertColor?: string
  normalColor?: string
}

export interface ProjectRecord {
  id: string
  name: string
  updatedAt: number
  thumbnail?: string
  data: Meta2dData
}

export interface FileProps {
  gridStyle?: 'dots' | 'lines'
  grid?: boolean
  gridSize?: number
  gridColor?: string
  rule?: boolean
  ruleColor?: string
  background?: string
  disableScale?: boolean
  activeColor?: string // 选中颜色
  hoverColor?: string // 悬浮颜色
}

/** 扩展 Meta2d Pen，补充项目自定义的业务属性 */
export interface ExtendedPen extends Pen {
  dataId?: string
  sourceKey?: string
  statusKey?: string
  stateRules?: StateRule[]
  staleTimeout?: number
  unit?: string
  precision?: number
  machineKind?: MachineKind
  sampleRange?: [number, number]
  alertConfig?: PointAlertConfig
  layerName?: string
  textBackground?: string
  dash?: number
  __normalTextColor?: string
}

/** 扩展 Meta2dStore，补充运行时背景重绘标记 */
export interface ExtendedMeta2dStore extends Meta2dStore {
  patchFlagsBackground?: boolean
}

/** 扩展 Meta2dData，补充可选图纸名等元数据 */
export interface ExtendedMeta2dData extends Meta2dData {
  schemaVersion?: number
  defaultStaleTimeout?: number
  gridStyle?: 'dots' | 'lines'
  templateTheme?: 'industrial'
  fixedBackground?: boolean
  editorActiveColor?: string
  editorHoverColor?: string
  editorConnection?: {
    websocket?: string
    mqtt?: string
    topics?: string
    http?: string
    method?: 'GET' | 'POST'
    interval?: number
  }
  payloadMapping?: PayloadMapping
  name?: string
}

/** 图元面板中的单个图形条目 */
export interface GraphicItem {
  name: string
  icon?: string
  id?: string | number
  image?: string
  point?: boolean
  template?: boolean
  templateId?: string
  customId?: string
  data?: Partial<ExtendedPen> | Partial<ExtendedPen>[]
}

/** 图元分组结构 */
export interface GraphicGroup {
  key: string
  name: string
  show: boolean
  list: GraphicItem[]
}

export interface Canvas2SvgContext extends CanvasRenderingContext2D {
  getSerializedSvg: (fixNamedEntities?: boolean) => string
}

export type Canvas2SvgConstructor = new (width: number, height: number) => Canvas2SvgContext

declare global {
  const meta2d: Meta2d
  const C2S: Canvas2SvgConstructor | undefined
}
