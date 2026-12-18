import {clamp,smooth,mix,rad,sin,cos} from './geometry.mjs?v=3067a3dc3354'
import {terrainHeight} from './lunar.mjs?v=3067a3dc3354'
export const G=1.624, R=1737400, MU=4.90487e12, STEP=1/120
export const clock=t=>[t/3600,t/60%60,t%60].map((x,i)=>String(Math.floor(Math.max(0,x))).padStart(i?2:3,'0')).join(':')
export const chapter=[
 ['00:00:00','Liftoff','Kennedy Space Center','Release the hold-down arms and follow the first ascent.','Ignition'],
 ['00:11:49','Parking orbit','Low Earth orbit','Verify the S-IVB restart circuit before departure.','Arm restart'],
 ['02:44:16','Translunar injection','Earth departure','Fire the J-2 to raise the far side of the orbit.','Start burn'],
 ['03:17:05','Transposition','Spacecraft adapter','Separate Columbia, turn through 180° and capture Eagle.','Begin manoeuvre'],
 ['04:16:59','Coast','Cislunar space','Engage passive thermal control to spread the solar load.','Start slow roll'],
 ['75:49:50','Lunar orbit','Lunar far side','Brake behind the Moon with the service propulsion engine.','Insert into orbit'],
 ['100:12:00','Undocking','Sea of Tranquility','Release the docking latches and inspect the deployed landing gear.','Release Eagle'],
 ['102:33:05','Powered descent','Eagle • final approach','Fly the descent engine. Settle on all four pads near the landing mark.','Take control'],
 ['102:45:40','Tranquility Base','Lunar surface','Secure the descent engine, then enter the cabin or step outside.','Secure Eagle'],
 ['109:24:15','First steps','West of Little West crater','Survey the landing site. Collect a sample, raise the flag and set out experiments.','Begin EVA'],
 ['124:22:01','Lunar ascent','Tranquility Base','Separate the ascent stage. Pitch downrange and build orbital velocity.','Stage and lift'],
 ['128:03:00','Rendezvous','Lunar orbit','Align the probe and drogue, damp drift and approach at walking pace.','Begin approach'],
 ['135:23:42','Homeward','Trans-Earth injection','Restart the service engine for the journey back to Earth.','Start burn'],
 ['195:03:06','Entry interface','Earth atmosphere','Bank Columbia to manage lift. Release the drogues, then the main parachutes.','Enter atmosphere'],
 ['195:18:35','Splashdown','Pacific Ocean','Deploy the flotation collar and signal the recovery team.','Recover crew']
].map(([time,title,loc,brief,action],i)=>({time,title,loc,brief,action,i,met:time.split(':').reduce((a,v)=>a*60+Number(v),0)}))
export const modes=['Assisted','Simulation','Historical']
export const ground=(x,z)=>terrainHeight(x,z)
const norm=(x,z)=>Math.hypot(x,z)
const get=(k,a,b)=>Number(k[a]||0)-Number(k[b]||0)
// Seconds since GET 102:42:15, target feet above the site and westward speed
// in ft/s. Heights include interpolation between rounded crew calls. The
// terminal reference extends below ground to avoid a guidance hover.
export const approach=[[0,1780,125],[22,1040,99],[46,750,81],[56,600,74],[67,485,67],[91,300,47],[97,270,39],[112,250,19],[121,220,13],[129,200,11],[136,160,9],[145,120,9],[150,100,9],[159,75,6],[182,40,4],[186,30,4],[190,20,4],[199,10,1.3],[206,-.3,0]]
const ranges=approach.map(()=>0)
for(let j=approach.length-2;j>=0;j--){
 let [a,h,v]=approach[j],[b,,w]=approach[j+1]
 ranges[j]=ranges[j+1]+.5*(v+w)*(b-a)*.3048
}
function ref(t){
 let j=0;while(j<approach.length-2&&approach[j+1][0]<t)j++
 let [a,h,v]=approach[j],[b,k,w]=approach[j+1],f=clamp((t-a)/(b-a)),vx=mix(v,w,f)
 return {y:mix(h,k,f)*.3048,dy:(k-h)*.3048/(b-a),vx:-vx*.3048,ax:(v-w)*.3048/(b-a),x:ranges[j]-.5*(v+vx)*.3048*(b-a)*f}
}
export function create(i=7,mode=0){
 let s={i,mode,met:chapter[i].met,t:0,run:false,result:'',reason:'',x:0,z:0,y:0,alt:0,vx:0,vz:0,vy:0,pitch:0,yaw:0,roll:0,wp:0,wr:0,wy:0,
 fuel:0,maxFuel:0,rcsFuel:112,throttle:0,alarm:'',program:i===7?'66':'00',engine:true,rcs:true,lights:true,radio:true,radar:true,contact:false,gear:0,focus:false,events:[],phase:0,items:[],footprints:[],assist:mode===0,bank:0,q:0,peak:0,heat:0,brake:false}
 if(i===7){
   let hist=mode===2
   Object.assign(s,{x:hist?ranges[0]:-13,z:hist?78:7,alt:hist?1780*.3048:mode?150:92,vx:hist?-125*.3048:1.6,vz:hist?-.6:-.55,vy:hist?-10.5:-3.2,roll:hist?-.19:0,
    met:chapter[8].met-(hist?205:mode?82:55),program:hist?'64':'66',fuel:hist?1090:mode?770:620,throttle:.27,auto:hist,trim:0})
 }else if(i===9)Object.assign(s,{x:10,z:11,yaw:-.738,look:-.14,run:false})
 else if(i===10)Object.assign(s,{fuel:2353,throttle:1,program:'12',target:0})
 else if(i===11)Object.assign(s,{x:1.65,y:-1.1,z:24,vx:0,vy:0,vz:-.21,yaw:.07,fuel:100,alt:111000,program:'34'})
 else if(i===13)Object.assign(s,{alt:121920,vy:-1250,vx:10950,fuel:38,bank:48,program:'61'})
 else Object.assign(s,{fuel:[2138000,73000,73000,18600,18500,18500,8200,0,295,0,0,0,6600,0,21][i],alt:[0,185000,185000,12000000,25000000,115000,111000,0,0,0,0,0,110000,0,0][i]})
 s.maxFuel=s.fuel||1
 if(i!==11)s.y=s.alt+ground(s.x,s.z)
 return s
}
const log=(s,msg)=>{s.events.unshift({time:clock(s.met),msg});s.events.length=Math.min(9,s.events.length)}
export function start(s){if(s.result)return;s.run=true;log(s,chapter[s.i].action)}
function end(s,result,reason){s.result=result;s.reason=reason;s.run=false;log(s,result+' · '+reason)}
export function act(s,a){
 if(a==='abort'&&[7,10,11].includes(s.i)&&!s.result){
   if(s.abort)return;s.run=true;s.abort=true;s.engine=true;s.auto=false;s.atAbort=s.t;s.phase=1;s.throttle=1;s.savedFuel=s.fuel;s.fuel=s.i===11?s.fuel:2180;log(s,'Abort command accepted');return
 }
 if(a==='manual'){s.auto=false;s.radarDrop=false;s.assist=false;s.trim=0;s.program='66';s.mode=1;log(s,'Manual control')}
 if(a==='assist'){s.auto=false;s.radarDrop=false;s.assist=true;s.trim=0;s.program='66';s.mode=0;log(s,'Rate damping active')}
 if(a==='drogue'||a==='main'){
   let main=a==='main'
   if(s.i!==13||s.result||s.gear===(main?2:1)||(!main&&s.gear))return
   if((main&&(!s.gear||s.alt>3200||s.speed>120))||(!main&&(s.alt>7800||s.speed>195))){end(s,'Loss of vehicle','Parachutes exceeded their deployment envelope');return}
   s.gear=main?2:1;s.deployed=s.t;log(s,main?'Three main canopies':'Drogues out')
 }
 if(a==='jump'&&s.i===9&&s.alt===0&&s.vy===0){s.vy=1.65;s.takeoff=s.t}
 if(['flag','lr','seis','sample'].includes(a)&&s.i===9){
   if(s.alt||s.vy)return 'Wait for ground contact'
   if(s.items.some(r=>r.type===a))return 'Already logged'
   const x=s.x+2.6*sin(s.yaw),z=s.z-2.6*cos(s.yaw)
   if(norm(x,z)<4||s.items.some(r=>norm(x-r.x,z-r.z)<1))return 'Find clear ground outside the landing gear'
   s.items.push({type:a,x,z});log(s,({flag:'Flag deployed',lr:'Laser reflector placed',seis:'Seismometer placed',sample:'Contingency sample sealed'})[a])
   return s.events[0].msg
 }
}
function attitude(s,k,h){
 s.jet=0
 let roll=get(k,'roll+','roll-'),pitch=get(k,'pitch+','pitch-'),yaw=get(k,'yaw+','yaw-')
 let tx=get(k,'right','left'),tz=get(k,'back','forward')
 let x=cos(s.yaw)*tx-sin(s.yaw)*tz,z=sin(s.yaw)*tx+cos(s.yaw)*tz
 let ax=0,az=0
 if(s.rcs&&s.rcsFuel>0){
   if(s.assist||s.auto){
     if(tx||tz)s.focus=true
     let t=s.auto?Math.max(3,205-s.t):clamp(s.alt*.4,5,20)
     let stop=(x,v)=>(-x/t-v)*2.1/t
     ax=clamp(s.focus?x*1.35-s.vx*.48:stop(s.x,s.vx),-.78,.78)
     if(s.auto)t=clamp(t*.24,3,18);az=clamp(s.focus?z*1.35-s.vz*.48:stop(s.z,s.vz),-.78,.78)
     if(s.auto){let p=ref(s.t+1.3);ax=clamp(p.ax+(p.vx-s.vx)*.37+(p.x-s.x)*.026,-.62,.92);az=clamp((78*(1-smooth(s.t,10,159))-s.z)*.015-.23*s.vz,-.24,.24)}
     roll=clamp((-ax/1.82+roll*.23-s.roll)*6-s.wr*4,-1,1)
     pitch=clamp((az/1.82+pitch*.23-s.pitch)*6-s.wp*4,-1,1)
     yaw=clamp(yaw-s.wy*3,-1,1)
   }
   if(k.brake){roll=clamp(-s.wr*14,-1,1);yaw=clamp(-s.wy*14,-1,1);pitch=clamp(-s.wp*14,-1,1)}
   s.jet=Math.max(Math.abs(tx),Math.abs(tz),Math.abs(roll),Math.abs(pitch),Math.abs(yaw));s.wr+=roll*h*.61;s.wp+=pitch*h*.61;s.wy+=yaw*h*.47
   s.rcsFuel=Math.max(0,s.rcsFuel-h*.16*(Math.abs(tx)+Math.abs(tz)+.5*(Math.abs(roll)+Math.abs(pitch)+Math.abs(yaw))))
   s.vx+=h*x*.12;s.vz+=h*z*.12
 }
 s.yaw+=s.wy*h;s.roll+=s.wr*h;s.pitch+=s.wp*h
}
function descent(s,k,h){
 const thrust=s.abort?15600:45040, mass=(s.abort?2360:6720)+s.fuel+s.rcsFuel
 if(s.auto){
  for(let [t,a] of [[3,'1201'],[28,'1202'],[43,'1202']])if(s.t-h<t&&s.t>=t){s.alarm=a;log(s,'Program alarm '+a+' · executive overflow')}
  for(let [t,valid] of [[116,false],[126,true],[164,false],[168,true]])if(s.t-h<t&&s.t>=t){s.radarDrop=!valid;log(s,valid?'Radar data valid':'Radar data invalid')}
  if(s.t>=133&&s.t-h<133)log(s,'Low-level sensor')
  if(s.t>=67&&s.program==='64'){s.program='66';log(s,'P66 · rate of descent')}
 }
 attitude(s,k,h)
 let key=get(k,'throttle+','throttle-'),up=cos(s.roll)*cos(s.pitch)
 if(s.assist||s.auto){
   let p=s.auto?ref(s.t):null
   let v=s.auto?clamp(p.dy+(p.y-s.y)*.385,-12,-.32):-clamp(.42+Math.sqrt(s.alt)*.43,.45,4.7)
   s.trim=key?key*6:s.trim*Math.exp(-h*4.5)
   s.throttle=clamp((G+clamp((v+s.trim-s.vy)*1.25,-1.62,3))*mass/(thrust*Math.max(.2,up)))
 }else s.throttle=clamp(s.throttle+h*key*.25)
 if(s.abort)s.throttle=1
 let f=s.engine&&s.fuel>0?s.throttle*thrust:0
 s.fuel=Math.max(0,s.fuel-h*f/(311*9.80665))
 if(!s.fuel&&!s.dry){log(s,'Descent propellant exhausted');s.dry=true}
 s.ax=-sin(s.roll)*f/mass;s.az=cos(s.roll)*sin(s.pitch)*f/mass
 if(!s.assist&&!s.auto){let a=s.ax,b=s.az;s.ax=cos(s.yaw)*a-sin(s.yaw)*b;s.az=sin(s.yaw)*a+cos(s.yaw)*b}
 s.vx+=h*s.ax;s.vz+=h*s.az;s.vy+=h*(up*f/mass-MU/((R+s.alt)**2))
 s.x+=h*s.vx;s.z+=h*s.vz;s.y+=h*s.vy
 let a=ground(s.x,s.z)
 s.alt=s.y-a
 if(s.alt>5000&&!s.abort){end(s,"Climb limit","Outside the final descent training area");return}
 if(s.abort&&s.t-s.atAbort>10){end(s,'Abort','Ascent stage separated • climb initiated');return}
 if(s.alt<6){
   let lo=1e6,hi=-1e6
   for(let j=0;j<4;j++){let v=s.yaw+j*Math.PI/2,dx=4.25*cos(v),dz=4.25*sin(v),q=ground(s.x+dx,s.z+dz)-dx*sin(s.roll)+dz*sin(s.pitch);lo=Math.min(lo,q);hi=Math.max(hi,q)}
   if(s.y-hi<=1.67&&!s.contact){s.contact=true;log(s,'Contact light')}
   if(s.y-hi<=0||s.alt<=0){
     let tip=norm(s.roll,s.pitch)/rad,ok=s.vy>=-2.6&&norm(s.vx,s.vz)<=1.3&&tip<11&&hi-lo<1.6&&!s.abort
     s.accuracy=norm(s.x,s.z);s.engine=false;s.throttle=0;s.alt=0;s.y=a
     end(s,ok?'Touchdown':'Hard landing',ok?'Descent engine off • Eagle stable':tip>=11||hi-lo>=1.6?'Excessive tilt or slope':norm(s.vx,s.vz)>1.3?'Excessive lateral drift':'Descent rate exceeded the landing limit')
   }
 }
}
function dock(s,k,h){
 let tx=get(k,'right','left'),ty=get(k,'throttle+','throttle-'),tz=get(k,'back','forward'),spin=get(k,'yaw+','yaw-')
 const n=Math.sqrt(MU/(R+111000)**3)
 if(s.abort)tz=1;s.jet=0
 if(k.brake||s.autoDock&&!s.abort){tx=clamp(-s.vx*8-(s.autoDock?s.x*1.5:0),-1,1);ty=clamp(-s.vy*8-(s.autoDock?s.y*1.5:0),-1,1);spin=clamp(-s.yaw*6-s.wy*8,-1,1);tz=clamp((s.autoDock?-clamp(s.z*.13,.09,.65):0)*5-s.vz*5,-1,1)}
 if(s.rcs&&s.fuel>0){
   s.jet=Math.abs(tx)+Math.abs(ty)+Math.abs(tz)+Math.abs(spin);s.vx+=tx*.24*h;s.vy+=ty*.24*h;s.vz+=tz*.24*h;s.wy+=spin*.25*h
   s.fuel=Math.max(0,s.fuel-.34*h*(Math.abs(tx)+Math.abs(ty)+Math.abs(tz)+Math.abs(spin)))
 }
 s.vx+=h*(-n*n*s.x);s.vy+=h*(3*n*n*s.y+2*n*s.vz);s.vz-=2*n*h*s.vy
 s.x+=s.vx*h;s.y+=s.vy*h;s.z+=s.vz*h;s.yaw+=s.wy*h;s.accuracy=norm(s.x,s.y)
 if(s.abort&&s.t-s.atAbort>6)end(s,'Abort','Backed away from Columbia')
 else if(s.z<=0){
   let ok=s.accuracy<.38&&Math.abs(s.yaw)<.11&&-s.vz<.35&&norm(s.vx,s.vy)<.12
   end(s,ok?'Docked':'Missed capture',ok?'Docking probe latched':'Check closure rate and port alignment')
 }else if(s.z>90||s.accuracy>20||s.fuel<=0)end(s,'Lost approach','Outside the final approach corridor')
}
function ascent(s,k,h){
 if(s.abort){end(s,'Abort','Ascent training run terminated');return}
 const r=R+s.alt
 if(s.assist)s.pitch=Math.acos(clamp((MU/(r*r)-s.vx*s.vx/r+(clamp((18000-s.alt)/(Math.max(45,415-s.t)),12,68)-s.vy)*.076)*(2360+s.fuel)/15600,-.5,1))
 else if(s.rcs){s.wp+=get(k,'pitch+','pitch-')*.035*h;if(k.brake)s.wp*=Math.exp(-4*h);s.pitch+=s.wp*h}
 let a=s.engine&&s.fuel>0?15600:0
 s.fuel=Math.max(0,s.fuel-a*h/(311*9.80665))
 let f=a/(2360+s.fuel)
 s.vy+=(cos(s.pitch)*f-MU/(r*r)+s.vx*s.vx/r)*h
 s.vx+=h*(sin(s.pitch)*f-s.vx*s.vy/r)
 s.alt+=h*s.vy;s.x+=s.vx*h
 if(s.alt<-.1||s.alt>180000)end(s,'Ascent lost','Left the ascent corridor')
 else if(s.vx>=1660&&s.alt>9000&&Math.abs(s.vy)<160){s.engine=false;end(s,'Insertion','Rendezvous orbit reached')}
 else if(!s.fuel||s.t>510)end(s,'Ascent lost','Insufficient velocity for rendezvous')
}
function entry(s,k,h){
 let r=6371000+s.alt,v=Math.hypot(s.vx,s.vy),q=.6125*Math.exp(-s.alt/7160)*v*v
 s.bank=clamp(s.bank+get(k,'right','left')*h*28,0,180)
 let area=s.gear===2?1360:s.gear===1?22:14
 let a=q*(s.gear?mix(s.gear===1?14:22,area,smooth(s.t-s.deployed,0,s.gear===1?4:10)):14)/5450
 let l=s.gear?0:.295*a*cos(s.bank*rad)
 s.speed=v;s.q=q;s.peak=Math.max(s.peak,a/9.81);s.g=a/9.81;s.heat=Math.sqrt(q)*v*v/1e10
 s.vy+=h*((l*s.vx-a*s.vy)/v-3.986e14/(r*r)+s.vx*s.vx/r)
 s.vx+=h*((-l*s.vy-a*s.vx)/v-s.vx*s.vy/r)
 s.alt+=s.vy*h
 if(s.autoEntry){if(!s.gear&&s.alt<7350&&v<190)act(s,'drogue');if(s.gear===1&&s.alt<3010&&v<110)act(s,'main')}
 if(s.alt<=0){s.alt=0;end(s,v<13?'Splashdown':'Impact',v<13?'Crew safe in the Pacific':'Impact speed too high')}
 else if(s.alt>130000||s.peak>12)end(s,'Entry lost',s.peak>12?'Excess deceleration':'Skipped out of the atmosphere')
}
function walk(s,k,h){
 let x=get(k,'right','left'),z=get(k,'back','forward'),l=Math.max(1,norm(x,z)),speed=k.bound?2.45:1.43
 s.yaw+=get(k,'yaw+','yaw-')*h*1.65
 const contact=s.alt===0&&s.vy===0
 if(contact){
   let dx=speed*(x*cos(s.yaw)-z*sin(s.yaw))/l-s.vx,dz=speed*(x*sin(s.yaw)+z*cos(s.yaw))/l-s.vz
   let a=Math.min(1,1.52*h/(norm(dx,dz)||1))
   s.vx+=dx*a;s.vz+=dz*a
   if(k.bound&&norm(s.vx,s.vz)>1.16&&s.t-(s.landed||0)>.19)s.vy=.62
 }
 let X=s.x+s.vx*h,Z=s.z+s.vz*h
 if(norm(X,Z)>2.8&&norm(X,Z)<930){
   s.x=X;s.z=Z
 }else{s.vx=0;s.vz=0}
 const base=ground(s.x,s.z),jump=!contact||s.vy>0
 // Integrate in an inertial vertical coordinate. A falling floor cannot pull
 // the suit down and a rising rim can intercept the arc before its apex.
 if(jump){s.y+=s.vy*h-.5*G*h*h;s.vy-=G*h}
 if(jump&&s.y>base){s.alt=s.y-base;return}
 if(jump){s.impact=-s.vy;s.landed=s.t}
 s.y=base;s.vy=0;s.alt=0
 let distance=norm(s.vx,s.vz)*h
 s.odometer=(s.odometer||0)+distance
 let prev=s.footprints.at(-1)
 if(jump||!prev||norm(s.x-prev.x,s.z-prev.z)>.53){
  s.footprints.push({x:s.x,z:s.z,a:s.yaw,side:s.stepSide=s.stepSide===1?-1:1,t:s.t,impact:jump?s.impact:0})
  if(s.footprints.length>256)s.footprints.shift()
 }
}
export const duration=[32,19,21,20,27,19,16,205,12,42,455,65,21,730,18]
function story(s,h){
 let i=s.i,p=clamp(s.t/duration[i]),f=smooth(p)
 s.met=mix(chapter[i].met,chapter[i+1]?.met||chapter[i].met+240,p)
 if(i===0){s.alt=185000*f;s.vx=7790*p;s.vy=1700*sin(p*Math.PI);s.fuel=s.maxFuel*(1-.966*p)}
 if(i===1){s.vx=7790;s.x=s.t*.33}
 if(i===2){s.vx=7790+3150*f;s.alt=185000+11815000*p*p;s.fuel=73000*(1-.96*f)}
 if(i===3){s.yaw=Math.PI*f;s.alt=12e6+13e6*p;s.vx=6200-1200*p}
 if(i===4){s.alt=25000000+350000000*(1-(1-p)**1.72);s.vx=5000-4100*p;s.roll=s.t*.2}
 if(i===5){s.alt=115000-4000*f;s.vx=2480-846*f;s.fuel=18500-9200*f}
 if(i===6){s.alt=111000-95800*p*p;s.vx=1634+50*p;s.z=12*f}
 if(i===12){s.alt=110000+374000000*p**1.5;s.vx=1660+1000*f;s.fuel=6600-5500*f}
 if(i===8)s.engine=false
 if(p>=1)end(s,i===14?'Mission complete':'Sequence complete',chapter[i].loc)
}
export function step(s,k={},h=STEP){
 if(!s.run||s.result)return
 s.t+=h;s.met+=h
 if(s.i===7)descent(s,k,h)
 else if(s.i===9)walk(s,k,h)
 else if(s.i===10)ascent(s,k,h)
 else if(s.i===11)dock(s,k,h)
 else if(s.i===13)entry(s,k,h)
 else story(s,h)
}
export function advance(s,k,seconds){for(let t=0;t<seconds-1e-8&&s.run;t+=STEP)step(s,k,Math.min(STEP,seconds-t))}

