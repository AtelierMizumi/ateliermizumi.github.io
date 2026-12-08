"""Compose reproducible visual QA sheets from the browser and rig renders."""
from pathlib import Path
import json
import math

from PIL import Image, ImageChops, ImageDraw, ImageStat

evidence = Path(__file__).resolve().parent.parent / "docs/evidence"
visual = evidence / "visual"
views = ["home", "projects", "archive", "article", "about"]

for width, tile in [(390, (199, 408)), (1280, (300, 188))]:
    step_x, step_y = tile[0] + 12, tile[1] + 32
    sheet = Image.new("RGB", (step_x * 5 + 12, step_y * 2 + 16), "#122134")
    draw = ImageDraw.Draw(sheet)
    for row, avatar in enumerate(("twist", "alicia")):
        for col, view in enumerate(views):
            with Image.open(visual / f"{width}-{avatar}-{view}.png") as source:
                source.thumbnail(tile)
                x, y = 12 + col * step_x, 12 + row * step_y
                sheet.paste(source, (x, y))
                draw.text((x, y + tile[1] + 5), f"{avatar.title()} / {view}", fill="white")
    sheet.save(evidence / f"contact-{width}.jpg", quality=91)

raw = evidence / "raw-posters"
sheet = Image.new("RGB", (1056, 440), "#203349")
draw = ImageDraw.Draw(sheet)
for row, avatar in enumerate(("twist", "alicia")):
    for col, shot in enumerate(["home", "projects", "archive", "article", "listening", "about"]):
        with Image.open(raw / f"{avatar}-tide-{shot}.png") as source:
            source.thumbnail((170, 193))
            x, y = col * 176, row * 220
            sheet.paste(source, (x, y), source)
            draw.text((x + 7, y + 198), f"{avatar.title()} / {shot}", fill="white")
sheet.save(evidence / "rig-contact.jpg", quality=94)

base = Image.open(raw / "twist-tide-tint-only.png").convert("RGB")
scores = []
for index in range(12):
    with Image.open(raw / f"twist-tide-water-{index}.png") as frame:
        # Compare mean RGB increase across the full frame, with alpha and camera held constant.
        increase = ImageChops.subtract(frame.convert("RGB"), base)
        scores.append(sum(ImageStat.Stat(increase).mean))
peak = max(range(12), key=scores.__getitem__)
with Image.open(raw / f"twist-tide-water-{peak}.png") as frame:
    frame.save(raw / "twist-tide-water-mask.png")
    diff = ImageChops.difference(frame.convert("RGB"), base)
    bounds = diff.getbbox()
    assert bounds is not None and bounds[1] >= 251
    (evidence / "water-sweep.json").write_text(json.dumps({
        "angles": [2 * math.pi * index / 12 for index in range(12)],
        "mean_rgb_increase": scores,
        "brightest_sample": peak,
        "changed_pixels_bbox": bounds,
        "frame_size": list(frame.size),
    }, indent=2) + "\n")

sheet = Image.new("RGB", (892, 560), "#203349")
draw = ImageDraw.Draw(sheet)
for index, (key, title) in enumerate([("tint-only", "Tint only"), ("water-mask", "Screen UV water / cloth mask")]):
    with Image.open(raw / f"twist-tide-{key}.png") as source:
        sheet.paste(source, (index * 446, 0), source)
        draw.text((14 + index * 446, 532), title, fill="white")
sheet.save(evidence / "water-comparison.jpg", quality=95)
