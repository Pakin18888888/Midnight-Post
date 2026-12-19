import * as T from 'three'
import { gsap } from 'gsap'
import { mesh } from './realm.js'
const phase = (s) => (document.body.dataset.phase = s)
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
export async function picture(kind, src) {
  const fallback =
    '/fragments/' +
    { arcade: 'neon', memory: 'garden', universe: 'cosmos' }[kind] +
    '.webp'
  const loader = new T.TextureLoader()
  const map = await loader
    .loadAsync(src || fallback)
    .catch(() => loader.loadAsync(fallback))
  const { width, height } = map.image
  if (Math.max(width, height) > 1536) {
    const canvas = document.createElement('canvas'),
      ratio = 1536 / Math.max(width, height)
    canvas.width = width * ratio
    canvas.height = height * ratio
    canvas
      .getContext('2d')
      .drawImage(map.image, 0, 0, canvas.width, canvas.height)
    map.image = canvas
    map.needsUpdate = true
  }
  map.colorSpace = T.SRGBColorSpace
  return map
}
export function assemble(scene, cam, texture, low) {
  const group = new T.Group()
  scene.add(group)
  const face = new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide })
  const side = new T.MeshStandardMaterial({
    color: 0xfbc6ff,
    emissive: 0x562388,
  })
  const line = new T.LineBasicMaterial({
    color: 0xffedc7,
    transparent: true,
    opacity: 0.82,
  })
  const w = low ? 3 : 4,
    h = 3,
    scale = 2.78 / w
  const tl = gsap.timeline({ paused: true })
  phase('puzzle')
  document.body.dataset.pieces = w * h
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const geometry = tile(i, j, w, h, low),
        o = mesh(group, geometry, [face, side])
      const border = new T.LineSegments(new T.EdgesGeometry(geometry), line)
      o.add(border)
      const x = (i - w * 0.5 + 0.5) * scale,
        y = (j - 1) * scale,
        a = i * 3.41 + j * 2.14
      o.position.set(0, -0.24, 0)
      o.scale.setScalar(0.025)
      o.rotation.set(1.6 * Math.cos(a), 3 * Math.sin(a), (a % 2) - 1)
      let delay = (j * w + i) * 0.023
      tl.to(
        o.position,
        {
          x: x * 1.48 + 0.14 * Math.sin(a),
          y: y * 1.55 + 0.19 * Math.cos(a),
          z: 0.45 * Math.sin(a),
          duration: 0.78,
          ease: 'power2.out',
        },
        delay,
      )
        .to(o.scale, { x: scale, y: scale, z: scale, duration: 0.7 }, delay)
        .to(
          o.rotation,
          { x: 0, y: 0, z: 0, duration: 1.42, ease: 'power2.inOut' },
          delay,
        )
        .to(
          o.position,
          { x, y, z: 0, duration: 0.65, ease: 'power2.inOut' },
          0.94 + delay,
        )
    }
  const ring = mesh(
    group,
    new T.PlaneGeometry(4.4, 4.4),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { p: { value: 0 } },
      vertexShader:
        'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 v;uniform float p;void main(){
 float r=length(v),a=atan(v.y,v.x);float d=r-.32+.017*sin(a*8.+p*16.);
 float flux=.008/(abs(d)+.007)+.25*pow(abs(sin(a*24.+r*43.+p*16.)),5.);
 vec3 col=mix(vec3(.34,.65,1.),vec3(1.,.46,.82),.5+.5*sin(a*3.+p*5.));
 gl_FragColor=vec4(col*flux+(1.-smoothstep(.0,.38,r))*p*.32,p*(1.-smoothstep(.38,.50,r)));
 }`,
    }),
    0,
    0,
    0.15,
  )
  tl.call(() => phase('portal'), [], 2.48)
    .to(line, { opacity: 0, duration: 0.4 }, 2.38)
    .to(ring.material.uniforms.p, { value: 1, duration: 0.86 }, 2.49)
    .to(cam.position, { z: 0.24, duration: 0.76, ease: 'power3.in' }, 2.74)
  return {
    tl,
    clear() {
      tl.kill()
      group.removeFromParent()
      group.traverse((o) => o.geometry?.dispose())
      for (const m of [face, side, line, ring.material, texture]) m.dispose()
      delete document.body.dataset.pieces
    },
  }
}
