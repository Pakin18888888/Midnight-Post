import {
  T,
  mesh,
  group,
  plane,
  caption,
  print,
  release,
} from '../components/studio.js'
import { gsap } from 'gsap'
import { cue } from './score.js'
export function opening(scene, cam, mail, done) {
  const s = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.46 : 1
    s[i ? 'lineTo' : 'moveTo'](
      r * Math.sin((i * Math.PI) / 5),
      r * Math.cos((i * Math.PI) / 5),
    )
  }
  s.closePath()
  const mat = new T.ShaderMaterial({
    uniforms: { sweep: { value: -2 } },
    vertexShader: `varying vec3 pos,n;void main(){pos=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 pos,n;uniform float sweep;void main(){float a=abs(dot(normalize(n),normalize(vec3(.45,.8,.7))));float beam=exp(-16.*abs(pos.x+pos.y*.48-sweep));gl_FragColor=vec4(vec3(.16,.52,.96)+vec3(.72,.52,.1)*(a+pos.y*.22)+beam,1.);}`,
  })
  const star = mesh(
    scene,
    new T.ExtrudeGeometry(s, {
      depth: 0.18,
      bevelThickness: 0.115,
      bevelSize: 0.058,
      bevelSegments: 4,
    }),
    mat,
  )
  const canvas = document.querySelector('#light'),
    letters = []
  document.querySelectorAll('.word b').forEach((word) => {
    const chars = [...word.textContent].map((ch) => {
      const el = document.createElement('span')
      el.textContent = ch
      letters.push(el)
      return el
    })
    word.replaceChildren(...chars)
  })
  const stage = document.querySelector('#stage')
  stage.classList.add('flyby')
  mail.visible = false
  const tl = gsap.timeline({
    onComplete: () => {
      release(star)
      done()
    },
  })
  tl.fromTo(
    cam.position,
    { z: 70 },
    { z: 5.6, duration: 2.48, ease: 'power3.inOut' },
    0,
  )
    .fromTo(
      star.rotation,
      { y: -1.25, z: -0.67 },
      { y: 0.32, z: 0.15, duration: 2.75, ease: 'power2.out' },
      0,
    )
    .to(mat.uniforms.sweep, { value: 1.6, duration: 1.6 }, 1.15)
    .to(cam.rotation, { z: -0.26, duration: 0.92 }, 2.26)
    .to(
      star.position,
      { x: 0.28, z: 6.8, duration: 1.15, ease: 'power3.in' },
      2.52,
    )
    .call(() => cue('whoosh'), [], 2.92)
    .set(star, { visible: false }, 3.68)
    .call(() => stage.classList.remove('flyby'), [], 3.68)
    .set(cam.position, { z: 7 }, 3.68)
    .set(cam.rotation, { z: 0 }, 3.68)
    .set(mail, { visible: true }, 5.08)
    .fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: 1.4 }, 3.4)
    .fromTo(
      letters,
      {
        xPercent: (i) => (i % 3 === 0 ? -200 : 140),
        yPercent: (i) => (i % 2 ? 150 : -150),
        rotation: (i) => (i % 2 ? 24 : -18),
      },
      {
        xPercent: 0,
        yPercent: 0,
        rotation: 0,
        stagger: { each: 0.094, from: 'center' },
        duration: 0.94,
        ease: 'expo.out',
      },
      3.58,
    )
    .fromTo(
      '.sweep',
      { opacity: 0.94, xPercent: -120 },
      { xPercent: 150, duration: 1.52 },
      4.4,
    )
    .fromTo(
      '.word em',
      { clipPath: 'inset(0 100% 0 0)' },
      { clipPath: 'inset(0 0% 0 0)', duration: 1.14 },
      5.12,
    )
    .from(
      mail.position,
      { x: 2.4, y: -2.1, z: -3, duration: 1.72, ease: 'power3.out' },
      4.88,
    )
    .fromTo(
      '.homecopy',
      { y: 40, clipPath: 'inset(100% 0 0 0)' },
      { y: 0, clipPath: 'inset(0% 0 0 0)', duration: 0.97 },
      6.09,
    )
  return tl
}
export function bridge(tl, scene, cam, kind) {
  const sheet = group(scene, 0, 0.4, 0.28)
  const paper = mesh(
    sheet,
    new T.PlaneGeometry(3.63, 2.05, 24, 22),
    new T.MeshStandardMaterial({ color: 0xfff1d5, side: T.DoubleSide }),
  )
  const attr = paper.geometry.attributes.position,
    bend = { u: 0 }
  const hole = mesh(
    sheet,
    new T.CircleGeometry(0.105, 48),
    new T.MeshBasicMaterial({ color: 0x061023 }),
    0.73,
    0,
    0.02,
  )
  hole.visible = false
  const ticket = plane(
    sheet,
    2.7,
    0.52,
    caption('23:59    /    MIDNIGHT EXPRESS', '#312f39', '44px Georgia'),
    -0.32,
    0.29,
    0.012,
  )
  ticket.visible = false
  sheet.visible = false
  tl.to(
    cam.position,
    { x: 0.69, z: 6.28, duration: 0.63, ease: 'sine.inOut' },
    0,
  )
    .to(cam.rotation, { z: -0.092, duration: 0.6 }, 0)
    .call(() => cue('flip'), [], 0.54)
    .set(sheet, { visible: true }, 0.79)
    .from(sheet.scale, { y: 0.04, duration: 0.51 }, 0.79)
    .to(sheet.position, { y: 1.42, duration: 0.56 }, 0.79)
    .to(
      bend,
      {
        u: 1,
        duration: 0.83,
        onUpdate: () => {
          for (let i = 0; i < attr.count; i++)
            attr.setZ(
              i,
              0.48 * Math.sin(Math.PI * bend.u) * Math.cos(attr.getY(i) * 2),
            )
          attr.needsUpdate = true
        },
      },
      0.79,
    )
    .to(
      cam.position,
      { x: 0, y: 1.42, z: 3.55, duration: 0.88, ease: 'power2.inOut' },
      0.6,
    )
    .to(cam.rotation, { z: 0, duration: 0.89 }, 0.64)
  if (kind === 'universe')
    tl.set(ticket, { visible: true }, 1.61)
      .to(paper.scale, { y: 0.65, duration: 0.34 }, 1.61)
      .set(hole, { visible: true }, 1.98)
      .call(() => cue('stamp'), [], 1.98)
      .to(
        cam.position,
        { x: 0.73, z: 0.34, duration: 0.81, ease: 'expo.in' },
        2.03,
      )
  else if (kind === 'memory')
    tl.to(
      sheet.rotation,
      { y: -1.44, z: 0.12, duration: 0.79, ease: 'power2.in' },
      1.46,
    ).to(cam.position, { x: -0.48, z: 2.16, duration: 0.8 }, 1.45)
  else
    tl.to(sheet.rotation, { z: 0.22, duration: 0.55 }, 1.36).to(
      cam.position,
      { z: 0.64, duration: 0.52, ease: 'power3.in' },
      1.47,
    )
  return sheet
}
export function lineMotion(el, emotion, speed, intensity) {
  const poses = {
    funny: { y: 15, skewX: -6, ease: 'steps(5)', duration: 0.36 },
    nostalgic: { filter: 'blur(6px)', x: -16, duration: 1.24 },
    emotional: { clipPath: 'inset(100% 0 0 0)', y: 16, duration: 1 },
    romantic: {
      filter: 'blur(7px)',
      opacity: 0.15,
      letterSpacing: '.05em',
      duration: 1.22,
    },
    grateful: { clipPath: 'inset(0 100% 0 0)', duration: 1.18 },
    hopeful: {
      rotationX: 54,
      transformPerspective: 500,
      y: 22,
      duration: 0.88,
    },
    finalWish: { clipPath: 'inset(0 48% 0 48%)', duration: 1.34 },
  }
  const pose = poses[emotion] || poses.emotional
  gsap.from(el, {
    ...pose,
    duration: pose.duration / speed,
    clearProps: 'transform,filter,opacity,clipPath,letterSpacing',
  })
}
