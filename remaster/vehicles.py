import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
"""NASA-derived Apollo hardware. Invoke through Blender. Working units on LM are NASA's import units until finish()."""
import bpy,bmesh,sys,os,math,random
from pathlib import Path
from math import *
from mathutils import Vector as V, Matrix, Euler, noise
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'remaster/input'))
import reconstruct as B
from reconstruct import rod,profile,tab,ring,loc,mat,setmat
os.chdir(root/'remaster/input')
rng=random.Random(69)
def bump(m,f,dist,strength,detail=4,warp=0):
 a=m if type(m)!=str else B.mats[m]
 n=a.node_tree.nodes; link=a.node_tree.links.new
 t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=f;t.inputs['Detail'].default_value=detail;t.inputs['Distortion'].default_value=warp
 link(n.new('ShaderNodeTexCoord').outputs['Object'],t.inputs['Vector'])
 b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=strength;b.inputs['Distance'].default_value=dist
 link(t.outputs[0],b.inputs['Height']);link(b.outputs[0],n.get('Principled BSDF').inputs['Normal'])
def surf(name,m,pts,faces,smooth=False):
 v,f,s=B.geo[name,m]; k=len(v);v.extend(pts);f.extend([[k+i for i in q] for q in faces]);s.extend([smooth]*len(faces))
def patch(name,m,pts):
 surf(name,m,pts,[range(len(pts))])
def box(name,m,c,sz,a=0):
 R=Matrix.Rotation(a,3,'Z')
 surf(name,m,[V(c)+R@V((i*sz[0]/2,j*sz[1]/2,k*sz[2]/2)) for k in (-1,1) for j in (-1,1) for i in (-1,1)],[(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)])
def wire(n,m,*pts,r=.006):
 for p,q in zip(pts,pts[1:]):rod(n,m,V(p),V(q),r,6)
def fast(n,p,q,axis,count,r=.006):
 for k in range(count):
  a=V(p).lerp(V(q),(k+.5)/count)
  profile(n,B.alu,[(0,r),(.003,r),(.004,r*.7),(.004,0)],6,a,V(axis))
def helpers():
 global foil,mylar,tape,fabric,carbon,sheet,seam,seal,chrome
 foil=mat('Aluminized Kapton • folds',(.84,.338,.065),.955,.194)
 mylar=mat('Silvered polyester',(.66,.62,.56),.956,.22)
 tape=mat('Gold seam tape',(.96,.57,.181),.94,.188)
 fabric=mat('Black H-film',(.022,.019,.018),.51,.35)
 carbon=mat('RCS deflector',(.07,.063,.068),.81,.275)
 sheet=mat('Anodized Al 7075',(.357,.376,.379),.59,.48)
 seam=mat('Fastener shadow',(.045,.044,.042),.58,.4)
 seal=mat('Silicone window seal',(.005,.005,.006),.26,.51)
 chrome=mat('Chrome strips',(.65,.62,.59),.965,.167)
 for a in [foil,tape,mylar,fabric]:bump(a,48,.014,.72,4,.9)
 for a in [sheet,carbon,B.alu]:bump(a,61,.0011,.36)
def finish(name,transform=None):
 B.flush();B.geo.clear()
 for o in list(bpy.data.objects):
  if o.type!='MESH':bpy.data.objects.remove(o,do_unlink=True);continue
  if transform is not None:o.data.transform(transform)
 bpy.ops.file.pack_all()
 bpy.ops.wm.save_as_mainfile(filepath=str(root/'work/v2'/(name+'.blend')),compress=True)
def eagle():
 B.init('Eagle');helpers()
 # Set world-space transforms exactly once, including glTF Y-up conversion.
 for ob in list(bpy.data.objects):
  if ob.type!='MESH':continue
  M=ob.matrix_world.copy();ob.parent=None;ob.matrix_world=Matrix.Identity(4)
  ob.data=ob.data.copy();ob.data.transform(M)
  ob.data.shade_flat() if ob.name in ('polySurfac','pCube2') else None
  for s in ob.material_slots:
   tag=s.name.split('SG')[0]
   sel={'blinn1':foil,'blinn9':foil,'blinn7':carbon,'blinn3':B.steel,'blinn2':B.alu,'blinn4':mylar if ob.name.startswith('group31') else sheet,'blinn6':fabric,'initialShadingGr':sheet,'blinn5':B.alu}.get(tag)
   if ob.name in ('polySurfac','pCube2'):sel=sheet
   if 'group31 15' in ob.name or 'group31 16' in ob.name:sel=foil
   if sel and not ob.name.startswith('pPlane'):s.material=B.mats[sel]
  if ob.name in ('polySurfac','pCube2'):
   g=ob.data;g.update();e={}
   for t in g.polygons:
    for u,v in t.edge_keys:
     key=tuple(sorted((tuple(round(x,3) for x in g.vertices[u].co),tuple(round(x,3) for x in g.vertices[v].co))))
     e.setdefault(key,[]).append(t.normal.copy())
   for key,ns in e.items():
    p,q=map(V,key);l=(p-q).length
    if l<.17 or len(ns)>1 and ns[0].dot(ns[1])>.99:continue
    wire('LM • Alclad joint',seam,p,q,r=.0026)
    if l>.29:
     u=ns[0];v=(q-p).normalized().cross(u)*.014
     fast('LM • quarter turn fasteners',p+v,q+v,u,max(2,int(l*15)),.0052)
 # Docking tunnel and catch lip, rendezvous target
 for z,r,h,m in [(4.61,.39,.06,carbon),(4.65,.362,.033,sheet),(4.68,.37,.017,chrome),(4.692,.319,.018,B.steel)]:
  ring('LM • drogue',m,z,r,h,.059)
 for i in range(12):
  a=i*tau/12
  tab('LM • latch',B.alu,.384,a,4.646,.107,.041,.045)
 profile('LM • drogue',carbon,[(4.69,.303),(4.48,.06),(4.48,0)])
 # Inset triangular panes follow the three measured vertices of NASA facet 1051.
 for s in [-1,1]:
  P=[V((.031+s*x,y-.007,z)) for x,y,z in [(.29,-1.24,3.65),(.569,-1.18,3.97),(.207,-1.51,4.04)]]
  C=sum(P,V())/3
  for scale,d,m in [(1.26,.001,carbon),(1.05,.006,sheet),(.999,.01,seal),(.889,.014,B.glass)]:
   A=[C+(p-C)*scale+V((0,-d,0)) for p in P];patch('LM • laminated pane',m,A)
   if scale==1.05:
    for i,p in enumerate(A):
     q=A[i-1];wire('LM • window rim',B.steel,p,q,r=.012);fast('LM • window screws',p,q,(0,-1,0),9,.005)
  # Black thermal wrapping on the front shield
  patch('LM • glare shield',fabric,[(.03,-1.608,3.55),(.03+s*.314,-1.607,3.55),(.03+s*.207,-1.616,4.05),(.03+s*.146,-1.557,4.39),(.03,-1.557,4.39)])
  for i in range(3):
   wire('LM • RCS umbilical',B.steel if i==0 else B.alu,(s*1.07,-.29+i*.018,3.93),(s*1.23,-.81+i*.018,3.73),(s*1.25,-1.14+i*.018,3.69),(s*1.31,-1.315+i*.018,3.51),r=.007)
 for i in range(3):
  box('LM • EVA hatch',(carbon,sheet,B.steel)[i],(.033,-1.35-i*.013,2.994),(.637-i*.04,.024,.604-i*.044))
 for x in [-.24,.305]:
  fast('LM • hatch screws',(x,-1.392,2.75),(x,-1.392,3.244),(0,-1,0),10)
 for j in range(8):
  a=tau*j/8;r=1.521
  # Each quadrant is a set of independently tensioned blankets with wide folds plus small crinkles.
  def at(u,v,b=0):return loc(r+b,a,1.076+v)+loc(u,a+pi/2,0)
  for strip,(l,h) in enumerate([(0,.136),(.136,1.012),(1.012,1.176),(1.176,1.329)]):
   n=70;m=max(6,int((h-l)*60));pts=[];faces=[]
   for y in range(m+1):
    for x in range(n+1):
     u=x/n;v=y/m;w=at((u-.5)*1.262,l+v*(h-l))
     env=(sin(pi*u)*sin(pi*v))**.45
     d=.011+env*(.077*noise.fractal(w*2.9,1,2.25,4)+.011*noise.noise(w*32)+.144*abs(sin(9*u+3*v+2*j))**.46*(.5-v))
     pts.append(at((u-.5)*1.262,l+v*(h-l),d))
     if x and y:
      k=len(pts)-1;faces.append((k-n-2,k-n-1,k,k-1))
   surf('LM • stitched MLI '+str(j),[mylar,foil if j%3!=1 else tape,fabric,carbon][strip],pts,faces,True)
   rod('LM • MLI tape',tape if strip<2 else fabric,at(-.63,l,.022),at(.63,l,.022),.009)
  for y in [-.618,.618]:
   rod('LM • MLI tape',mylar,at(y,0,.019),at(y,1.329,.019),.009)
  if j%2==0:
   for s in [-1,1]:
    p=at(s*.577,.11,.07);q=at(s*.09,1.01,.555)
    rod('LM • diagonal bracing',fabric,p,q,.026)
    wire('LM • gear harness',mylar,p,p.lerp(q,.35)+V((.02,.022,0)),q,r=.009)
   p=at(0,1.011,.511);q=at(0,-.856,1.374)
   for i in range(27):
    f=i/27
    rod('LM • landing strut boot',foil if i%7 not in (2,3) else mylar,p.lerp(q,f),p.lerp(q,f+1/27),.075+.01*rng.random()-.016*f,16)
   for i in [0,.16,.47,.8,.93]:
    rod('LM • oleo straps',chrome,p.lerp(q,i),p.lerp(q,i+.012),.086-i*.012,24)
   if j!=6:
    wire('LM • probe sockets',B.alu,loc(2.93,a,.21),loc(3.08,a,.12),r=.017)
   box('LM • landing gear lock',carbon,at(0,1.14,.28),(.487,.237,.185),a)
  else:
   box('LM • RCS heat shield',fabric,at(0,1.284,.175),(.435,.49,.038),a)
   for s in [-1,1]:rod('LM • shield stays',B.steel,at(s*.22,1.26,.35),at(s*.09,.86,.06),.008)
 # Descent nozzle, corrugations and stiffener rings
 profile('LM • DPS',carbon,[(1.21,.171),(.96,.30),(.68,.426),(.351,.519),(.33,.51),(.61,.414),(.96,.288),(1.21,.161)],96)
 for i in range(20):ring('LM • DPS stiffeners',B.steel,.37+i*.016,.519-i*.0046,.003,.008)
 for s in [-1,1]:
  wire('LM • VHF aerial',B.alu,(1.13*s,1.04,4.44),(1.13*s,1.08,4.86),(1.19*s,1.14,5.21),r=.007)
 # Apollo 11 equipment: externally mounted MESA bay and integrated radiator strips
 for a in (pi/4,3*pi/4,5*pi/4):
  for i in range(2):
   box('LM • bay surround',fabric if not i else mylar,loc(1.575+i*.012,a,1.61),(.102,.94-.08*i,.702-.08*i),a)
  for k in range(9):rod('LM • equipment stiffeners',B.steel,loc(1.65,a,1.36+k*.062)+loc(-.38,a+pi/2,0),loc(1.65,a,1.36+k*.062)+loc(.38,a+pi/2,0),.005)
 for ob in bpy.data.objects:
  if ob.type=='MESH' and ob.name.startswith('pPlane'):
   for v in ob.data.vertices:
    v.co.x*=1.067;v.co.y*=1.067
 import detail;detail.lmtrim()
 finish('Eagle',Matrix.Scale(1.383,4)@Matrix.Translation((0,0,-.1026)))
if __name__=='__main__':sys.modules['vehicles']=sys.modules[__name__];eagle()
