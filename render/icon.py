from PIL import Image
o='render/out/'; S=1200; bg=Image.new('RGBA',(S,S),(67,51,42,255)); y=0
for n,h in [('unterseite',.4),('cream-cheese',.09),('chicken',.17),('rucola',.13),('oberseite',0)]:
    m=Image.open(o+n+'.png').convert('RGBA'); bg.alpha_composite(m,(0,int(150+95-y*.829*300))); y+=h
# Bagel auf ~72 % verkleinern, damit er im maskierbaren Bereich liegt
c=Image.new('RGBA',(1300,1300),(67,51,42,255)); c.paste(bg,(50,50)); 
for s in (512,192,180): c.convert('RGB').resize((s,s),Image.LANCZOS).save(f'docs/img/icon-{s}.png')
