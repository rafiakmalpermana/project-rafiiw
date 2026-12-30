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
> Jangan membuka `index.html` langsung lewat `file://`. Impor JSON dan embed YouTube di Study Radio butuh server lokal (HTTP Referer) supaya berjalan normal.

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
| **Backup** | Ekspor dan impor seluruh data dalam bentuk JSON |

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
├── css/
│   └── style.css
├── js/
│   ├── data.js            # 7 subtes, target, tryout bawaan, sumber belajar, radio, milestone
│   ├── question-bank.js   # paket awal 70 soal
│   ├── storage.js         # localStorage, migrasi, ekspor & impor backup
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

Progres, soal custom, dan jadwal tryout disimpan di `localStorage` perangkatmu. Tidak ada akun, backend, atau sinkronisasi cloud otomatis.

> [!WARNING]
> Ekspor backup secara berkala, terutama sebelum ganti perangkat. Mengimpor backup akan **mengganti** data lokal setelah konfirmasi.

## Pengujian

Smoke test untuk memeriksa struktur paket soal, subtes, dan penyimpanan (butuh Node.js):

```bash
node tests/smoke-test.js
```

Cek sintaks semua file JavaScript:

```bash
# Bash / macOS / Linux
for file in js/*.js tests/*.js; do node --check "$file"; done
```

```powershell
# Windows PowerShell
Get-ChildItem js/*.js, tests/*.js | ForEach-Object { node --check $_.FullName }
```

## Deploy ke Vercel

1. Push repository ke GitHub.
2. Di dashboard Vercel, pilih **Add New Project**, lalu impor repository.
3. Pilih Application Preset **Other**, kosongkan **Build Command**, dan arahkan **Root Directory** ke folder berisi `index.html` (`./`).
4. Klik **Deploy**. Setiap push ke branch `main` akan memicu deploy ulang.

Konfigurasi yang sudah disiapkan:

- `vercel.json` memasang header keamanan `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, dan `Permissions-Policy` di semua rute.
- `.vercelignore` mengecualikan `tests/`, `README.md`, `.vscode`, dan `.DS_Store`.
- `index.html` sudah memuat script Vercel Web Analytics (`/_vercel/insights/script.js`) dan meta Open Graph untuk preview tautan.

## Catatan pengembangan

Kode dipisah per modul. Ubah langsung di modul terkait, hindari menumpuk override CSS. Setelah mengubah sesuatu, jalankan `node tests/smoke-test.js` lalu cek tampilan desktop dan mobile di browser.
