"""Blender 4.3.2 • import the metre-scale exhibit, isolate the base, save and render."""
import bpy, math, os, sys
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath('output2/Apollo-11-Remastered.glb'))
sc=bpy.context.scene
assert sum(o.type=='MESH' for o in sc.objects)==145
store=bpy.data.collections.new('02 • Other hardware • toggle for inspection')
sc.collection.children.link(store)
base=bpy.data.collections.new('01 • Tranquility Base')
sc.collection.children.link(base)
for ob in list(sc.objects):
 root=ob
 while root.parent and root.parent.parent: root=root.parent
 if root.name.startswith(('CSM-107','SA-506','Launch complex','Interior','Earth landing')):
  coll=store
 else:coll=base
 for old in list(ob.users_collection):old.objects.unlink(ob)
 coll.objects.link(ob)
store.hide_render=True
store.hide_viewport=True
for mat in bpy.data.materials:
 mat.use_backface_culling=False
 if not mat.use_nodes:continue
 nt=mat.node_tree
 b=next((x for x in nt.nodes if x.type=='BSDF_PRINCIPLED'),None)
 if not b:continue
 if mat.name.startswith(('Blanket','Regolith','Basalt','Paint')):
  rock=mat.name.startswith(('Regolith','Basalt'))
  cloth=mat.name.startswith('Blanket')
  tex=nt.nodes.new('ShaderNodeTexCoord');tex.location=(-970,-390)
  noise=nt.nodes.new('ShaderNodeTexNoise');noise.location=(-695,-340)
  noise.inputs['Scale'].default_value=16 if rock else 32 if cloth else 230
  noise.inputs['Detail'].default_value=5.1
  noise.inputs['Roughness'].default_value=.69
  bump=nt.nodes.new('ShaderNodeBump');bump.location=(-375,-335)
  bump.inputs['Strength'].default_value=.86 if rock else .79 if cloth else .15
  bump.inputs['Distance'].default_value=.029 if rock else .018 if cloth else .0012
  nt.links.new(tex.outputs['Object'],noise.inputs['Vector']);nt.links.new(noise.outputs['Fac'],bump.inputs['Height']);nt.links.new(bump.outputs['Normal'],b.inputs['Normal'])
  if rock:
   b.inputs['Base Color'].default_value=(.24,.23,.22,1)
   if b.inputs['Base Color'].links:nt.links.remove(b.inputs['Base Color'].links[0])
   r=nt.nodes.new('ShaderNodeValToRGB');r.location=(-410,285)
   r.color_ramp.elements[0].position=.26;r.color_ramp.elements[0].color=(.055,.052,.049,1)
   r.color_ramp.elements[1].position=.81;r.color_ramp.elements[1].color=(.402,.396,.39,1)
   nt.links.new(noise.outputs['Fac'],r.inputs['Fac']);nt.links.new(r.outputs['Color'],b.inputs['Base Color'])
sc.world=bpy.data.worlds.new('Vacuum')
sc.world.use_nodes=True
sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.0005,.0005,.00064,1)
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.light_add(type='SUN',location=(80,4,19))
sun=bpy.context.object;sun.name='Sun • EVA';sun.data.energy=10.4;sun.data.angle=math.radians(.53);aim(sun,(0,0,0))
bpy.ops.object.camera_add(location=(-17.8,-14.4,2.66))
cam=bpy.context.object;cam.data.lens=36;cam.data.clip_end=4000;cam.name='Sea of Tranquility • still camera';aim(cam,(-3.3,0.68,2.79));sc.camera=cam
sc.render.engine='CYCLES';sc.cycles.samples=6;sc.cycles.use_denoising=False;sc.cycles.max_bounces=4
sc.render.resolution_x=1920;sc.render.resolution_y=1080;sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG';sc.render.filepath='//Tranquility-Base.png'
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':area.spaces.active.region_3d.view_perspective='CAMERA'
bpy.ops.object.select_all(action='DESELECT')
sc.cycles.samples=64
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('output2/Tranquility-Base.blend'),compress=True)
sc.cycles.samples=int(os.getenv("SAMPLES",6))
sc.render.filepath=os.path.abspath('work/beauty.png')
bpy.ops.render.render(write_still=True)
