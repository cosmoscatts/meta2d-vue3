import type { Meta2d, Meta2dData, Meta2dStore, Pen } from '@meta2d/core'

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
  name?: string
}

/** 图元面板中的单个图形条目 */
export interface GraphicItem {
  name: string
  icon?: string
  id?: string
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
