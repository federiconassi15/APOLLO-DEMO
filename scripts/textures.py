"""Filter a seeded multiscale height field and form albedo and micro-relief plates."""
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from PIL import Image
rng=np.random.default_rng(1107)
n=2048
y,x=np.mgrid[0:n,0:n].astype('f')
def layers(lo,hi,slope,wr=1,wc=1,dy=0,dx=0):
 f=0
 for i in range(lo,hi):
  k=2**i
  z=rng.standard_normal(size=(k*wr,k*wc)).astype('f')
  f+=map_coordinates(z,[(y+dy)*k*wr/n,(x+dx)*k*wc/n],mode='grid-wrap',order=1 if i>=9 else 3)*2**(-slope*(i-lo))
 return f
def write(name,a):Image.fromarray(np.uint8(np.clip(a,0,255))).save('site/assets/'+name+'.jpg',quality=91,optimize=True)
h=layers(3,12,.76)
for r in np.exp(rng.uniform(np.log(1.7),np.log(43),720)):
 a,b=rng.integers(0,n,size=2);k=int(r*1.6)+1
 sl=np.s_[max(0,a-k):a+k,max(0,b-k):b+k]
 d=np.hypot(y[sl]-a,x[sl]-b)/r
 h[sl]+=r*.007*(.31*np.exp(-((d-1)*6)**2)-np.maximum(0,1-d*d))
d=(np.roll(h,1,1)-np.roll(h,-1,1))*14
write('soil',128+np.clip(d,-.87,1.9)*47+rng.normal(0,18,h.shape)+h*7)
p=layers(2,7,.65,2,4);q=layers(2,7,.7,2,4)
f=layers(2,11,.42,2,4,p*21,q*21)
a=np.clip((f-.18)*.63,0,1)
a=a**.87
write('cloud',gaussian_filter(a,.58)*232)

