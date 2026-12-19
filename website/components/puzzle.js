import * as T from 'three'
export function tile(x, y, cols, rows, low) {
  const s = new T.Shape()
  s.moveTo(0, 0)
  function edge(u, v, dx, dy, bump) {
    const p = (a, b = 0) => [
      u + dx * a - dy * b * bump,
      v + dy * a + dx * b * bump,
    ]
    if (bump) {
      s.lineTo(...p(0.38))
      s.bezierCurveTo(...p(0.46, 0), ...p(0.26, 0.24), ...p(0.5, 0.24))
      s.bezierCurveTo(...p(0.74, 0.24), ...p(0.54, 0), ...p(0.62))
    }
    s.lineTo(...p(1))
  }
  const k = (x + y) % 2 ? 1 : -1
  edge(0, 0, 1, 0, y ? k : 0)
  edge(1, 0, 0, 1, x < cols - 1 ? -k : 0)
  edge(1, 1, -1, 0, y < rows - 1 ? k : 0)
  edge(0, 1, 0, -1, x ? -k : 0)
  const geo = new T.ExtrudeGeometry(s, {
    depth: 0.075,
    bevelEnabled: false,
    curveSegments: low ? 5 : 10,
  })
  const { uv, position } = geo.attributes
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, (x + position.getX(i)) / cols, (y + position.getY(i)) / rows)
  return geo.translate(-0.5, -0.5, 0)
}
