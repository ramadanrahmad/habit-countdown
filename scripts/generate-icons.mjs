// Membuat ikon PNG PWA dari SVG. Jalankan: npm run icons
import sharp from 'sharp'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const any = await readFile(join(root, 'public', 'favicon.svg'))
const maskable = await readFile(join(root, 'scripts', 'icon-maskable.svg'))

const jobs = [
  [any, 192, 'pwa-192x192.png'],
  [any, 512, 'pwa-512x512.png'],
  [maskable, 512, 'maskable-512x512.png'],
  [maskable, 180, 'apple-touch-icon.png'], // iOS membulatkan sendiri; full-bleed
]

for (const [svg, size, name] of jobs) {
  await sharp(svg, { density: 384 }).resize(size, size).png().toFile(join(root, 'public', name))
  console.log('✓', name)
}
