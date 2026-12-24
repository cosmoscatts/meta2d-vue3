import type { DefineComponent } from 'vue'

export type DataQuality = 'pending' | 'good' | 'stale' | 'bad'

export interface ViewerIdentity {
  penId: string
  equipmentId?: string
  pointId?: string
  dataId?: string
  sourceKey?: string
  label: string
}

export interface ViewerPenEvent extends ViewerIdentity {
  kind: 'equipment' | 'point' | 'pen'
  machineKind?: string
}

export interface ViewerReading extends ViewerIdentity {
  value: string
  color?: string
  unit?: string
  quality: DataQuality
}

export interface ViewerAlert extends Partial<ViewerIdentity> {
  id: string
  label: string
  value: number | null
  precision?: number
  rawValue?: string
  unit: string
  reason: 'high' | 'low' | 'invalid'
  threshold?: number
  time: string
  quality?: DataQuality
}

export interface ViewerProps {
  diagram: { pens: object[]; schemaVersion?: number; defaultStaleTimeout?: number }
  simulate?: boolean
  onAlerts?: (alerts: ViewerAlert[]) => void
  onReadings?: (rows: ViewerReading[]) => void
  onEquipmentClick?: (event: ViewerPenEvent) => void
  onPointClick?: (event: ViewerPenEvent) => void
  onPenClick?: (event: ViewerPenEvent) => void
  onPenHover?: (event: ViewerPenEvent | null) => void
  onDiagramError?: (reason: 'future' | 'invalid') => void
}

export interface ViewerMethods {
  push: (payload: string | Record<string, unknown> | Record<string, unknown>[]) => void
  fit: () => void
}

declare const ScadaViewer: DefineComponent<ViewerProps, ViewerMethods>
export default ScadaViewer
