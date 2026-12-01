#!/usr/bin/env python3
"""Kompres JPG poster agar ringan, kualitas tetap tinggi.

    ./compress-images.py             # kompres salinan situs + regenerasi thumbnail
    ./compress-images.py --check     # lapor saja, tidak menulis apa pun
    ./compress-images.py --source    # ikut kompres arsip di ~/Documents

Setting (hasil benchmark, lihat DESIGN.md):
    original 4500x9742 : JPEG q76 4:2:0 progressive  ->  ~2.7MB jadi ~1.6MB (-40%)
    thumbnail 700px    : JPEG q82 4:2:0 progressive  ->  ~190KB jadi ~133KB

Kualitas tiap file dinilai dari tabel kuantisasi luma; file yang sudah
<= q78 dilewati, sehingga aman dijalankan ulang (mis. setelah rsync).
Thumbnail selalu dibuat dari ARSIP (~/Documents), bukan dari original
yang sudah dikompres, agar tidak double-compression. Arsip hanya dibaca.
"""
import sys
import time
from pathlib import Path

from PIL import Image

SITE = Path(__file__).resolve().parent
ARGS = set(sys.argv[1:])
CHECK_ONLY = "--check" in ARGS
WITH_SOURCE = "--source" in ARGS

ORIG_Q, ORIG_SS = 76, 2
THUMB_W, THUMB_Q, THUMB_SS = 700, 82, 2
SKIP_AT_OR_BELOW = 78  # jangan re-encode file yang sudah <= kualitas ini

# total tabel kuantisasi luma standar JPEG (kualitas 50)
BASE_LUMA_SUM = 3688
ARCHIVE = Path.home() / "Documents"


def content_dirs() -> list[Path]:
    dirs = [p for p in SITE.glob("جدول*") if p.is_dir()]
    if WITH_SOURCE:
        dirs += [p for p in (Path.home() / "Documents").glob("جدول*") if p.is_dir()]
    return dirs


def estimate_quality(im: Image.Image) -> float:
    """Nilai kualitas JPEG dari total tabel kuantisasi luma (tahan urutan)."""
    table = im.quantization.get(0)
    if not table:
        return 0.0
    scale = 100.0 * sum(table) / BASE_LUMA_SUM  # scale = 200 - 2*q  (q >= 50)
    return max(0.0, 100.0 - scale / 2.0)


def compress_original(path: Path) -> tuple[str, int, int]:
    """Return (status: 'written'|'pending'|'skipped', sebelum, sesudah)."""
    before = path.stat().st_size
    with Image.open(path) as im:
        if estimate_quality(im) <= SKIP_AT_OR_BELOW:
            return "skipped", before, before
        if CHECK_ONLY:
            return "pending", before, before
        tmp = path.with_name(path.name + ".tmp")
        im.convert("RGB").save(
            tmp, "JPEG", quality=ORIG_Q, subsampling=ORIG_SS,
            optimize=True, progressive=True,
        )
    tmp.replace(path)
    return "written", before, path.stat().st_size


def rebuild_thumb(src: Path, thumb: Path) -> bool:
    """Thumbnail dibuat dari arsip asli (bukan salinan situs yang sudah dikompres)."""
    if thumb.exists() and thumb.stat().st_mtime >= src.stat().st_mtime:
        return False
    if CHECK_ONLY:
        return True  # basi — dilaporkan sebagai "perlu dibuat ulang"
    # sumber prioritas: arsip ~/Documents (kualitas penuh), fallback salinan situs
    rel = src.relative_to(SITE)
    archive = ARCHIVE / rel
    source = archive if archive.exists() else src
    thumb.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as im:
        im = im.convert("RGB")
        height = round(im.height * THUMB_W / im.width)
        im.resize((THUMB_W, height), Image.LANCZOS).save(
            thumb, "JPEG", quality=THUMB_Q, subsampling=THUMB_SS,
            optimize=True, progressive=True,
        )
    return True


def main() -> None:
    t0 = time.time()
    written = pending = skipped = thumbs = 0
    size_before = size_after = 0

    for content in content_dirs():
        # thumbnail hanya untuk salinan situs
        is_site = content.parent == SITE
        for src in sorted(content.glob("*/*/*.jpg")):
            rel = src.relative_to(content)
            status, before, after = compress_original(src)
            written += status == "written"
            pending += status == "pending"
            skipped += status == "skipped"
            size_before += before
            size_after += after
            if is_site and rebuild_thumb(src, SITE / "thumbs" / rel):
                thumbs += 1

    if CHECK_ONLY:
        print(f"[CHECK] {pending} file akan dikompres, {skipped} sudah ringan | "
              f"total {size_before / 1_048_576:.0f}MB | thumb perlu dibuat ulang: {thumbs}")
    else:
        saved = (size_before - size_after) / 1_048_576
        print(f"[WRITE] {written} dikompres, {skipped} dilewati | "
              f"{size_before / 1_048_576:.0f}MB -> {size_after / 1_048_576:.0f}MB "
              f"(hemat {saved:.0f}MB) | thumb baru: {thumbs} | {time.time() - t0:.0f}s")


if __name__ == "__main__":
    main()
