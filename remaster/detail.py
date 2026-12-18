from vehicles import *
def flag(c,a,w,name):
 l=w/1.9;R=Matrix.Rotation(a,3,'Z')
 red=mat(name+' vermilion',(.58,.018,.012),.12,.54);blue=mat(name+' canton',(.016,.039,.096),.1,.55)
 def rect(x,z,sx,sz,y,m): box(name,m,V(c)+R@V((x,y,z)),(sx,.0013,sz),a)
 for j in range(13):rect(0,(6-j)*l/13,w,l/13,-.003,red if j%2==0 else B.white)
 rect(-.3*w,3*l/13,.4*w,7*l/13,-.005,blue)
 for i in range(9):
  for j in range(6-i%2):rect((-.467+.067*j+.033*(i%2))*w,(5.8-.7*i)*l/13,w*.014,w*.014,-.0065,B.white)
def lmtrim():
 for ob in list(bpy.data.objects):
  if ob.name.startswith('pPlane'):bpy.data.objects.remove(ob,do_unlink=True)
 flag(loc(1.605,-pi/4,1.598),pi/4,.462,'LM • US flag')
 # MLI crease lines lie along the panel edges and bow with the tension in the blanket.
 for i in range(8):
  a=i*pi/4
  for k in range(6):
   u=rng.uniform(-.592,.592)
   p=loc(1.55,a,1.217)+loc(u,a+pi/2,0)
   q=loc(1.55,a,2.095)+loc(rng.uniform(-.588,.588),a+pi/2,0)
   mid=p.lerp(q,rng.uniform(.31,.67))+loc(.076,a,0)
   if i==7:continue
   for s in [-1,1]:
    face=[p,p.lerp(q,.55)+loc(.009,a,0)+loc(.097*s,a+pi/2,0),q,mid]
    patch('LM • MLI pleat',foil,face)
 for x in [-1.13,1.13]:wire('LM • antenna brackets',B.steel,(x*.8,.86,4.125),(x,1.04,4.44),(x*.95,.87,3.98),r=.012)
 # Head-on batten strips in the descent stage bays
 for j in (0,1,2,3,4,5,6,7):
  a=tau*j/8
  for u in (-.589,.59):
   p=loc(1.56,a,1.086)+loc(u,a+pi/2,0);q=p+V((0,0,1.19))
   for k in range(5):rod('LM • MLI buttons',B.alu,p.lerp(q,(k+.1)/5),p.lerp(q,(k+.1)/5)+loc(.01,a,0),.011,8)
 for a in [pi/4,3*pi/4,5*pi/4]:
  for off in [-.283,.14,.302]:
   x=loc(1.658,a,1.587)+loc(off,a+pi/2,0)
   box('LM • MESA tie',B.steel,x,(.022,.025,.62),a)
   fast('LM • MESA bolts',x+V((0,0,-.27)),x+V((0,0,.27)),loc(1,a,0),11)
