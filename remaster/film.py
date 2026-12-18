"""Second unit. Cycles radiance and eye-distance passes drive a 24 fps pinhole renderer.
All controls and atmospheric camera motion are in SI units, except lens in mm."""
import sys,os,ctypes as ct,io,struct,json,math,functools
import numpy as np
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import gaussian_filter,distance_transform_edt
from math import *
q=Path('work/v2');plates=q/'plates';raw=Path('remaster/input')
lib=ct.CDLL(str(q/'lens.so'))
p=ct.c_void_p
f=lib.project;f.argtypes=[p,ct.c_int,ct.c_int,p,p,ct.c_int,ct.c_int]+[ct.c_float]*13;f.restype=None
finish=lib.finish;finish.argtypes=[p,ct.c_int,ct.c_int,ct.c_float];finish.restype=None
W=1920;H=1080
traj=json.load(open(q/'trajectory.json'))
def depth(fn,w,h):
 path=plates/(fn+'-0001.exr')
 if fn.startswith('earth'):return np.load(plates/(fn+'.npy'))
 # Blender compositor uncompressed RGB32 EXR with equal channels.
 with path.open('rb') as file:
  file.seek(8)
  def string():
   v=b''
   while (x:=file.read(1)) and x!=b'\0':v+=x
   return v
  while string():
   string();file.seek(struct.unpack('<i',file.read(4))[0],1)
  offsets=np.fromfile(file,dtype='<u8',count=h)
  z=np.empty((h,w),'f')
  for at in offsets:
   file.seek(int(at));j,size=struct.unpack('<ii',file.read(8))
   file.seek(w*4,1);z[j]=np.fromfile(file,dtype='<f',count=w)
 return z
def still(name):
 if name.startswith('roll/'):return Image.open(Path('work')/(name+'.jpg'))
 if name.startswith('s69'):return Image.open('site/assets/archive/'+name+'.jpg')
 if (raw/(name+'.jpg')).exists():return Image.open(raw/(name+'.jpg'))
 return Image.open(io.BytesIO(b''.join(p.read_bytes() for p in sorted(raw.glob(name+'.??')))))
def sat(x):return min(1,max(0,x))
def smooth(x):
 x=sat(x);return x*x*(3-2*x)
@functools.lru_cache(maxsize=7)
def source(n):
 path=plates/(n+'.png')
 if not path.exists():
  im=still(n);z=None
 else:im=Image.open(path)
 w,h=im.size
 a=np.array(im.convert('RGBA'))
 z=None
 if path.exists():
  z=depth(n,w,h)
  # Convert Euclidean ray length to inverse axial depth, soften grazing transitions.
  lens=dict(orbit=26,train=39,rise=52,columbia=39,base=46,arrive=46,valley=46,gear=42,soil=36,down=27,cabin=21.5,lift=44,platform=44,horizon=40).get(n,28)
  yy,xx=np.ogrid[:h,:w]
  z=np.sqrt(1+((xx-w*.5)**2+(yy-h*.5)**2)/(w*lens/36)**2).astype('f')/np.maximum(z,.001)
  k=(z>.0000001).astype('f')
  z=gaussian_filter(z,3)/np.maximum(.00001,gaussian_filter(k,3))
  if k.min()==0:
   h0,w0=z.shape;id=distance_transform_edt(k[::4,::4]==0,return_distances=False,return_indices=True);filler=z[::4,::4][tuple(id)].repeat(4,0).repeat(4,1)[:h0,:w0];z[k==0]=filler[k==0]
  z=np.ascontiguousarray(z,dtype='f')
 return a,z
def plane(n,x=.5,y=.5,z=1,r=0,dx=0,dy=0,dz=0,d=1,l=35,gain=1,opacity=1,black=0,bias=0,data=None,dep=True):
 if n.startswith('roll/'):
  a=np.array(still(n).convert('RGBA'));Z=None
 else:a,Z=source(n)
 if data is not None:a=data
 h,w=a.shape[:2]
 if not dep or not (dx or dy or dz):Z=None
 f(buf.ctypes.data,W,H,a.ctypes.data,Z.ctypes.data if Z is not None else None,w,h,x,y,z,r,dx,dy,dz,d,l/36,gain,opacity,black,bias)
def archival(n,offset,t,zoom=1,x=.5,y=.5,contain=False,gain=.94):
 name='roll/'+n+'-%03d'%int((offset+t)*24+.0001)
 w,h=still(name).size
 ratio=(W/H)*h/w
 z=(min(1,.886/ratio) if contain else max(1,.896/ratio))*zoom
 plane(name,x+(.5-x)*z,y+(.5-y)*z*ratio,z,gain=gain)
def card(words,x,y,h,tracking,alpha=1,color=(241,238,226),left=False,bold=False):
 if alpha<=0:return
 font=ImageFont.truetype('site/inter-'+('700' if bold else '400')+'.ttf',h)
 width=sum(font.getlength(ch) for ch in words)+(len(words)-1)*tracking
 t=Image.new('L',(round(width+8),h*2));pen=ImageDraw.Draw(t);xx=2
 for ch in words:
  pen.text((xx,h*1.35),ch,font=font,fill=round(255*sat(alpha)),anchor='ls');xx+=font.getlength(ch)+tracking
 x=round(W*x-(0 if left else width/2));y=round(H*y-h*1.35);cut=buf[y:y+t.height,x:x+t.width];op=np.asarray(t,dtype='f')[:,:,None]/255
 cut[:]=cut*(1-op)+np.array(color,dtype='f')*op
def skim(start,dt,scale=1):
 # A sheet of ballistically ejected regolith. A 1/48 s shutter elongates the fastest paths.
 if dt<0 or dt>start+1.23:return
 rr=np.random.default_rng(411)
 N=5400;age=(dt-rr.uniform(-1.3,start,N))
 v=rr.uniform(3.2,21,N);phi=rr.uniform(0,2*pi,N)
 t=np.maximum(age,0);h=t*rr.uniform(.08,1.08,N)-.812*t*t
 depth=26.23+t*v*np.sin(phi)
 k=2453/np.maximum(8,depth)
 x=960+(t*v*np.cos(phi))*k;y=738+(.083*(26-depth)-h)*k
 m=(h>0)&(x>6)&(x<1914)&(y>0)&(y<1079)&(age>0)
 for j in range(6):
  yy=y[m].astype('i');xx=x[m].astype('i')+j
  a=(.049*scale*np.exp(-1.7*t[m]))[:,None];buf[yy,xx]=(1-a)*buf[yy,xx]+a*201
def render(frame):
 global buf
 T=frame/24
 buf=np.zeros((H,W,3),dtype='u1')
 if T<5:
  archival('games-gantry',.33,T,1.66-.43*T/5,.85,.64,gain=.77+.14*T/5)
  a=smooth((T-.72)/1.23)*smooth((4.94-T)/.71);card('16 JUL 1969',.069,.73,30,7,a,left=True,bold=True);card('KENNEDY SPACE CENTER     /     PAD 39A',.069,.778,19,4,a,left=True)
 elif T<9:archival('launch-angle',.73,T-5,1.446,.5,.5,gain=.81)
 elif T<13:archival('software-console',1,T-9,1.103)
 elif T<16:archival('games-gantry',7.77,T-13,1.28,.8,.55)
 elif T<19:archival('apollo-launch',2.4,T-16,1.046)
 elif T<24:archival('games-gantry',10.91,T-19,1.044)
 elif T<29:archival('apollo-launch',5.81,T-24,1.092)
 elif T<36:
  t=T-29;u=t/7
  plane('earth0',.506,.473+.075*u,1.208-.114*u,.034*u-.023,5.74*(t-3.5),-.66*(t-3.5),-4.3*(t-3.5),1e5,28,1.036,black=4)
 elif T<44.5:
  u=(T-36)/8.5
  plane('as11-36-5355',.164-u*.049,.767-u*.066,.274-.049*u,.056)
  plane('train',.534-.032*u,.497-.02*u,1.003-.123*u,(u-.5)*.117,(u-.5)*1.58,.39*(u-.5),-1.6*(u-.5),23.96,39,1.023)
  a=smooth(u*6)*smooth((.83-u)*5);card('TRANSLUNAR COAST',.061,.144,19,5,a,left=True,bold=True);card('17 JUL 1969',.061,.177,15,4,a,(202,196,181),True)
 elif T<53:
  u=(T-44.5)/8.5
  plane('as11-37-5437',.565-u*.18,.741-u*.113,1.326,-.137+.031*u,gain=.847,black=10)
  plane('orbit',.597-.182*u,.478-.018*u,.748+.116*u,.068-.141*u,(u-.5)*.846,(u-.5)*.21,(u-.5)*.684,13.97,26,1.041)
 elif T<59:
  i=frame-53*24;u=i/144;t=i/24
  plane('down',.49+.143*u,.45-.282*u,1.21+.53*u,-.09,.21*(u-.5),-.38*(u-.5),1.01*(u-.5),16,27,1.27,black=4)
  # Project the same telemetry-driven faces as the cockpit, before applying camera transport.
  a,Z=source('cabin');p=Image.fromarray(a)
  p.alpha_composite(Image.open(q/'dials'/(str(i)+'.png')))
  plane('cabin',.485+.012*u,.57-.117*u,1.195-.076*u,-.015+.028*u,(u-.5)*.026,.013*(u-.5),.03*(u-.5),.78,21.5,1.036,data=np.asarray(p))
 elif T<66:
  f0=frame-59*24;t=f0/24;u=t/7
  a=traj[-169+f0];alt=a[1];r=a[2]-traj[-1][2]
  # +x east. Matched low-angle shadow projected 1/tan(10.87 degrees) along the surface.
  dy=alt*46/36*W/H/26.26*1.078;dx=r*.048
  cx=.51-dx*.29;cy=.442+.6*dy
  zoom=1.078
  plane('valley',cx,cy,zoom)
  # Optical shadow pass translated by altitude. The swept area increases down-Sun.
  plate=mask()
  plane('valley',cx+dx-.183*alt,cy-.022*alt,zoom,opacity=1,data=plate)
  plane('arrive',cx+dx,cy-dy,zoom,0,-r*.05,alt*.34,0,26.26,46)
  skim(6.76,t,1.15)
 elif T<69:
  u=(T-66)/3
  plane('gear',.5-.029*u,.468+.013*u,1.103-.027*u,0,.118*(u-.5),0,.085*(u-.5),9.03,42)
 elif T<75:
  u=(T-69)/6
  plane('horizon',.468+u*.026,.473+.022*u,1.123-.08*u,0,.172*(u-.5),0,-.214*(u-.5),32.9,40,1.035)
  a=smooth(u*5)*smooth((.971-u)*5)
  card('TRANQUILITY BASE',.064,.235,24,6,a,left=True,bold=True)
  card('20 JUL 1969',.064,.275,17,4,a,(225,191,143),True)
 elif T<80:
  u=(T-75)/5
  plane('as11-44-6552',.51-.019*u,.67-.064*u,1.066-.044*u)
 elif T<91:
  archival('eva-tv',.35,T-80,1.005,contain=True)
  a=smooth((T-80.35)/.7)*smooth((84.8-T)/.8)
  card('LIVE TV',.049,.77,18,4,a,(215,192,145),True,True)
  card('21 JUL 1969',.049,.806,17,3,a,left=True)
 elif T<96:
  u=(T-91)/5;plane('as11-40-5878',.471-.029*u,.196-.046*u,1.076+.067*u)
 elif T<98.625:
  t=max(0,T-96.44);h=.5*(15600/4788-1.624)*t*t
  phase=atan(h/21.99)
  # Same eye and light for the pad and ascent stage. Elevation tracks vertical acceleration.
  tr=1.15*phase*W/H*44/36
  z=1.107
  plane('platform',.5,.423+tr,z)
  plane('lift',.5-.012*t,.423+tr-z*phase*W/H*44/36,z*cos(phase),.0062*t,0,min(h*.027,.32),0,21.99,44,1.08)
  if t>0:skim(.19,t,.38)
 elif T<101.5:
  u=(T-98.625)/2.875
  plane('mare',.673-u*.309,1.22-u*.25,1.415,-.267+.038*u,gain=.972,black=10)
  plane('rise',.46+.085*u,.464+.04*u,.921-.244*u,-.08-.07*u,(u-.5)*.686,.08,.28*u,16,52,1.116)
 elif T<104.75:
  u=(T-101.5)/3.25;plane('as11-44-6642',.5,.346+.004*u,1.006-.005*u)
 elif T<108.5:
  u=(T-104.75)/3.75
  plane('earth4',.51,.817-.175*u,1.32,-.291+.018*u,24*u,0,-13*u,20000,28,1.02)
  plane('columbia',.552-.089*u,.459+.021*u,.771-.124*u,.038+.11*u,.78*(u-.5),.19*u,-.55*u,15.77,39,1.031)
 elif T<111:plane('s69-21294',.5,.468,1.06-.01*(T-108.5))
 else:
  u=(T-111)/7;plane('as11-36-5355',.508,.317,.444-.046*u,-.16)
  a=smooth((T-111.46)/1.41);card('ONE SMALL STEP',.5,.669,51,13,a,bold=True)
  card('A P O L L O   1 1      /      R E M A S T E R E D',.5,.736,16,2,a,(237,188,121))
  card('FED — 004     •     NASA MISSION RECORDS',.5,.849,15,3,a,(187,190,192))
  card('Contains modified EUMETSAT data',.5,.88,14,1,a,(158,163,169))
 fade=min(smooth(T/1.53),smooth((117.97-T)/1.85))
 for b in (29,69,80,96,111):fade=min(fade,smooth(abs(T-b)/(.65 if b==80 else .363)))
 finish(buf.ctypes.data,W,H,fade)
 return buf
@functools.lru_cache(maxsize=1)
def mask():
 b=source('base')[0];g=source('valley')[0];v=np.asarray(Image.fromarray(source('arrive')[0]).resize((g.shape[1],g.shape[0])));out=np.zeros_like(b)
 shadow=(g[:,:,0].astype('f')-b[:,:,0])/(g[:,:,0]+30.)
 u=np.where(v[:,:,3]>1,0,np.clip((shadow-.18)*1.44,0,.95))
 out[:,:,3]=(gaussian_filter(u,.95)*255).astype('u1')
 out[:,:,:3]=7
 return out
if __name__=='__main__':
 if sys.argv[1]=='gate':
  times=[6.5,32,40,49,55.375,59,63.9,65.9,66.835,70.75,77,97.8,100,102.4,106.4,113.8]
  if len(sys.argv)>2:times=list(map(float,sys.argv[2:]))
  for t in times:
   a=render(round(24*t));Image.fromarray(a).save(q/'gate'/('%06.2f.png'%t),compress_level=2);print(t,flush=True)
 else:
  start,stop=map(int,sys.argv[1:3])
  for i in range(start*24,stop*24):
   sys.stdout.buffer.write(render(i).tobytes())
   if i%120==0:print('At',i/24,file=sys.stderr,flush=True)
