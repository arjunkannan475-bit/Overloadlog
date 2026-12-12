#!/usr/bin/env python3
"""Generate OverloadLog's PWA icons with the Python standard library."""

from __future__ import annotations

import math
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "icons"
OUT.mkdir(exist_ok=True)

CORAL = (255, 90, 54)
PINK = (236, 47, 122)
AMBER = (255, 176, 32)


def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient(t):
    t = max(0.0, min(1.0, t))
    if t < 0.55:
        return mix(CORAL, PINK, t / 0.55)
    return mix(PINK, AMBER, (t - 0.55) / 0.45)


def inside_rounded(x, y, x0, y0, x1, y1, radius):
    if x < x0 or x > x1 or y < y0 or y > y1:
        return False
    cx = max(x0 + radius, min(x1 - radius, x))
    cy = max(y0 + radius, min(y1 - radius, y))
    return (x - cx) ** 2 + (y - cy) ** 2 <= radius * radius


def inside_capsule(x, y, x0, x1, cy, half):
    return x0 <= x <= x1 and abs(y - cy) <= half


def render(size: int, maskable: bool) -> bytes:
    scale = 3
    bg_radius = 0.0 if maskable else 0.225
    out = bytearray(size * size * 4)

    for py in range(size):
        for px in range(size):
            rr = gg = bb = aa = 0.0
            for sy in range(scale):
                for sx in range(scale):
                    x = (px + (sx + 0.5) / scale) / size
                    y = (py + (sy + 0.5) / scale) / size
                    if not (maskable or inside_rounded(x, y, 0, 0, 1, 1, bg_radius)):
                        continue

                    t = max(0.0, min(1.0, x * 0.7 + y * 0.3))
                    cr, cg, cb = gradient(t)
                    glow = max(0.0, 1.0 - math.hypot(x - 0.18, y - 0.12) / 0.62)
                    cr, cg, cb = mix((cr, cg, cb), (255, 255, 255), glow * 0.16)

                    barbell = (
                        inside_capsule(x, y, 0.235, 0.765, 0.5, 0.021)
                        or inside_rounded(x, y, 0.330, 0.325, 0.392, 0.675, 0.016)
                        or inside_rounded(x, y, 0.608, 0.325, 0.670, 0.675, 0.016)
                        or inside_rounded(x, y, 0.252, 0.375, 0.300, 0.625, 0.013)
                        or inside_rounded(x, y, 0.700, 0.375, 0.748, 0.625, 0.013)
                    )
                    if barbell:
                        cr, cg, cb = 255, 255, 255

                    rr += cr
                    gg += cg
                    bb += cb
                    aa += 255

            n = scale * scale
            idx = (py * size + px) * 4
            out[idx] = round(rr / n) if aa else 0
            out[idx + 1] = round(gg / n) if aa else 0
            out[idx + 2] = round(bb / n) if aa else 0
            out[idx + 3] = round(aa / n)
    return bytes(out)


def chunk(kind: bytes, data: bytes) -> bytes:
    return (
        struct.pack(">I", len(data))
        + kind
        + data
        + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)
    )


def encode_png(width: int, height: int, rgba: bytes) -> bytes:
    stride = width * 4
    raw = bytearray()
    for y in range(height):
        raw.append(0)
        raw.extend(rgba[y * stride : (y + 1) * stride])
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(bytes(raw), 9))
        + chunk(b"IEND", b"")
    )


def write(name: str, size: int, maskable: bool = False) -> None:
    data = encode_png(size, size, render(size, maskable))
    (OUT / name).write_bytes(data)
    print(f"wrote icons/{name} ({size}x{size}, {len(data)} bytes)")


def main() -> None:
    write("icon-512.png", 512)
    write("icon-192.png", 192)
    write("apple-touch-icon.png", 180)
    write("icon-maskable-512.png", 512, True)
    (OUT / "favicon.svg").write_text(
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#ff9a3d"/><stop offset=".55" stop-color="#ff4f78"/><stop offset="1" stop-color="#ffb020"/>
  </linearGradient></defs>
  <rect width="64" height="64" rx="15" fill="url(#g)"/>
  <g fill="#fff">
    <rect x="15" y="29" width="34" height="6" rx="3"/>
    <rect x="21" y="20.5" width="6" height="23" rx="2.5"/>
    <rect x="37" y="20.5" width="6" height="23" rx="2.5"/>
    <rect x="16" y="24" width="3" height="16" rx="1.5"/>
    <rect x="45" y="24" width="3" height="16" rx="1.5"/>
  </g>
</svg>
""",
        encoding="utf-8",
    )
    print("wrote icons/favicon.svg")


if __name__ == "__main__":
    main()
