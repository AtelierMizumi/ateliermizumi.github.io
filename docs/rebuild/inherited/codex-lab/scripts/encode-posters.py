"""Encode the render lab captures as local assets with consistent pose framing."""
from pathlib import Path
from PIL import Image, ImageChops

root = Path(__file__).resolve().parent.parent
raw = root / "docs/evidence/raw-posters"
out = root / "listening/media/avatars"
out.mkdir(parents=True, exist_ok=True)

for avatar in ("twist", "alicia"):
    for palette in ("tide", "dusk"):
        prefix = f"{avatar}-{palette}"
        for shot in ("home", "projects", "archive", "about"):
            with Image.open(raw / f"{prefix}-{shot}.png") as image:
                image.save(out / f"{prefix}-{shot}.webp", quality=84, method=6)
        stills = [Image.open(raw / f"{prefix}-{state}.png") for state in ("article", "listening")]
        bounds = ImageChops.lighter(*[image.getchannel("A") for image in stills]).getbbox()
        left, top, right, bottom = bounds
        margins = (left - 13, top - 8, right + 13, bottom + 7)
        portrait_side = round((bottom - top) * .34)
        middle = (left + right) // 2
        # The observed base of each bust is lower than the top of its hair.
        portrait = (middle - portrait_side // 2, top - 5, middle + portrait_side // 2, top - 5 + portrait_side)
        for image, state in zip(stills, ("article", "listening")):
            image.crop(margins).save(out / f"{prefix}-{state}.webp", quality=86, method=6)
            image.crop(portrait).save(out / f"{prefix}-{state}-portrait.webp", quality=86, method=6)
            image.close()
