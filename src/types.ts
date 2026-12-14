import type { Meta2d, Meta2dData } from '@meta2d/core';

export {};
declare global {
  const meta2d: Meta2d;
  const C2S: any;

  interface SelectOption {
    value: string | number
    label: string
  }

  interface UserTemplate {
    id: string
    image: string
    name: string
    data: any
  }

  interface CustomEquipItem {
    id: string
    name: string
    image: string
  }

  interface PointAlertConfig {
    enabled: boolean
    min?: number
    max?: number
    alertColor?: string
    normalColor?: string
  }

  interface ProjectRecord {
    id: string
    name: string
    updatedAt: number
    thumbnail?: string
    data: Meta2dData
  }

  interface FileProps {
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
}
