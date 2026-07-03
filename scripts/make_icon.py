"""Generate Fable's macOS app icon: a rising momentum curve on warm paper,
inside the Big Sur rounded-square mask. Outputs build/icon.icns."""
import math
import os
import subprocess

from PIL import Image, ImageDraw

S = 1024
# macOS icons float inside a ~100px transparent margin
M = 100
R = int((S - 2 * M) * 0.225)  # Big Sur corner radius

PAPER = (247, 244, 238, 255)
PAPER_EDGE = (232, 227, 216, 255)
SAGE = (86, 121, 95, 255)
SAGE_SOFT = (86, 121, 95, 60)

img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

# Card
d.rounded_rectangle([M, M, S - M, S - M], radius=R, fill=PAPER, outline=PAPER_EDGE, width=6)

def bezier(p0, p1, p2, p3, steps=200):
    pts = []
    for i in range(steps + 1):
        t = i / steps
        u = 1 - t
        x = u**3 * p0[0] + 3 * u**2 * t * p1[0] + 3 * u * t**2 * p2[0] + t**3 * p3[0]
        y = u**3 * p0[1] + 3 * u**2 * t * p1[1] + 3 * u * t**2 * p2[1] + t**3 * p3[1]
        pts.append((x, y))
    return pts

# The momentum curve: builds, dips slightly (a forgiven miss), climbs on.
a = bezier((235, 700), (350, 640), (380, 520), (470, 545))
b = bezier((470, 545), (560, 570), (600, 430), (700, 370))
c = bezier((700, 370), (740, 345), (760, 330), (790, 315))
curve = a + b[1:] + c[1:]

# Faint baseline gridlines, like the chart
for gy in (430, 545, 660):
    d.rounded_rectangle([235, gy - 3, 790, gy + 3], radius=3, fill=(216, 210, 196, 110))

# Stroke, drawn as overlapping discs for smooth round caps at this scale
W = 34
for x, y in curve:
    d.ellipse([x - W / 2, y - W / 2, x + W / 2, y + W / 2], fill=SAGE)

# Endpoint dot
ex, ey = curve[-1]
d.ellipse([ex - 40, ey - 40, ex + 40, ey + 40], fill=PAPER)
d.ellipse([ex - 30, ey - 30, ex + 30, ey + 30], fill=SAGE)

out = "/Users/rajpatel/fable_tracker/build"
os.makedirs(out, exist_ok=True)
iconset = os.path.join(out, "icon.iconset")
os.makedirs(iconset, exist_ok=True)

img.save(os.path.join(out, "icon-1024.png"))
for size in (16, 32, 64, 128, 256, 512, 1024):
    im = img.resize((size, size), Image.LANCZOS)
    im.save(os.path.join(iconset, f"icon_{size}x{size}.png"))
    if size <= 512:
        img.resize((size * 2, size * 2), Image.LANCZOS).save(
            os.path.join(iconset, f"icon_{size}x{size}@2x.png")
        )

subprocess.run(["iconutil", "-c", "icns", iconset, "-o", os.path.join(out, "icon.icns")], check=True)
print("icon.icns written")
