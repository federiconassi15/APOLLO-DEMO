"""Compress lit hardware into grouped, indexed Y-up meshes for the software renderer."""
import bpy,numpy as np,struct,math,json,bmesh
from mathutils import Vector
from pathlib import Path
from collections import defaultdict
root=Path(__file__).resolve().parents[1]
P=root/'site/assets'
def classify(name,o,z):
 n=o.name
 if name=='Eagle':
  if n.startswith('group31') or any(t in n for t in ['strut','oleo','landing','gear','probe sockets','diagonal','polySurfa1']):return 'Landing gear and pads',[-1,-1.7,.65],0
  if 'DPS' in n or n in ('group13 p2','group13 pC'):return 'Descent engine',[0,-2.83,0],0
  if any(t in n for t in ['MLI','MESA','bay','equipment','US flag']):return 'Insulation and equipment bays',[1.48,-.52,.46],0
  if 'group13' in n or 'RCS' in n:return 'Reaction control quads',[1.78,1.56,0],1
  if any(t in n for t in ['drogue','latch','antenna','group51','polySurfa3','polySurfa4','VHF']):return 'Rendezvous and communications',[0,2.95,0],1
  if 'window' in n or 'pane' in n or 'hatch' in n or 'glare' in n:return 'Forward hatch and glazing',[0,1.15,1.64],1
  if z<3.19:return 'Descent stage',[-.7,-.64,0],0
  return 'Ascent stage and cabin',[0,1.15,0],1
 if name=='Columbia':
  if n.startswith('CM'):
   if 'drogue' in n or 'latch' in n or 'probe' in n or 'tunnel' in n:return 'Probe and docking tunnel',[0,2.37,0],1
   if 'ablator' in n:return 'Ablative heat shield',[0,.39,0],1
   return 'Command module and hatch',[0,1.24,0],1
  if 'SPS' in n or 'bands' in n or 'lines' in n:return 'Service propulsion system',[0,-2,0],0
  if any(s in n for s in ['band','boom']):return 'High-gain antenna',[1.47,-1.5,0],0
  if any(s in n for s in ['quad','R-4D','throat']):return 'Reaction control quads',[1.17,.54,0],0
  return 'Service module and radiators',[0,-.8,0],0
 return ('S-IC and F-1 engines',[0,-17,0],0) if z<42.4 else ('S-II and interstage',[0,0,0],0) if z<68.33 else ('S-IVB and adapter',[0,13,0],0) if z<89 else ('CSM and escape tower',[0,23,0],0)
def export(name,key):
 bpy.ops.wm.open_mainfile(filepath=str(root/'work/v2'/(name+'.blend')))
 groups=defaultdict(list)
 dg=bpy.context.evaluated_depsgraph_get()
 rng=np.random.default_rng(42)
 for o in list(bpy.context.scene.objects):
  if o.type!='MESH':continue
  if name=='AS-506' and ('Fasteners' in o.name or 'Canton field' in o.name):continue
  if o.name.startswith('CM • metallized tape'):pass
  cnt=len(o.data.polygons)
  if cnt>90:
   m=o.modifiers.new('Flight budget','DECIMATE');m.ratio=.105 if cnt>2000 else .19
   if 'MLI' in o.name:m.ratio=.061
   if o.name in ('polySurfac','AS-506 airframe','SM • NASA service section'):m.ratio=.79 if name=='Eagle' else .43
  if 'stiffeners' in o.name and 'DPS' in o.name:continue
  if cnt>90:dg.update()
  m=o.evaluated_get(dg).data;m.calc_loop_triangles()
  if not len(m.loop_triangles):continue
  mats=[]
  for a in m.materials:
   p=a.node_tree.nodes.get('Principled BSDF') if a.use_nodes else None
   col=p.inputs['Base Color'].default_value[:3] if p else a.diffuse_color[:3]
   metal=p.inputs['Metallic'].default_value if p else 0
   kind=1 if metal>.55 else 0
   if any(x in a.name for x in ('Kapton','tape','polyester','H-film','Gold')):kind=9
   if 'silica' in a.name:kind=7
   if 'NASA service' in o.name:col=(.53,.54,.541);kind=1
   mats.append((tuple(max(.02,min(.97,x**.51)) for x in col),kind))
  xyz=np.array([v.co[:] for v in m.vertices])
  xyz=xyz[:,[0,2,1]];xyz[:,2]*=-1
  if name=='Columbia':xyz[:,1]+=2.69
  if name=='Eagle' and 'LM • RCS heat' in o.name:pass
  if name=='Eagle' and 'LM • shield stays' in o.name:pass
  if name=='Eagle' and o.name=='pCylinder1':continue
  xyz=np.round(xyz* (250 if name=='AS-506' else 3400)).astype('<i2')
  group=classify(name,o,np.mean(xyz[:,1])/3400)
  for t in m.loop_triangles:
   a,b,c=t.vertices;vs=xyz[[a,b,c]]
   col,k=mats[t.material_index]
   if name=='AS-506':group=classify(name,o,sum(int(i) for i in vs[:,1])/750)
   n=t.normal
   if abs(n.x)+abs(n.y)+abs(n.z)<.16:continue
   nm=(round(n.x*127),round(n.z*127),round(-n.y*127))
   # Per-facet micro-variation for MLI. Other materials share the same paint batch.
   factor=.75+.31*rng.random() if k==9 else 1
   color=[round(x*242*factor) for x in col]
   groups[group[0]].append((vs,nm,color,k,group))
 out=bytearray();meta=[]
 for title,faces in groups.items():
  g=faces[0][4];meta.append([title,*g[1:],len(faces)])
  for vs,nm,col,k,_ in faces:out+=vs.tobytes()+struct.pack('3b4B',*nm,*col,k)
 head=json.dumps([250 if name=='AS-506' else 3400,meta],separators=(',',':'),ensure_ascii=True).encode()
 (P/(key+'.mesh')).write_bytes(struct.pack('<I',len(head))+head+out)
 print(name,len(out)//25,len(out),flush=True)
for name,key in [('Eagle','lm'),('Columbia','csm'),('AS-506','saturn')]:export(name,key)
