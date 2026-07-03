"""Web/PWA icons: full-bleed paper square with the momentum curve (iOS rounds
corners itself; the ~18% padding keeps the curve inside Android's maskable
safe zone). Writes public/apple-touch-icon.png, icon-192.png, icon-512.png."""
from PIL import Image, ImageDraw

S = 1024
PAPER = (247, 244, 238, 255)
SAGE = (86, 121, 95, 255)


def bezier(p0, p1, p2, p3, steps=300):
    pts = []
    for i in range(steps + 1):
        t = i / steps
        u = 1 - t
        x = u**3 * p0[0] + 3 * u**2 * t * p1[0] + 3 * u * t**2 * p2[0] + t**3 * p3[0]
        y = u**3 * p0[1] + 3 * u**2 * t * p1[1] + 3 * u * t**2 * p2[1] + t**3 * p3[1]
        pts.append((x, y))
    return pts


img = Image.new("RGBA", (S, S), PAPER)
d = ImageDraw.Draw(img)

for gy in (400, 512, 624):
    d.rounded_rectangle([210, gy - 3, 814, gy + 3], radius=3, fill=(216, 210, 196, 110))

a = bezier((210, 690), (330, 620), (360, 500), (460, 525))
b = bezier((460, 525), (550, 550), (590, 410), (700, 350))
c = bezier((700, 350), (750, 322), (780, 305), (814, 288))
curve = a + b[1:] + c[1:]

W = 36
for x, y in curve:
    d.ellipse([x - W / 2, y - W / 2, x + W / 2, y + W / 2], fill=SAGE)

ex, ey = curve[-1]
d.ellipse([ex - 42, ey - 42, ex + 42, ey + 42], fill=PAPER)
d.ellipse([ex - 32, ey - 32, ex + 32, ey + 32], fill=SAGE)

out = "/Users/rajpatel/fable_tracker/public"
img.convert("RGB").resize((180, 180), Image.LANCZOS).save(f"{out}/apple-touch-icon.png")
img.convert("RGB").resize((192, 192), Image.LANCZOS).save(f"{out}/icon-192.png")
img.convert("RGB").resize((512, 512), Image.LANCZOS).save(f"{out}/icon-512.png")
print("web icons written")
