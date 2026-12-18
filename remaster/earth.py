from pathlib import Path
import numpy as np,ctypes as t,sys,io
from PIL import Image
def asset(name):return Image.open(io.BytesIO(b''.join(p.read_bytes() for p in sorted(Path('remaster/input').glob(name+'.??')))))
img=np.asarray(asset('globe').convert('RGB'));cl=np.asarray(asset('weather').convert('L'))
lib=t.CDLL('work/v2/earth.so');p=t.c_void_p
f=lib.earth;f.argtypes=[p,p,t.c_int,t.c_int,p,p]+[t.c_double]*5;f.restype=None
for i,(lon,lat,alt,pitch,roll) in enumerate([(-1.51,.19,620,.091,-.117),(-1.72,.21,492,.076,.073),(-1.388,.329,701,.082,.14),(-.44,-.507,576,.108,-.13),(-1.37,.154,600,.114,-.115)]):
 if len(sys.argv)>2 and i!=int(sys.argv[2]):continue
 W=int(sys.argv[1]);H=W*9//16
 rgb=np.zeros((H,W,3),'u1');z=np.full((H,W),1e5,'f')
 f(rgb.ctypes.data,z.ctypes.data,W,H,img.ctypes.data,cl.ctypes.data,lon,lat,alt,pitch,roll)
 fn='work/v2/plates/earth'+str(i)
 Image.fromarray(rgb).save(fn+'.png',compress_level=2);np.save(fn+'.npy',z);print(i,flush=True)
