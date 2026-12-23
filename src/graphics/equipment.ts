import type { MachineKind } from './machineSvg'
import { MACHINE_NAMES, machineImage } from './machineSvg'

export const DEFAULT_EQUIPMENT = (Object.keys(MACHINE_NAMES) as MachineKind[]).map(machineKind => ({
  name: MACHINE_NAMES[machineKind],
  image: machineImage(machineKind),
  machineKind,
}))
