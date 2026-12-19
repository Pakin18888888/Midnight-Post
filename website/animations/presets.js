export const presets = {
  arcade: ['Puzzle Assembly', 'Photo Collage Reveal', 'Paper Cutout Journey'],
  memory: ['Book Opening', 'Floating Letters', 'Handwritten Diary'],
  universe: ['Train Journey', 'Moon Clock Journey', 'Window Memories'],
}
export const titles = {
  arcade: 'Pieces of Us',
  memory: 'A New Chapter',
  universe: 'The Midnight Express',
}
export const films = {
  arcade: '/film/sky.webp',
  memory: '/film/cafe.webp',
  universe: '/film/night-train.webp',
}
export function resolve(row) {
  const list = presets[row.theme]
  const index = Math.max(0, list.indexOf(row.animationPreset))
  const select = (k) =>
    Number.isInteger(row[k]) && row[k] >= 0 && row[k] < 3 ? row[k] : index
  return {
    name: list[index],
    intro: select('introVariant'),
    path: select('cameraVariant'),
    motion: select('transitionVariant'),
    type: select('textAnimationVariant'),
    end:
      {
        assembly: 0,
        collage: 1,
        card: 2,
        chapter: 0,
        envelope: 1,
        diary: 2,
        sunrise: 0,
        clock: 1,
        reflection: 2,
      }[row.endingStyle] ?? select('endingVariant'),
    intensity: Math.max(0, Math.min(2, row.motionIntensity ?? 1)),
    seed: Number(row.animationSeed) || 17,
    speed: Math.max(0.4, Math.min(3, Number(row.animationSpeed) || 1)),
  }
}
