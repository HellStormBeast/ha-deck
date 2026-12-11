"""Places rendered key images into an official Stream Deck template image.

The templates come from Elgato's "Stream Deck Templates" on Figma (top view, empty black keys)
and are not part of this repository – put them into mockup-templates/ (see README).

Usage: python3 scripts/compose_device.py <template.png> <keys-dir> <out.png> [scale]
Output: PNG with transparent background (only the device), upscaled by `scale` (default 2).
Needs: pip install opencv-python numpy
"""
import sys, glob, cv2, numpy as np

tpl_path, keys_dir, out_path = sys.argv[1:4]
scale = float(sys.argv[4]) if len(sys.argv) > 4 else 2.0

tpl = cv2.imread(tpl_path, cv2.IMREAD_COLOR)
tpl = cv2.resize(tpl, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
H, W = tpl.shape[:2]
gray = cv2.cvtColor(tpl, cv2.COLOR_BGR2GRAY)

# --- device mask: everything that is not the flat canvas colour around it ---------------
canvas = int(np.median(np.concatenate([gray[:4].ravel(), gray[-4:].ravel(), gray[:, :4].ravel(), gray[:, -4:].ravel()])))
ff = np.zeros((H + 2, W + 2), np.uint8)
bgmask = np.zeros((H, W), np.uint8)
for seed in [(0, 0), (W - 1, 0), (0, H - 1), (W - 1, H - 1)]:
    tmp = ff.copy()
    cv2.floodFill(gray.copy(), tmp, seed, 255, loDiff=3, upDiff=3, flags=4 | (255 << 8) | cv2.FLOODFILL_MASK_ONLY | cv2.FLOODFILL_FIXED_RANGE)
    bgmask |= tmp[1:-1, 1:-1]
device = cv2.bitwise_not(bgmask)
# keep the largest blob and soften its edge (anti-aliasing)
n, lab, stats, _ = cv2.connectedComponentsWithStats(device)
biggest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
device = np.where(lab == biggest, 255, 0).astype(np.uint8)
device = cv2.GaussianBlur(device, (0, 0), 0.8 * scale)

# --- key slots: the black glass areas ---------------------------------------------------
dark = (gray < 14).astype(np.uint8) * 255
n, lab, stats, _ = cv2.connectedComponentsWithStats(dark)
slots = [(int(x), int(y), int(w), int(h), i) for i, (x, y, w, h, a) in enumerate(stats) if i and a > 2000 * scale * scale]
# sort into rows (by y), then columns (by x)
slots.sort(key=lambda s: s[1])
rows, cur = [], [slots[0]]
for s in slots[1:]:
    if abs(s[1] - cur[0][1]) < cur[0][3] / 2:
        cur.append(s)
    else:
        rows.append(sorted(cur, key=lambda s: s[0]))
        cur = [s]
rows.append(sorted(cur, key=lambda s: s[0]))
ordered = [s for r in rows for s in r]

keys = sorted(glob.glob(f"{keys_dir}/*.png"))
if len(keys) < len(ordered):
    sys.exit(f"{len(ordered)} keys in the template, but only {len(keys)} images in {keys_dir}")

out = tpl.astype(np.float32)
for (x, y, w, h, i), kp in zip(ordered, keys):
    # slot mask = the dark component with its holes filled (e.g. reflections in the template)
    m = np.where(lab[y:y + h, x:x + w] == i, 255, 0).astype(np.uint8)
    cnts, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    m = np.zeros_like(m)
    cv2.drawContours(m, cnts, -1, 255, -1)
    m = cv2.erode(m, np.ones((3, 3), np.uint8), iterations=max(1, int(scale)))  # keep the bezel highlight
    m = cv2.GaussianBlur(m, (0, 0), 0.7 * scale).astype(np.float32)[..., None] / 255

    key = cv2.imread(kp, cv2.IMREAD_COLOR)
    # the LCD sits slightly inside the glass: scale the key down a little on a black surround
    ins = max(2, int(round(min(w, h) * 0.045)))
    kw, kh = w - 2 * ins, h - 2 * ins
    canvas = np.zeros((h, w, 3), np.uint8)
    canvas[ins:ins + kh, ins:ins + kw] = cv2.resize(key, (kw, kh), interpolation=cv2.INTER_AREA)
    key = canvas.astype(np.float32)
    # a touch of glass: slight darkening at the edges + soft diagonal reflection
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    vign = 1 - 0.18 * (((xx / w - 0.5) * 2) ** 4 + ((yy / h - 0.5) * 2) ** 4)
    gloss = np.clip(0.10 * (1 - (xx / w + yy / h) / 1.1), 0, 0.10)[..., None]
    key = key * vign[..., None]
    key = key * (1 - gloss) + 255 * gloss
    region = out[y:y + h, x:x + w]
    out[y:y + h, x:x + w] = region * (1 - m) + key * m

rgba = np.dstack([np.clip(out, 0, 255).astype(np.uint8), device])
cv2.imwrite(out_path, rgba)
print(f"{out_path}: {len(ordered)} keys, {W}x{H}")
