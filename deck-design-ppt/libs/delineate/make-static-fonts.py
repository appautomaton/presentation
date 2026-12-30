# /// script
# requires-python = ">=3.12"
# dependencies = ["fonttools>=4.50", "brotli"]
# ///
"""Cut the static TrueType files that PowerPoint can embed from the variable web fonts.

Usage: uv run make-static-fonts.py <folder with delineate.woff2 and renocrypt.woff2>
Both files are published at https://delineate.appautomaton.com/type/<name>.woff2

PowerPoint reads neither web fonts nor variable axes, and it has no switch for tabular
figures. The Tabular families carry them as their default digits. Use those in tables only:
in running text the narrow 1 leaves a gap.
"""
import sys
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

CUTS = [  # source, family, axes, tabular digits
    ("delineate", "Delineate", {"SERF": 0, "GRAD": 0}, False),
    ("delineate", "Delineate Tabular", {"SERF": 0, "GRAD": 0}, True),
    ("delineate", "Delineate Serif", {"SERF": 100, "GRAD": 0}, False),
    ("renocrypt", "Renocrypt", {"SERF": 0, "GRAD": 0, "opsz": 16}, False),
    ("renocrypt", "Renocrypt Tabular", {"SERF": 0, "GRAD": 0, "opsz": 16}, True),
]
source, here = Path(sys.argv[1]), Path(__file__).parent.parent

for file, family, axes, tabular in CUTS:
    for style, weight in (("Regular", 400), ("Bold", 700)):
        font = instantiateVariableFont(TTFont(source / f"{file}.woff2"), {**axes, "wght": weight})
        font.flavor = None
        version = font["name"].getDebugName(5)
        if tabular:
            names = dict(zip("0123456789", "zero one two three four five six seven eight nine".split()))
            for table in font["cmap"].tables:
                for digit, name in names.items():
                    if ord(digit) in table.cmap:
                        table.cmap[ord(digit)] = f"{name}.tnum"
            widths = {font["hmtx"][f"{n}.tnum"][0] for n in names.values()}
            assert len(widths) == 1, f"{family} {style}: tabular digits differ in width: {widths}"
        table = font["name"]
        table.names = []
        post = f"{family.replace(' ', '')}-{style}"
        for key, value in {1: family, 2: style, 3: f"{post};{version}", 4: f"{family} {style}", 5: version, 6: post}.items():
            table.setName(value, key, 3, 1, 0x409)
            table.setName(value, key, 1, 0, 0)
        bold = style == "Bold"
        font["OS/2"].usWeightClass = weight
        font["OS/2"].fsSelection = (font["OS/2"].fsSelection & ~0b1100001) | (0x20 if bold else 0x40)
        font["head"].macStyle = 1 if bold else 0
        if "STAT" in font:
            del font["STAT"]
        out = here / file / f"{post}.ttf"
        out.parent.mkdir(exist_ok=True)
        font.save(out)
        print(f"{out.relative_to(here)}  {out.stat().st_size // 1024} KB  {version}")
