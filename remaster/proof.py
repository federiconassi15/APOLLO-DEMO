"""Decode the delivery file, take representative frames and print an editorial contact sheet."""
import subprocess,sys
from pathlib import Path
from PIL import Image,ImageFont,ImageDraw
master=Path('output2/One-Small-Step-Remastered.mp4')
shots=[(2.2,'Pad 39A'),(6.5,'Saturn V'),(17.5,'Liftoff'),(32,'Earth orbit'),(40,'Translunar coast'),(49,'Eagle'),(55.375,'Flight deck'),(61.5,'Final descent'),(65.83,'Touchdown'),(67.5,'Landing gear'),(72.5,'Tranquility Base'),(77,'Earthrise'),(87.5,'Television'),(93.7,'Soil mechanics'),(97.87,'Ascent'),(100.2,'Rendezvous burn'),(103.2,'Lunar orbit'),(106.5,'Earth return'),(109.8,'Recovery'),(114.9,'End title')]
p=Path('work/v2/proof')
p.mkdir(exist_ok=True,parents=True)
def font(size,b=False):return ImageFont.truetype('site/inter-'+('700' if b else '400')+'.ttf',size)
out=Image.new('RGB',(2220,1896),'#0c0f13')
g=ImageDraw.Draw(out)
g.text((50,39),'ONE SMALL STEP',font=font(43,True),fill='#f3f5f5')
g.text((2170,51),'FED  /  004       APOLLO 11      •      REMASTERED      /      24 FPS',font=font(22),fill='#e8b778',anchor='ra')
g.line((50,118,2170,118),fill='#394048',width=2)
for i,(t,label) in enumerate(shots):
 f=round(t*24)
 target=p/f'{i:02}.png'
 subprocess.run(['ffmpeg','-loglevel','error','-y','-threads','2','-ss',str(f/24),'-i',str(master),'-frames:v','1',str(target)],check=True)
 x,y=50+(i%4)*536,152+(i//4)*346
 with Image.open(target) as img:
  out.paste(img.resize((512,288),Image.Resampling.LANCZOS),(x,y))
 g.text((x,y+300),f'{f//1440:02}:{f//24%60:02}.{f%24:02}',font=font(18,True),fill='#ebb66f')
 g.text((x+106,y+300),label,font=font(18),fill='#edeff2')
out.save('docs/Sequence.jpg',quality=94,subsampling=0)
