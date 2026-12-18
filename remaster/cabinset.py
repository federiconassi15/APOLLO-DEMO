import json, bpy, numpy as np,math
from mathutils import Vector as V, Matrix
from bpy_extras.object_utils import world_to_camera_view
from math import *
from sets import arrayMesh
def build(R):
 c='CM' if R.job=='cmdeck' else 'LM'
 # metres, Y toward the pressure shell, Z up.
 sc=R.sc; s=.00078
 F=np.fromfile(R.work/(c+'-indices'),dtype='<i4')
 U=np.fromfile(R.work/(c+'-vertices'),dtype='<f4').reshape(-1,13)
 parts=json.load(open(R.work/(c+'-rack.json')))
 XYZ=np.stack([U[:,0],-U[:,2],U[:,1]],1)
 def mat(name,rgb,m=0,rough=.39,lit=0):
  a=bpy.data.materials.new(name);a.use_nodes=True;p=a.node_tree.nodes.get('Principled BSDF')
  for k,v in [('Base Color',(*rgb,1)),('Roughness',rough),('Metallic',m),('Emission Color',(*rgb,1)),('Emission Strength',lit)]:p.inputs[k].default_value=v
  if rough>.46:
   n=a.node_tree.nodes;l=a.node_tree.links.new;t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=770;t.inputs['Detail'].default_value=3
   l(n.new('ShaderNodeTexCoord').outputs['Object'],t.inputs[0]);b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.31;b.inputs['Distance'].default_value=.00043
   l(t.outputs[0],b.inputs['Height']);l(b.outputs[0],p.inputs['Normal'])
  return a
 ma={};anchors=[]
 for group in parts:
  t=F[group['start']:group['start']+group['count']].reshape(-1,3)
  i=t.min();j=t.max()+1
  G=arrayMesh(sc,group['title'],XYZ[i:j],t-i,mat('Phosphate primer',(.085,.084,.083),.27,.5))
  G['command']=group.get('action','')
  if group.get('action'):
   p=group['center'];anchors.append([group['action'],[p[0],-p[2],p[1]],group['title']])
  ids=np.round(U[t[:,0],6:11],3)
  z,ix=np.unique(ids,axis=0,return_inverse=True)
  for a in z:
   k=tuple(a)
   if k not in ma:
    r,g,b,rough,kind=map(float,a)
    col=([.16,.19,.18] if .246<r<.3 else [r**1.95,g**1.95,b**1.95])
    if r<.05 and g>.32:col=[.011,.016,.012]
    if .40<r<.49 and g>.40:col=[.192,.191,.18]
    ma[k]=mat('Enamel '+str(len(ma)),col,.76 if kind==1 else .27,.234 if kind==1 else .53,1.3 if r<.05 and g>.32 else 0)
   G.data.materials.append(ma[k])
  G.data.polygons.foreach_set('material_index',(ix.ravel()+1).astype('i'))
 steel=mat('Docking gray',(.29,.30,.299),.75,.249)
 ivory=mat('Ceramic shells',(.55,.53,.44),.17,.54)
 legend=mat('Luminescent characters',(.93,.90,.73),.1,.38,.42)
 iron=mat('Painted casting',(.175,.176,.157),.41,.51)
 dark=mat('Bakelite',(.016,.017,.016),.15,.42)
 amber=mat('Annunciator',(.84,.24,.033),.21,.25,1.5)
 def block(p,d,m=iron,bevel=.004,a=0):
  bpy.ops.mesh.primitive_cube_add(size=1,location=p)
  q=bpy.context.object;q.name='Pressure vessel • insert';q.data.materials.append(m);q.dimensions=d
  bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);q.rotation_euler.y=a
  if bevel:
   b=q.modifiers.new('Tool radius','BEVEL');b.width=bevel;b.segments=3;b.harden_normals=True
  return q
 def line(p,q,r,m=steel,n=12):
  u=V(q)-V(p)
  bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=u.length,vertices=n,location=(V(q)+V(p))/2)
  o=bpy.context.object;o.name='Airframe • rod';o.rotation_euler=u.to_track_quat('Z','Y').to_euler();o.data.materials.append(m)
  return o
 font=bpy.data.fonts.load(str(R.root/'site/inter-700.ttf'))
 def text(x,z,y,h,t,m=legend,tilt=0):
  cu=bpy.data.curves.new('Engraved legend','FONT');cu.body=t;cu.font=font;cu.align_x='CENTER';cu.align_y='CENTER';cu.size=h*s;cu.space_character=1.09
  o=bpy.data.objects.new(t,cu);sc.collection.objects.link(o);o.data.materials.append(m);o.location=(s*x,-s*y,s*z);o.rotation_euler=(pi/2,0,tilt)
 def pane(points,m):
  mesh=bpy.data.meshes.new('Reveal');mesh.from_pydata(points,[],[list(range(len(points)))])
  o=bpy.data.objects.new('Pressure window • frame',mesh);sc.collection.objects.link(o);o.data.materials.append(m)
 # Polygonal pressure frame, deep reveals, internal glare shield and captive screws
 windows=[(-.555,-.337,.182,.394),(.394,.178,.58,.808)] if c=='LM' else [(-.45,-.293,.243,.382),(.383,.267,.623,.793)]
 for a,b,w,e in windows:
  for x,X in [(a,b),(e,w)]:
   for j,(d,y,m) in enumerate([(.041,.032,iron),(.032,-.005,steel),(.027,-.016,dark),(.014,-.03,iron)]):
    line((x,y,.005),(X,y+.053,.398),d,m,8)
   for j in range(12):
    f=(j+.45)/12;p=x+(X-x)*f;y=-.046+.053*f;z=.398*f
    line((p,y,z),(p,y-.004,z),.0042,steel,8)
  for y in [-.016,.047]:
   line((a,y,.012),(e,y,.012),.019,dark,10)
   line((b,y+.05,.365),(w,y+.05,.365),.025,dark,10)
 for v in [-1,1]:
  block((v*.85,0,0),(.38,.43,1.2),iron)
  block((v*.703,-.248,.142),(.08,.33,.79),ivory)
  for j in range(7):
   z=.277+j*.008
   line((v*.81,-.32,z-.082),(v*.538,-.131,z),.0032,ivory if j%3 else dark)
   line((v*.538,-.131,z),(v*.41,.023,z+.134),.0032,ivory if j%3 else dark)
 for x,X in [(windows[0][0],windows[0][1]),(windows[1][3],windows[1][2])]:
  sign=1 if x>0 else -1
  pane([(x,.034,0),(.85*sign,.034,0),(.85*sign,.106,.424),(X,.106,.424)],iron)
 pane([(windows[0][3],.024,0),(windows[1][0],.024,0),(windows[1][1],.077,.4),(windows[0][2],.077,.4)],dark)
 block((0,.027,.461),(1.85,.21,.198),iron)
 block((0,-.139,.452),(2,.4,.108),ivory)
 block((0,.089,-.308),(1.67,.18,.648),dark)
 block((0,-.033,-.006),(1.55,.058,.031),dark)
 line((-.72,-.059,.002),(.75,-.059,.002),.007,steel,20)
 # barometric, engine and guidance legends
 for i,t in enumerate(['LDG RDR' if c=='LM' else 'CMC','RCS','ENG ARM','VHF','FLOOD']):
  x=-361+118*i;text(x,-328,3,14,t);text(x+24,-387,4,10,'OFF')
  for q in (-1,1):line(((x+q*23)*s,-.001,-380*s),((x+q*23)*s,-.024,-350*s),.0025,steel)
 for i in range(5):text(-391+i*118,-369,3,9,'ON')
 for x,t in [(-339,'CONTACT'),(-209,'MASTER ALARM')]:text(x,-54,23,11,t)
 for q in [(95,-75,'PROP QTY'),(95,-198,'THRUST'),(-107,-83,'ALT'),(-35,-83,'RATE'),(-280,-79,'ATTITUDE')]:text(q[0],q[1],30,10,q[2])
 for a,p,t in anchors:
  x,y,z=p
  if a.startswith('cab:key:'):text(x/s,z/s,-y/s+21,13.4,a[8:],dark,-.045)
  elif x>.396 or x<-.327:
   text(x/s,z/s+38,-y/s+6,10.4,a.split(':')[-1].upper(),legend,-.28 if x>.38 else .28)
 for side in (-1,1):
  for j in range(7):
   x=side*(.525+.036*j)
   for k in range(3):
    z=.059+.043*k
    if side==1 and x<.665:continue
    y=-.074
    block((x,y+.045,z),(.043,.092,.057),iron,.002)
    line((x,y,z),(x,y-.011,z),.011,steel,8)
    line((x,y-.011,z),(x,y-.026,z),.0085,dark)
   text(x/s,.173/s,97,10.5,['AC','CABIN','SCE','DC','BUS','PWR','INV'][j])
 for j in range(11):
  x=-.394+.081*j
  block((x,-.011,-.365),(.08,.056,.067),iron,.002)
  for k in range(3):
   q=x+(k-1)*.025;line((q,-.041,-.367),(q,-.052,-.367),.009,dark,10);line((q,-.052,-.367),(q,-.064,-.356),.0029,steel,8)
  text(x/s,-445,56,8.5,['AC BUS','ASCENT','PWR','ATT','S-BAND','RADAR','STAB','DISP','DC BUS','CABIN','COMM'][j])
 for j in range(29):
  x=-.675+j*.048
  line((x,-.059,-.012),(x,-.064,-.012),.0038,steel,8)
 # Structural cabin lights
 def area(p,at,power,size,col):
  bpy.ops.object.light_add(type='AREA',location=p);a=bpy.context.object;a.data.energy=power;a.data.color=col;a.data.shape='DISK';a.data.size=size
  a.rotation_euler=(V(at)-V(p)).to_track_quat('-Z','Y').to_euler()
 area((-.25,-.58,.26),(.08,0,-.15),4.6,.6,(.712,.83,1))
 area((.39,-.44,-.31),(-.084,-.023,-.15),1.37,.46,(1,.56,.23))
 area((-.184,.184,.302),(-.23,-.163,-.17),17,.265,(1,.975,.925))
 if c=='CM':
  for x in [-.392,.318]:
   line((x,.001,.012),(x,.074,.365),.025,ivory)
  for j in range(6):
   x=-.311+.093*j;block((x,-.013,.318),(.083,.067,.088),iron)
   line((x,-.044,.318),(x,-.063,.318),.032,dark,48);line((x,-.064,.318),(x+.012,-.064,.338),.0014,ivory)
   text(x/s,.272/s,57,9,['OX','H2','O2','TEMP','AC','DC'][j])
  area((.37,-.43,.34),(.07,0,.01),4.6,.265,(1,.68,.39))
 for j in range(5):
  u=.674-.009*j;line((u,-.031,.02),(u,-.059,.275),.0032,ivory if j%2 else dark)
  line((u,-.059,.275),(.506-j*.007,.017,.391),.0032,ivory if j%2 else dark)
 R.sun.data.energy=9.8
 if R.job=='cabin':R.aim((-.39,-.705,.074),(-.079,0,-.031),(-.27,1,.59),-4.1,21.5)
 else:R.aim((-.135,-.837,.055),(-.052,0,-.013),(-.27,1,.59),0,20.4)
 bpy.context.view_layer.update()
 def pin(x,y,z):
  p=world_to_camera_view(sc,R.cam,V((x*s,-z*s,y*s)))
  return [round(p.x,7),round(1-p.y,7),round(p.z,5)]
 # Metric film gate for the live masks, physical switches and engraved keys
 mapping={}
 for key,x,y,w,h,z in [('ball',-281,-205,198,198,56),('prop',95,-141,106,106,23),('cmd',95,-267,106,106,23),('alt',-107,-205,64,195,31),('rate',-35,-205,64,195,31),('clock',15,-54,263,34,27),('contact',-339,-54,120,31,24),('alert',-209,-54,119,31,24),('dsky',416,-133,139,185,24),('light',274,-131,129,161,13)]:
  mapping[key]=[pin(x+i*w/2,y+j*h/2,z) for i,j in [(-1,1),(1,1),(1,-1),(-1,-1)]]
 switches=[[a,pin(x/s,z/s,-y/s),t] for a,(x,y,z),t in anchors]
 for j,t in enumerate(['abort','throttle+','throttle-'] if c=='LM' else ['radio','view:dsky','view:systems']):
  x=-427-(67+j*103)*.961;d=52+(67+j*103)*.277
  text(x,-230,d,11,['ABORT','INCR','DECR'][j] if c=='LM' else ['VHF','PROG','SYS'][j],legend,.28)
  switches.append([t,pin(x,-230,d),t])
 json.dump([mapping,switches],open(R.work/(R.job+'.json'),'w'))
