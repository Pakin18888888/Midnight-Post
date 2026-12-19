export const normalize = (s) =>
  s
    .normalize('NFC')
    .trim()
    .replace(/\s+/gu, ' ')
    .replace(/[A-Z]/g, (c) => c.toLowerCase())
export function indexOfLetters(rows) {
  const index = new Map()
  for (const row of rows) {
    if (row.aliases.length !== 3) throw Error('ต้องมีสามชื่อ')
    for (const alias of row.aliases) {
      const key = normalize(alias)
      if (!key || index.has(key)) throw Error('ชื่อว่างหรือซ้ำในข้อมูล ' + row.id)
      index.set(key, row)
    }
  }
  return index
}
export function present(row) {
  if (!row?.isActive) return null
  const {
    displayName,
    theme,
    storyMode,
    scenes,
    letter,
    images,
    music,
    endingMessage,
  } = row
  const motion = {}
  for (const k of [
    'introVariant',
    'transitionVariant',
    'cameraVariant',
    'textAnimationVariant',
    'animationPreset',
    'endingVariant',
    'animationSeed',
    'animationSpeed',
    'motionIntensity',
    'cameraStyle',
    'transitionStyle',
    'typographyStyle',
    'memoryPresentation',
    'endingStyle',
  ])
    if (['string', 'number'].includes(typeof row[k])) motion[k] = row[k]
  return {
    ...motion,
    enableInteraction: row.enableInteraction !== false,
    imageCaptions: row.imageCaptions || [],
    displayName,
    theme,
    storyMode,
    scenes,
    letter,
    images,
    music,
    endingMessage,
  }
}
