import bpy,math,numpy as np
from mathutils import Matrix,Vector as V
from math import *
def arrayMesh(sc,name,v,f,m,smooth=False):
 mesh=bpy.data.meshes.new(name)
 mesh.vertices.add(len(v));mesh.vertices.foreach_set('co',v.ravel())
 mesh.loops.add(f.size);mesh.loops.foreach_set('vertex_index',f.ravel())
 mesh.polygons.add(len(f));mesh.polygons.foreach_set('loop_start',np.arange(0,f.size,f.shape[1],dtype='i'))
 if smooth:mesh.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
 mesh.update()
 mesh.materials.append(m)
 obj=bpy.data.objects.new(name,mesh);sc.collection.objects.link(obj)
 return obj
def soil(sc,rock=False):
 m=bpy.data.materials.new('Breccia' if rock else 'Mare • illuminated regolith')
 m.use_nodes=True;n=m.node_tree.nodes;L=m.node_tree.links.new
 p=n.get('Principled BSDF');p.inputs['Roughness'].default_value=.94;p.inputs['Specular IOR Level'].default_value=.145
 pos=n.new('ShaderNodeTexCoord').outputs['Object']
 def noise(f):
  t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=f;t.inputs['Detail'].default_value=5;t.inputs['Roughness'].default_value=.664
  L(pos,t.inputs['Vector']);return t.outputs[0]
 t=n.new('ShaderNodeMixRGB');L(noise(1.34),t.inputs[1]);L(noise(84),t.inputs[2])
 ramp=n.new('ShaderNodeValToRGB')
 for e,x,c in zip(ramp.color_ramp.elements,[.24,.759],[.052,.395] if not rock else [.025,.28]):
  e.position=x;e.color=(c,c*.976,c*.978,1)
 L(t.outputs[0],ramp.inputs[0]);L(ramp.outputs[0],p.inputs['Base Color'])
 for i,(freq,d) in enumerate([(18,.019),(141,.0035)]):
  b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.49;b.inputs['Distance'].default_value=d;L(noise(freq),b.inputs['Height'])
  if i:L(last,b.inputs['Normal'])
  last=b.outputs[0]
 L(last,p.inputs['Normal'])
 return m
def populate(R):
 job=R.job
 if job in ['cabin','console','cmdeck']:
  import cabinset
  return cabinset.build(R)
 reg=soil(R.sc)
 for j in (('survey_grid',) if job=='plain' else () if job in ('arrive','foot','lift') else ('dirt0','dirt1','dirt2','ejecta')):
  a=np.load(R.work/(j+'.npz'));arrayMesh(R.sc,j,a['v'],a['f'],reg if j!='ejecta' else soil(R.sc,True),True)
 R.sun.data.energy=9.3
 if job in ('atlas','plain'):
  R.aim((0,0,70),(0,0,0),(1,-.002,.192));R.cam.data.type='ORTHO';R.cam.data.ortho_scale=56 if job=='atlas' else 448;R.cam.rotation_euler=(0,0,0);R.sc.render.resolution_y=R.w
  return
 if job=='down':
  R.aim((7,-9,14),(-1,4,0),(1,.06,.192),5,27)
  return
 if job in ('horizon','survey','silence','base','land','gear','arrive','foot','lift','platform'):
  # Align pads on the locally measured incline. The slightly crushed foil meets the soil.
  rot=Matrix.Rotation(.054,4,'Y')@Matrix.Rotation(-1.32,4,'Z')
  a=R.load('Eagle',Matrix.Translation((0,0,-.026))@rot,select=lambda o: R.upper(o) if job=='lift' else (not R.upper(o)) if job=='platform' else True)
  if job in ('lift','platform'):
   R.aim((-12.7,-17.8,2.1),(0,0,4.2),(1,-.002,.274),0,44)
   return
  if job in ('horizon','survey','silence'):
   # Establish Tranquility Base, no equipment deployed before the EVA.
   if job=='horizon': R.aim((22.6,-23.9,1.15),(-5.4,-5.1,2.25),(1,-.002,.192),0,40)
   if job=='survey': R.aim((-8.8,-30.1,3.8),(6,-1.7,3.42),(1,-.002,.192),0,38)
   if job=='silence': R.aim((16.2,29.3,1.2),(6.1,-3.3,1.35),(1,-.002,.192),0,38)
   return
  if job=='land':
   for obj in a:obj.visible_camera=False
  if job in ('gear','foot'):
   R.aim((4.92,-8.66,.53),(.8,.5,1.56),(1,-.002,.192),1,42)
   return
 if job=='soil':R.aim((2.22,-23.33,.75),(-4,-9,-.99),(1,-.002,.246),-.3,36)
 else:R.aim((9.75,-24.3,2.4),(0,0,4.52),(1,-.002,.192),0,46)
