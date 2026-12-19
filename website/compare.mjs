import sharp from 'sharp'
import { readFile } from 'node:fs/promises'
const out = 'shots/minimal-redesign/'
for (const [name, before, after, w, h] of [
  ['desktop', out + 'before-1440.jpg', 'home-1440.jpg', 960, 600],
  ['mobile', out + 'before-390.jpg', 'home-390.jpg', 390, 844],
]) {
  const pair = await Promise.all(
    [before, out + after].map(async (src, i) => ({
      input: await sharp(await readFile(src))
        .resize(w, h, { fit: 'contain', background: '#0b0d2b' })
        .png()
        .toBuffer(),
      left: i * (w + 12),
      top: 57,
    })),
  )
  const heading = Buffer.from(
    '<svg width="' +
      (2 * w + 12) +
      '" height="55" xmlns="http://www.w3.org/2000/svg"><g fill="#b9e8ff" font-family="Georgia" text-anchor="middle" font-size="22"><text x="' +
      w / 2 +
      '" y="36">Before</text><text x="' +
      (w * 1.5 + 12) +
      '" y="36">After</text></g></svg>',
  )
  await sharp({
    create: {
      width: w * 2 + 12,
      height: h + 57,
      channels: 3,
      background: '#0b0d2b',
    },
  })
    .composite([...pair, { input: heading, top: 0, left: 0 }])
    .jpeg({ quality: 91 })
    .toFile(out + 'compare-' + name + '.jpg')
}
