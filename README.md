# Pira OTW Itebeh

**Nama publik:** Pira OTW Itebeh · UTBK 2027

Planner dan ruang latihan mandiri untuk persiapan UTBK-SNBT 2027. Proyek ini menggunakan HTML, CSS, dan JavaScript biasa tanpa framework atau dependensi build.

## Menjalankan proyek

1. Ekstrak folder proyek.
2. Buka folder `pira-otw-itebeh` di VS Code.
3. Jalankan `index.html` menggunakan ekstensi Live Server, atau jalankan server lokal dari folder proyek:

   ```bash
   python -m http.server 8000
   ```

4. Buka `http://localhost:8000` di browser.

Gunakan server lokal, bukan membuka file HTML langsung, agar fitur impor file dan pemutar eksternal bekerja lebih konsisten.

## Struktur folder

```text
pira-otw-itebeh/
├── index.html
├── README.md
├── question-pack-template.json
├── netlify.toml
├── css/
│   └── style.css
└── js/
    ├── data.js
    ├── question-bank.js
    ├── storage.js
    ├── planner.js
    ├── practice.js
    ├── analytics.js
    ├── radio.js
    └── app.js
└── tests/
    └── smoke-test.js
```

## Tanggung jawab tiap modul

- `data.js`: data subtes, target harian, daftar tryout, sumber belajar, Study Radio, dan milestone.
- `question-bank.js`: paket awal berisi 70 soal orisinal, 10 soal per subtes; tingkat kesulitan diaudit per subtes, tidak dipaksakan seragam.
- `storage.js`: penyimpanan lokal, migrasi data versi lama, ekspor, dan pemulihan backup.
- `planner.js`: tanggal belajar, rotasi fokus mingguan, checklist, dan target harian.
- `practice.js`: validasi paket soal, latihan, navigasi simulasi, review kesalahan, dan pencatatan sesi.
- `analytics.js`: akurasi per subtes, durasi rata-rata, riwayat, dan tren latihan.
- `radio.js`: filter musik, favorit, dan pemutar YouTube yang dimuat setelah pengguna memilih lagu; beberapa video dapat membatasi pemutaran embed.
- `app.js`: inisialisasi halaman, navigasi, kalender, sumber belajar, dan pengelolaan backup.

## Paket soal harian

Paket awal di dalam situs bertanggal **27 Desember 2026**. Paket tersebut berisi 70 soal latihan orisinal: 10 soal untuk PU, PPU, PBM, PK, LIP, LBE, dan PM. Paket ini berisi 41 soal berlabel HOTS dan 29 soal menengah-tinggi. Distribusinya saat ini: PU 8 HOTS, PPU 4, PBM 3, PK 4, LIP 7, LBE 7, dan PM 8. Subtes yang belum mencapai target 8 HOTS masih perlu mendapat pengembangan soal lanjutan. Soal bukan soal resmi, bukan bocoran, dan bukan prediksi skor. Label kesulitan perlu terus dievaluasi menggunakan hasil pengerjaan.

Agar hari berikutnya tidak mengulang soal, tambahkan paket baru melalui Bank Soal > Pilih file JSON. Struktur dasarnya ada di `question-pack-template.json`. Paket harian wajib memiliki:

- `type: "daily"`
- tanggal `YYYY-MM-DD`
- tepat 70 soal
- tepat 10 soal untuk masing-masing kode subtes
- ID yang unik dan belum pernah dipakai
- empat pilihan jawaban, indeks jawaban benar, pembahasan, alasan opsi pengecoh, dan skill yang diuji

Situs menolak ID yang pernah digunakan. Paket yang sudah ada dapat diganti setelah konfirmasi, selama ID soal tidak bentrok dengan paket tanggal lain.

## Paket simulasi penuh

Tombol simulasi penuh aktif hanya setelah paket `type: "simulation"` diimpor dengan tepat 160 soal dan komposisi: PU 30, PPU 20, PBM 20, PK 20, LIP 30, LBE 20, dan PM 20. Timer simulasi menghitung mundur 195 menit. Paket starter 70 soal tidak digunakan untuk berpura-pura menjadi simulasi penuh.

## Penyimpanan dan privasi

Progres disimpan di `localStorage` browser/perangkat ini. Tidak ada akun, backend, atau sinkronisasi cloud. Ekspor backup secara berkala. Saat impor backup, data lokal yang ada akan diganti setelah konfirmasi.

## Sumber dan batasan konten

Jadwal resmi SNPMB dan jadwal tryout eksternal dapat berubah. Kalender menyediakan tautan ke penyelenggara untuk pengecekan akhir. Koleksi YouTube dan Study Radio adalah tautan/sematan eksternal; sebagian sumber berasal dari komunitas. Tidak semua kategori musik atau target 70 playlist edukasi telah terisi karena hanya sumber yang dapat diidentifikasi yang dimasukkan.

## Identitas dan tema

Nama publik situs adalah **Pira OTW Itebeh**. Nomor versi pengembangan tidak ditampilkan pada halaman pengunjung. Tema warna menggunakan palet Lavender Garden: lavender, plum lembut, dusty rose, warm butter, sage, dan beige; permukaan utama dibuat hangat agar tidak didominasi putih.

## Pengujian

Jalankan pemeriksaan struktur paket soal dengan Node.js:

```bash
node tests/smoke-test.js
```

Pemeriksaan sintaks untuk seluruh modul:

```bash
for file in js/*.js tests/*.js; do node --check "$file"; done
```

## Publikasi ke Netlify

`netlify.toml` sudah mengatur folder publikasi ke root proyek (`.`). Untuk menerbitkan, masuk ke akun Netlify, pilih deploy manual, lalu unggah folder proyek hasil ekstrak. Alamat publik baru tersedia setelah Netlify menyelesaikan deploy; nama subdomain harus diperiksa ketersediaannya di akun tersebut. Proyek ini belum otomatis terbit ke internet.

## Catatan pengembangan

Kode dipisah berdasarkan tanggung jawab agar mudah dipahami dan dirawat. Perubahan fitur sebaiknya dilakukan pada modul terkait dan bukan dengan menambahkan override CSS berulang. Setelah pengembangan, jalankan pengujian di atas, lalu periksa tampilan desktop dan ponsel pada browser nyata.


### Study Radio
- Pemutar memakai YouTube embed dengan `autoplay=1` setelah pengguna menekan tombol Putar, izin autoplay, dan tautan fallback ke YouTube.
- Untuk uji lokal, jalankan lewat VS Code Live Server atau server localhost. Jangan membuka `index.html` langsung sebagai `file://`, karena YouTube dapat menolak embed ketika request tidak memiliki HTTP Referer.
- Katalog diperluas dengan video musik resmi dan mix tambahan. Jenis konten ditandai sebagai playlist atau video, bukan disamakan.
- Ketersediaan embed tetap mengikuti pengaturan pemilik video dan kebijakan YouTube.
