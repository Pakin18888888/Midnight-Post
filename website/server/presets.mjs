import demo from './demo.js'
import { resolve, presets } from '../animations/presets.js'
const groups = new Map()
for (const row of demo) {
  if (row.animationPreset && !presets[row.theme]?.includes(row.animationPreset))
    console.warn('ใช้ค่าเริ่มต้นแทน preset ที่ไม่ตรงกับธีม', row.id)
  const { name } = resolve(row)
  if (!groups.has(name)) groups.set(name, [])
  groups.get(name).push(row.id)
}
for (const [key, ids] of groups)
  console.log(ids.length > 1 ? 'ซ้ำ' : '✓', key, ids.join(', '))
