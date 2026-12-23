import type { DefineComponent } from 'vue'

export interface ViewerAlert {
  id: string
  penId?: string
  label: string
  value: number | null
  precision?: number
  rawValue?: string
  unit: string
  reason: 'high' | 'low' | 'invalid'
  threshold?: number
  time: string
}

export interface ViewerProps {
  diagram: { pens: object[] }
  simulate?: boolean
  onAlerts?: (alerts: ViewerAlert[]) => void
  onReadings?: (rows: { label: string; value: string; color?: string }[]) => void
}

export interface ViewerMethods {
  push: (payload: string | Record<string, unknown> | Record<string, unknown>[]) => void
  fit: () => void
}

declare const ScadaViewer: DefineComponent<ViewerProps, ViewerMethods>
export default ScadaViewer
