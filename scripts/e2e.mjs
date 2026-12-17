// E2E smoke test: node scripts/e2e.mjs  (butuh `npm run preview` berjalan di :4173 dan Microsoft Edge/Chrome terpasang)
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const URL = process.env.APP_URL ?? 'http://127.0.0.1:4173/'
const OUT = process.env.OUT_DIR ?? 'e2e-out'
mkdirSync(OUT, { recursive: true })

const results = []
const check = (name, ok, extra = '') => {
  results.push({ name, ok })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  -> ' + extra : ''}`)
}

const browser = await chromium.launch({ channel: 'msedge', headless: true })
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  acceptDownloads: true,
})
const page = await ctx.newPage()
const errors = []
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(String(e)))

const shot = async (n) => {
  await page.waitForTimeout(360)
  await page.screenshot({ path: join(OUT, `${n}.png`) })
}
const store = () => page.evaluate(() => JSON.parse(localStorage.getItem('habit-countdown:v1') ?? 'null'))

// 1. first load
await page.goto(URL)
await page.waitForSelector('text=Target Utama')
check('starter: countdown pinned', await page.getByText('45 Hari Lagi').isVisible())
check('starter: 3 habits', (await page.getByText('Olahraga').count()) >= 1 && (await page.getByText('Bangun Pagi').count()) >= 1 && (await page.getByText('Sholat 5 Waktu').count()) >= 1)
check('dark by default', await page.evaluate(() => document.documentElement.classList.contains('dark')))
const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
check('no horizontal overflow (mobile)', noOverflow)
await shot('01-today-dark')

// 2. toggle habits
await page.getByRole('checkbox', { name: /Olahraga/ }).click()
check('Olahraga checked', (await page.getByRole('checkbox', { name: /Olahraga/ }).getAttribute('aria-checked')) === 'true')
for (const s of ['Subuh', 'Dzuhur', 'Ashar']) await page.getByRole('button', { name: s, exact: true }).click()
check('Sholat 3/5', await page.getByText('3/5', { exact: true }).isVisible())
await shot('02-today-checked')
await page.reload()
await page.waitForSelector('text=Target Utama')
check('state persists after reload', (await page.getByRole('checkbox', { name: /Olahraga/ }).getAttribute('aria-checked')) === 'true' && (await page.getByText('3/5', { exact: true }).isVisible()))
const s1 = await store()
check('localStorage schema', s1?.schemaVersion === 1 && Array.isArray(s1.countdowns) && Array.isArray(s1.habits) && typeof s1.logs === 'object' && !!s1.settings, JSON.stringify(Object.keys(s1 ?? {})))

// 3. stats
await page.getByRole('button', { name: 'Statistik' }).click()
await page.waitForSelector('text=Kalender Heatmap')
check('stats: heatmap + summary', (await page.getByText('Ringkasan per Kebiasaan').isVisible()) && (await page.getByText(/hari — /).count()) >= 3)
await shot('03-stats-7')
await page.getByRole('button', { name: '30 Hari Terakhir' }).click()
await shot('04-stats-30')
await page.getByRole('button', { name: /17 Des/ }).click()
check('stats: day detail shows', await page.getByText('Olahraga').first().isVisible())
check('stats: no overflow', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
await shot('05-stats-detail')

// 4. settings: theme
await page.getByRole('button', { name: 'Pengaturan' }).click()
await page.getByRole('button', { name: 'Terang' }).click()
await page.reload()
check('light theme persists', !(await page.evaluate(() => document.documentElement.classList.contains('dark'))))
await shot('06-settings-light')
await page.getByRole('button', { name: 'Gelap' }).click()

// countdown CRUD
await page.getByRole('button', { name: 'Tambah Target' }).click()
await page.getByLabel('Judul target').fill('Liburan')
await page.getByLabel('Tanggal mulai').fill('2026-12-20')
await page.getByLabel('Tenggat waktu').fill('2026-12-10')
await page.getByRole('button', { name: 'Simpan' }).click()
check('countdown validation error', await page.getByText(/Tenggat tidak boleh lebih awal/).isVisible())
await shot('07-countdown-form-error')
await page.getByLabel('Tenggat waktu').fill('2027-01-10')
await page.getByRole('button', { name: 'Simpan' }).click()
await page.waitForSelector('text=Target ditambahkan')
await page.getByRole('button', { name: 'Edit Liburan' }).click()
await page.getByLabel('Judul target').fill('Liburan Akhir Tahun')
await page.getByRole('button', { name: 'Simpan' }).click()
check('countdown edited', await page.getByText('Liburan Akhir Tahun').first().isVisible())
await page.getByRole('button', { name: /Pin Liburan Akhir Tahun/ }).click()
const s2 = await store()
check('pin replaces previous', s2.countdowns.filter((c) => c.pinned).length === 1 && s2.countdowns.find((c) => c.pinned).title === 'Liburan Akhir Tahun')
await page.getByRole('button', { name: 'Hapus Liburan Akhir Tahun' }).click()
check('delete asks confirmation', await page.getByRole('dialog', { name: 'Hapus target?' }).isVisible())
await page.getByRole('dialog').getByRole('button', { name: 'Hapus' }).click()
check('countdown deleted', (await page.getByText('Liburan Akhir Tahun').count()) === 0)

// habit CRUD
await page.getByRole('button', { name: 'Tambah Kebiasaan' }).click()
await page.getByLabel('Nama kebiasaan').fill('Minum Air')
await page.getByRole('button', { name: 'Multi-langkah' }).click()
await shot('08-habit-form-multi')
await page.getByRole('button', { name: 'Simpan' }).click()
await page.waitForSelector('text=Kebiasaan ditambahkan')
await page.getByRole('button', { name: 'Edit Minum Air' }).click()
await page.getByLabel('Nama kebiasaan').fill('Minum Air Putih')
await page.getByRole('button', { name: 'Simpan' }).click()
await page.getByRole('button', { name: 'Arsipkan Minum Air Putih' }).click()
check('habit archived', await page.getByText('Diarsipkan', { exact: true }).isVisible())
await page.getByRole('button', { name: 'Pulihkan Minum Air Putih' }).click()
await page.getByRole('button', { name: 'Hapus Minum Air Putih' }).click()
await page.getByRole('dialog').getByRole('button', { name: 'Hapus' }).click()
check('habit deleted', (await page.getByRole('button', { name: 'Edit Minum Air Putih' }).count()) === 0 && !(await store()).habits.some((h) => h.name === 'Minum Air Putih'))

// 5. export
await page.getByRole('button', { name: 'Gelap' }).click()
const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export JSON' }).click()])
const name = dl.suggestedFilename()
const path = join(OUT, name)
await dl.saveAs(path)
const exported = JSON.parse(readFileSync(path, 'utf8'))
check('export filename', /^habit-backup-\d{4}-\d{2}-\d{2}\.json$/.test(name), name)
check('export content', exported.schemaVersion === 1 && exported.habits.length === 3 && !!exported.exportedAt)
check('export toast', await page.getByText(/Backup diunduh/).isVisible())

// 6. import
const validPath = join(OUT, 'valid-backup.json')
writeFileSync(
  validPath,
  JSON.stringify({
    app: 'habit-countdown',
    exportedAt: '2026-12-10T08:00:00.000Z',
    schemaVersion: 1,
    countdowns: [
      { id: 'c1', title: 'Skripsi Selesai', startDate: '2026-11-01', deadline: '2027-02-01', pinned: true },
      { id: 'c2', title: 'Tiket Liburan', startDate: '2026-12-01', deadline: '2026-12-31', pinned: false },
    ],
    habits: [
      { id: 'h1', name: 'Membaca', type: 'boolean', steps: [], createdDate: '2026-12-01', archivedAt: null },
      { id: 'h2', name: 'Minum Air', type: 'multi', steps: ['Pagi', 'Siang', 'Malam'], createdDate: '2026-12-01', archivedAt: null },
    ],
    logs: {
      '2026-12-15': { h1: [0], h2: [0, 1, 2] },
      '2026-12-16': { h1: [0], h2: [0] },
      '2026-12-17': { h2: [0, 1] },
    },
    settings: { theme: 'light' },
  }),
)
writeFileSync(join(OUT, 'invalid.json'), '{ "schemaVersion": 1, "countdowns": "x", "habits": [], "logs": {} }')
writeFileSync(join(OUT, 'garbage.json'), 'ini bukan json')
const input = page.getByTestId('import-input')
await input.setInputFiles(join(OUT, 'garbage.json'))
check('import garbage -> error toast', await page.getByText(/Import gagal/).isVisible())
await input.setInputFiles(join(OUT, 'invalid.json'))
await page.waitForTimeout(300)
check('import invalid structure -> error toast', (await page.getByText(/countdowns/).count()) >= 1)
await shot('09-import-error')
await page.getByRole('button', { name: 'Tutup notifikasi' }).first().click()
await input.setInputFiles(validPath)
const dlg = page.getByRole('dialog', { name: 'Timpa data saat ini?' })
check('import confirm dialog', await dlg.isVisible())
await shot('10-import-confirm')
await dlg.getByRole('button', { name: 'Batal' }).click()
check('cancel keeps data', (await store()).habits.length === 3)
await input.setInputFiles(validPath)
await page.getByRole('dialog').getByRole('button', { name: 'Ya, Timpa' }).click()
check('import success toast', await page.getByText(/Import berhasil/).isVisible())
const s3 = await store()
check('import replaced data', s3.habits.some((h) => h.name === 'Minum Air') && s3.settings.theme === 'light')
await page.getByRole('button', { name: 'Hari Ini' }).click()
check(
  'today shows imported (pinned + other)',
  (await page.getByText('Skripsi Selesai').isVisible()) &&
    (await page.getByText('Tiket Liburan').isVisible()) &&
    (await page.getByText('Membaca').isVisible()),
)
await shot('11-today-imported')
await page.getByRole('button', { name: 'Pengaturan' }).click()

// 7. reset
await page.getByRole('button', { name: 'Reset Semua Data' }).click()
await page.getByRole('dialog').getByRole('button', { name: 'Lanjutkan' }).click()
const confirmBtn = page.getByRole('dialog').getByRole('button', { name: 'Hapus Semua' })
check('reset: button disabled until HAPUS', await confirmBtn.isDisabled())
await shot('12-reset-step2')
await page.getByLabel(/Ketik/).fill('HAPUS')
check('reset: enabled after HAPUS', await confirmBtn.isEnabled())
await confirmBtn.click()
const s4 = await store()
check('reset empties data', s4.countdowns.length === 0 && s4.habits.length === 0 && Object.keys(s4.logs).length === 0)
await page.getByRole('button', { name: 'Hari Ini' }).click()
check('empty states', await page.getByText('Belum ada kebiasaan aktif').isVisible())
await shot('13-empty')
await page.reload()
check('no re-seed after reset', await page.getByText('Belum ada kebiasaan aktif').isVisible())

// 8. PWA
const manifest = await page.evaluate(async () => (await fetch('./manifest.json')).json())
check('manifest', manifest.display === 'standalone' && manifest.icons.length >= 3)
await page.waitForTimeout(1500)
const sw = await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)
check('service worker registered', sw >= 1)
// offline
await page.evaluate(() => navigator.serviceWorker.ready)
await page.reload()
await ctx.setOffline(true)
await page.reload()
check('works offline', await page.getByRole('heading', { name: 'Hari Ini' }).isVisible())
await ctx.setOffline(false)

// desktop
const desk = await browser.newPage({ viewport: { width: 1280, height: 800 } })
await desk.goto(URL)
const box = await desk.locator('main').boundingBox()
check('desktop container <= 480px', box.width <= 481, `${box.width}px`)
await desk.screenshot({ path: join(OUT, '14-desktop.png') })

check('no console errors', errors.length === 0, errors.join(' | '))
await browser.close()
const failed = results.filter((r) => !r.ok)
console.log(`\n${results.length - failed.length}/${results.length} passed`)
process.exit(failed.length ? 1 : 0)
