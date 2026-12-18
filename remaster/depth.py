"""Save inverse axial depth in the 8-bit encoding used by pressure.mjs."""
from film import depth, plates
from PIL import Image
import numpy as np
from pathlib import Path
import sys
out=Path(sys.argv[1] if len(sys.argv)>1 else 'site/assets')
for name in ['cmdeck','console']:
 with Image.open(plates/(name+'.png')) as frame:
  w,h=frame.size
 z=depth(name,w,h)
 yy,xx=np.ogrid[:h,:w]
 k=np.sqrt(1+((xx-w*.5)**2+(yy-h*.5)**2)/(w*20.4/36)**2)
 grey=np.where(z>10,78,np.clip(66*k/np.maximum(z,.001),50,165)).astype('u1')
 Image.fromarray(grey).resize((512,288),Image.Resampling.BILINEAR).save(out/(name+'-z.png'))
