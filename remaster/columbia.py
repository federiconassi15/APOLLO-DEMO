import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from vehicles import *
import detail
B.init('Apollo-Soyuz');helpers()
import vehicles as U
o=next(o for o in bpy.data.objects if o.type=='MESH')
g=o.data
mesh=bmesh.new();mesh.from_mesh(g)
bmesh.ops.delete(mesh,geom=[f for f in mesh.faces if f.material_index not in [12,14,16,17]],context='FACES')
mesh.to_mesh(g);mesh.free()
o.parent=None;o.matrix_world=Matrix.Identity(4)
g.transform(Matrix.Scale(1.956/2.562,4)@Matrix.Rotation(-pi/2,4,'Y')@Matrix.Translation((.4197,-.026825,-.22945)))
for i in [12,14,16,17]:
 a=g.materials[i]
 if i==12:setmat(a,None,.42,.49)
 else:setmat(a,(.32,.30,.27),.77,.355)
o.name='SM • NASA service section'
# forward +Z, tip datum 0. Ablative aft cap nests in support collar
profile('CM • ablator',B.insul,[(-2.218,1.944),(-2.28,1.93),(-2.36,1.75),(-2.50,1.36),(-2.61,.918),(-2.68,.37),(-2.7,0)],164)
for j in range(124):
 a=tau*j/124
 m=mat('CM film '+str(j),(.67,.638,.575),.968,rng.uniform(.117,.246));bump(m,93,.00095,.19,2)
 profile('CM • metallized tape',m,[(-2.296,1.91),(-2.261,1.952),(-2.219,1.954),(-.216,.717),(-.12,.638),(-.067,.506)],3,a=a,w=.05053)
for z,r,h,d,m in [(-2.275,1.96,.021,.015,B.steel),(-2.233,1.957,.009,.014,B.alu),(-2.194,1.947,.009,.021,B.alu),(-.216,.731,.019,.027,B.alu),(-.064,.53,.029,.035,U.chrome),(-.054,.497,.07,.092,B.steel),(-.027,.511,.014,.025,B.alu)]:
 ring('CM • joints',m,z,r,h,d,146)
profile('CM • forward tunnel',U.carbon,[(-.19,.695),(-.048,.491),(-.052,0)])
for j in range(12):
 a=tau*j/12
 tab('CM • latches',B.alu,.534,a,-.061,.12,.099,.062,5)
 tab('CM • ablator clamps',B.steel,1.954,a,-2.16,.031,.087,.07,6)
for j in range(3):
 a=tau*j/3
 rod('CM • capture probe',B.alu,loc(.431,a,-.12),loc(.09,a,.135),.025,12)
profile('CM • capture probe',B.steel,[(-.15,.167),(.127,.154),(.166,.094),(.48,.082),(.52,.051),(.53,0)])
for a in [-2.64,-2.043,-1.099,-.508]:
 for i in range(3):
  z=-1.477 if a in [-2.64,-.508] else -.873
  u=.145-.019*i;w=.145-.016*i
  R=lambda b:1.955-1.239*(b+2.219)/2.003+.015+.007*i
  profile('CM • glazing',[B.alu,U.seal,B.glass][i],[(z-w,R(z-w)),(z+w,R(z+w))],7,a=a-u,w=2*u)
for i in range(4):
 z=-1.439;h=.435-i*.04;w=.312-i*.025
 R=lambda b:1.955-1.239*(b+2.219)/2.003+.013+.005*i
 profile('CM • side hatch',[B.steel,B.alu,U.seam,U.chrome][i],[(z-h,R(z-h)),(z+h,R(z+h))],15,a=-pi/2-w,w=2*w)
for i in range(3):
 z=-1.32;h=.141-i*.019;w=.087-i*.01
 profile('CM • hatch pane',[B.alu,U.seal,B.glass][i],[(z-h,R(z-h)+.01+i*.005),(z+h,R(z+h)+.01+i*.005)],9,a=-pi/2-w,w=2*w)
for j in range(18):
 a=tau*j/18
 tab('CM • insets',B.insul,1.920,a,-2.127,.036,.054,.04)
 tab('CM • cooling slots',B.steel,1.792,a,-1.936,.009,.029,.035)
for z in [-2.34,-2.41,-2.465,-2.522,-3.29,-3.361,-3.42,-3.8,-5.95,-6.03,-6.43,-6.891,-7.07,-7.115]:
 r=1.961
 ring('SM • frames',B.steel,z,r,.011,.036,172)
 ring('SM • gasket',B.white,z+.014,r+.001,.012,.02,172)
 for j in range(60):tab('SM • fittings',B.alu,1.966,j*tau/60,z,.014,.03,.008,2)
for j in range(6):
 a=tau*j/6
 tab('SM • sector rail',B.steel,1.97,a,-4.76,.014,4.52,.048)
 for i in range(23):tab('SM • panel screw',B.alu,1.979,a,-2.58-i*.193,.011,.029,.016,2)
 for band,z in enumerate([-3.029,-6.461]):
  if (j+band)%3==0:continue
  for i in range(25):
   az=a+.162+.028*i
   tab('SM • radiator',B.white,1.974,az,z,.027,.79,.023,3)
   rod('SM • fin',B.white,loc(1.974,az,z-.365),loc(1.974,az,z+.365),.008,6)
for j in range(4):
 a=j*tau/4+.26
 c=loc(2.033,a,-3.696)
 box('SM • quad mount',U.mylar,c,(.385,.43,.365),a)
 for d in [loc(1,a+pi/2,0),loc(1,a-pi/2,0),V((0,0,1)),V((0,0,-1))]:
  p=c+loc(.133,a,0)
  profile('SM • R-4D',B.warm,[(.17,.063),(.223,.066),(.253,.041),(.323,.079),(.404,.093),(.404,.087),(.287,.047),(.274,0)],32,p,d)
  profile('SM • throat',U.seal,[(.388,.085),(.26,.021),(.26,0)],32,p,d)
 for i in [-1,1]:
  wire('SM • feed',U.tape,loc(1.966,a+i*.119,-4.33),loc(2.03,a+i*.119,-4.258),loc(2.075,a+i*.1,-3.79),r=.017)
for a in [-pi/2,pi/2]:
 detail.flag(loc(1.989,a,-4.742),a+pi/2,.686,'SM • US flag')
 for i in [-1,1]:
  for j in range(3):tab('SM • umbilical',B.steel,1.979,a+i*.29,-4.31-.093*j,.069,.055,.025,5)
# SPS thrust chamber and high expansion-ratio skirt
profile('SM • SPS',B.warm,[(-7.021,.285),(-7.285,.38),(-7.858,.814),(-8.415,1.021),(-9.01,1.142),(-9.027,1.114),(-8.42,1.008),(-7.884,.788),(-7.418,.428),(-7.29,0)],112)
for j in range(38):
 t=j/38
 ring('SM • columbium bands',B.steel,-8.41-t*.604,1.032+.119*t,.009,.013)
for j in range(24):
 a=tau*j/24
 wire('SM • lines',B.alu,loc(.89,a,-7.13),loc(.74,a,-7.365),loc(.74,a+.086,-7.684),r=.017)
# steerable S-band group
p=V((1.94,.18,-7.71))
rod('SM • antenna boom',B.alu,V((1.48,.18,-6.9)),p,.037)
for j in range(4):
 d=V((.688,-.4,-.563)).normalized();v=d.orthogonal().normalized();w=d.cross(v)
 c=p+(v*(j%2-.5)+w*(j//2-.5))*.852
 rod('SM • boom',B.steel,p,c,.017)
 profile('SM • S-band',B.white,[(.072*(i/8)**2,.394*i/8) for i in range(9)],56,c,d)
 rod('SM • feed',B.alu,c,c+d*.199,.01)
finish('Columbia')
