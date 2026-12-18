"""FED-004 Columbia and AS-506 derivatives, input NASA's original binary glTFs. Run in Blender 4.3 with -b -P reconstruct.py."""
from math import *
from mathutils import Vector as V,Matrix
from collections import defaultdict
import bpy,bmesh,os,random
os.chdir(os.path.dirname(os.path.abspath(__file__)))
random.seed(11)
def init(fn):
 global mats,geo,white,black,alu,brass,steel,warm,glass,insul
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=os.path.abspath(fn+'.glb'))
 mats={};geo=defaultdict(lambda:([],[],[]))
 white=mat('Radiator paint',(.86,.85,.82),.12,.54)
 black=mat('Oxide black',(.017,.018,.022),.31,.53)
 alu=mat('Machined alloy',(.53,.55,.57),.88,.27)
 brass=mat('Kapton',(.73,.363,.087),.81,.39)
 steel=mat('Tempered steel',(.21,.22,.245),.85,.37)
 warm=mat('Inconel',(.36,.29,.26),.8,.33)
 glass=mat('Fused silica',(.019,.032,.049),.57,.14)
 insul=mat('Shield joints',(.064,.061,.057),.63,.37)
def mat(name,c,m,r):
 a=bpy.data.materials.new(name); a.use_nodes=True;mats[a.name]=a
 setmat(a,c,m,r);return a.name
def setmat(a,c,m,r):
 p=a.node_tree.nodes.get('Principled BSDF')
 if c:p.inputs['Base Color'].default_value=(*c,1)
 p.inputs['Metallic'].default_value=m;p.inputs['Roughness'].default_value=r
def loc(r,a,z):return V((r*cos(a),r*sin(a),z))
def profile(name,m,coords,n=72,o=V((0,0,0)),d=V((0,0,1)),a=0,w=tau):
 # Each (z,r) pair traces a surface of revolution. The base point and axis are arbitrary.
 v,f,s=geo[name,m]; k=len(v);rot=V(d).normalized().to_track_quat('Z','Y').to_matrix() if tuple(d)!=(0,0,1) else Matrix.Identity(3)
 for i,(z,r) in enumerate(coords):
  for j in range(n+1):
   v.append(o+rot@loc(r,a+j*w/n,z))
   if i and j:
    b=k+i*(n+1)+j;f.append([b-n-2,b-n-1,b,b-1]);s.append(abs(z-coords[i-1][0])>1e-6 and n>=10)
def rod(name,m,p,q,r,n=6):
 p=V(p);d=V(q)-p;profile(name,m,[(0,r),(d.length,r)],n,p,d)
def ring(name,m,z,r,h=.015,depth=.009,n=96):
 profile(name,m,[(z-h/2,r-depth),(z-h/2,r),(z+h/2,r),(z+h/2,r-depth)],n)
def tab(name,m,r,a,z,w,h,depth=.01,segments=3):
 profile(name,m,[(z-h/2,r-depth),(z-h/2,r),(z+h/2,r),(z+h/2,r-depth)],segments,a=a-w/2,w=w)
def flush():
 for (name,m),(verts,faces,smooth) in geo.items():
  g=bpy.data.meshes.new(name);g.from_pydata(verts,[],faces);g.materials.append(mats[m]);g.polygons.foreach_set('use_smooth',smooth);g.update()
  o=bpy.data.objects.new(name,g);bpy.context.scene.collection.objects.link(o)
def save(name):
 flush()
 for o in list(bpy.data.objects):
  if o.type=='EMPTY':bpy.data.objects.remove(o,do_unlink=True)
 bpy.ops.object.select_all(action='SELECT')
 bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('../../work/v2/'+name+'.blend'),compress=True)
 print(name, sum(len(o.data.polygons) for o in bpy.data.objects if o.type=='MESH'))
def saturn():
 init('Saturn-V')
 for ob in bpy.data.objects:
  if ob.type!='MESH':continue
  ob.parent=None;ob.data.transform(Matrix.Translation((.0105,.743,0)))
  if ob.name.startswith('polySurfa'):ob.name='F-1'
  if ob.name=='pCylinder1':ob.name='AS-506 airframe'
 for a in list(bpy.data.materials):
  if a.name.startswith(('blinn2','fin_blinn2')):setmat(a,(.02,.02,.025),.08,.54)
  if a.name.startswith(('blinn1S','fin_blinn1')):setmat(a,(.84,.83,.80),.06,.54)
  if a.name.startswith(('blinn4','blinn6','initial')):setmat(a,(.31,.285,.269),.68,.37)
  if a.name=='blinn8SG':
   p=a.node_tree.nodes.get('Principled BSDF')
   for link in list(p.inputs['Base Color'].links):a.node_tree.links.remove(link)
   setmat(a,(.85,.85,.83),.06,.54)
 # Each S-IC USA stencil and upper S-II UNITED STATES marking is retained from NASA's original maps.
 for z in [.282,.423,1.914,1.929,2.717,2.755,4.35,4.37,4.83,4.86,5.44,5.47,5.525,5.72,7.395,7.44,7.47,7.741,8.429,8.46,8.71,8.75,9.54,9.73,10.03,10.18,11.02,11.38]:
  r=.62 if z<8 else .427 if z<10.25 else .225
  ring('Stage joints',steel,z,r+.002,.005,.006)
  ring('Flange',white,z+.006,r+.003,.007,.005)
 for k,(z,h,r) in enumerate([(2.323,.755,.62),(4.598,.43,.62),(5.15,.565,.62),(5.59,.22,.62),(7.585,.275,.62),(8.58,.22,.427),(10.1,.135,.427)]):
  for i in range(168):
   a=tau*i/168
   rod('Stringers',white if k in [0,3,4,6] else alu,loc(r,a,z-h/2),loc(r,a,z+h/2),.00195,4)
 for z in [.344,1.966,2.73,4.84,5.474,7.765,8.43,10.074]:
  r=.62 if z<8 else .427
  for i in range(56):
   a=tau*i/56;tab('Fasteners',steel,r+.006,a,z,.011,.008,.01,1)
 for j in range(4):
  a=tau*j/4+.37
  for z0,z1,r in [(.69,4.85,.62),(5.46,7.722,.62),(8.445,10.05,.427)]:
   rod('Raceways',white,loc(r+.003,a,z0),loc(r+.003,a,z1),.012,8)
   for i in range(14):tab('Raceway clips',alu,r+.017,a,z0+(z1-z0)*i/14,.052,.009,.02,2)
  # LES lattice over boost protective cover
  for s in [-1,1]:
   rod('LES lattice',white,loc(.128,a,11.675),loc(.05,a+s*pi/2,11.992),.0042)
  rod('LES uprights',white,loc(.128,a,11.675),loc(.052,a,11.991),.005)
  # US flag carried on S-IC
  aa=a+pi/4
  for i in range(13):
   red='Flag red' if 'Flag red' in mats else mat('Flag red',(.66,.043,.039),.01,.5)
   tab('S-IC flags',red if i%2==0 else white,.6205,aa,3.575-.008*i,.302,.008,.001,8)
  blue='Flag blue' if 'Flag blue' in mats else mat('Flag blue',(.026,.046,.16),.01,.5)
  tab('Canton',blue,.621,aa-.091,3.551,.12,.056,.001,4)
  for i in range(9):
   for j in range(6-i%2):tab('Canton field',white,.6214,aa-.141+.02*j+.01*(i%2),3.575-i*.006,.004,.002,.001,1)
 # Scale NASA mesh to 111m with pad datum at base of F-1 bells.
 flush();geo.clear()
 for o in bpy.data.objects:
  if o.type=='MESH':o.data.transform(Matrix.Scale(110.6/12.9868,4)@Matrix.Translation((0,0,.14089)))
 save('AS-506')
if __name__=='__main__':saturn()
