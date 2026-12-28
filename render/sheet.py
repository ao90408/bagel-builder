# Kontaktbogen + Probestapel zur Sichtkontrolle
import sys
from PIL import Image
o='render/out/'; n=['unterseite','cream-cheese','chicken','rucola','senfsauce','oberseite']
ims=[Image.open(o+x+'.png').convert('RGBA') for x in n]; w,h=ims[0].size
S=Image.new('RGBA',(w*3,h*2),(122,106,92,255))
for i,m in enumerate(ims): S.alpha_composite(m,((i%3)*w,(i//3)*h))
S.convert('RGB').resize((1500,750)).save(sys.argv[1]+'/sheet.png')
bg=Image.open(o+'szene.png').convert('RGBA'); k=w/4; bk=bg.width/7.5; bg=bg.resize((int(7.5*k),int(9*k)))
y=0; th=dict(zip(n,[.40,.09,.17,.13,.04,0]))
for x,m in zip(n,ims):
    bg.alpha_composite(m,(bg.width//2-w//2,int(bg.height//2-h//2-y*.829*k))); y+=th[x]
cw=int(4.3*k); bg.crop((bg.width//2-cw//2,bg.height//2-int(cw*.95),bg.width//2+cw//2,bg.height//2+int(cw*.75))).convert('RGB').save(sys.argv[1]+'/stack.png')
