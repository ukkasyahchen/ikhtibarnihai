# Design System — Jadwal Ikhtibar Syariah

Brand reference: `/Users/ukkasyahchen/Documents/dua/jadwal-qismsharia` (situs jadwal kelas). Identitas visual diambil dari sana dan dipertahankan.

## Principles
1. **Ikuti brand reference** — token warna, pola komponen (masthead, toolbar, chip, gallery, lightbox), dan ritme spacing mengikuti referensi.
2. **Info esensial selalu terlihat** — nomor, level, dan tombol unduh tampil persisten (bukan hover-only); mayoritas pengguna di HP.
3. **Aksesibilitas WCAG AA** — kontras teks ≥4.5:1, target sentuh ≥44px, focus ring terlihat, dukungan penuh `prefers-reduced-motion`.
4. **Motion ber-orkestrasi** — satu koreografi masuk halthena (reveal bertahap + stagger kartu via Web Animations API), lalu hanya feedback aksi diskrit; ketikan search tanpa animasi. Tanpa bounce/elastic easing.
5. **Copy spesifik** — placeholder memberi contoh angka, empty state menyebut nomor yang dicari dan rentang 01–10. Bahasa Arab untuk seluruh label; angka Latin mono.

## Tokens
```
--bg:#ffffff  --surface:#f2f2f0  --surface-2:#e8e8e6
--border:#e2e2df  --border-strong:#d4d4cf
--ink:#0f0f0e  --muted:#6b6b68
--r:14px --r-sm:10px --r-xs:8px
--font: Geist (UI Latin) · --font-mono: Geist Mono (angka tabular) · --font-ar: Zanjabeel (Arab, lokal)
--ease-out-quint:cubic-bezier(.22,1,.36,1) · --ease-out-quart:cubic-bezier(.25,1,.5,1)
```
Signature: dot-grid halus di `body::before` (radial-gradient 22px), masthead sticky blur.

## Anti-patterns (dilarang)
Gradient text · border-left/right >1px sebagai accent stripe · bounce/elastic easing · glassmorphism dekoratif · info esensial hanya muncul di hover · card-grid ikon+heading monoton · pure black/white.

## Catatan keputusan
- Fraunces TIDAK dimuat: halaman Arab-First, Fraunces tak punya glif Arab dan tak punya peran (referensi memakainya hanya untuk satu kartu CTA yang tidak ada di sini).
- Provenance bar & label warna kartu dihapus atas permintaan pemilik brand (Des 2026).
- **Grid galeri `direction:ltr`** (dengan `.card{direction:rtl}` untuk menjaga peletakan chip Arab): urutan poster 01–10 dibaca dari kiri-atas ke kanan, sesuai permintaan pemilik (Des 2026). Lightbox mengikuti: tombol berikutnya di kanan (›), panah → = berikutnya.
- Filter level di HP (≤640px): grid 3×3 equal-width, chip 44px, font .72rem — menggantikan wrap centered yang jagged (kritik Des 2026). `.filters--center` (class mati) dihapus.
- Chip label Android: `white-space:normal` + `overflow-wrap:break-word` + `line-height:1.35` + padding 8px, `grid-auto-rows:1fr` + `align-items:stretch` agar tinggi seragam (49px), `html{-webkit-text-size-adjust:100%}` mencegah font-boost Android. Sebelumnya teks terpanjang menabrak tepi kotak di 360–396px (zero-slack cell + nowrap).
- **Perbaikan 4 temuan kritik (Des 2026):**
  - **P0 H1 terlalu kecil** — `clamp(.72rem,1vw,.9rem)` (maks 14.4px) → `clamp(1rem,3.8vw,1.55rem)` + weight 600 + line-height 1.6 (override ≤900px disamakan dari 1.85). hasil: 16px di 360/444px, 24.8px di 1280px; header sticky 106–110px mobile / 69px desktop.
  - **P1 tak ada thumbnail** — 160 JPG 4500×9742 (425MB) dimuat langsung per kartu → `thumbs/` 700px-kelas; kartu memakai thumb, lightbox + tombol unduh tetap original. Fallback thumb→original saat thumb hilang. Kini dibuat `compress-images.py` (lihat "Kompresi gambar" di bawah).
  - **P1 hitungan tak terlihat** — `.gallery-meta` + `#gallery-count-num` mono tabular "المعروضة 80 / 80" (pembilang = tampil, penyebut = cakupan varian+level), diupdate di `applyFilters`; `#gallery-status` sr-only tetap untuk screen reader.
  - **P2 search diam** — input huruf dinormalkan jadi `''` (tak ada digit) → semua kartu tampil tanpa feedback. Kini badge `#` berubah jadi "أرقام فقط" (`.search__hint--warn`, ink-on-bg) + live region `#search-live` mengumumkan. Empty state (nomor 99) sudah ada & diverifikasi bekerja.
  - **P3 gambar mati diam** — `error → card.remove()` diganti: overlay in-frame "تعذّر تحميل الصورة" + tombol retry (44px), kartu tidak pernah dihapus; lightbox punya error state sendiri (`#lightbox-error` + retry, cache-bust saat URL yang sama gagal). Console tetap bersih (hanya 404 yang disengaja saat test).

## Kompresi gambar (Des 2026)

Permintaan pemilik: file lebih ringan, kualitas tetap bagus. Pipeline satu script: `compress-images.py`.

| Tier | Sebelum | Sesudah | Setting |
|---|---|---|---|
| Original 4500×9742 (lightbox + unduh) | 424MB, avg 2716KB | 251MB, avg 1607KB (−40%) | JPEG **q76 4:2:0** progressive, optimize |
| Thumbnail 700px (kartu galeri) | 30MB, avg 190KB | 21MB, avg 134KB | JPEG **q82 4:2:0** progressive dari arsip |

- **Bukti kualitas** (bandingkan vs arsip asli `~/Documents`): original PSNR 45–48dB, SSIM area teks 0.98–0.99; thumb PSNR 36–41dB, SSIM 0.95–0.97. Crop visual 2× teks hitam/putih + kain merah/kuning/hijau identik dengan original.
- **Kenapa 4:2:0 aman**: teks poster monokrom (hanya 647 piksel berwarna di seluruh poster) — chroma subsampling hanya berisiko di tepi teks berwarna, yang tidak ada. Hemat tambahan ~15% vs 4:4:4.
- **Idempoten**: kualitas tiap file dinilai dari tabel kuantisasi luma (bukan mtime/ukuran); file ≤ q78 dilewati → aman dijalankan ulang setelah rsync.
- **Thumb dibuat dari arsip** (`~/Documents/...`), bukan dari salinan situs yang sudah dikompres → hindari double-compression. Arsip hanya dibaca, tidak pernah ditulis (kecuali `--source`).
- Perintah: `./compress-images.py` (tulis), `--check` (lapor saja), `--source` (ikut kompres arsip).
- Setelah rsync konten baru: `rsync … && ./compress-images.py`.
