import * as T from 'three'
export { T }
export const group = (parent, x = 0, y = 0, z = 0) => {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
export function mesh(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(
    geo,
    material.isMaterial || Array.isArray(material)
      ? material
      : new T.MeshStandardMaterial({ color: material, roughness: 0.73 }),
  )
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
export const box = (p, w, h, d, c, ...xyz) =>
  mesh(p, new T.BoxGeometry(w, h, d), c, ...xyz)
export const ink = (color) =>
  new T.MeshBasicMaterial({ color, side: T.DoubleSide })
export function print(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({ map, side: T.DoubleSide, transparent: true })
}
export function plane(parent, w, h, mat, ...xyz) {
  return mesh(parent, new T.PlaneGeometry(w, h), mat, ...xyz)
}
export function caption(
  text,
  color = '#ffe6ad',
  font = 'italic 78px "Instrument Serif"',
) {
  return print(768, 144, (c) => {
    c.fillStyle = color
    c.font = font
    c.textAlign = 'center'
    c.fillText(text, 384, 98, 725)
  })
}
export function photo(parent, image, w = 1) {
  const g = group(parent)
  box(g, w, w * 1.08, 0.022, 0xfff5dc)
  const pic = print(540, 500, (c, W, H) => c.drawImage(image, 0, 0, W, H))
  plane(g, w * 0.91, w * 0.84, pic, 0, 0.058, 0.014)
  return g
}
export function release(root) {
  if (!root) return
  root.removeFromParent()
  const assets = new Set()
  root.traverse((o) => {
    if (o.geometry) assets.add(o.geometry)
    for (const m of [o.material].flat())
      if (m) {
        assets.add(m)
        if (m.map) assets.add(m.map)
      }
  })
  for (const a of assets) a.dispose()
}
export function seeded(n) {
  let seed = n >>> 0
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
