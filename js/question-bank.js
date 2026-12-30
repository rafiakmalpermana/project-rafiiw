(function () {
  'use strict';

  // Paket soal orisinal. Bukan soal resmi atau bocoran SNPMB.
  // answer memakai indeks 0-3 (A-D); whyWrong mengikuti urutan opsi.
  const STARTER_PACK = {
  "id": "daily-2026-12-27-v1",
  "date": "2026-12-27",
  "title": "Paket Harian 01 · 70 Soal HOTS-Oriented",
  "note": "Paket latihan orisinal. Tingkat kesulitan diaudit per subtes; subtes yang belum mencapai target 8 HOTS masih memerlukan pengembangan soal lanjutan. Bukan soal resmi atau bocoran SNPMB.",
  "questions": [
    {
      "id": "PU-001",
      "subject": "PU",
      "level": "HOTS",
      "context": "Sebuah program hanya menerima peserta yang mengumpulkan portofolio. Peserta yang tidak lolos verifikasi administrasi tidak dapat mengikuti wawancara.",
      "prompt": "Dina mengikuti wawancara. Kesimpulan yang pasti benar adalah ...",
      "options": [
        "Dina pasti diterima program.",
        "Dina telah lolos verifikasi administrasi.",
        "Dina tidak perlu mengumpulkan portofolio.",
        "Semua peserta yang lolos administrasi diterima."
      ],
      "answer": 1,
      "explanation": "Aturan menyatakan wawancara hanya dapat diikuti peserta yang lolos verifikasi administrasi. Karena Dina mengikuti wawancara, syarat tersebut sudah terpenuhi. Namun, lolos administrasi tidak sama dengan diterima program.",
      "whyWrong": [
        "Tidak ada aturan yang menyatakan wawancara menjamin penerimaan.",
        "Ini mengikuti kontraposisi aturan administrasi dan wawancara.",
        "Aturan portofolio tidak menyatakan bahwa peserta wawancara bebas dari syarat tersebut.",
        "Tidak ada aturan yang menjamin semua peserta lolos administrasi diterima."
      ],
      "skill": "Konversi implikasi dan batas kesimpulan"
    },
    {
      "id": "PU-002",
      "subject": "PU",
      "level": "HOTS",
      "context": "Dalam sebuah survei, sebagian anggota klub membaca jurnal ilmiah. Semua pembaca jurnal ilmiah terbiasa memeriksa sumber informasi.",
      "prompt": "Pernyataan yang pasti benar adalah ...",
      "options": [
        "Semua anggota klub memeriksa sumber informasi.",
        "Sebagian anggota klub terbiasa memeriksa sumber informasi.",
        "Semua pemeriksa sumber adalah anggota klub.",
        "Tidak ada anggota klub yang memeriksa sumber."
      ],
      "answer": 1,
      "explanation": "Kelompok anggota klub yang membaca jurnal pasti termasuk kelompok yang memeriksa sumber. Karena kelompok pembaca itu dinyatakan ada, maka sebagian anggota klub memiliki kebiasaan tersebut.",
      "whyWrong": [
        "Kata “sebagian” tidak dapat diperluas menjadi “semua”.",
        "Ini tepat mengikuti dua premis.",
        "Arah hubungan dibalik tanpa dasar.",
        "Bertentangan dengan keberadaan sebagian pembaca jurnal."
      ],
      "skill": "Kuantor dan hubungan himpunan"
    },
    {
      "id": "PU-003",
      "subject": "PU",
      "level": "HOTS",
      "context": "Produksi sebuah bengkel selama empat hari berturut-turut adalah 18, 23, 33, dan 48 unit.",
      "prompt": "Jika pola pertambahan berlanjut, produksi hari kelima adalah ...",
      "options": [
        "58 unit",
        "63 unit",
        "68 unit",
        "73 unit"
      ],
      "answer": 2,
      "explanation": "Selisih antarterm adalah 5, 10, dan 15. Pola selisih bertambah 5, sehingga selisih berikutnya 20. Produksi hari kelima adalah 48 + 20 = 68.",
      "whyWrong": [
        "Selisih 10 tidak sesuai pola kenaikan selisih.",
        "Menambahkan 15 lagi mengabaikan pola selisih.",
        "Tepat: 48 + 20.",
        "Selisih 25 terlalu besar untuk pola yang terbentuk."
      ],
      "skill": "Pola bilangan bertingkat"
    },
    {
      "id": "PU-004",
      "subject": "PU",
      "level": "HOTS",
      "context": "Sebuah kota memasang lampu jalan hemat energi di 12 kelurahan. Setelah enam bulan, laporan menunjukkan konsumsi listrik rata-rata turun 8%. Pada periode yang sama, beberapa kelurahan juga mengganti lampu rumah warga dan mengurangi jam penerangan fasilitas umum.",
      "prompt": "Mengapa laporan tersebut belum cukup membuktikan bahwa lampu jalan menjadi penyebab tunggal penurunan konsumsi listrik?",
      "options": [
        "Jumlah kelurahan terlalu banyak untuk dibandingkan.",
        "Ada perubahan lain yang juga dapat memengaruhi konsumsi listrik.",
        "Penurunan 8% selalu berada dalam batas kesalahan.",
        "Lampu hemat energi tidak mungkin memengaruhi konsumsi."
      ],
      "answer": 1,
      "explanation": "Pengamatan terjadi bersamaan dengan intervensi lain, yaitu penggantian lampu rumah dan pengurangan jam penerangan. Faktor-faktor tersebut merupakan variabel perancu yang membuat kontribusi masing-masing perubahan belum dapat dipisahkan.",
      "whyWrong": [
        "Jumlah wilayah bukan alasan utama untuk menolak kesimpulan kausal.",
        "Tepat: ada kemungkinan penyebab alternatif.",
        "Tidak ada informasi tentang rentang kesalahan.",
        "Pernyataan ini terlalu mutlak dan tidak didukung data."
      ],
      "skill": "Evaluasi klaim sebab-akibat"
    },
    {
      "id": "PU-005",
      "subject": "PU",
      "level": "HOTS",
      "context": "Sebuah sekolah menyatakan bahwa kelas diskusi meningkatkan pemahaman karena nilai rata-rata peserta kelas diskusi lebih tinggi daripada kelas biasa. Namun, peserta kelas diskusi memilih sendiri kelas yang akan diikuti.",
      "prompt": "Informasi tambahan yang paling kuat untuk menguji klaim sekolah adalah ...",
      "options": [
        "Warna ruang kelas diskusi.",
        "Nilai awal dan karakteristik akademik kedua kelompok sebelum program.",
        "Jumlah kursi yang tersedia di kelas biasa.",
        "Pendapat guru tentang suasana kelas."
      ],
      "answer": 1,
      "explanation": "Jika peserta kelas diskusi sejak awal memiliki kemampuan lebih tinggi, perbedaan nilai akhir belum tentu disebabkan metode diskusi. Nilai awal dan karakteristik peserta membantu mengendalikan bias seleksi.",
      "whyWrong": [
        "Warna ruang tidak menguji perbedaan hasil belajar.",
        "Tepat: kondisi awal membantu menilai apakah kelompok sebanding.",
        "Kapasitas kursi tidak menjawab bias pemilihan peserta.",
        "Pendapat guru bersifat subjektif dan tidak mengendalikan kondisi awal."
      ],
      "skill": "Menguatkan rancangan evaluasi"
    },
    {
      "id": "PU-006",
      "subject": "PU",
      "level": "Menengah-Tinggi",
      "context": "Aturan perpustakaan: buku referensi tidak dapat dipinjam untuk dibawa pulang. Semua buku yang boleh dibawa pulang harus dicatat pada sistem peminjaman.",
      "prompt": "Buku X tidak tercatat pada sistem peminjaman. Kesimpulan paling tepat adalah ...",
      "options": [
        "Buku X pasti buku referensi.",
        "Buku X tidak dibawa pulang melalui prosedur peminjaman biasa.",
        "Buku X tidak boleh dibaca.",
        "Semua buku yang tidak tercatat adalah buku referensi."
      ],
      "answer": 1,
      "explanation": "Premis hanya menyatakan bahwa barang yang dibawa pulang melalui prosedur harus tercatat. Jika tidak tercatat, buku itu tidak dibawa pulang melalui prosedur tersebut. Tidak ada dasar untuk memastikan jenis bukunya.",
      "whyWrong": [
        "Buku X mungkin jenis buku lain yang tidak tercatat.",
        "Tepat sebagai kontraposisi aturan pencatatan.",
        "Tidak ada larangan membaca di tempat.",
        "Kesimpulan ini membalik implikasi secara tidak sah."
      ],
      "skill": "Kontraposisi dan batas inferensi"
    },
    {
      "id": "PU-007",
      "subject": "PU",
      "level": "HOTS",
      "context": "Sebuah laporan mengklaim bahwa penggunaan transportasi umum meningkat karena tarif parkir pusat kota naik.",
      "prompt": "Temuan yang paling melemahkan klaim tersebut adalah ...",
      "options": [
        "Kenaikan tarif parkir diumumkan dua bulan sebelum berlaku.",
        "Pada waktu yang sama, jalur kereta baru dibuka dan menghubungkan pusat kota dengan kawasan permukiman.",
        "Sebagian pengguna transportasi umum menyukai perjalanan tanpa macet, sehingga mereka tidak pernah memakai kendaraan pribadi.",
        "Pemerintah menyediakan peta rute bus di situs resminya."
      ],
      "answer": 1,
      "explanation": "Pembukaan jalur kereta merupakan penjelasan alternatif yang masuk akal atas peningkatan pengguna transportasi umum. Ini mengurangi kekuatan klaim bahwa kenaikan tarif parkir adalah penyebabnya.",
      "whyWrong": [
        "Pengumuman lebih awal tidak mengidentifikasi penyebab alternatif.",
        "Tepat: ada intervensi lain yang berpotensi menjelaskan kenaikan.",
        "Pernyataan preferensi tidak menguji penyebab perubahan jumlah pengguna.",
        "Peta rute tidak menunjukkan bahwa itulah penyebab peningkatan."
      ],
      "skill": "Melemahkan argumen kausal"
    },
    {
      "id": "PU-008",
      "subject": "PU",
      "level": "Menengah-Tinggi",
      "context": "Empat peserta, A, B, C, dan D, mengikuti presentasi. A tampil sebelum C. B tampil setelah D. D tampil sebelum A.",
      "prompt": "Urutan yang mungkin adalah ...",
      "options": [
        "A – D – B – C",
        "D – A – C – B",
        "B – D – A – C",
        "C – D – A – B"
      ],
      "answer": 1,
      "explanation": "Syaratnya D sebelum A, A sebelum C, dan D sebelum B. Urutan D–A–C–B memenuhi ketiganya.",
      "whyWrong": [
        "D harus tampil sebelum A, bukan sesudah A.",
        "Tepat: D lebih dulu dari A dan B, serta A lebih dulu dari C.",
        "B harus setelah D.",
        "A harus sebelum C, bukan sesudah C."
      ],
      "skill": "Menyusun urutan berdasarkan batasan"
    },
    {
      "id": "PU-009",
      "subject": "PU",
      "level": "HOTS",
      "context": "Sebuah tim menguji tiga metode belajar. Metode P menghasilkan nilai tertinggi, tetapi peserta P juga memperoleh waktu belajar tambahan. Metode Q dan R memiliki durasi belajar sama.",
      "prompt": "Perbandingan yang paling adil untuk menilai pengaruh metode adalah ...",
      "options": [
        "Membandingkan nilai akhir P dengan nilai awal Q.",
        "Membandingkan P, Q, dan R tanpa memperhatikan durasi.",
        "Menyamakan durasi belajar atau mengendalikan durasi dalam analisis.",
        "Memilih metode yang diikuti peserta paling banyak tanpa melihat hasil belajar mereka sama sekali."
      ],
      "answer": 2,
      "explanation": "Durasi belajar merupakan faktor yang dapat memengaruhi nilai. Agar pengaruh metode dapat dinilai, durasi perlu disamakan atau dikendalikan.",
      "whyWrong": [
        "Membandingkan dua ukuran yang berbeda tidak adil.",
        "Mengabaikan faktor pembeda membuat hasil bias.",
        "Tepat: durasi harus dikendalikan.",
        "Jumlah peserta saja tidak cukup untuk menilai efektivitas."
      ],
      "skill": "Mengendalikan variabel perancu"
    },
    {
      "id": "PU-010",
      "subject": "PU",
      "level": "HOTS",
      "context": "Pernyataan: “Jika sistem arsip digital diterapkan, waktu pencarian dokumen berkurang.” Setelah sistem diterapkan, waktu pencarian turun dari 12 menit menjadi 7 menit.",
      "prompt": "Kesimpulan paling hati-hati adalah ...",
      "options": [
        "Sistem arsip digital pasti satu-satunya penyebab penurunan.",
        "Data konsisten dengan dugaan manfaat sistem, tetapi faktor lain tetap perlu diperiksa.",
        "Sistem tidak bermanfaat karena waktu pencarian belum nol.",
        "Penurunan waktu lima menit membuktikan bahwa semua dokumen di perpustakaan kini selalu dapat ditemukan."
      ],
      "answer": 1,
      "explanation": "Perubahan yang diamati sejalan dengan prediksi, tetapi tanpa kontrol atau informasi tambahan, faktor lain masih mungkin berkontribusi. Ini mendukung dugaan, bukan membuktikan sebab tunggal.",
      "whyWrong": [
        "Klaim kausal tunggal terlalu kuat.",
        "Tepat: sejalan dengan hipotesis namun belum mengisolasi penyebab.",
        "Manfaat tidak mensyaratkan waktu menjadi nol.",
        "Tidak ada informasi bahwa seluruh dokumen selalu ditemukan."
      ],
      "skill": "Menafsirkan bukti dan kehati-hatian kesimpulan"
    },
    {
      "id": "PPU-001",
      "subject": "PPU",
      "level": "HOTS",
      "context": "“Kebijakan itu menuai tanggapan beragam. Sebagian warga menyambutnya, sedangkan kelompok lain menilai pelaksanaannya belum transparan.”",
      "prompt": "Makna frasa “tanggapan beragam” adalah ...",
      "options": [
        "Semua warga menolak kebijakan.",
        "Terdapat pandangan yang berbeda-beda.",
        "Warga belum mengetahui kebijakan.",
        "Kebijakan tidak mendapat tanggapan."
      ],
      "answer": 1,
      "explanation": "Kalimat berikutnya memperlihatkan dua respons berbeda: ada yang menyambut dan ada yang mengkritik transparansi. Jadi, tanggapan beragam berarti pandangan yang tidak seragam.",
      "whyWrong": [
        "Teks menyebut sebagian warga menyambut.",
        "Tepat: dua kelompok memberi respons berbeda.",
        "Tidak ada keterangan bahwa warga tidak tahu.",
        "Teks justru menunjukkan adanya tanggapan."
      ],
      "skill": "Makna frasa dalam konteks"
    },
    {
      "id": "PPU-002",
      "subject": "PPU",
      "level": "HOTS",
      "context": "“Peneliti tidak serta-merta menerima hasil survei itu. Ia terlebih dahulu menelaah cara sampel dipilih dan pertanyaan yang diajukan.”",
      "prompt": "Ungkapan “tidak serta-merta” menunjukkan bahwa peneliti ...",
      "options": [
        "langsung menolak hasil survei.",
        "menerima hasil tanpa pemeriksaan.",
        "tidak langsung mengambil keputusan sebelum memeriksa bukti.",
        "menghindari seluruh kegiatan survei."
      ],
      "answer": 2,
      "explanation": "Konteks menunjukkan peneliti menunda penerimaan sampai memeriksa metode survei. Ungkapan tersebut bermakna tidak langsung atau tidak otomatis.",
      "whyWrong": [
        "Ia tidak menolak, melainkan memeriksa.",
        "Ini bertentangan dengan tindakan menelaah.",
        "Tepat: penerimaan ditangguhkan sampai ada pemeriksaan.",
        "Tidak ada petunjuk bahwa ia menghindari survei."
      ],
      "skill": "Ungkapan dan maksud penulis"
    },
    {
      "id": "PPU-003",
      "subject": "PPU",
      "level": "Menengah-Tinggi",
      "context": "“Pembangunan ruang terbuka hijau kerap dipahami sebagai proyek estetika. Padahal, keberadaannya juga berkaitan dengan pengendalian limpasan air, penurunan suhu lokal, dan penyediaan ruang interaksi warga.”",
      "prompt": "Gagasan utama kutipan tersebut adalah ...",
      "options": [
        "Ruang terbuka hijau hanya berfungsi memperindah tampilan kota dan tidak memiliki manfaat lain.",
        "Ruang terbuka hijau mempunyai fungsi ekologis dan sosial selain estetika.",
        "Pembangunan kota harus dihentikan.",
        "Warga tidak membutuhkan ruang interaksi."
      ],
      "answer": 1,
      "explanation": "Kalimat kedua memperluas fungsi ruang terbuka hijau, dan kata “padahal” mengoreksi pandangan yang terlalu sempit pada fungsi estetika.",
      "whyWrong": [
        "Kutipan justru menolak kata “hanya”.",
        "Tepat: terdapat fungsi ekologis dan sosial.",
        "Tidak ada ajakan menghentikan pembangunan.",
        "Teks menyebut ruang interaksi warga sebagai manfaat."
      ],
      "skill": "Gagasan utama dan hubungan antarkalimat"
    },
    {
      "id": "PPU-004",
      "subject": "PPU",
      "level": "HOTS",
      "context": "“Kenaikan jumlah pengunjung tidak otomatis menandakan peningkatan kualitas layanan. Pengukuran perlu mempertimbangkan waktu tunggu, aksesibilitas, dan kepuasan pengguna.”",
      "prompt": "Simpulan yang paling sesuai adalah ...",
      "options": [
        "Jumlah pengunjung tidak berguna untuk evaluasi.",
        "Kualitas layanan sebaiknya dinilai dengan beberapa indikator.",
        "Waktu tunggu merupakan satu-satunya indikator.",
        "Kepuasan pengguna selalu sama dengan jumlah pengunjung."
      ],
      "answer": 1,
      "explanation": "Kutipan menyatakan jumlah pengunjung saja tidak cukup, lalu menyebut indikator lain. Artinya evaluasi perlu memakai beberapa ukuran.",
      "whyWrong": [
        "Jumlah pengunjung tidak ditolak sepenuhnya, hanya dinilai tidak cukup.",
        "Tepat: teks menyebut beberapa indikator.",
        "Tiga aspek disebut, bukan hanya waktu tunggu.",
        "Tidak ada hubungan kesamaan seperti itu."
      ],
      "skill": "Menarik simpulan eksplisit dan implisit"
    },
    {
      "id": "PPU-005",
      "subject": "PPU",
      "level": "Menengah-Tinggi",
      "context": "“Ketika data disajikan tanpa konteks, angka yang sama dapat menghasilkan tafsir yang berbeda. Persentase kenaikan 50%, misalnya, tampak besar, tetapi maknanya bergantung pada nilai awal dan jumlah kasus.”",
      "prompt": "Sikap penulis terhadap penggunaan persentase adalah ...",
      "options": [
        "Menolak seluruh penggunaan persentase.",
        "Menerima persentase dengan syarat disertai konteks pembanding.",
        "Menganggap persentase selalu lebih akurat daripada jumlah absolut.",
        "Menyarankan agar angka tidak digunakan."
      ],
      "answer": 1,
      "explanation": "Penulis tidak menolak persentase. Ia menekankan bahwa persentase perlu dibaca bersama nilai awal dan jumlah kasus agar tidak menyesatkan.",
      "whyWrong": [
        "Penulis hanya mengkritik penyajian tanpa konteks, bukan persentasenya.",
        "Tepat: perlu konteks nilai awal dan jumlah kasus.",
        "Tidak ada perbandingan bahwa persentase selalu lebih akurat.",
        "Teks justru membahas cara membaca angka dengan benar."
      ],
      "skill": "Mengidentifikasi sikap penulis"
    },
    {
      "id": "PPU-006",
      "subject": "PPU",
      "level": "HOTS",
      "context": "Dalam laporan, kata “signifikan” digunakan pada kalimat: “Perbedaan hasil kedua kelompok signifikan secara statistik, tetapi selisih nilai rata-ratanya kecil.”",
      "prompt": "Makna “signifikan” pada konteks tersebut adalah ...",
      "options": [
        "penting secara emosional",
        "terlihat besar secara kasatmata",
        "memenuhi kriteria uji statistik",
        "pasti berdampak besar dalam praktik"
      ],
      "answer": 2,
      "explanation": "Keterangan “secara statistik” menentukan makna kata signifikan. Istilah itu merujuk pada hasil uji statistik, tidak otomatis berarti dampak praktisnya besar.",
      "whyWrong": [
        "Bukan makna emosional.",
        "Teks menyebut selisih rata-rata kecil.",
        "Tepat: konteksnya uji statistik.",
        "Teks justru membedakan signifikansi statistik dan besarnya dampak praktis."
      ],
      "skill": "Makna istilah teknis dalam konteks"
    },
    {
      "id": "PPU-007",
      "subject": "PPU",
      "level": "Menengah-Tinggi",
      "context": "“Kota itu menata ulang jalur pejalan kaki. Upaya tersebut bukan sekadar mempercantik trotoar, melainkan memulihkan hak warga untuk bergerak dengan aman.”",
      "prompt": "Frasa “bukan sekadar” berfungsi untuk ...",
      "options": [
        "meniadakan gagasan sebelumnya sepenuhnya.",
        "memperluas makna tindakan dari fungsi fisik ke fungsi sosial.",
        "menyatakan urutan waktu.",
        "menunjukkan sebab yang tidak berkaitan."
      ],
      "answer": 1,
      "explanation": "Frasa itu membedakan fungsi estetika/fisik dengan tujuan yang lebih luas, yaitu keselamatan dan hak mobilitas warga.",
      "whyWrong": [
        "Gagasan mempercantik trotoar tidak dihapus, tetapi dianggap tidak cukup.",
        "Tepat: makna tindakan diperluas ke dimensi sosial.",
        "Tidak ada urutan waktu.",
        "Kedua gagasan berkaitan, bukan tidak berkaitan."
      ],
      "skill": "Fungsi penanda wacana"
    },
    {
      "id": "PPU-008",
      "subject": "PPU",
      "level": "Menengah-Tinggi",
      "context": "“Arsip lisan dapat melengkapi dokumen tertulis, terutama ketika pengalaman kelompok tertentu tidak tercatat dalam administrasi resmi. Namun, ingatan narasumber tetap perlu dibandingkan dengan sumber lain.”",
      "prompt": "Asumsi yang mendasari kalimat kedua adalah ...",
      "options": [
        "Ingatan manusia selalu salah.",
        "Sumber lisan bermanfaat, tetapi dapat memiliki keterbatasan atau bias.",
        "Dokumen tertulis selalu lebih akurat.",
        "Arsip lisan tidak dapat digunakan dalam penelitian."
      ],
      "answer": 1,
      "explanation": "Kebutuhan membandingkan sumber menunjukkan bahwa ingatan lisan bernilai, tetapi tidak kebal dari keterbatasan. Penulis mengambil posisi kritis, bukan menolak sumber lisan.",
      "whyWrong": [
        "Teks tidak menyatakan ingatan selalu salah.",
        "Tepat: manfaat dan keterbatasan perlu dipertimbangkan.",
        "Tidak ada klaim bahwa dokumen selalu lebih akurat.",
        "Kalimat pertama jelas menyebut fungsi arsip lisan."
      ],
      "skill": "Mengidentifikasi asumsi"
    },
    {
      "id": "PPU-009",
      "subject": "PPU",
      "level": "Menengah-Tinggi",
      "context": "“Meskipun hasil uji awal menjanjikan, tim belum merekomendasikan penerapan luas karena pengamatan baru dilakukan pada satu lokasi.”",
      "prompt": "Hubungan makna kata “meskipun” adalah ...",
      "options": [
        "penambahan",
        "perbandingan setara",
        "konsesi atau pertentangan terhadap harapan",
        "akibat langsung"
      ],
      "answer": 2,
      "explanation": "Kata “meskipun” memperkenalkan keadaan yang biasanya mengarah pada harapan tertentu, tetapi hasil akhirnya berlawanan: hasil menjanjikan, namun penerapan luas belum direkomendasikan.",
      "whyWrong": [
        "Tidak menambahkan daftar informasi.",
        "Tidak membandingkan dua hal setara.",
        "Tepat: relasi konsesif.",
        "Bukan hubungan sebab-akibat."
      ],
      "skill": "Relasi antarklausa"
    },
    {
      "id": "PPU-010",
      "subject": "PPU",
      "level": "Menengah-Tinggi",
      "context": "“Ketersediaan informasi belum tentu menghasilkan partisipasi. Warga mungkin mengetahui suatu program, tetapi tetap tidak terlibat jika prosedur pendaftaran rumit atau jadwalnya tidak sesuai.”",
      "prompt": "Pernyataan yang paling tepat menjadi judul kutipan adalah ...",
      "options": [
        "Informasi dan Hambatan Partisipasi Warga",
        "Sejarah Program Pemerintah",
        "Manfaat Teknologi Digital",
        "Pentingnya Menghapus Seluruh Prosedur"
      ],
      "answer": 0,
      "explanation": "Kutipan membahas perbedaan antara mengetahui program dan benar-benar berpartisipasi, dengan contoh hambatan prosedural dan waktu. Judul pertama mencakup gagasan utama tanpa mempersempit atau melebih-lebihkan.",
      "whyWrong": [
        "Tepat: menangkap pokok pembahasan.",
        "Tidak ada pembahasan sejarah.",
        "Teknologi digital tidak disebut.",
        "Teks tidak menyarankan penghapusan seluruh prosedur."
      ],
      "skill": "Menentukan judul paling representatif"
    },
    {
      "id": "PBM-001",
      "subject": "PBM",
      "level": "HOTS",
      "context": "",
      "prompt": "Kalimat yang paling efektif dan hemat adalah ...",
      "options": [
        "Para peserta-peserta diminta untuk mengisi formulir.",
        "Peserta diminta mengisi formulir.",
        "Semua para peserta diminta untuk agar mengisi formulir.",
        "Peserta-peserta semuanya diminta mengisi formulir-formulir."
      ],
      "answer": 1,
      "explanation": "Subjek “peserta” sudah dapat bermakna jamak sesuai konteks. Kata “diminta mengisi” lebih hemat daripada “diminta untuk mengisi”, sementara opsi lain mengandung pengulangan penanda jamak.",
      "whyWrong": [
        "Pengulangan bentuk jamak tidak diperlukan.",
        "Tepat: ringkas, jelas, dan tidak berlebihan.",
        "“Untuk” dan “agar” bertumpuk secara tidak tepat.",
        "Ada pengulangan penanda jamak pada peserta dan formulir."
      ],
      "skill": "Kehematan kalimat"
    },
    {
      "id": "PBM-002",
      "subject": "PBM",
      "level": "HOTS",
      "context": "",
      "prompt": "Kalimat dengan penggunaan tanda baca paling tepat adalah ...",
      "options": [
        "Peneliti itu berkata “data harus diperiksa kembali”.",
        "Peneliti itu berkata, “Data harus diperiksa kembali.”",
        "Peneliti itu berkata: “data harus diperiksa kembali”.",
        "Peneliti itu berkata “Data harus diperiksa kembali”."
      ],
      "answer": 1,
      "explanation": "Kalimat petikan langsung didahului koma, diawali huruf kapital, dan tanda titik diletakkan sebelum tanda petik penutup.",
      "whyWrong": [
        "Koma sebelum petikan langsung hilang dan kapitalisasi tidak tepat.",
        "Tepat untuk petikan langsung setelah pengiring.",
        "Titik dua tidak diperlukan pada pola ini dan kapitalisasi kurang tepat.",
        "Koma sebelum petikan dan tanda titik penutup tidak ada."
      ],
      "skill": "Tanda baca petikan langsung"
    },
    {
      "id": "PBM-003",
      "subject": "PBM",
      "level": "Menengah-Tinggi",
      "context": "(1) Karena itu, pengelola perlu menyediakan tempat teduh dan papan informasi yang mudah dibaca. (2) Jalur tersebut ramai digunakan pada akhir pekan. (3) Pengamatan menunjukkan banyak pengunjung berhenti di beberapa titik tanpa peneduh. (4) Fasilitas sederhana dapat membuat perjalanan lebih nyaman.",
      "prompt": "Urutan kalimat yang paling padu adalah ...",
      "options": [
        "2–3–1–4",
        "1–2–3–4",
        "3–1–2–4",
        "4–3–2–1"
      ],
      "answer": 0,
      "explanation": "Kalimat (2) memperkenalkan jalur, (3) menjelaskan temuan pengamatan, (1) memberi rekomendasi yang ditandai “karena itu”, lalu (4) menutup dengan manfaat fasilitas.",
      "whyWrong": [
        "Tepat: urutan pengenalan, bukti, rekomendasi, manfaat.",
        "Kalimat (1) menyebut “karena itu” sebelum sebabnya.",
        "Kalimat (1) harus mengikuti temuan pada kalimat (3).",
        "Penutup manfaat tidak logis diletakkan sebelum rangkaian masalah dan solusi."
      ],
      "skill": "Koherensi urutan kalimat"
    },
    {
      "id": "PBM-004",
      "subject": "PBM",
      "level": "Menengah-Tinggi",
      "context": "",
      "prompt": "Kalimat “Setelah Rani berbicara dengan Sinta, ia mengubah rencana penelitian” memiliki acuan kata “ia” yang ambigu. Perbaikan paling jelas adalah ...",
      "options": [
        "Setelah berbicara panjang dengan Sinta, rencana penelitian tersebut akhirnya diubah olehnya.",
        "Setelah Rani berbicara dengan Sinta, Rani mengubah rencana penelitiannya.",
        "Rani berbicara dengan Sinta, lalu ia mengubahnya.",
        "Setelah berbicara, ia dan Sinta mengubah rencana."
      ],
      "answer": 1,
      "explanation": "Pengulangan nama Rani memang sedikit lebih panjang, tetapi menghilangkan ambiguitas rujukan kata “ia”. Kata ganti harus memiliki acuan yang jelas.",
      "whyWrong": [
        "“Olehnya” masih dapat merujuk pada lebih dari satu orang.",
        "Tepat: subjek pelaku disebut secara eksplisit.",
        "Kata “ia” dan “-nya” tetap ambigu.",
        "Tidak jelas siapa yang berbicara dan siapa yang mengubah rencana."
      ],
      "skill": "Kejelasan acuan pronomina"
    },
    {
      "id": "PBM-005",
      "subject": "PBM",
      "level": "HOTS",
      "context": "",
      "prompt": "Pilih konjungsi yang tepat: “Sebagian warga memilih berjalan kaki. ..., sebagian lainnya menggunakan sepeda karena jarak rumah lebih jauh.”",
      "options": [
        "Namun",
        "Selain itu",
        "Sebab",
        "Agar"
      ],
      "answer": 0,
      "explanation": "Kalimat kedua menghadirkan pilihan yang berbeda dari pilihan pertama. “Namun” menandai pertentangan atau kontras.",
      "whyWrong": [
        "Tepat karena menunjukkan kontras.",
        "“Selain itu” cenderung menambahkan informasi sejenis.",
        "“Sebab” memperkenalkan alasan, bukan kontras antarpilihan.",
        "“Agar” menandai tujuan."
      ],
      "skill": "Konjungsi antarkalimat"
    },
    {
      "id": "PBM-006",
      "subject": "PBM",
      "level": "Menengah-Tinggi",
      "context": "",
      "prompt": "Bentuk kata baku terdapat pada pilihan ...",
      "options": [
        "analisa",
        "risiko",
        "ijin",
        "aktifitas"
      ],
      "answer": 1,
      "explanation": "Bentuk baku menurut kaidah bahasa Indonesia adalah “risiko”. Bentuk baku lainnya untuk opsi yang keliru ialah analisis, izin, dan aktivitas.",
      "whyWrong": [
        "Bentuk bakunya “analisis”.",
        "Tepat: risiko.",
        "Bentuk bakunya “izin”.",
        "Bentuk bakunya “aktivitas”."
      ],
      "skill": "Kata baku"
    },
    {
      "id": "PBM-007",
      "subject": "PBM",
      "level": "Menengah-Tinggi",
      "context": "Paragraf: “Perpustakaan sekolah menyediakan ruang baca yang nyaman. Koleksi buku juga diperbarui secara berkala. _____. Oleh sebab itu, kunjungan siswa meningkat pada semester ini.”",
      "prompt": "Kalimat yang paling tepat untuk melengkapi bagian rumpang adalah ...",
      "options": [
        "Petugas perpustakaan mengenakan seragam berwarna biru.",
        "Sekolah kemudian memperpanjang jam layanan hingga sore.",
        "Sebagian siswa memilih belajar di rumah masing-masing.",
        "Perpustakaan itu dibangun beberapa dekade lalu."
      ],
      "answer": 1,
      "explanation": "Kalimat tentang perpanjangan jam layanan melengkapi dua upaya peningkatan akses, lalu secara logis mendukung simpulan kenaikan kunjungan.",
      "whyWrong": [
        "Warna seragam tidak mendukung peningkatan kenyamanan atau akses.",
        "Tepat: jam layanan yang lebih panjang dapat membantu menjelaskan kenaikan kunjungan.",
        "Tidak mendukung simpulan kunjungan perpustakaan meningkat.",
        "Usia bangunan tidak berkaitan langsung dengan perubahan layanan."
      ],
      "skill": "Kepaduan paragraf"
    },
    {
      "id": "PBM-008",
      "subject": "PBM",
      "level": "Menengah-Tinggi",
      "context": "",
      "prompt": "Kalimat “Dalam rangka untuk meningkatkan kualitas layanan, maka petugas melakukan evaluasi” paling efektif diperbaiki menjadi ...",
      "options": [
        "Dalam rangka untuk meningkatkan kualitas layanan, maka petugas melakukan evaluasi.",
        "Untuk meningkatkan kualitas layanan, petugas melakukan evaluasi.",
        "Petugas melakukan evaluasi dalam rangka untuk agar layanan meningkat.",
        "Maka petugas melakukan evaluasi guna untuk meningkatkan kualitas layanan."
      ],
      "answer": 1,
      "explanation": "“Dalam rangka untuk” dan “maka” membuat struktur berlebihan. Kalimat dapat diringkas dengan menyatakan tujuan secara langsung.",
      "whyWrong": [
        "Mengulang struktur asal yang tidak hemat.",
        "Tepat: tujuan dan tindakan tersampaikan dengan jelas.",
        "Terdapat tumpukan penanda tujuan.",
        "“Maka” dan “guna untuk” tidak diperlukan secara bersamaan."
      ],
      "skill": "Penyuntingan kalimat efektif"
    },
    {
      "id": "PBM-009",
      "subject": "PBM",
      "level": "Menengah-Tinggi",
      "context": "",
      "prompt": "Kalimat yang menggunakan imbuhan secara tepat adalah ...",
      "options": [
        "Program itu mensosialisasikan kepada warga tentang aturan baru.",
        "Panitia menyosialisasikan aturan baru kepada warga.",
        "Panitia mensosialisasi aturan baru ke warga.",
        "Aturan baru disosialisasikan kepada warga oleh panitia-panitia."
      ],
      "answer": 1,
      "explanation": "Bentuk yang tepat adalah “menyosialisasikan” dengan objek langsung “aturan baru”, kemudian keterangan penerima “kepada warga”.",
      "whyWrong": [
        "Konstruksi “mensosialisasikan kepada warga tentang” tidak tepat karena objeknya kabur.",
        "Tepat: bentuk verba dan susunan objeknya jelas.",
        "Bentuk verba yang lebih tepat ialah “menyosialisasikan”.",
        "Bentuk pasifnya dapat diterima dalam konteks tertentu, tetapi “panitia-panitia” tidak diperlukan."
      ],
      "skill": "Imbuhan dan struktur sintaksis"
    },
    {
      "id": "PBM-010",
      "subject": "PBM",
      "level": "Menengah-Tinggi",
      "context": "“Banyak sekolah mulai mengumpulkan sampah organik secara terpisah. Sampah tersebut kemudian diolah menjadi kompos. Proses ini mengurangi jumlah sampah yang dikirim ke tempat pemrosesan akhir.”",
      "prompt": "Kalimat yang paling tepat untuk menambahkan hubungan sebab-akibat sebelum kalimat terakhir adalah ...",
      "options": [
        "Karena sampah organik diolah di sekolah, volumenya yang dikirim ke tempat pemrosesan akhir dapat berkurang.",
        "Sampah organik memiliki warna yang beragam.",
        "Tempat pemrosesan akhir sampah biasanya berada sangat jauh dari lingkungan sekolah, permukiman, dan pusat kota.",
        "Setiap sekolah memiliki jumlah siswa yang berbeda."
      ],
      "answer": 0,
      "explanation": "Kalimat pilihan pertama menjelaskan mekanisme yang menghubungkan pengolahan sampah dengan pengurangan volume residu. Pilihan lain tidak membangun hubungan sebab-akibat yang relevan.",
      "whyWrong": [
        "Tepat: hubungan proses dan dampaknya tersusun jelas.",
        "Warna sampah tidak relevan dengan alur penjelasan.",
        "Jarak lokasi tidak menjelaskan pengurangan volume sampah.",
        "Jumlah siswa tidak menjelaskan mekanisme pengolahan."
      ],
      "skill": "Mengembangkan hubungan logis dalam paragraf"
    },
    {
      "id": "PK-001",
      "subject": "PK",
      "level": "HOTS",
      "context": "",
      "prompt": "Jika 4(2x - 3) - 5 = 3x + 18, nilai x adalah ...",
      "options": [
        "5",
        "6",
        "7",
        "8"
      ],
      "answer": 2,
      "explanation": "Uraikan ruas kiri: 8x - 12 - 5 = 3x + 18, sehingga 8x - 17 = 3x + 18. Pindahkan suku sejenis: 5x = 35, jadi x = 7.",
      "whyWrong": [
        "Jika x = 5, kedua ruas tidak sama.",
        "Jika x = 6, kedua ruas tidak sama.",
        "Tepat: 4(14 - 3) - 5 = 39 dan 3(7) + 18 = 39.",
        "Jika x = 8, kedua ruas tidak sama."
      ],
      "skill": "Manipulasi persamaan linear"
    },
    {
      "id": "PK-002",
      "subject": "PK",
      "level": "HOTS",
      "context": "",
      "prompt": "Sebuah jaket seharga Rp320.000 mendapat diskon 15%, lalu dikenai pajak 10% dari harga setelah diskon. Harga akhirnya adalah ...",
      "options": [
        "Rp272.000",
        "Rp299.200",
        "Rp304.000",
        "Rp320.000"
      ],
      "answer": 1,
      "explanation": "Harga setelah diskon = 320.000 × 0,85 = 272.000. Pajak 10% dihitung dari harga baru: 272.000 × 1,10 = Rp299.200.",
      "whyWrong": [
        "Ini hanya harga setelah diskon, belum ditambah pajak.",
        "Tepat: pajak dihitung setelah diskon.",
        "Menghitung diskon dan pajak dari dasar yang tidak tepat.",
        "Tidak memperhitungkan diskon maupun pajak."
      ],
      "skill": "Persentase bertingkat"
    },
    {
      "id": "PK-003",
      "subject": "PK",
      "level": "HOTS",
      "context": "",
      "prompt": "Perbandingan jumlah buku fiksi dan nonfiksi di sebuah rak adalah 5 : 3. Jika jumlah seluruh buku 96, selisih jumlah buku fiksi dan nonfiksi adalah ...",
      "options": [
        "12",
        "18",
        "24",
        "36"
      ],
      "answer": 2,
      "explanation": "Total bagian = 8, sehingga satu bagian = 96/8 = 12. Selisihnya 5 - 3 = 2 bagian, yaitu 24 buku.",
      "whyWrong": [
        "Satu bagian, bukan selisih dua bagian.",
        "Menggunakan 1,5 bagian.",
        "Tepat: dua bagian × 12.",
        "Menghitung jumlah salah satu kategori, bukan selisih."
      ],
      "skill": "Perbandingan dan proporsi"
    },
    {
      "id": "PK-004",
      "subject": "PK",
      "level": "Menengah-Tinggi",
      "context": "",
      "prompt": "Diketahui x + y = 11 dan 2x - y = 7. Nilai x² - y² adalah ...",
      "options": [
        "11",
        "55",
        "66",
        "77"
      ],
      "answer": 0,
      "explanation": "Jumlahkan kedua persamaan: 3x = 18 sehingga x = 6. Maka y = 5. Selisih kuadrat = (x-y)(x+y) = 1 × 11 = 11.",
      "whyWrong": [
        "Tepat: (6 - 5)(6 + 5) = 11.",
        "Mengalikan salah satu nilai dengan jumlahnya, bukan memakai selisih kuadrat.",
        "Menghitung 6² + 5².",
        "Menggunakan hasil penjumlahan kuadrat yang tidak diminta."
      ],
      "skill": "Sistem persamaan dan identitas selisih kuadrat"
    },
    {
      "id": "PK-005",
      "subject": "PK",
      "level": "Menengah-Tinggi",
      "context": "",
      "prompt": "Rata-rata nilai enam siswa adalah 78. Setelah nilai seorang siswa yang sebelumnya tercatat 66 dikoreksi menjadi 84, rata-rata baru adalah ...",
      "options": [
        "79",
        "80",
        "81",
        "82"
      ],
      "answer": 2,
      "explanation": "Jumlah nilai awal = 6 × 78 = 468. Koreksi menaikkan total 18 poin, sehingga total baru 486. Rata-rata baru = 486/6 = 81.",
      "whyWrong": [
        "Rata-rata hanya naik 3 poin, bukan 1.",
        "Nilai ini bukan hasil total terkoreksi.",
        "Tepat: 486 ÷ 6 = 81.",
        "Kenaikan rata-rata dihitung terlalu besar."
      ],
      "skill": "Rata-rata dan perubahan data"
    },
    {
      "id": "PK-006",
      "subject": "PK",
      "level": "HOTS",
      "context": "",
      "prompt": "Jika f(x) = 3x² - 2x + 1, nilai f(-2) adalah ...",
      "options": [
        "9",
        "13",
        "17",
        "21"
      ],
      "answer": 2,
      "explanation": "Substitusikan x = -2: 3(4) - 2(-2) + 1 = 12 + 4 + 1 = 17.",
      "whyWrong": [
        "Mengabaikan suku kuadrat atau tanda.",
        "Belum menjumlahkan seluruh suku dengan tepat.",
        "Tepat: 12 + 4 + 1 = 17.",
        "Hasil melebihi nilai substitusi."
      ],
      "skill": "Substitusi fungsi kuadrat"
    },
    {
      "id": "PK-007",
      "subject": "PK",
      "level": "Menengah-Tinggi",
      "context": "",
      "prompt": "Jika 2^(x+1) = 32 dan 3y - 4 = 11, nilai x + 2y adalah ...",
      "options": [
        "11",
        "12",
        "14",
        "16"
      ],
      "answer": 2,
      "explanation": "Karena 32 = 2^5, maka x + 1 = 5 sehingga x = 4. Dari 3y - 4 = 11 diperoleh y = 5. Jadi x + 2y = 4 + 10 = 14.",
      "whyWrong": [
        "Jika hasil x dan y disubstitusikan, jumlahnya bukan 11.",
        "Jika hasil x dan y disubstitusikan, jumlahnya bukan 12.",
        "Tepat: 4 + 2(5) = 14.",
        "Hasil 16 tidak sesuai dengan substitusi x = 4 dan y = 5."
      ],
      "skill": "Persamaan eksponen dan linear"
    },
    {
      "id": "PK-008",
      "subject": "PK",
      "level": "Menengah-Tinggi",
      "context": "",
      "prompt": "Sebuah kantong berisi 4 bola merah, 3 biru, dan 5 putih. Satu bola diambil secara acak. Peluang terambil bola yang bukan putih adalah ...",
      "options": [
        "1/12",
        "5/12",
        "7/12",
        "2/3"
      ],
      "answer": 2,
      "explanation": "Jumlah seluruh bola = 12. Bola bukan putih = 4 + 3 = 7. Peluangnya 7/12.",
      "whyWrong": [
        "1/12 terlalu kecil karena hanya satu kejadian.",
        "Menghitung bola putih, bukan bukan-putih.",
        "Tepat: 7 dari 12 bola.",
        "2/3 = 8/12, bukan 7/12."
      ],
      "skill": "Peluang komplemen"
    },
    {
      "id": "PK-009",
      "subject": "PK",
      "level": "Menengah-Tinggi",
      "context": "",
      "prompt": "Barisan aritmetika memiliki suku ke-4 = 17 dan suku ke-9 = 42. Suku ke-15 adalah ...",
      "options": [
        "62",
        "67",
        "72",
        "77"
      ],
      "answer": 2,
      "explanation": "Beda barisan d = (42 - 17)/(9 - 4) = 5. Suku pertama a = 17 - 3(5) = 2. Suku ke-15 = 2 + 14(5) = 72.",
      "whyWrong": [
        "Ini bukan suku ke-15.",
        "Menghitung lima langkah dari suku ke-4, bukan sebelas.",
        "Tepat: a15 = 2 + 70.",
        "Beda atau indeks dihitung terlalu besar."
      ],
      "skill": "Barisan aritmetika dari dua suku"
    },
    {
      "id": "PK-010",
      "subject": "PK",
      "level": "Menengah-Tinggi",
      "context": "",
      "prompt": "Sebuah persegi panjang memiliki keliling 54 cm. Panjangnya 3 cm lebih besar daripada dua kali lebarnya. Luas persegi panjang tersebut adalah ...",
      "options": [
        "144 cm²",
        "152 cm²",
        "160 cm²",
        "168 cm²"
      ],
      "answer": 1,
      "explanation": "Misalkan lebar w dan panjang 2w + 3. Dari 2(p + l) = 54 diperoleh p + l = 27. Maka 3w + 3 = 27, sehingga w = 8 dan p = 19. Luas = 152 cm².",
      "whyWrong": [
        "Bukan hasil 19 × 8.",
        "Tepat: 19 × 8 = 152.",
        "Salah mengalikan panjang dan lebar.",
        "Menggunakan dimensi yang tidak memenuhi keliling."
      ],
      "skill": "Model aljabar geometri"
    },
    {
      "id": "LIP-001",
      "subject": "LIP",
      "level": "HOTS",
      "context": "Sebuah percobaan menanam kacang hijau menggunakan tiga kelompok pot. Semua pot menerima cahaya dan air dalam jumlah sama. Kelompok A diberi 0 gram pupuk, B diberi 2 gram, dan C diberi 4 gram. Rata-rata tinggi setelah 14 hari berturut-turut adalah 12 cm, 16 cm, dan 17 cm.",
      "prompt": "Kesimpulan yang paling didukung data adalah ...",
      "options": [
        "Semakin banyak pupuk yang diberikan, pertumbuhan semua jenis tanaman akan selalu meningkat tanpa batas pada kondisi apa pun.",
        "Pemberian pupuk pada dua dosis yang diuji berkaitan dengan tinggi rata-rata lebih besar daripada tanpa pupuk.",
        "Pupuk 4 gram pasti merupakan dosis terbaik untuk semua tanaman.",
        "Cahaya tidak memengaruhi pertumbuhan tanaman."
      ],
      "answer": 1,
      "explanation": "Data menunjukkan kelompok B dan C lebih tinggi daripada A. Namun, hanya dua dosis pupuk yang diuji, sehingga data tidak membuktikan hubungan yang terus meningkat tanpa batas atau dosis terbaik secara umum.",
      "whyWrong": [
        "Tiga kelompok tidak dapat membuktikan hubungan tanpa batas.",
        "Tepat: ini sesuai dengan rentang data yang diamati.",
        "Dosis terbaik memerlukan lebih banyak variasi dan pengulangan.",
        "Cahaya dibuat sama, bukan diuji pengaruhnya."
      ],
      "skill": "Menyusun simpulan terbatas dari data percobaan"
    },
    {
      "id": "LIP-002",
      "subject": "LIP",
      "level": "HOTS",
      "context": "Sebuah panel surya menghasilkan energi 4,8 kWh pada hari cerah dan 3,0 kWh pada hari berawan. Kebutuhan energi alat laboratorium adalah 2,5 kWh per hari. Baterai hanya dapat menyimpan 1,0 kWh.",
      "prompt": "Pernyataan yang paling tepat adalah ...",
      "options": [
        "Pada hari berawan, produksi langsung dan kapasitas baterai cukup untuk selalu memenuhi kebutuhan setiap saat.",
        "Pada hari cerah, ada surplus energi 2,3 kWh sebelum mempertimbangkan batas penyimpanan.",
        "Pada hari berawan, produksi kurang dari kebutuhan harian.",
        "Baterai dapat menyimpan seluruh energi harian yang tidak digunakan."
      ],
      "answer": 1,
      "explanation": "Pada hari cerah, surplus energi = 4,8 - 2,5 = 2,3 kWh. Karena baterai hanya menyimpan 1,0 kWh, tidak seluruh surplus dapat disimpan. Pernyataan ini secara tepat membedakan surplus energi dan batas penyimpanan.",
      "whyWrong": [
        "Kapasitas baterai dan pola waktu produksi/pemakaian tidak cukup untuk menyimpulkan pasokan tersedia setiap saat.",
        "Tepat: 4,8 - 2,5 = 2,3 kWh sebelum batas penyimpanan.",
        "Produksi berawan 3,0 kWh masih lebih besar daripada kebutuhan 2,5 kWh.",
        "Batas penyimpanan baterai hanya 1,0 kWh."
      ],
      "skill": "Membandingkan produksi, kebutuhan, dan kapasitas"
    },
    {
      "id": "LIP-003",
      "subject": "LIP",
      "level": "HOTS",
      "context": "Di sebuah sungai, konsentrasi nitrat meningkat setelah hujan deras. Pada saat yang sama, debit air sungai juga meningkat. Peneliti menduga limpasan dari lahan pertanian membawa pupuk ke sungai.",
      "prompt": "Pengukuran tambahan yang paling berguna untuk menguji dugaan tersebut adalah ...",
      "options": [
        "Mengukur kadar nitrat satu kali saja di satu titik sungai pada puncak musim kemarau.",
        "Mengambil sampel di hulu dan hilir lahan pertanian sebelum dan sesudah hujan.",
        "Menghitung jumlah rumah di sekitar sungai.",
        "Mengukur suhu udara di pusat kota."
      ],
      "answer": 1,
      "explanation": "Sampel hulu-hilir dan sebelum-sesudah hujan membantu melihat apakah kenaikan nitrat muncul setelah area pertanian dan mengikuti peristiwa limpasan.",
      "whyWrong": [
        "Satu pengukuran musim kemarau tidak menguji peristiwa hujan.",
        "Tepat: desain ini membandingkan lokasi dan waktu yang relevan.",
        "Jumlah rumah tidak langsung menguji sumber pupuk.",
        "Suhu pusat kota tidak relevan dengan aliran sungai tersebut."
      ],
      "skill": "Merancang pengukuran untuk menguji sumber pencemar"
    },
    {
      "id": "LIP-004",
      "subject": "LIP",
      "level": "HOTS",
      "context": "Sebuah kota mencatat suhu rata-rata permukaan pada siang hari: kawasan dengan pepohonan 31°C, kawasan dengan taman kecil 33°C, dan kawasan yang didominasi beton 36°C. Pengukuran dilakukan pada hari dan jam yang sama.",
      "prompt": "Pernyataan yang paling sesuai dengan data adalah ...",
      "options": [
        "Pepohonan pasti menjadi satu-satunya faktor penentu suhu.",
        "Kawasan yang lebih banyak vegetasinya memiliki suhu permukaan lebih rendah dalam pengamatan ini.",
        "Beton selalu menyebabkan suhu udara global naik.",
        "Pengamatan ini membuktikan bahwa semua taman di kota mana pun akan selalu memiliki suhu permukaan 31°C."
      ],
      "answer": 1,
      "explanation": "Data menunjukkan perbedaan suhu permukaan antara tiga jenis kawasan pada pengamatan tersebut. Faktor lain belum dikendalikan sepenuhnya, sehingga kesimpulan perlu dibatasi pada data yang diamati.",
      "whyWrong": [
        "Data tidak mengisolasi seluruh faktor penyebab.",
        "Tepat: ini merupakan deskripsi pola pengamatan.",
        "Pernyataan memperluas hasil lokal menjadi klaim global.",
        "Satu pengamatan tidak membuktikan nilai universal."
      ],
      "skill": "Membatasi generalisasi dari data observasi"
    },
    {
      "id": "LIP-005",
      "subject": "LIP",
      "level": "HOTS",
      "context": "Sebuah penelitian membandingkan dua jenis kemasan. Kemasan A menjaga suhu produk tetap stabil selama 8 jam, sedangkan kemasan B selama 6 jam. Namun, penelitian hanya menggunakan satu sampel untuk setiap jenis kemasan.",
      "prompt": "Kelemahan utama penelitian tersebut adalah ...",
      "options": [
        "Tidak ada variabel yang diukur.",
        "Jumlah sampel terlalu sedikit untuk menilai variasi hasil secara andal.",
        "Durasi pengamatan terlalu panjang.",
        "Kedua kemasan pasti terbuat dari bahan yang sama karena diuji pada waktu yang sama."
      ],
      "answer": 1,
      "explanation": "Satu sampel per kelompok tidak cukup untuk mengetahui variasi antarsampel dan membuat generalisasi yang kuat. Perlu pengulangan dengan sampel yang memadai.",
      "whyWrong": [
        "Durasi stabilitas justru diukur.",
        "Tepat: ukuran sampel sangat terbatas.",
        "Tidak ada informasi bahwa delapan jam terlalu lama.",
        "Bahan kemasan tidak disebutkan sama atau berbeda."
      ],
      "skill": "Menilai keterbatasan metode penelitian"
    },
    {
      "id": "LIP-006",
      "subject": "LIP",
      "level": "Menengah-Tinggi",
      "context": "Sebuah survei penggunaan transportasi di kota menunjukkan: 45% responden menggunakan sepeda motor sebagai moda utama, 30% angkutan umum, 15% berjalan kaki, dan 10% sepeda.",
      "prompt": "Jika jumlah responden 800 orang, berapa orang yang menggunakan angkutan umum sebagai moda utama?",
      "options": [
        "120 orang",
        "180 orang",
        "240 orang",
        "360 orang"
      ],
      "answer": 2,
      "explanation": "30% dari 800 = 0,30 × 800 = 240 orang.",
      "whyWrong": [
        "15% dari 800.",
        "22,5% dari 800.",
        "Tepat: 30% × 800 = 240.",
        "45% dari 800."
      ],
      "skill": "Membaca persentase dalam data survei"
    },
    {
      "id": "LIP-007",
      "subject": "LIP",
      "level": "HOTS",
      "context": "Sebuah laporan menyebut bahwa wilayah dengan tingkat pendidikan lebih tinggi memiliki rata-rata pendapatan yang lebih besar. Data yang digunakan bersifat observasional dan tidak mengendalikan jenis pekerjaan, pengalaman, atau kondisi ekonomi keluarga.",
      "prompt": "Interpretasi yang paling dapat dipertahankan adalah ...",
      "options": [
        "Lamanya pendidikan pasti menjadi satu-satunya penyebab seseorang memperoleh pendapatan yang lebih tinggi.",
        "Ada hubungan antara dua variabel dalam data, tetapi sebab-akibat belum dapat dipastikan.",
        "Pendidikan tidak memiliki hubungan dengan pendapatan.",
        "Semua orang berpendidikan tinggi memiliki pendapatan tinggi."
      ],
      "answer": 1,
      "explanation": "Data observasional menunjukkan asosiasi, tetapi faktor lain dapat menjelaskan sebagian hubungan. Tanpa pengendalian faktor perancu, kesimpulan kausal terlalu kuat.",
      "whyWrong": [
        "Terlalu mutlak karena faktor lain belum dikendalikan.",
        "Tepat: membedakan asosiasi dan kausalitas.",
        "Data menunjukkan pola hubungan, bukan ketiadaan hubungan.",
        "Kata “semua” tidak didukung rata-rata kelompok."
      ],
      "skill": "Membedakan korelasi dan kausalitas"
    },
    {
      "id": "LIP-008",
      "subject": "LIP",
      "level": "Menengah-Tinggi",
      "context": "Pada sebuah danau, jumlah ikan yang diamati turun dari 1.200 ekor menjadi 900 ekor selama satu tahun. Pada periode yang sama, luas permukaan air danau berkurang akibat musim kering.",
      "prompt": "Penurunan jumlah ikan yang teramati adalah ...",
      "options": [
        "25% dari jumlah awal",
        "30% dari jumlah awal",
        "33,3% dari jumlah awal",
        "75% dari jumlah awal"
      ],
      "answer": 0,
      "explanation": "Penurunan = 1.200 - 900 = 300. Persentase penurunan terhadap nilai awal = 300/1.200 × 100% = 25%.",
      "whyWrong": [
        "Tepat: 300 dibanding 1.200 adalah 25%.",
        "Ini menggunakan 300/1.000.",
        "Ini mendekati rasio terhadap jumlah akhir, bukan jumlah awal.",
        "Ini adalah proporsi jumlah akhir, bukan persentase penurunan."
      ],
      "skill": "Menghitung perubahan relatif"
    },
    {
      "id": "LIP-009",
      "subject": "LIP",
      "level": "HOTS",
      "context": "Dua kelompok mengukur kualitas air. Kelompok pertama mengambil sampel hanya di dekat muara, sedangkan kelompok kedua mengambil sampel di hulu, tengah, dan muara dengan waktu pengambilan yang sama.",
      "prompt": "Mengapa rancangan kelompok kedua cenderung memberi gambaran lebih lengkap?",
      "options": [
        "Karena jumlah titik pengamatan lebih banyak dan mencakup variasi lokasi sepanjang sungai.",
        "Karena hasil pengukuran di muara pasti salah.",
        "Karena pengukuran di bagian hulu selalu menjadi yang paling penting dalam setiap penelitian kualitas air.",
        "Karena waktu pengambilan tidak perlu disamakan."
      ],
      "answer": 0,
      "explanation": "Pengambilan sampel di beberapa titik dapat menangkap variasi spasial. Waktu yang sama membantu mengurangi pengaruh perubahan kondisi dari waktu ke waktu.",
      "whyWrong": [
        "Tepat: cakupan lokasi lebih representatif.",
        "Tidak ada bukti bahwa pengukuran di muara salah.",
        "Semua lokasi dapat memberi informasi penting.",
        "Kesamaan waktu justru membantu perbandingan."
      ],
      "skill": "Evaluasi representativitas sampel"
    },
    {
      "id": "LIP-010",
      "subject": "LIP",
      "level": "Menengah-Tinggi",
      "context": "Sebuah kabupaten mencatat volume sampah harian 120 ton. Setelah program pemilahan, 35 ton diolah menjadi kompos dan 25 ton didaur ulang. Sisanya dibawa ke tempat pemrosesan akhir.",
      "prompt": "Proporsi sampah yang masih dibawa ke tempat pemrosesan akhir adalah ...",
      "options": [
        "40%",
        "45%",
        "50%",
        "60%"
      ],
      "answer": 2,
      "explanation": "Sisa sampah = 120 - 35 - 25 = 60 ton. Proporsinya 60/120 = 50%.",
      "whyWrong": [
        "40% berarti 48 ton.",
        "45% berarti 54 ton.",
        "Tepat: 60 dari 120 ton.",
        "60% berarti 72 ton."
      ],
      "skill": "Neraca sederhana dan proporsi"
    },
    {
      "id": "LBE-001",
      "subject": "LBE",
      "level": "HOTS",
      "context": "Public libraries are changing their role in many communities. Besides lending books, some libraries provide quiet study areas, digital access, and workshops. These services are especially valuable for residents who do not have reliable internet or suitable study spaces at home.",
      "prompt": "What is the main idea of the passage?",
      "options": [
        "Libraries are steadily becoming less useful because most books can now be read online for free.",
        "Libraries are expanding their services to meet different community needs.",
        "Workshops should replace traditional reading rooms.",
        "Only students benefit from public libraries."
      ],
      "answer": 1,
      "explanation": "The passage lists several services beyond book lending and explains why they matter to different residents. The central idea is the broader role of modern libraries.",
      "whyWrong": [
        "The passage describes additional services, not declining usefulness.",
        "Correct: it summarizes the expanded community role.",
        "No claim is made that workshops should replace reading rooms.",
        "The passage refers to residents broadly, not only students."
      ],
      "skill": "Main idea"
    },
    {
      "id": "LBE-002",
      "subject": "LBE",
      "level": "HOTS",
      "context": "A city introduced more trees along several streets. During the following summer, surface temperatures on those streets were lower than on streets with little shade. Researchers warned that building materials, traffic, and street orientation might also affect the measurements.",
      "prompt": "Why do the researchers mention other factors?",
      "options": [
        "To dismiss the temperature measurements completely.",
        "To show that tree cover is the only variable that could possibly affect temperature in any city.",
        "To avoid attributing the entire difference to trees without further analysis.",
        "To argue that street orientation never changes."
      ],
      "answer": 2,
      "explanation": "The researchers acknowledge possible confounding variables. Their caution prevents an overly strong causal conclusion.",
      "whyWrong": [
        "They do not reject the measurements.",
        "They explicitly mention other factors.",
        "Correct: other influences must be considered.",
        "The passage suggests orientation may matter."
      ],
      "skill": "Inference and research caution"
    },
    {
      "id": "LBE-003",
      "subject": "LBE",
      "level": "HOTS",
      "context": "Many students highlight entire paragraphs while reading. Although highlighting can draw attention to key information, excessive highlighting makes it difficult to distinguish central ideas from supporting details. A more selective approach is to mark claims, evidence, and unfamiliar terms separately.",
      "prompt": "According to the passage, what is a disadvantage of excessive highlighting?",
      "options": [
        "It makes the text shorter.",
        "It blurs the difference between main ideas and supporting details.",
        "It prevents students from seeing unfamiliar words.",
        "It guarantees that students remember everything."
      ],
      "answer": 1,
      "explanation": "The passage directly states that excessive highlighting makes central ideas and supporting details difficult to distinguish.",
      "whyWrong": [
        "The text length does not change.",
        "Correct: that is the stated disadvantage.",
        "The passage recommends marking unfamiliar terms separately.",
        "No such guarantee is mentioned."
      ],
      "skill": "Specific detail"
    },
    {
      "id": "LBE-004",
      "subject": "LBE",
      "level": "Menengah-Tinggi",
      "context": "The new recycling facility is expected to reduce the amount of waste sent to landfill. However, its success will depend on whether households separate materials correctly and whether collection services remain consistent.",
      "prompt": "The word “consistent” is closest in meaning to ...",
      "options": [
        "irregular",
        "reliable and steady",
        "expensive",
        "temporary"
      ],
      "answer": 1,
      "explanation": "In this context, collection services need to operate reliably over time. “Reliable and steady” best matches “consistent”.",
      "whyWrong": [
        "Irregular is the opposite.",
        "Correct: consistent means steady or dependable.",
        "Cost is not discussed.",
        "Temporary refers to duration, not reliability."
      ],
      "skill": "Vocabulary in context"
    },
    {
      "id": "LBE-005",
      "subject": "LBE",
      "level": "HOTS",
      "context": "When a school introduced a later starting time, attendance improved slightly. Yet the report did not compare attendance with similar schools or examine changes in transport schedules. The principal therefore described the result as encouraging rather than conclusive.",
      "prompt": "What can be inferred about the principal’s position?",
      "options": [
        "The principal firmly believes the new schedule has already been proven effective for every single student.",
        "The principal is cautiously optimistic but recognizes limitations in the evidence.",
        "The principal wants to cancel the schedule immediately.",
        "The principal thinks attendance is unrelated to school schedules."
      ],
      "answer": 1,
      "explanation": "“Encouraging rather than conclusive” signals a positive but cautious interpretation. The report has not ruled out alternative explanations.",
      "whyWrong": [
        "“Not conclusive” means it has not been proven.",
        "Correct: positive, but cautious.",
        "No intention to cancel is stated.",
        "The result suggests a possible relationship, not no relationship."
      ],
      "skill": "Author attitude and inference"
    },
    {
      "id": "LBE-006",
      "subject": "LBE",
      "level": "HOTS",
      "context": "A good public transport map should do more than show routes. It should make transfers easy to understand, identify accessible stations, and use symbols consistently. Clear design reduces the effort required to plan a journey.",
      "prompt": "Which feature is NOT mentioned as a requirement for a good transport map?",
      "options": [
        "Clear transfer information",
        "Accessible station labels",
        "Consistent symbols",
        "A list of every passenger’s name"
      ],
      "answer": 3,
      "explanation": "The passage mentions transfers, accessibility, and consistent symbols. It does not mention passenger names.",
      "whyWrong": [
        "This feature is explicitly mentioned.",
        "Accessibility is explicitly mentioned.",
        "Consistent symbols are explicitly mentioned.",
        "Correct: passenger names are not mentioned and would not be a useful map feature."
      ],
      "skill": "Identifying unsupported details"
    },
    {
      "id": "LBE-007",
      "subject": "LBE",
      "level": "HOTS",
      "context": "Some researchers argue that urban gardens can improve food access. Others note that small gardens cannot replace large-scale food distribution. These positions are not necessarily contradictory: gardens may supplement existing systems without replacing them.",
      "prompt": "What is the function of the final sentence?",
      "options": [
        "It rejects both positions.",
        "It reconciles the two positions by explaining how both can be true.",
        "It introduces an unrelated topic.",
        "It claims that urban gardens can produce all of the food needed by a large city."
      ],
      "answer": 1,
      "explanation": "The final sentence shows that gardens can improve access while remaining supplementary. It resolves the apparent conflict rather than choosing one side.",
      "whyWrong": [
        "It does not reject the positions.",
        "Correct: it explains their compatibility.",
        "The sentence directly responds to the two views.",
        "It explicitly says gardens do not replace the larger system."
      ],
      "skill": "Text structure and synthesis"
    },
    {
      "id": "LBE-008",
      "subject": "LBE",
      "level": "Menengah-Tinggi",
      "context": "The museum extended its opening hours during the holiday season. As a result, visitors who work during the day had more opportunities to attend evening exhibitions.",
      "prompt": "The phrase “As a result” signals ...",
      "options": [
        "contrast",
        "cause and effect",
        "comparison",
        "condition"
      ],
      "answer": 1,
      "explanation": "The second sentence presents an outcome of the museum extending its hours.",
      "whyWrong": [
        "A contrast would use expressions such as “however”.",
        "Correct: it introduces an effect.",
        "No comparison is made.",
        "No condition is stated."
      ],
      "skill": "Logical connectors"
    },
    {
      "id": "LBE-009",
      "subject": "LBE",
      "level": "HOTS",
      "context": "A study found that students who planned their study sessions tended to complete more tasks. The researchers did not claim that planning alone caused the improvement; students who planned may also have had stronger motivation or fewer competing responsibilities.",
      "prompt": "Which statement best reflects the passage?",
      "options": [
        "Planning a study schedule is useless because only personal motivation really matters for learning.",
        "The association is observed, but other characteristics may partly explain it.",
        "All students who plan will complete every task.",
        "The study proves that motivation has no effect."
      ],
      "answer": 1,
      "explanation": "The passage distinguishes association from causation and identifies possible confounding characteristics.",
      "whyWrong": [
        "The passage does not say planning is useless.",
        "Correct: this captures the methodological caution.",
        "The study reports a tendency, not a guarantee.",
        "Motivation is explicitly identified as a possible factor."
      ],
      "skill": "Distinguishing association and causation"
    },
    {
      "id": "LBE-010",
      "subject": "LBE",
      "level": "Menengah-Tinggi",
      "context": "The report recommends that local governments publish environmental data in formats that residents can easily understand. Raw numbers alone may be difficult to interpret, while clear charts and short explanations can help people identify trends.",
      "prompt": "What does the report recommend?",
      "options": [
        "Keeping environmental data confidential.",
        "Publishing data with clear visual and written explanations.",
        "Replacing all numbers with photographs.",
        "Limiting access to environmental information to specialists."
      ],
      "answer": 1,
      "explanation": "The recommendation is to publish accessible data with charts and brief explanations, not to hide or remove the information.",
      "whyWrong": [
        "The report supports public access.",
        "Correct: this summarizes the recommendation.",
        "Charts support numbers rather than replacing them entirely.",
        "The report aims to help residents understand the data."
      ],
      "skill": "Purpose and recommendation"
    },
    {
      "id": "PM-001",
      "subject": "PM",
      "level": "HOTS",
      "context": "Sebuah tangki mula-mula berisi 120 liter air. Pompa A menambah 8 liter per menit, sedangkan kebocoran mengurangi 2 liter per menit.",
      "prompt": "Berapa menit diperlukan agar volume air mencapai 210 liter?",
      "options": [
        "10 menit",
        "12 menit",
        "15 menit",
        "18 menit"
      ],
      "answer": 2,
      "explanation": "Laju bersih = 8 - 2 = 6 liter per menit. Kenaikan yang dibutuhkan = 210 - 120 = 90 liter. Waktu = 90/6 = 15 menit.",
      "whyWrong": [
        "Kenaikan hanya 60 liter.",
        "Kenaikan 72 liter.",
        "Tepat: 90 ÷ 6 = 15.",
        "Menggunakan laju pompa tanpa mengurangi kebocoran."
      ],
      "skill": "Memodelkan laju bersih"
    },
    {
      "id": "PM-002",
      "subject": "PM",
      "level": "HOTS",
      "context": "Sebuah toko menjual paket alat tulis. Paket A berisi 2 buku dan 3 pensil seharga Rp21.000. Paket B berisi 3 buku dan 2 pensil seharga Rp24.000. Harga setiap buku dan pensil sama untuk semua paket.",
      "prompt": "Harga satu buku adalah ...",
      "options": [
        "Rp3.000",
        "Rp4.000",
        "Rp5.000",
        "Rp6.000"
      ],
      "answer": 3,
      "explanation": "Misalkan b harga buku dan p harga pensil. 2b + 3p = 21 dan 3b + 2p = 24 (dalam ribuan). Kalikan persamaan pertama dengan 3 dan kedua dengan 2: 6b + 9p = 63; 6b + 4p = 48. Selisih memberi 5p = 15, p = 3. Maka 3b + 6 = 24, sehingga b = 6. Jadi harga satu buku adalah Rp6.000.",
      "whyWrong": [
        "Bukan hasil substitusi sistem.",
        "Bukan hasil substitusi sistem.",
        "Harga ini justru harga pensil yang didapat dari eliminasi.",
        "Tepat: harga buku Rp6.000."
      ],
      "skill": "Sistem persamaan dalam konteks"
    },
    {
      "id": "PM-003",
      "subject": "PM",
      "level": "HOTS",
      "context": "Pada peta berskala 1 : 50.000, jarak dua titik adalah 7,2 cm.",
      "prompt": "Jarak sebenarnya antara kedua titik adalah ...",
      "options": [
        "0,36 km",
        "1,8 km",
        "3,6 km",
        "36 km"
      ],
      "answer": 2,
      "explanation": "Jarak sebenarnya = 7,2 × 50.000 = 360.000 cm. Karena 100.000 cm = 1 km, jaraknya 3,6 km.",
      "whyWrong": [
        "Hasil konversi terlalu kecil.",
        "Mengalikan dengan 25.000, bukan 50.000.",
        "Tepat: 360.000 cm = 3,6 km.",
        "Faktor konversi kilometer salah sepuluh kali."
      ],
      "skill": "Skala dan konversi satuan"
    },
    {
      "id": "PM-004",
      "subject": "PM",
      "level": "HOTS",
      "context": "Sebuah taman berbentuk persegi panjang memiliki keliling 80 m. Panjangnya 8 m lebih besar daripada lebarnya. Di sepanjang bagian dalam taman akan dipasang jalur selebar 1 m pada keempat sisi, sehingga bagian tengah menjadi area rumput.",
      "prompt": "Luas area rumput di bagian tengah adalah ...",
      "options": [
        "280 m²",
        "300 m²",
        "308 m²",
        "320 m²"
      ],
      "answer": 2,
      "explanation": "Dari 2(p + l) = 80, diperoleh p + l = 40. Dengan p = l + 8, maka l = 16 dan p = 24. Jalur selebar 1 m di semua sisi mengurangi masing-masing dimensi tengah sebesar 2 m: (24 - 2) × (16 - 2) = 22 × 14 = 308 m².",
      "whyWrong": [
        "Ukuran bagian tengah lebih besar daripada opsi ini.",
        "Belum menghitung kedua sisi jalur.",
        "Tepat: 22 × 14 = 308 m².",
        "Mengabaikan jalur selebar satu meter pada setiap sisi."
      ],
      "skill": "Geometri kontekstual dan jalur tepi"
    },
    {
      "id": "PM-005",
      "subject": "PM",
      "level": "Menengah-Tinggi",
      "context": "Sebuah kelas terdiri atas 18 siswa perempuan dan 12 siswa laki-laki. Guru akan memilih satu siswa secara acak untuk menjadi ketua kelompok.",
      "prompt": "Peluang siswa yang terpilih adalah laki-laki adalah ...",
      "options": [
        "2/5",
        "3/5",
        "1/2",
        "2/3"
      ],
      "answer": 0,
      "explanation": "Jumlah siswa = 30. Siswa laki-laki = 12. Peluang = 12/30 = 2/5.",
      "whyWrong": [
        "Tepat: 12/30 disederhanakan menjadi 2/5.",
        "Ini peluang siswa perempuan.",
        "15/30 bukan jumlah laki-laki.",
        "20/30 tidak sesuai jumlah laki-laki."
      ],
      "skill": "Peluang sederhana"
    },
    {
      "id": "PM-006",
      "subject": "PM",
      "level": "HOTS",
      "context": "Sebuah kendaraan menempuh 60 km pertama dengan kecepatan rata-rata 40 km/jam dan 60 km berikutnya dengan kecepatan rata-rata 60 km/jam.",
      "prompt": "Kecepatan rata-rata seluruh perjalanan adalah ...",
      "options": [
        "45 km/jam",
        "48 km/jam",
        "50 km/jam",
        "52 km/jam"
      ],
      "answer": 1,
      "explanation": "Waktu bagian pertama = 60/40 = 1,5 jam. Waktu bagian kedua = 60/60 = 1 jam. Total jarak 120 km dan total waktu 2,5 jam. Kecepatan rata-rata = 120/2,5 = 48 km/jam.",
      "whyWrong": [
        "Rata-rata aritmetika dua kecepatan tidak tepat karena waktunya berbeda.",
        "Tepat: total jarak dibagi total waktu.",
        "Menggunakan rata-rata sederhana dari 40 dan 60.",
        "Tidak sesuai hasil total jarak/waktu."
      ],
      "skill": "Kecepatan rata-rata dan waktu tempuh"
    },
    {
      "id": "PM-007",
      "subject": "PM",
      "level": "Menengah-Tinggi",
      "context": "Sebuah usaha membuat 3 jenis paket. Paket dasar memerlukan 2 jam kerja, paket standar 3 jam, dan paket lengkap 5 jam. Dalam satu hari tersedia 26 jam kerja. Usaha itu telah membuat 2 paket dasar dan 2 paket standar.",
      "prompt": "Berapa jam kerja yang masih tersedia untuk paket berikutnya?",
      "options": [
        "10 jam",
        "12 jam",
        "14 jam",
        "16 jam"
      ],
      "answer": 3,
      "explanation": "Jam yang telah digunakan = 2(2) + 2(3) = 10 jam. Sisa = 26 - 10 = 16 jam.",
      "whyWrong": [
        "Mengurangi kapasitas dengan jumlah paket, bukan jam kerja.",
        "Menghitung sebagian jam kerja yang telah dipakai.",
        "Salah menghitung penggunaan total.",
        "Tepat: 26 - 10 = 16 jam."
      ],
      "skill": "Menghitung kapasitas tersisa"
    },
    {
      "id": "PM-008",
      "subject": "PM",
      "level": "HOTS",
      "context": "Sebuah toko memberikan dua pilihan promosi untuk produk yang sama: diskon 20% dari harga awal, atau potongan Rp45.000. Harga awal produk Rp250.000.",
      "prompt": "Pilihan yang memberikan harga akhir lebih rendah adalah ...",
      "options": [
        "Diskon 20%, harga akhir Rp200.000.",
        "Potongan Rp45.000, harga akhir Rp205.000.",
        "Keduanya menghasilkan harga akhir sama.",
        "Tidak dapat dibandingkan tanpa mengetahui pajak."
      ],
      "answer": 0,
      "explanation": "Diskon persentase = 20% × Rp250.000 = Rp50.000, sehingga harga akhir Rp200.000. Potongan tetap menghasilkan Rp205.000. Jadi diskon 20% lebih murah Rp5.000.",
      "whyWrong": [
        "Tepat: 250.000 - 50.000 = 200.000.",
        "Perhitungan harga akhir tepat, tetapi bukan yang paling rendah.",
        "Harga akhir berbeda Rp5.000.",
        "Tanpa pajak tambahan yang disebut, promosi dapat dibandingkan."
      ],
      "skill": "Membandingkan dua skema diskon"
    },
    {
      "id": "PM-009",
      "subject": "PM",
      "level": "HOTS",
      "context": "Jumlah pengguna sebuah aplikasi meningkat dari 2.000 menjadi 2.400 pada bulan pertama, lalu menjadi 2.760 pada bulan kedua.",
      "prompt": "Persentase kenaikan dari bulan pertama ke bulan kedua adalah ...",
      "options": [
        "10%",
        "12,5%",
        "15%",
        "18%"
      ],
      "answer": 2,
      "explanation": "Kenaikan = 2.760 - 2.400 = 360. Persentase terhadap bulan pertama = 360/2.400 × 100% = 15%. Jadi kenaikannya adalah 15%.",
      "whyWrong": [
        "Kenaikan 240 dari basis 2.400.",
        "Kenaikan 300 dari basis 2.400.",
        "Tepat: 360/2.400 = 15%.",
        "Menggunakan basis yang tidak tepat."
      ],
      "skill": "Persentase pertumbuhan berurutan"
    },
    {
      "id": "PM-010",
      "subject": "PM",
      "level": "HOTS",
      "context": "Sebuah panitia menyusun paket konsumsi. Setiap paket terdiri atas satu makanan dan satu minuman. Ada 4 pilihan makanan dan 3 pilihan minuman. Panitia ingin membuat satu paket berbeda untuk setiap peserta tanpa mengulang kombinasi.",
      "prompt": "Berapa banyak kombinasi paket berbeda yang dapat dibuat?",
      "options": [
        "7",
        "9",
        "12",
        "16"
      ],
      "answer": 2,
      "explanation": "Setiap pilihan makanan dapat dipasangkan dengan salah satu dari 3 minuman. Dengan aturan perkalian, jumlah kombinasi = 4 × 3 = 12.",
      "whyWrong": [
        "Menjumlahkan pilihan, bukan memasangkan.",
        "Tidak mencakup semua pasangan yang mungkin.",
        "Tepat: 4 pilihan makanan × 3 minuman.",
        "Menggunakan kuadrat jumlah jenis pilihan."
      ],
      "skill": "Aturan perkalian dalam pencacahan"
    }
  ],
  "difficultyStandard": {
    "perSubject": {
      "PU": {
        "HOTS": 8,
        "Menengah-Tinggi": 2
      },
      "PPU": {
        "HOTS": 4,
        "Menengah-Tinggi": 6
      },
      "PBM": {
        "HOTS": 3,
        "Menengah-Tinggi": 7
      },
      "PK": {
        "HOTS": 4,
        "Menengah-Tinggi": 6
      },
      "LIP": {
        "HOTS": 7,
        "Menengah-Tinggi": 3
      },
      "LBE": {
        "HOTS": 7,
        "Menengah-Tinggi": 3
      },
      "PM": {
        "HOTS": 8,
        "Menengah-Tinggi": 2
      }
    },
    "total": {
      "HOTS": 41,
      "Menengah-Tinggi": 29
    },
    "note": "Komposisi ini merupakan hasil audit kualitas paket awal. Subtes yang belum mencapai target 8 soal HOTS per paket perlu mendapat pengembangan soal lanjutan; label tidak dinaikkan hanya demi memenuhi kuota."
  }
};

  window.PiraQuestionBank = { starterPack: STARTER_PACK };
})();
