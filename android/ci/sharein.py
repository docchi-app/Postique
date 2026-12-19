"""Fixtures and checks for android/ci/sharein.sh (CI only; never ships in the APK).

  python3 sharein.py make <dir>             writes the test photos
  python3 sharein.py check <file> <kind>    looks at a photo the app produced; prints "ok: ..." or "FAIL: ..." and exits 0 / 1

Every photo is half red (230,30,30), half blue (30,30,230), so a wrong turn shows up as a wrong corner.
  rot   3000x2000 JPEG whose pixels are landscape, EXIF orientation 6 (turn 90 clockwise): upright it is 2000x3000, red on top, blue below.
        The app must give an upright JPEG with the long side 2048 px: 1365x2048 (w < h), red at the top.
  heic  3000x2000 HEIC, red left, blue right -> 2048x1365, red left.
  small 800x600 JPEG, red left, blue right -> stays 800x600 (never scaled up).
"""
import sys
from pathlib import Path

from PIL import Image

RED, BLUE = (230, 30, 30), (30, 30, 230)


def halves(w, h):
    im = Image.new("RGB", (w, h), RED)
    im.paste(Image.new("RGB", (w - w // 2, h), BLUE), (w // 2, 0))
    return im


def make(d):
    d = Path(d)
    d.mkdir(parents=True, exist_ok=True)
    exif = Image.Exif()
    exif[0x0112] = 6
    halves(3000, 2000).save(d / "rot.jpg", quality=92, exif=exif)
    halves(800, 600).save(d / "small.jpg", quality=92)
    from pillow_heif import register_heif_opener

    register_heif_opener()
    halves(3000, 2000).save(d / "heic.heic", format="HEIF", quality=80)
    # Not a video, but it is named like one: the app must treat it as a video (no photo, a notice).
    (d / "clip.mp4").write_bytes(b"\x00\x00\x00\x18ftypisom" + b"\x00" * 64)
    print("made", sorted(p.name for p in d.iterdir()))


def near(px, want, tol=40):
    return all(abs(a - b) <= tol for a, b in zip(px, want))


# kind -> (expected size, [(where, colour, what)]) with `where` as fractions of the picture
WANT = {
    "rot": ((1365, 2048), [((0.5, 0.125), RED, "top"), ((0.5, 0.875), BLUE, "bottom")], "upright, long side 2048, red over blue"),
    "heic": ((2048, 1365), [((0.125, 0.5), RED, "left"), ((0.875, 0.5), BLUE, "right")], "a JPEG, red left, blue right"),
    "small": ((800, 600), [], "not scaled up"),
}


def check(path, kind):
    im = Image.open(path)
    im.load()
    if im.format != "JPEG":
        return f"FAIL: {path} is {im.format}, not JPEG"
    if kind not in WANT:
        return f"FAIL: unknown kind {kind}"
    size, probes, note = WANT[kind]
    if im.size != size:
        return f"FAIL: {kind} is {im.size[0]}x{im.size[1]}, want {size[0]}x{size[1]} ({note})"
    rgb = im.convert("RGB")
    for (fx, fy), want, where in probes:
        got = rgb.getpixel((int(im.size[0] * fx), int(im.size[1] * fy)))
        if not near(got, want):
            return f"FAIL: {kind} {where} is {got}, want about {want} ({note})"
    return f"ok: {kind} is {size[0]}x{size[1]}, {note}"


if __name__ == "__main__":
    if sys.argv[1] == "make":
        make(sys.argv[2])
    else:
        msg = check(sys.argv[2], sys.argv[3])
        print(msg)
        sys.exit(0 if msg.startswith("ok") else 1)
