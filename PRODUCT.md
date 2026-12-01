# Jadwal Ikhtibar Syariah 1448H

## What
Galeri poster jadwal ujian akhir (الاختباربارات النهائية) untuk قسم الشريعة, semester pertama tahun akademik 1448H — dapat ditelusuri, dilihat besar, dan diunduh.

## Who
Mahasiswa/i jurusan الشريعة yang mencari jadwal ujian level mereka sendiri menjelang masa ujian. Mayoritas mengakses lewat HP; bahasa antarmuka Arab (RTL).

## Jobs to be done
1. Pilih varian tulisan: بالكوفي / بدون الكوفي (dua gaya huruf poster yang sama isinya).
2. Saring per level: المستوى الأول … الثامن (chip filter) atau cari nomor (#01–#10).
3. Lihat poster besar (lightbox, navigasi ← →, Escape) lalu unduh JPG asli 4500×9742.

## Structure
- 160 poster = 2 varian × 8 level × 10 nomor.
- Tiap nomor 01–10 punya warna kain berbeda (dulu ditampilkan sebagai label + swatch; dihapus atas permintaan pemilik brand — warna kini hanya muncul di alt text gambar).
- Folder konten memakai nama Arab asli (di-rekam apa adanya ke dalam situs).
- `thumbs/` berisi 160 JPG 700px (21MB, avg 134KB) untuk galeri — dibuat `compress-images.py`. Original dikompres q76 (424MB → 251MB, avg 1607KB). Jalankan lagi setelah konten diganti: rsync konten → `./compress-images.py` (idempoten — file yang sudah ≤q78 dilewati). Lightbox & unduh selalu memakai original 4500×9742.
- Jika gambar gagal dimuat, kartu menampilkan overlay "تعذّر تحميل الصورة" + tombol retry (tidak pernah hilang diam-diam); lightbox punya error state sendiri.
- Hitungan hasil "المعروضة n / m" terlihat di atas galeri; pencarian hanya menerima angka — input huruf memunculkan badge "أرقام فقط".

## Stack
Statis: index.html + style.css + script.js, font Zanjabeel lokal + Geist/Geist Mono (Google Fonts). Tanpa build step; data manifest hardcoded (tanpa probing gambar).
