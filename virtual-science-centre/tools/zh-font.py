"""Makes src/ui/fonts-zh/noto-serif-sc-subset.woff2: Noto Serif SC Bold with only the Chinese characters the game
shows. Run it again after adding Chinese text (a unit test says when a character is missing):

    npm pack @fontsource/noto-serif-sc@5.3.2     (in an empty folder; then unpack it)
    python3 tools/zh-font.py <that folder>/package/files/noto-serif-sc-chinese-simplified-700-normal.woff2

It needs fonttools and brotli. The list of characters is kept beside the font.
"""
import pathlib
import re
import sys

from fontTools import subset

root = pathlib.Path(__file__).resolve().parent.parent
text = "".join(p.read_text("utf8") for p in sorted((root / "src").rglob("*.ts")))
chars = "".join(sorted(set(re.findall(r"[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]", text))))
out = root / "src/ui/fonts-zh"
options = subset.Options()
options.flavor = "woff2"
options.layout_features = []
font = subset.load_font(sys.argv[1], options)
have = font.getBestCmap()
missing = [c for c in chars if ord(c) not in have]
subsetter = subset.Subsetter(options)
subsetter.populate(text=chars)
subsetter.subset(font)
subset.save_font(font, str(out / "noto-serif-sc-subset.woff2"), options)
# only what the font really holds, so that the unit test catches a character it lacks
(out / "characters.txt").write_text("".join(c for c in chars if c not in missing) + "\n", "utf8")
print(len(chars), "characters", (out / "noto-serif-sc-subset.woff2").stat().st_size, "bytes; missing:", "".join(missing) or "none")
