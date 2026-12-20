"""
Makes the Anek fonts the same height on iPhone, Android and web.

Anek says its lines are 1.7x the font size tall (room for Devanagari marks), but
our line heights are about 1.1-1.35x. iPhones then keep the bottom of the line
and cut the top off headings and button labels. This sets the font's height to
the Latin letters (1.02x), so every platform centres the text in its line.

Run from mobile/ after `pip install fonttools`, with the original Anek fonts
(Google Fonts, OFL) in a folder:  python assets/fonts/fix-metrics.py <folder>
"""
import pathlib, sys
from fontTools.ttLib import TTFont

ASCENT, DESCENT = 1560, 480  # units of 2000: Latin letters reach 1478 and -419
NAMES = ['AnekDevanagari_400Regular', 'AnekDevanagari_500Medium', 'AnekDevanagari_600SemiBold', 'AnekDevanagari_700Bold', 'AnekGujarati_700Bold']

src = pathlib.Path(sys.argv[1])
for name in NAMES:
    font = TTFont(next(src.rglob(name + '.ttf')))
    hhea, os2 = font['hhea'], font['OS/2']
    hhea.ascent, hhea.descent, hhea.lineGap = ASCENT, -DESCENT, 0
    os2.sTypoAscender, os2.sTypoDescender, os2.sTypoLineGap = ASCENT, -DESCENT, 0
    os2.usWinAscent, os2.usWinDescent = ASCENT, DESCENT
    os2.fsSelection |= 1 << 7  # USE_TYPO_METRICS: Windows browsers read the same numbers
    font.save(pathlib.Path(__file__).parent / (name + '.ttf'))
    print('fixed', name)
