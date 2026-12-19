import { Mesh } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
// Combine only static siblings. Keep pivot groups and animated pixel ships intact.
export function batchDetails(root) {
  const parts = new Map()
  root.traverse((o) => {
    if (
      !o.isMesh ||
      o.children.length ||
      !/^(Post|Bud|Grain|Vein|Vent|Spark|Petal|Ice|Leaf|Bloom|Boot|Stem|Rail|Branch|Rule|Trouser|Arm|Wall|Eye\d)/.test(
        o.name,
      )
    )
      return
    const id = [
      o.parent.uuid,
      o.material.uuid,
      !!o.geometry.index,
      Object.keys(o.geometry.attributes).join(),
    ].join('/')
    if (!parts.has(id)) parts.set(id, [])
    parts.get(id).push(o)
  })
  for (const items of parts.values()) {
    if (items.length < 2) continue
    const copies = items.map((o) => {
      o.updateMatrix()
      return o.geometry.clone().applyMatrix4(o.matrix)
    })
    const merged = mergeGeometries(copies)
    copies.forEach((g) => g.dispose())
    if (!merged) continue
    const m = new Mesh(merged, items[0].material)
    m.name = 'Detail_' + items[0].name
    items[0].parent.add(m)
    items.forEach((o) => o.removeFromParent())
  }
}
