"""Generate the small set of quadratic contours used by the landing page."""
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from pathlib import Path
import json,sys
class Outline(BasePen):
    def __init__(self, glyphs):
        super().__init__(glyphs)
        self.lines=[]
    def _moveTo(self,p):
        self.lines.append([list(map(round,p))])
    def _lineTo(self,p):
        self.lines[-1].append(list(map(round,p)))
    def _qCurveToOne(self,c,p):
        self.lines[-1].append(list(map(round,c+p)))
    def _curveToOne(self,c,d,p):
        self.lines[-1].append(list(map(round,c+d+p)))
    def _closePath(self):
        pass

font=TTFont(sys.argv[1] if len(sys.argv)>1 else 'C:/Windows/Fonts/NotoSansSC-VF.ttf')
assert font['head'].unitsPerEm==1000
result={}
for row,weight in [('折叠之间，肌肉如何同一条链信号',555),('生命成形。储存氧气？为何有疏密在细胞里传递',405)]:
    glyphs=font.getGlyphSet(location={'wght':weight})
    for char in row:
        pen=Outline(glyphs)
        glyphs[font.getBestCmap()[ord(char)]].draw(pen)
        result[char]=pen.lines
out=Path(__file__).resolve().parents[1]/'src/lib/silverContours.json'
out.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print(len(result),out.stat().st_size)
