import {M,RY,RX,RZ,TAU,clamp,sin,cos} from './geometry.mjs?v=3067a3dc3354'
import {G,R,MU,create,ground,step} from './flight.mjs?v=3067a3dc3354'

// A shared landing site. The practice rover and co-orbiting suit are separate
// activities and are deliberately excluded from the Apollo 11 sequence.
export function expedition(activity='walk',mission=false){
 let s=create(9)
 Object.assign(s,{activity,mission,run:true,helmet:false,light:.26,zoom:1,speed:0,drift:0,steer:0,tracks:[],particles:[],stones:[],foot:null})
 if(activity==='walk'){s.yaw=-.978;s.look=-.096;if(mission)s.light=.198}
 if(activity==='rover'){
   s.x=12;s.z=20;s.yaw=-.72;s.look=-.21;s.y=ground(s.x,s.z);s.heading=s.yaw+.49
 }
 if(activity==='space')Object.assign(s,{x:-2,y:3.71,z:12.4,yaw:-.151,look:-.313,tether:true})
 if(activity==='moon')Object.assign(s,{lon:.19,lat:-.078,phase:1.13})
 return s
}
const axis=(k,a,b)=>(k[a]||0)-(k[b]||0)
function drive(s,k,h){
 let throttle=axis(k,'forward','back'),turn=axis(k,'right','left')
 let dx=sin(s.heading),dz=-cos(s.heading)
 if(!s.alt){
   let grade=(ground(s.x+dx,s.z+dz)-ground(s.x-dx,s.z-dz))*.5
   let drag=(k.brake?1.13:!throttle&&Math.abs(s.speed)<.02?.41:.046+.004*s.speed*s.speed)*h
   s.speed+=clamp((k.brake?0:throttle*1.04)-G*grade,-1.3,1.3)*h
   s.speed=clamp(s.speed-Math.sign(s.speed)*Math.min(drag,Math.abs(s.speed)),-2.14,5.25)
   s.steer+=clamp(turn-s.steer,-h*3,h*3)
   let rate=clamp(s.steer*s.speed*.32,-1.27/Math.max(1,Math.abs(s.speed)),1.27/Math.max(1,Math.abs(s.speed)))
   s.heading+=rate*h;s.yaw+=rate*h
   s.vx=s.speed*dx;s.vz=s.speed*dz;s.vy=s.speed*grade
 }
 const x=s.x+s.vx*h,z=s.z+s.vz*h
 if(Math.hypot(x,z)>4.4&&Math.hypot(x,z)<926){s.x=x;s.z=z}
 else{s.speed=s.vx=s.vz=0}
 const base=ground(s.x,s.z)
 s.y+=h*(s.vy-.5*G*h);s.vy-=G*h
 if(s.y<base+.018&&s.vy<.45){s.y=base;s.vy=0}
 s.alt=Math.max(0,s.y-base);s.y=Math.max(s.y,base)
 s.odometer=(s.odometer||0)+s.speed*h
 if(!s.alt&&(!s.tracks.length||Math.abs(s.odometer-s.tracks.at(-1).d)>.17)){
    s.tracks.push({x:s.x-dx,z:s.z-dz,a:s.heading,d:s.odometer})
    if(s.tracks.length>420)s.tracks.shift()
    if(Math.abs(s.speed)>.5)for(let side of [-1,1])spray(s,s.x-dx+side*.83*cos(s.heading),s.z-dz+side*.83*sin(s.heading),5,.44)
 }
}

// Linearised relative motion in a circular lunar orbit. Coordinates are
// along-track, radial-out, cross-track. No aerodynamic damping or lift.
export const csmMatrix=M(RZ(-.99),RY(-.68),RX(.19))
export const meanMotion=Math.sqrt(MU/(R+110000)**3)
function drift(s,k,h){
 let f=axis(k,'forward','back'),r=axis(k,'right','left'),u=axis(k,'up','down'),n=meanMotion
 let a=.58*h/Math.max(1,Math.hypot(f,r,u))
 let vx=s.vx,vy=s.vy,c=cos(s.look),d=sin(s.look),p=sin(s.yaw),q=cos(s.yaw)
 s.vx+=a*(r*q+p*(c*f-d*u))-2*n*vy*h
 s.vy+=a*(f*d+u*c)+(2*n*vx+3*n*n*s.y)*h
 s.vz+=a*(r*p-q*(c*f-d*u))-n*n*s.z*h
 if(k.brake){
   let scale=Math.max(0,1-.94*h/Math.max(.00001,Math.hypot(s.vx,s.vy,s.vz)))
   s.vx*=scale;s.vy*=scale;s.vz*=scale
 }
 s.x+=s.vx*h;s.y+=s.vy*h;s.z+=s.vz*h
 // A 21 m line pays out freely. Once taut it removes only the outward
 // velocity so tangential motion remains possible.
 if(s.tether){
   const x=s.x-1.42,y=s.y-1.17,z=s.z-.75,L=Math.hypot(x,y,z)
   if(L>21){
     let rate=Math.max(0,(x*s.vx+y*s.vy+z*s.vz)/L)
     s.vx-=x*rate/L;s.vy-=y*rate/L;s.vz-=z*rate/L
     s.x-=x*(1-21/L);s.y-=y*(1-21/L);s.z-=z*(1-21/L)
   }
 }
 // Resolve contact in the same inclined reference frame as the rendered ship.
 // The conservative ellipsoid includes the suit's radius and telescope clearance.
 let matrix=csmMatrix,x=s.x+matrix[4]*1.47,y=s.y+matrix[5]*1.47,z=s.z+matrix[6]*1.47
 let axial=matrix[4]*x+matrix[5]*y+matrix[6]*z
 let squash=1-(2.94/5.86)**2
 let dist=Math.sqrt(Math.max(0,x*x+y*y+z*z-squash*axial*axial))
 if(dist<1e-8){z=dist=.001;axial=matrix[6]*z}
 if(dist<2.94){
   let u=x-squash*axial*matrix[4],v=y-squash*axial*matrix[5],w=z-squash*axial*matrix[6]
   let f=Math.min(0,(s.vx*u+s.vy*v+s.vz*w)/(u*u+v*v+w*w))
   s.vx-=u*f;s.vy-=v*f;s.vz-=w*f
   let d=2.94/dist-1;s.x+=x*d;s.y+=y*d;s.z+=z*d
 }

}
function spray(s,x,z,count,v){
 let y=ground(x,z)+.04
 for(let i=0;i<count;i++){
   let t=Math.random()*TAU,r=Math.random()*.62
   s.particles.push({x:x+r*.12*cos(t),z:z+r*.12*sin(t),y,vx:r*cos(t)-.23*s.vx,vy:v*(.24+Math.random()),vz:r*sin(t)-.23*s.vz})
 }
 if(s.particles.length>220)s.particles.splice(0,s.particles.length-220)
}
export function toss(s){
 if(s.activity!=='walk')return
 let a=clamp(.54+s.look,-.38,1.36),v=4.2
 s.stones.push({x:s.x+sin(s.yaw)*.47,y:s.y+1.31,z:s.z-cos(s.yaw)*.47,vx:s.vx+sin(s.yaw)*v*cos(a),vy:s.vy+v*sin(a),vz:s.vz-cos(s.yaw)*v*cos(a),stone:true})
 if(s.stones.length>24)s.stones.shift()
}
export function tick(s,k,h){
 let mode=s.activity
 s.look=clamp(s.look+axis(k,'tiltUp','tiltDown')*1.32*h,-1.26,1.39)
 s.yaw+=axis(k,'turnRight','turnLeft')*1.48*h
 if(mode==='moon'){
   s.lon+=(axis(k,'right','left')+axis(k,'turnRight','turnLeft'))*h/s.zoom
   s.lat=clamp(s.lat+axis(k,'forward','back')*h/s.zoom,-1.55,1.55)
   return
 }
 if(mode==='walk'){
   step(s,k,h)
   let foot=s.footprints.at(-1)
   if(foot&&s.foot!==foot){
     s.foot=foot
     if(s.t>.05)spray(s,foot.x,foot.z,foot.impact?48:13,foot.impact?.74:.39)
   }
 }else{
   s.t+=h
   if(mode==='space'){drift(s,k,h);return}
   drive(s,k,h)
 }
 for(let list of [s.particles,s.stones])for(let i=list.length-1;i>=0;i--){
   let p=list[i];if(p.still)continue
   p.x+=p.vx*h;p.z+=p.vz*h;p.y+=p.vy*h-.5*G*h*h;p.vy-=G*h
   let floor=ground(p.x,p.z)+(p.stone?.058:0)
   if(p.y<=floor){
     if(!p.stone){list.splice(i,1);continue}
     p.y=floor;p.vy*=-.36;p.vx*=.61;p.vz*=.61
     spray(s,p.x,p.z,9,.31)
     if(p.vy<.18)p.still=true
   }
 }
}
