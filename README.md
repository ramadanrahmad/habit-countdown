# Target & Kebiasaan

PWA mobile-first: **Countdown tenggat waktu** + **Daily Habit Tracker**. Tanpa login, tanpa backend. Semua data disimpan di `localStorage` dan bisa di-backup lewat Export/Import JSON.

React 18 · TypeScript · Vite · Tailwind CSS 3 · Lucide · `vite-plugin-pwa`

## Menjalankan

```bash
npm install
npm run dev        # dev server
npm test           # unit test (tanggal, statistik, validasi backup)
npm run build      # tsc + vite build + service worker (folder dist/)
npm run preview    # uji build produksi (service worker aktif di sini)
npm run e2e        # tes browser otomatis di Microsoft Edge (saat preview aktif di :4173)
npm run icons      # buat ulang ikon PNG dari public/favicon.svg
```

## Struktur

```
src/
  main.tsx, App.tsx          # entry, hash routing (#/today | #/stats | #/settings), registrasi SW
  types.ts                   # skema data (schemaVersion: 1)
  store/AppContext.tsx       # reducer + persist ke localStorage + sinkron antar tab
  hooks/                     # useToday (reset 00.00 lokal), useInstallPrompt
  lib/
    date.ts                  # YYYY-MM-DD lokal, selisih hari, format id-ID
    countdown.ts             # sisa hari & persentase waktu
    stats.ts                 # heatmap, konsistensi, streak
    storage.ts               # load/save, starter data
    backup.ts                # validasi, export, import
  components/                # BottomNav, Modal, ConfirmDialog, Toast, Heatmap, HabitCard, ...
  pages/                     # TodayPage, StatsPage, SettingsPage
public/                      # favicon.svg, ikon PWA
```

## Format data (`localStorage` key `habit-countdown:v1`)

```jsonc
{
  "schemaVersion": 1,
  "countdowns": [{ "id", "title", "startDate", "deadline", "pinned" }],
  "habits":     [{ "id", "name", "type": "boolean" | "multi", "steps": [], "createdDate", "archivedAt": null }],
  "logs":       { "2026-12-17": { "<habitId>": [0, 1, 2] } },   // indeks langkah yang selesai (boolean = [0])
  "settings":   { "theme": "dark" | "light" }
}
```

File backup memuat field yang sama + `app` dan `exportedAt`, dengan nama `habit-backup-YYYY-MM-DD.json`.

## Deploy (static)

Output `dist/` bisa langsung di-upload ke Vercel / Netlify / Cloudflare Pages
(build command `npm run build`, output directory `dist`). Tidak perlu rewrite karena routing memakai hash.
Service worker hanya aktif lewat HTTPS (atau `localhost`).
