/**
 * 设备图库默认设备
 */
import coalMillImage from '~/assets/coal-mill.svg'
import highPressureCylinderImage from '~/assets/high-pressure-cylinder.svg'
import thermalBoilerImage from '~/assets/thermal-boiler.svg'

export interface DefaultEquipItem {
  name: string
  image: string
}

export const DEFAULT_EQUIPS: readonly DefaultEquipItem[] = [
  { name: '高压缸', image: highPressureCylinderImage },
  { name: '磨煤机', image: coalMillImage },
  { name: '热锅炉', image: thermalBoilerImage },
]
