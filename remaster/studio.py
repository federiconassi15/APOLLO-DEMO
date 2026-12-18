from pathlib import Path
import bpy,sys,os
from mathutils import Vector as V, Matrix, Euler
from math import *
root=Path(__file__).resolve().parents[1]
work=root/'work/v2'
sys.path.insert(0,str(root/'remaster'))
args=sys.argv[sys.argv.index('--')+1:]
job=args[0];w=int(args[1]);samples=int(args[2])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.samples=samples;sc.cycles.use_denoising=False;sc.cycles.max_bounces=5;sc.cycles.diffuse_bounces=2;sc.cycles.glossy_bounces=3
sc.cycles.sample_clamp_indirect=4;sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.044
sc.render.film_transparent=True
sc.render.resolution_x=w;sc.render.resolution_y=round(w*.5625);sc.render.resolution_percentage=100;sc.render.image_settings.color_mode='RGBA';sc.render.image_settings.compression=36
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
sc.world=bpy.data.worlds.new("Bounce");sc.world.use_nodes=True
world=sc.world.node_tree
def bounce(top,bottom):
 n=world.nodes
 l=world.links.new
 sky=n.new('ShaderNodeTexCoord');sep=n.new('ShaderNodeSeparateXYZ');l(sky.outputs['Generated'],sep.inputs[0])
 ramp=n.new('ShaderNodeValToRGB')
 for e,p,c in zip(ramp.color_ramp.elements,[.01,.22],[top,bottom]):
  e.position=p;e.color=(*c,1)
 l(sep.outputs[2],ramp.inputs[0]);l(ramp.outputs[0],n.get('Background').inputs[0])
bounce((.002,.003,.006),(.129,.122,.114))
bpy.ops.object.light_add(type='SUN');sun=bpy.context.object;sun.data.energy=11;sun.data.angle=radians(.53);sun.data.color=(1,.974,.931)
bpy.ops.object.camera_add();cam=sc.camera=bpy.context.object;cam.data.lens=55;cam.data.clip_start=.025;cam.data.clip_end=5000
def aim(eye,at,s,roll=0,lens=55):
 cam.location=eye;cam.rotation_euler=((V(at)-V(eye)).to_track_quat('-Z','Y').to_matrix()@Matrix.Rotation(radians(roll),3,'Z')).to_euler()
 cam.data.lens=lens;sun.rotation_euler=(-V(s)).to_track_quat('-Z','Y').to_euler()
def load(n,transform=Matrix.Identity(4),select=lambda o:True):
 with bpy.data.libraries.load(str(work/(n+'.blend'))) as (src,dst):
  dst.objects=src.objects
 a=[]
 for o in dst.objects:
  if o.type=='MESH' and select(o):
   sc.collection.objects.link(o);o.matrix_world=transform@o.matrix_world;a.append(o)
 return a
def upper(o):
 lo=min(v[2] for v in o.bound_box);hi=max(v[2] for v in o.bound_box)
 return hi>4.21 or lo>3.204 and not o.name.startswith('LM • RCS heat') or (o.name.startswith('group13') and hi>3) or o.name in ('pCube27',)
def scene(job):
 if job in ['orbit','reverse','flight','rise','touch']:
  load('Eagle',select=upper if job=='rise' else lambda o:True)
  if job=='orbit':aim((6.4,-12.1,5.75),(.12,0,3.26),(1,-.38,.286),-17,26)
  if job=='reverse':aim((9,10,5.7),(0,0,3.3),(.22,.91,.44),-14,38)
  if job=='flight':aim((-7,-12.7,1.9),(0,0,3.2),(-.86,-.5,.196),0,27)
  if job=='rise':aim((8.1,-13.7,4.2),(.1,0,5.37),(.85,.155,.235),-8,52)
  if job=='touch':aim((10,-16,3.2),(0,0,3.6),(.9,-.22,.19),0,39)
 elif job in ['train','columbia','entry']:
  if job=='train':
   load('Eagle',select=lambda o:not o.name.startswith(('group31','LM • landing strut','LM • oleo','LM • probe','polySurfa1','LM • diagonal','LM • gear harness')))
   for o in sc.objects:
    if o.type=="MESH" and (o.name.startswith("LM • landing gear lock") or o.name.startswith("LM • shield stays")):o.hide_render=True
   for o in load("Eagle",select=lambda o:o.name.startswith(("group31 15","group31 16","group31 19","LM • landing strut","LM • oleo","polySurfa1","LM • gear harness","LM • diagonal"))):
    for v in o.data.vertices:
     p=v.co;r=hypot(p.x,p.y);w=max(0,1-p.z/3.14); rr=min(r,2.95)+.025*w
     if r>2.65:p.x*=rr/r;p.y*=rr/r
     p.z+=w*.105
   load('Columbia',Matrix.Translation((0,0,6.38))@Matrix.Rotation(pi,4,'X'))
   aim((15,-18,11.75),(0,0,7.44),(1,-.16,.54),-70,39)
  else:
   load('Columbia',select=lambda o:job!='entry' or o.name.startswith('CM •'))
   aim((9,-13,2.31),(0,0,-4),(-.71,-.64,.28),-63,39)
   if job=='entry':aim((5.42,-7.2,-4.1),(0,0,-1.47),(.7,-.5,.15),32,58)
 elif job=='booster':
  load('AS-506')
  aim((6,-14,49),(0,0,55),(-.2,-1,.4),-12,32)
 elif job in ['horizon','survey','silence','lift','platform','base','arrive','foot','gear','land','plain','atlas','valley','soil','cabin','console','down','cmdeck']:
  import sets
  sets.populate(sys.modules['__main__'])
scene(job)
if 'save' in args:
 bpy.ops.file.pack_all()
 bpy.ops.wm.save_as_mainfile(filepath=str(work/(job+'-lit.blend')),compress=True)
sc.view_layers[0].use_pass_z=True;sc.use_nodes=True
n=sc.node_tree.nodes;out=n.new("CompositorNodeOutputFile");out.base_path=str(work/"plates");out.file_slots[0].path=job+"-";out.format.file_format="OPEN_EXR";out.format.exr_codec="NONE";out.format.color_depth="32";sc.node_tree.links.new(n.get("Render Layers").outputs["Depth"],out.inputs[0])
sc.render.filepath=str(work/'plates'/(job+'.png'))
bpy.ops.render.render(write_still=True)
