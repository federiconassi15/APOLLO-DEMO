import {Mesh,pt,rad,PI,TAU,sin,cos,clamp,smooth,I,add,sub,mul,dot,M,T,RY,RX,RZ,pivot,camera,screen} from './geometry.mjs?v=3067a3dc3354'
import {csmMatrix} from './expedition.mjs?v=3067a3dc3354'
import {accelerated} from './acceleration.mjs?v=3067a3dc3354'
import {Optics} from './raster.mjs?v=3067a3dc3354'
import {landform,ejecta} from './lunar.mjs?v=3067a3dc3354'
import {ground} from './flight.mjs?v=3067a3dc3354'
import {globe} from './scene.mjs?v=3067a3dc3354'

const LM=RY(-1.34)
function motion(s,riding,space){
 const speed=Math.hypot(s.vx,s.vz)
 let phase=(s.odometer||0)*PI/.53,wave=sin(phase)*clamp(speed/.91),jump=s.alt>0
 let lean=riding?0:space?.19:jump?.16:.053+.075*speed
 let bounce=riding||space||jump?0:.034*(cos(2*phase)-1)*clamp(speed/.9)
 if(!riding&&!space&&s.landed)bounce-=.064*sin(clamp((s.t-s.landed)/.33)*PI)
 const m=space?M(T(s.x,s.y-.98,s.z),RY(PI-s.yaw+.42),pivot([0,.98,0],M(RZ(.31+sin(s.t*.43)*.048),RX(lean-s.look*.24)))):M(T(s.x,s.y+bounce,s.z),RY(PI-s.yaw),pivot([0,.86,0],RX(lean)))
 let pose=p=>{
   let d=p.group.endsWith('-1')?-1:1
   let angle=riding?-1.42:space?-.61+d*.26+.135*sin(s.t*.61):jump?-.34-d*.34:d*.58*wave-.104+d*.109
   let hip=pivot([d*.155,.776,0],RX(angle))
   if(p.group.startsWith('arm'))return pivot([d*.289,1.33,0],M(RZ(d*(space?.52:jump?.35:riding?-.29:.007)),RX(riding?-.95:space?-.57+.27*d+.081*sin(s.t*.8+d):jump?-.31+d*.37:-d*.36*wave-.28+d*.17)))
   if(p.group.startsWith('leg'))return hip
   if(p.group.startsWith('shin')){
     let knee=riding?1.32:space?.93+d*.31:jump?.69:.11+clamp(-cos(phase)*d)*.6*clamp(speed)
     return M(hip,pivot([d*.155,.42,0],RX(knee)))
   }
   return I
 }
 return {m,pose}
}
function setView(s,aspect,space,rover){
 let look=s.look,yaw=s.yaw
 const dir=[sin(yaw)*cos(look),sin(look),-cos(yaw)*cos(look)]
 const lens=(aspect<.83?.56:.873)*s.zoom,move=Math.min(1,Math.hypot(s.vx,s.vz))
 if(s.helmet){
   let bob=!s.alt&&!space&&!rover?.024*sin((s.odometer||0)*TAU/.53)*move:0
   let pos=[s.x,s.y+(rover?1.562:space?.67:1.643)+bob,s.z]
   if(rover)pos=add(pos,[-.3*cos(s.heading),0,-.3*sin(s.heading)])
   return camera({at:add(pos,dir),az:-yaw,el:-look,span:1/lens,lens},aspect)
 }
 let distance=rover?6.92:space?4.7:4.29
 let side=(aspect<.81?.54:1)*(rover?.32:space?1.55:1.36)
 let at=add([s.x,s.y+(rover?1.22:space?.68:1.48),s.z],[side*cos(yaw),0,side*sin(yaw)])
 const eye=sub(at,mul(dir,distance))
 if(!space)look=Math.min(look,Math.asin(clamp((at[1]-ground(eye[0],eye[2])-.27)/distance,-.97,.97)))
 return camera({at,az:-yaw,el:-look,span:distance/lens,lens},aspect)
}
function roverPose(s){
  const dx=sin(s.heading),dz=-cos(s.heading)
  const y=(u,v)=>ground(s.x+u*dx-v*dz,s.z+u*dz+v*dx)
  const pitch=Math.atan((y(-1,0)-y(1,0))*.5),bank=Math.atan((y(0,-.83)-y(0,.83))/1.66)
  return M(T(s.x,s.y,s.z),RY(PI-s.heading),RX(pitch),RZ(bank))
}
// In a hardware context the tread marks are small geometry strips. They use
// the same depth buffer as the landing gear and can disappear behind a ridge.
function treadMesh(s){
 let vertices=[],indices=[]
 function mark(a,x,z,width,length,count){
   const dx=cos(a),dz=sin(a)
   for(let j=0;j<count;j++){
     let start=vertices.length/13
     for(let q of [.06,.78])for(let u of [-width*.5,width*.5]){
       let v=length*((j+q)/count-.5),X=x+dx*u+dz*v,Z=z+dz*u-dx*v
       vertices.push(X,ground(X,Z)+.016,Z,0,1,0,.264,.251,.223,.97,14,0,0)
     }
     indices.push(start,start+1,start+2,start+2,start+1,start+3)
   }
 }
 for(let p of s.footprints)mark(p.a,p.x+.146*p.side*cos(p.a),p.z+.146*p.side*sin(p.a),.19,.373,9)
 for(let p of s.tracks)for(let side of [-.83,.83])mark(p.a,p.x+side*cos(p.a),p.z+side*sin(p.a),.214,.196,3)
 return {vertices:Float32Array.from(vertices),indices:Uint32Array.from(indices),parts:[{start:0,count:indices.length,group:'tracks'}]}
}
export function viewport(make,maps,moon){
 let r,marks,markID,land,rocks,key='',rockKey='',sunKey='',fixed,earth,bg=make(2,2),bgKey
 const fallback=()=>new Optics(make,maps.soil,maps.field,maps.plain)
 try{r=accelerated(make,maps)}catch{}
 if(!r)r=fallback()
 function paint(g,W,H,s,fast=false){
   const space=s.activity==='space',rover=s.activity==='rover',ratio=W/H,cam=setView(s,ratio,space,rover)
   const slope=s.light,sun=space?[-.71,.56,.59]:[1,slope,0]
   g.fillStyle='#010204';g.fillRect(0,0,W,H)
   if(s.activity==='moon'){
     moon.paint(g,W,H,{lon:s.lon,lat:s.lat,phase:s.phase,r:Math.min(W*.431,H*.385)*s.zoom,cy:H*.484})
     if(s.showBase){
       const lat=.67416*rad,delta=23.47314*rad-s.lon,r=Math.min(W*.431,H*.385)*s.zoom
       let x=cos(lat)*sin(delta),z=cos(lat)*cos(delta),y=sin(lat)
       if(y*sin(s.lat)+z*cos(s.lat)>0){
         let u=.5*W+r*x,v=.484*H-r*(y*cos(s.lat)-z*sin(s.lat)),d=Math.max(6,Math.min(W,H)*.017)
         g.save();g.strokeStyle='#ffb753';g.lineWidth=d*.18;g.shadowColor='#080504';g.shadowBlur=3
         g.beginPath();g.arc(u,v,d,0,TAU);g.moveTo(u+d,v);g.lineTo(u+2*d,v);g.moveTo(u-d,v);g.lineTo(u-2*d,v);g.stroke()
         g.fillStyle='#ffdf95';g.beginPath();g.arc(u,v,d*.195,0,TAU);g.fill();g.restore()
       }
     }
     return
   }
   const lens=cam.d/cam.span
   function point(p){
     let d=-dot(sub(p,cam.eye),cam.n)
     if(d<=.06)return null
     let [x,y]=screen(cam,p)
     if(x<0||y<0||x>=1||y>=1)return null
     let u=x*W,v=y*H
     if(r.z&&r.z[(v|0)*W+(u|0)]>1/Math.max(.001,d-.085))return null
     return [u,v,H*lens/d]
   }
   r.begin(cam,W,H,sun,space?.325:.364)
   let man=motion(s,rover,space)
   if(space){
     const lon=-1.24-.00089*s.t
     let tag=[W,H,s.look.toFixed(3),s.yaw.toFixed(3),lon.toFixed(3),s.zoom].join('/')
     if(tag!==bgKey){
       const scale=Math.min(1,(fast?620:1440)/Math.max(W,H))
       bg.width=Math.round(W*scale);bg.height=Math.round(H*scale)
       moon.sky(bg.getContext('2d'),bg.width,bg.height,cam,lon)
       bgKey=tag
     }
     g.drawImage(bg,0,0,W,H)
     if(!r.gpu)r.light=null
     if(s.tether){
       const anchor=[1.42,1.17,.75],end=pt(man.m,[-.27,.83,-.4]),delta=sub(end,anchor)
       let slack=Math.min(1.7,.19*(21-Math.hypot(...delta)))
       const curve=(u,v)=>add(add(anchor,mul(delta,u)),[slack*sin(u*PI)*v,-slack*sin(u*PI),slack*.67*sin(u*TAU)])
       let cable=new Mesh()
       cable.part('lead','Retractable line','','lead')
       cable.hose([anchor,curve(.18,-.21),curve(.4,.1),curve(.62,.42),curve(.83,.29),end],.015,'ivory',6,5)
       r.draw(cable.finish())
     }
     r.draw('csm',csmMatrix)
     if(!s.helmet){r.draw('suit',man.m,0,man.pose);r.draw('jetpack',man.m)}
   }else{
     let k=[Math.round(s.x/4),Math.round(s.z/4),slope].join('/'),rk=[Math.round(s.x/8),Math.round(s.z/8)].join('/')
     if(k!==key){land=landform(s.x,s.z,2,slope);key=k}
     if(rockKey!==rk){rocks=ejecta(s.x,s.z);rockKey=rk}
     let close=s.x*s.x+s.z*s.z<134**2
     let objects=s.items.filter(p=>p.type!=='sample').map(p=>[p.type,M(T(p.x,ground(p.x,p.z),p.z),RY(p.angle??-.42))])
     if(close)objects.unshift(['lm',s.mission?LM:RY(.21)])
     if(s.parked&&Math.hypot(s.parked.x-s.x,s.parked.z-s.z)<100)objects.push(['rover',roverPose(s.parked)])
     let sunID=k+'_'+s.items.length
     if(r.gpu||sunID!==sunKey){
       let x=Math.round(s.x/4)*4,z=Math.round(s.z/4)*4
       r.sunlight(x,ground(x,z),z,slope,1280,38)
       for(let [name,a] of objects)r.cast(name,a)
       r.cast(rocks)
       if(!r.gpu)fixed=r.light.D.slice()
       sunKey=sunID
     }else r.light.D.set(fixed)
     let car,axle
     if(rover){
       car=roverPose(s)
       axle=p=>p.hub?pivot(p.hub,M(RY(p.hub[2]>0?-s.steer*.46:0),RX((s.odometer||0)/.412))):I
       man.m=M(car,T(.312,.08,.092))
       r.cast('rover',car,axle)
     }
     r.cast('suit',man.m,man.pose)
     // Earth is high above the horizon at Tranquility Base.
     const home=point(add(cam.eye,[-406,912,44]))
     if(home){
       if(!earth)earth=globe(make,maps,true,256,.39)
       let a=Math.max(2,15.6*home[2]);g.drawImage(earth,home[0]-a,home[1]-a,2*a,2*a)
     }
     r.draw(land)
     r.draw(rocks)
     if(r.gpu&&(s.footprints.length||s.tracks.length)){
       let tag=[s.footprints.length,s.tracks.length,s.footprints.at(-1)?.t,s.tracks.at(-1)?.d].join(':')
       if(tag!==markID){marks=treadMesh(s);markID=tag}
       r.draw(marks)
     }
     for(let [name,m] of objects)r.draw(name,m)
     if(rover)r.draw('rover',car,0,axle)
     if(!s.helmet)r.draw('suit',man.m,0,man.pose)
   }
   if(!fast)r.contact()
   r.finish(g,W,H)
   if(!space){
     // Surface-aligned tracks with a depth test against the rendered terrain.
     function mark(a,x,z,width,length,boot){
       const dx=cos(a),dz=sin(a)
       const pos=(u,v)=>{
         let X=x+dx*u+dz*v,Z=z+dz*u-dx*v
         return point([X,ground(X,Z)+.012,Z])
       }
       let center=pos(0,0)
       if(!center||center[2]*width<1.1)return
       let A=pos(-width/2,-length/2),B=pos(width/2,-length/2),C=pos(width/2,length/2),D=pos(-width/2,length/2)
       if(!A||!B||!C||!D)return
       g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1]);g.lineTo(C[0],C[1]);g.lineTo(D[0],D[1]);g.closePath()
       g.fillStyle=boot?'#1917149c':'#17161165';g.fill()
       let n=boot?9:3
       g.lineWidth=Math.max(.45,center[2]*.013);g.strokeStyle='#e6dcc45c';g.beginPath()
       for(let j=0;j<n;j++){
         let v=length*((j+.5)/n-.5),L=pos(-.42*width,v),M=pos(.42*width,v)
         if(L&&M){g.moveTo(L[0],L[1]);g.lineTo(M[0],M[1])}
       }
       g.stroke()
     }
     if(!r.gpu)for(let p of s.footprints)mark(p.a,p.x+.146*p.side*cos(p.a),p.z+.146*p.side*sin(p.a),.19,.373,true)
     if(!r.gpu)for(let p of s.tracks)for(let side of [-.83,.83])mark(p.a,p.x+side*cos(p.a),p.z+side*sin(p.a),.214,.196,false)
     for(let p of s.particles){
       let q=point([p.x,p.y,p.z]);if(!q)continue
       let a=clamp(.009*q[2],.54,3.8)
       g.fillStyle='#ccc5b5a9';g.fillRect(q[0],q[1],a,a)
     }
     for(let p of s.stones){
       let q=point([p.x,p.y,p.z])
       const altitude=p.y-ground(p.x,p.z),x=p.x-altitude/slope,sh=point([x,ground(x,p.z)+.018,p.z])
       if(sh){g.beginPath();g.ellipse(sh[0],sh[1],.097*sh[2],.029*sh[2],0,0,TAU);g.fillStyle='#080809bb';g.fill()}
       if(!q)continue
       let a=Math.max(1,q[2]*.076),gr=g.createLinearGradient(q[0]-a*cos(s.yaw),q[1]+a,q[0]+a*cos(s.yaw),q[1]-a)
       gr.addColorStop(0,'#10100f');gr.addColorStop(.4,'#373633');gr.addColorStop(.52,'#938b7f');gr.addColorStop(1,'#e1dddb')
       g.fillStyle=gr;g.beginPath()
       for(let j=0;j<7;j++){let t=j*TAU/7+(p.still?0:s.t*3);g.lineTo(q[0]+cos(t)*a*(1+.12*sin(j*4)),q[1]+sin(t)*a*.79)}
       g.closePath();g.fill()
     }
     let flare=point(add(cam.eye,mul(sun,1000)))
     if(flare){
       let [u,v]=flare,d=H*.42,gr=g.createRadialGradient(u,v,0,u,v,d)
       for(let [t,col] of [[0,'#fff'],[.029,'#fff'],[.065,'#fffbed77'],[.24,'#ffefe634'],[1,'#fff0']])gr.addColorStop(t,col)
       g.fillStyle=gr;g.fillRect(0,0,W,H)
     }
   }
   const R=Math.hypot(W,H)*.52
   let vignette=g.createRadialGradient(.5*W,.5*H,.32*R,.5*W,.5*H,R)
   vignette.addColorStop(0,'#120e0600');vignette.addColorStop(.76,s.helmet?'#1e120c38':'#150d0811');vignette.addColorStop(1,s.helmet?'#050302f9':'#08070265')
   g.fillStyle=vignette;g.fillRect(0,0,W,H)
   return cam
 }
 function render(...args){
   if(!r.gpu)return paint(...args)
   try{
     if(!r.lost)return paint(...args)
   }catch(error){console.warn('Switching to software graphics',error)}
   r=fallback();sunKey=''
   return paint(...args)
 }
 return {get gpu(){return !!r.gpu},render,reset(){sunKey='';bgKey='';markID=null}}
}
