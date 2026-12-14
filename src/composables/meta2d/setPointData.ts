import type { Meta2d } from '@meta2d/core';

/**
 * 更新测点实时数据
 */

export interface PointData {
  id: string
  value: number
  time: string
}

const unitMap: Record<string, string> = {
  A: 'm/s²',
  V: 'm/s',
  D: 'm',
  T: '°C',
};

export function setPointData({ id, value, time }: PointData, instance: Meta2d = meta2d) {
  if (!instance)
    return false;

  const [valueTag, timeTag] = [`${id}__value`, `${id}__time`];

  const index = valueTag.indexOf('__value');
  const signalType = valueTag.slice(index - 1, index);
  const unit = unitMap[signalType] || '';

  const valuePens = instance.find(valueTag);
  const timePens = instance.find(timeTag);

  if (!valuePens.length && !timePens.length)
    return false;

  valuePens.forEach((pen) => {
    const valueText = Number.isFinite(Number(value)) ? Number(value).toFixed(1) : String(value ?? 0);
    const newText = unit ? `${valueText} ${unit}` : valueText;
    instance.setValue({ id: pen.id, text: newText }, { render: false });
  });

  timePens.forEach((pen) => {
    instance.setValue({ id: pen.id, text: time }, { render: false });
  });

  instance.render();
  return true;
}
