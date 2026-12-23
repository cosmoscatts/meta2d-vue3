import type { Meta2dData } from '@meta2d/core'

import { buildFlowchartTemplate } from './flowchart'
import { industrialTemplates } from './industrial'
import { buildScadaBoilerTemplate } from './thermal'
import { buildArchTopologyTemplate } from './topology'

export interface DiagramTemplate {
  id: string
  nameKey: string
  descKey: string
  icon: string
  accent: string
  build: () => Meta2dData
}

export const diagramTemplates: DiagramTemplate[] = [
  ...industrialTemplates,
  {
    id: 'scada-boiler',
    nameKey: 'templates.scadaName',
    descKey: 'templates.scadaDesc',
    icon: 'i-lucide:factory',
    accent: '#722ED1',
    build: buildScadaBoilerTemplate,
  },
  {
    id: 'flowchart-process',
    nameKey: 'templates.flowName',
    descKey: 'templates.flowDesc',
    icon: 'i-lucide:git-branch',
    accent: '#165DFF',
    build: buildFlowchartTemplate,
  },
  {
    id: 'arch-topology',
    nameKey: 'templates.archName',
    descKey: 'templates.archDesc',
    icon: 'i-lucide:network',
    accent: '#00B42A',
    build: buildArchTopologyTemplate,
  },
]

export function getTemplateById(id: string) {
  return diagramTemplates.find(item => item.id === id)
}

export function getDefaultTemplateData(): Meta2dData {
  return buildScadaBoilerTemplate()
}
