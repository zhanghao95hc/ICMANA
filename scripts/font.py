"""Subset the installed OFL font once. The prepared WOFF ships with the game."""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
import sys
from string import printable
root = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1]) if len(sys.argv)>1 else Path("C:/Windows/Fonts/NotoSerifSC-VF.ttf")
s = printable + '·「」“”→×＋－…／－。！，？；：（）％·—《》　'
for p in (root/'src').rglob('*.ts*'):
    s+=p.read_text('utf8')
font=TTFont(source)
opts=subset.Options()
opts.layout_features=['kern','locl','palt']
opts.name_IDs.extend([13,14,16,17,25])
sub=subset.Subsetter(options=opts)
sub.populate(text=s)
sub.subset(font)
font.flavor='woff'
font.save(root/'public'/'silicon.woff')
print('Subset characters',len(set(s)), 'bytes', (root/'public'/'silicon.woff').stat().st_size)
