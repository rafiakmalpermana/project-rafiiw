# Pira OTW Itebeh

Planner dan ruang latihan mandiri untuk UTBK-SNBT 2027. Dibuat dengan HTML, CSS, dan JavaScript murni, tanpa framework, bundler, maupun dependensi build.

[Mulai cepat](#mulai-cepat) · [Fitur](#fitur) · [Paket soal](#paket-soal) · [Struktur](#struktur-proyek) · [Deploy](#deploy-ke-vercel)

## Mulai cepat

Clone repository atau ekstrak folder proyek, lalu buka folder `pira-otw-itebeh` di VS Code. Jalankan `index.html` dengan ekstensi **Live Server**, atau jalankan server lokal dari root proyek:

```bash
python -m http.server 8000
```

Buka <http://localhost:8000> di browser.

> [!IMPORTANT]
> Jangan membuka `index.html` langsung lewat `file://`. Impor JSON dan embed YouTube di Study Radio butuh server lokal (HTTP Referer) supaya berjalan normal. Saat dijalankan di server statis lokal (`Live Server` / `http.server`), penyimpanan berjalan menggunakan `localStorage`; fitur **Cloud Sync** (`/api/sync`) aktif otomatis saat sudah di-deploy ke Vercel.

## Fitur

| Fitur | Yang bisa kamu lakukan |
| :--- | :--- |
| **Planner** | Atur tanggal ujian, ikuti rotasi fokus mingguan, checklist harian, dan target belajar |
| **Practice Arena** | Latihan dan simulasi, buat atau edit soal sendiri, ulang soal yang salah dengan *spaced repetition* |
| **Analytics** | Pantau akurasi per subtes, durasi rata-rata, riwayat, dan tren latihan |
| **Kalender Tryout** | Tambah, ubah, hapus, tandai yang diikuti, serta ubah atau pulihkan jadwal bawaan |
| **Study Radio** | Filter dan favoritkan musik, tambah track sendiri, putar lewat mini-player yang bisa diperkecil tanpa memutus audio |
| **Learning Library** | Saring materi belajar dari YouTube |
| **Maskot Pira** | Teman interaktif yang bereaksi terhadap aktivitas belajarmu |
| **Cloud Sync** | Sinkronkan seluruh progres otomatis antara HP dan laptop lewat 1 kode PIN rahasia tanpa perlu buat akun |
| **Backup** | Ekspor dan impor seluruh data secara manual dalam bentuk file JSON |

## Tema Lavender Garden

Palet lavender, plum lembut, dusty rose, warm butter, sage, dan beige di atas warna kertas `#d9cbe1`. Dilengkapi logo monogram SVG (senada dengan favicon), latar dot-journal, ambient glow, dan pola sparkle ringan bergaya alat tulis.

**Running text pengingat** di bagian atas merangkai quote harian, status checklist, hitung mundur UTBK, soal review yang jatuh tempo, dan tryout terdekat. Ticker berhenti saat di-hover atau difokuskan.

<details>
<summary><b>Detail sistem motion (6 prinsip)</b></summary>

<br>

Semua animasi memakai CSS3 dan `requestAnimationFrame`, tanpa library eksternal.

| Prinsip | Penerapan |
| :--- | :--- |
| Ease-out | 150 sampai 250 ms |
| Exit animation | 120 sampai 150 ms |
| Morph | Mini-player dan tombol status |
| Rolling numbers | Skor dan countdown |
| Stagger | 30 ms pada daftar filter, nonaktif di Practice Arena agar pindah soal tetap instan |
| Reduced motion | Mendukung penuh `prefers-reduced-motion: reduce` |

</details>

## Paket soal

> [!NOTE]
> Semua soal bersifat latihan mandiri. **Bukan** soal resmi, bukan bocoran, dan bukan prediksi skor.

### Paket awal

Bertanggal **27 Desember 2026**, berisi 70 soal orisinal: 41 HOTS dan 29 menengah-tinggi, dengan tingkat kesulitan yang diaudit per subtes.

| Subtes | PU | PPU | PBM | PK | LIP | LBE | PM | Total |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Jumlah soal | 10 | 10 | 10 | 10 | 10 | 10 | 10 | **70** |
| Berlabel HOTS | 8 | 4 | 3 | 4 | 7 | 7 | 8 | **41** |

### Menambah paket harian

Impor lewat **Bank Soal > Pilih file JSON**, dengan format mengikuti `question-pack-template.json`. Syaratnya:

- `type: "daily"` dengan tanggal valid `YYYY-MM-DD` sebelum hari ujian
- Tepat 70 soal (10 per kode subtes)
- ID soal unik dan belum pernah dipakai
- Setiap soal punya empat opsi, indeks jawaban benar, pembahasan, alasan tiap pengecoh, dan label skill

Paket pada tanggal yang sama bisa ditimpa setelah konfirmasi, selama ID soalnya tidak bentrok dengan tanggal lain.

### Simulasi penuh

Tombol simulasi aktif setelah kamu mengimpor paket `type: "simulation"` berisi tepat **160 soal** dengan timer mundur **195 menit**. Paket starter 70 soal tidak dipakai untuk simulasi.

| PU | PPU | PBM | PK | LIP | LBE | PM |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 30 | 20 | 20 | 20 | 30 | 20 | 20 |

## Study Radio

Pemutar memakai embed YouTube dengan `autoplay=1` setelah tombol **Putar** ditekan. Parameter `origin` ditambahkan otomatis di HTTP/HTTPS, dan tersedia tautan cadangan ke YouTube. Status pemutar ditandai **STANDBY** atau **ON AIR**.

Katalog membedakan `playlist` dan `video`, serta menerima tautan musik tambahan. Bisa atau tidaknya sebuah video diputar tetap mengikuti izin pemiliknya dan kebijakan YouTube.

## Struktur proyek

```text
pira-otw-itebeh/
├── index.html
├── README.md
├── question-pack-template.json
├── vercel.json
├── .vercelignore
├── api/
│   └── sync.js            # Vercel Serverless Function untuk Cloud Sync (Upstash Redis)
├── css/
│   └── style.css
├── js/
│   ├── data.js            # 7 subtes, target, tryout bawaan, sumber belajar, radio, milestone
│   ├── question-bank.js   # paket awal 70 soal
│   ├── storage.js         # localStorage, migrasi, ekspor/impor backup, dan mesin Cloud Sync
│   ├── planner.js         # tanggal ujian, fokus mingguan, checklist, target
│   ├── practice.js        # validasi paket, sesi latihan, CRUD soal, review, riwayat
│   ├── analytics.js       # akurasi, durasi, riwayat, tren
│   ├── radio.js           # filter, favorit, track custom, mini-player
│   ├── mascot.js          # maskot Pira dan animasinya
│   └── app.js             # inisialisasi, navigasi, ticker, kalender, library, backup
└── tests/
    └── smoke-test.js
```

## Penyimpanan dan privasi

Aplikasi ini menggunakan arsitektur **local-first** yang dipadukan dengan **Cloud Sync opsional** khusus pemakaian pribadi:

- **Penyimpanan lokal (`localStorage`):** Seluruh progres (checklist, riwayat latihan, antrean review, soal custom, jadwal tryout, dan favorit Study Radio) langsung disimpan instan di browser perangkatmu. Aplikasi tetap responsif, bisa dipakai offline, dan tetap berjalan normal meski Cloud Sync tidak diaktifkan.
- **Cloud Sync (HP ↔ Laptop):** Berjalan lewat Vercel Serverless Function (`/api/sync`) yang terhubung ke **Upstash Redis** dan dilindungi oleh `SYNC_PIN`. Cukup masukkan PIN **sekali per perangkat/browser** di bagian **07 / Data & Backup**—tanpa daftar akun.
- **Sinkronisasi otomatis & proteksi konflik:** Setiap perubahan otomatis diunggah ke cloud setelah jeda ~1,2 detik. Saat web dibuka kembali atau berpindah tab di perangkat lain, data terbaru langsung ditarik otomatis. Server membandingkan stempel waktu (`lastUpdated`) agar perangkat dengan data lama tidak menimpa progres yang lebih baru.
- **Privasi akses publik:** Karena `SYNC_PIN` diverifikasi di server, pengunjung lain yang membuka tautan publikmu tidak bisa melihat maupun mengubah data cloud milikmu—mereka hanya memakai `localStorage` di browser masing-masing.

> [!WARNING]
> Tetap ekspor backup JSON secara berkala sebagai cadangan. Mengimpor backup akan **mengganti** data lokal (dan ikut memperbarui data cloud jika Cloud Sync sedang aktif) setelah konfirmasi.

## Pengujian

Smoke test untuk memeriksa struktur paket soal, subtes, dan penyimpanan (butuh Node.js):

```bash
node tests/smoke-test.js
```

Cek sintaks semua file JavaScript (termasuk endpoint serverless `api/sync.js`):

```bash
# Bash / macOS / Linux
for file in api/*.js js/*.js tests/*.js; do node --check "$file"; done
```

```powershell
# Windows PowerShell
Get-ChildItem api/*.js, js/*.js, tests/*.js | ForEach-Object { node --check $_.FullName }
```

## Deploy ke Vercel

1. Push repository ke GitHub.
2. Di dashboard Vercel, pilih **Add New Project**, lalu impor repository.
3. Pilih Application Preset **Other**, kosongkan **Build Command**, dan arahkan **Root Directory** ke folder berisi `index.html` (`./`).
4. Klik **Deploy**. Setiap push ke branch `main` akan memicu deploy ulang.

### Mengaktifkan Cloud Sync di Vercel

1. Buka tab **Storage** di dashboard Vercel → **Create Database** → pilih **Upstash for Redis**.
2. Pilih paket **Free**, atur **Primary Region** ke **Singapore**, biarkan **Eviction** dan **Auto Upgrade** dalam posisi **OFF**, lalu hubungkan (**Connect**) ke proyekmu. Langkah ini otomatis menambahkan `KV_REST_API_URL` dan `KV_REST_API_TOKEN` (atau `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`).
3. Masuk ke **Settings → Environment Variables** di halaman proyek, klik **Add Environment Variable**, pilih tipe **Secret**, isi key `SYNC_PIN` dengan kode rahasia pilihanmu, centang semua environment (*Production*, *Preview*, *Development*), lalu **Save**.
4. Lakukan *push* baru atau klik **Redeploy** pada tab **Deployments** agar variabel terbaca.
5. Buka web live di perangkat yang progresnya paling lengkap terlebih dahulu → gulir ke **07 / Data & Backup** → masukkan `SYNC_PIN` pada kartu **Cloud Sync (HP ↔ Laptop)** → klik **Sambungkan Cloud Sync**. Ulangi di perangkat kedua untuk langsung menarik progresnya.

Konfigurasi yang sudah disiapkan:

- `vercel.json` memasang header keamanan `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, dan `Permissions-Policy` di semua rute.
- `.vercelignore` mengecualikan `tests/`, `README.md`, `.vscode`, dan `.DS_Store`.
- `index.html` sudah memuat script Vercel Web Analytics (`/_vercel/insights/script.js`) dan meta Open Graph untuk preview tautan.

## Catatan pengembangan

Kode dipisah per modul. Ubah langsung di modul terkait, hindari menumpuk override CSS. Setelah mengubah sesuatu, jalankan `node tests/smoke-test.js` lalu cek tampilan desktop dan mobile di browser.