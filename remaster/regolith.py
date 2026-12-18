"""Final descent DTM. metres, +x east +y north +z up."""
from pathlib import Path
import numpy as np, zlib,sys
from scipy.ndimage import map_coordinates,zoom
np.random.seed(5003)
# Ejecta size distribution is synthetic below the data resolution.
sys.argv.append("models/dtm")
exec(Path("scripts/relief.py").read_text().split("# The two grids")[0])
def field(u,v):
 return map_coordinates(a,[512-v/2,512+u/2],order=3,mode='nearest')-(u*u+v*v)/(2*1737400)
def tile(lo,hi,n):
 u=np.linspace(-hi,hi,n+1)
 xx,yy=np.meshgrid(u,u)
 H=field(xx,yy);S=2*hi/n
 for size,amplitude in [(3,.033),(.83,.024),(.30,.017),(.11,.009),(.049,.005),(.019,.003),(.008,.002)]:
  if size<S*.5:continue
  k=min(n,round(hi*2/size))
  H+=np.clip((hi-np.maximum(abs(xx),abs(yy)))/(.18*hi),0,1)*np.clip((np.maximum(abs(xx),abs(yy))-lo)/(lo*.08+.0001),0,1)*zoom(np.random.normal(0,amplitude,(k,k)),(n+1)/k,order=3)
 X,Y,R=np.load('work/v2/bowls.npy')
 for x0,y0,r in zip(X,Y,R):
  if r<S*1.35 or max(abs(x0),abs(y0))>hi+2*r or max(abs(x0),abs(y0))<lo-2*r:continue
  i,j=round((x0+hi)/S),round((y0+hi)/S);e=int(r*2/S)+2
  A=np.s_[max(j-e,0):j+e,max(i-e,0):i+e]
  dx=xx[A]-x0;dy=yy[A]-y0;t=np.arctan2(dx,dy)
  q=np.sqrt(dx**2+dy**2)/r*(1+.048*np.sin(t*5+x0)+.035*np.cos(t*9+y0))
  H[A]+=r*(.054*np.exp(-((q-1)/.265)**2)-.202*np.maximum(0,(1-q*q))**1.5)
 if lo: H-=np.clip(1-abs(np.maximum(abs(xx),abs(yy))-lo)/(S*2.7),0,1)*.075
 H*=np.clip((np.hypot(xx,yy)-1)/3,.65,1)
 verts=np.stack([xx,yy,H],axis=2).reshape(-1,3)
 p=np.arange((n+1)**2).reshape(n+1,n+1)[:-1,:-1]
 p=p[np.maximum(abs(xx[:-1,:-1]+S/2),abs(yy[:-1,:-1]+S/2))>=lo-S*1.6]
 return verts.astype('f'),(p[:,None]+np.array([0,1,n+2,n+1])).astype('i'),H
bowls=[]
for count,rmax,rmin,rad in [(470,.32,.053,21),(210,1.19,.25,40),(134,3.8,.85,92),(100,7.3,1.4,265)]:
 for _ in range(count):
  x,y=np.random.uniform(-rad,rad,2);r=rmin+(rmax-rmin)*np.random.rand()**3
  if np.hypot(x,y)>5+r:bowls.append((x,y,r))
bowls.extend([(-7,-12,1.34),(4.1,-15,.69),(-1.3,-17,1.97),(11.1,-2,2.15),(-5.3,-21,1.4)])
np.save('work/v2/bowls.npy',np.array(bowls).T)
def save(file,vert,face):
 np.savez('work/v2/'+file+'.npz',v=vert.astype('f'),f=face.astype('i'))
for i,(l,h,n) in enumerate([(0,28,1016),(28,112,616),(112,1024,776)]):
 v,f,H=tile(l,h,n);save('dirt'+str(i),v,f)
 if i==0:nearfield=H
# broken impact fragments with slumped and fractured facets
from scipy.spatial import ConvexHull
verts=[];faces=[];k=0
for i in range(40):
 N=610
 dirs=np.random.normal(0,1,(14,3));dirs/=np.linalg.norm(dirs,axis=1)[:,None]
 frag=dirs*np.random.uniform(.72,1.14,(14,1))
 hull=ConvexHull(frag);tri=hull.simplices.copy()
 for t in tri:
  if np.dot(np.cross(frag[t[1]]-frag[t[0]],frag[t[2]]-frag[t[0]]),frag[t[0]])<0:t[1],t[2]=t[2],t[1]
 x,y=np.random.uniform(-54 if i<17 else -27.9,54 if i<17 else 27.9,(2,N));h=map_coordinates(nearfield,[(y/28+1)*508,(x/28+1)*508],order=1)
 r=np.minimum(.377,.013/(np.random.uniform(.0001,1,N)**.62))
 r[np.hypot(x,y)<5]*=.36
 ix=np.maximum(abs(x),abs(y))>27.3;h[ix]=field(x[ix],y[ix]);
 if i<17:r*=1.33
 sc=np.stack([r,r*np.random.uniform(.54,1.14,N),r*np.random.uniform(.35,.91,N)],1)
 vv=(frag[None,:,:]*sc[:,None,:]+np.stack([x,y,h+r*.037],1)[:,None,:]).reshape(-1,3)
 ff=(tri[None,:,:]+(k+np.arange(N)*len(frag))[:,None,None]).reshape(-1,3)
 verts.append(vv);faces.append(ff);k+=len(vv)
save('ejecta',np.concatenate(verts),np.concatenate(faces))
print('LROC mesh complete')

# One continuous patch for the high-altitude sampling pass. Adjacent LODs are
# unnecessary here and would leave joins at grazing solar incidence.
np.random.seed(5075)
v,f,_=tile(0,232,1336)
save('survey_grid',v,f)
