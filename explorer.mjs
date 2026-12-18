import {PI,rad,clamp,sin,cos} from './geometry.mjs?v=3067a3dc3354'
import {STEP,G,act,ground} from './flight.mjs?v=3067a3dc3354'
import {expedition,tick,toss} from './expedition.mjs?v=3067a3dc3354'
import {viewport} from './viewport.mjs?v=3067a3dc3354'

const modes={walk:'Moonwalk',rover:'Rover',space:'Spacewalk',moon:'Globe'}
const kit={sample:'Collect sample',flag:'Plant flag',lr:'Laser reflector',seis:'Seismometer'}
const paths={
 exit:'M20 12H4m7-7-7 7 7 7',
 camera:'M3 7h4l2-3h6l2 3h4v13H3Z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 helmet:'M3 14v-3a9 9 0 1 1 18 0v3l-2 5H5Z M6 13V9Q12 6 18 9v4Q12 17 6 13ZM7 22h10',
 pause:'M8 5v14M16 5v14',sound:'M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4',mute:'M4 10v4m4-8v12m5-9 7 7m0-7-7 7',
 tools:'M4 7h16v13H4z M9 7V4h6v3 M4 12h16 M12 11v3',
 reset:'M4 4v6h6M4 10a8.3 8.3 0 1 1 1.7 7',
 up:'M12 21V4m-7 7 7-7 7 7',
 down:'M12 3v17m-7-7 7 7 7-7',
 close:'m5 5 14 14m0-14L5 19',
 locate:'M12 2v5m0 10v5M2 12h5m10 0h5 M19 12a7 7 0 1 0-14 0 7 7 0 1 0 14 0',
 more:'M5 12h14M12 5v14',less:'M5 12h14'
}
const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='pause'?2.9:1.55)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
const button=(id,label,style='',attrs='')=>'<button data-op="'+id+'" class="'+style+'" '+attrs+'>'+label+'</button>'
const tool=(id,title,svg=id,style='')=>button(id,icon(svg),style,'title="'+title+'" aria-label="'+title+'"')
const action=(id,label,key,style='')=>button(id,label+(key?'<kbd>'+key+'</kbd>':''),style)
const f=(n,d=1)=>n.toFixed(d)
const route={walk:'playground',rover:'rover',space:'spacewalk',moon:'moon'}
export function explorer(root,make,engine,sound,aud,leave){
 const $=id=>root.querySelector('#'+id),world=$('world'),g=world.getContext('2d',{alpha:false})
 const ui=$('fieldUI'),panel=$('flightPanel'),status=$('statusLine'),view=viewport(make,engine.maps,engine.moon)
 let pulse={},s,active=false,overlay='',last,acc,dirty,sharp=false,screenTime=0,mode,mission,states={},keys={},fingers=new Map(),sticks={},joystick,hintTimer,zoomDist=0,downTime=0,prevPad=[]
 const inputActions={w:'forward',s:'back',a:'left',d:'right',arrowup:'tiltUp',arrowdown:'tiltDown',arrowleft:'turnLeft',arrowright:'turnRight',b:'brake'}
 function clear(){
   keys={};pulse={};fingers.clear();sticks={};joystick=null;zoomDist=0
   root.querySelectorAll('.held').forEach(el=>el.classList.remove('held'))
   if($('thumb'))$('thumb').style.transform=''
 }
 function message(t,ms=2800){
   clearTimeout(hintTimer);status.textContent=t||''
   if(t)hintTimer=setTimeout(()=>status.textContent='',ms)
 }
 function updateURL(){
   try{history.replaceState(null,'','#'+(mission?'walk':route[mode]))}catch{}
 }
 function enter(a,fresh=false){
   clear();sound.pause();message('');overlay='';panel.hidden=true;panel.innerHTML=''
   mode=a;root.dataset.activity=a
   if(fresh||!states[a])states[a]=expedition(a,mission)
   s=states[a]
   dirty=true;sharp=false;view.reset()
   last=performance.now();acc=0;updateURL()
   layout()
 }
 function open(name,isMission){
   active=true;mission=isMission;states={};enter(name,true)
 }
 function close(){
   active=false;clear();sound.pause();message('');states={}
 }
 function exit(to){close();leave(to)}
 function layout(){
   let moon=mode==='moon',space=mode==='space',walk=mode==='walk',car=mode==='rover'
   let tabs=Object.entries(modes).map(([k,label])=>button(k,label,'tab','aria-pressed="'+(k===mode)+'"')).join('')
   let options=tool('camera','Save a clean photograph')+tool('sound','Toggle suit audio',sound.enabled?'sound':'mute')+tool('pause','Pause and controls')
   let title=mission?'Apollo 11 · Surface EVA':space?'Lunar orbit':moon?'The Moon':car?'Rover test range':'Tranquility Base'
   let tools=walk?button('kit',icon('tools')+'Gear <small>'+s.items.length+'/4</small>','case'):''
   if(space)tools+=button('line',s.tether?'Tether on':'Tether off','case','aria-pressed="'+s.tether+'"')
   if(!moon)tools+=tool('helmet',s.helmet?'Follow camera':'Helmet view','helmet',s.helmet?'lit':'')
   let main=walk?action('jump','Jump','Space','strong')+action('bound','Bound','Shift')+(!mission?action('toss','Throw rock','T'):''):
      space?action('up','Up','Space','strong')+action('down','Down','Shift')+action('brake','Brake','B'):
      car?action('brake','Brake','Space','strong')+action('walk','On foot','')+action('locate','Locations',''):
      tool('less','Zoom out')+tool('more','Zoom in')+button('near','Near side')+button('far','Far side')+button('landing','Landing site','strong')
   let extras=mission?button('ascent','Return to Eagle →','returnLM'):!moon?tool('reset','Reset '+modes[mode].toLowerCase()):''
   let move=car?'Drive':space?'Thrust':moon?'Rotate':'Move'
   let help='<div id="fieldHint"><kbd>W A S D</kbd> '+move+' <i></i>Drag to '+(moon?'rotate':'look')+'</div>'
   let joy=moon?'':'<div id="joystick" role="group" aria-label="'+move+' stick"><div id="thumb"></div></div>'
   let phase=moon?'<div id="phase"><label for="phaseValue">Sun angle</label><input id="phaseValue" type="range" min="-156" max="156" step="1" value="'+Math.round(s.phase/rad)+'"></div>':''
   ui.innerHTML='<div id="fieldTop"><div class="exBack">'+tool('exit','Back to home')+'<span>'+(mission?'Mission':'Playground')+'</span></div><div id="modes">'+(mission?button('ascent','Return to Eagle →','backUp'):tabs)+'</div><div class="exMenu">'+options+'</div></div>'+
     '<div id="readout"><small>'+title+'</small><div id="telemetry"></div><div id="subline"></div></div>'+
     '<div id="fieldEnd">'+joy+help+phase+'<div id="commands">'+main+'</div><div id="equipment">'+tools+extras+'</div></div>'
   telemetry()
 }
 function telemetry(){
   const dist=mode==='space'?Math.hypot(s.x,s.y,s.z):Math.hypot(s.x,s.z),speed=Math.hypot(s.vx,s.vz,mode==='space'?s.vy:0)
   let main='',sub=''
   if(mode==='moon'){
     let lon=((s.lon/rad%360+540)%360)-180
     main=f(Math.abs(s.lat/rad))+'° '+(s.lat<0?'S':'N')+'  '+f(Math.abs(lon))+'° '+(lon<0?'W':'E')
     sub=f(s.zoom)+'×   /   '+f(s.phase/rad,0)+'° light'
   }else if(mode==='space'){
     main=f(speed,2)+' m/s'
     sub='Columbia  ·  '+f(dist)+' m'
   }else{
     main=mode==='rover'?f(Math.abs(s.speed)*3.6)+' km/h':s.alt?f(s.alt,2)+' m above ground':f(speed,2)+' m/s'
     sub=s.alt?'Vertical  '+(s.vy>0?'+':'')+f(s.vy,2)+' m/s':'Eagle  ·  '+f(dist)+' m'
   }
   if($('telemetry').textContent!==main)$('telemetry').textContent=main
   if($('subline').textContent!==sub)$('subline').textContent=sub
 }
 function modal(type){
   clear();sound.pause();message('');overlay=type;panel.hidden=!type;last=performance.now()
   if(!type){panel.innerHTML='';dirty=true;return}
   let heading='',body=''
   if(type==='kit'){
     heading='Field gear'
     body='<p>Face a clear patch of ground. Your equipment goes 2.6 metres ahead. Move between deployments.</p><div class="log">'+
       Object.entries(kit).map(([id,label],i)=>{let done=s.items.some(q=>q.type===id)
         return button(id,'<span>'+label+'</span><small>'+(done?'Logged ✓':'0'+(i+1))+'</small>','',done?'disabled':'')
       }).join('')+'</div>'+
       (mission?button('ascent','Return to Eagle →','strong wide'):button('locate','Choose a location','wide'))
   }else if(type==='locate'){
     heading='Choose a location'
     body='<p>Travel to a new position on the same terrain. Your equipment and tracks stay in place.</p><div class="log">'+
       button('base','Tranquility Base <small>Eagle</small>')+button('little','Little West <small>Crater rim</small>')+button('west','West crater <small>High ground</small>')+'</div>'
   }else{
     heading='Paused'
     let help={
       walk:'Move with WASD or the stick. Drag to look around. Tap Jump for one leap or hold Bound while moving for a skipping gait. Open Gear to set out equipment.',
       rover:'Use W and S for power and reverse. Steer with A and D or the stick. Hold Brake to stop. Drag to look around. On foot leaves you beside the rover.',
       space:'You and Columbia are in free fall together. Use WASD or the stick to fire your suit jets. Up and Down thrust along the camera’s vertical axis. Hold Brake to cancel drift. Release the 21 m safety line to fly farther.',
       moon:'Drag to spin the Moon. Pinch or use the wheel to zoom. Change the Sun angle to see crater rims catch the light.'
     }
     body='<p>'+help[mode]+'</p><p class="plain">'+(mode==='moon'?'NASA LRO · Colour, surface normals and elevation.':mode==='space'?'Practice scenario · 110 km circular orbit.':(mission?'Mission EVA':'Practice area')+' · '+G+' m/s² lunar gravity. Drag the view or use the arrow keys.')+'</p>'
     if(!mission&&['walk','rover'].includes(mode))body+='<label class="lightControl">Sun elevation <output id="deg">'+Math.round(Math.atan(s.light)/rad)+'°</output><input id="sun" type="range" min="6" max="62" value="'+Math.round(Math.atan(s.light)/rad)+'"></label>'
     body+='<div class="exOptions">'+button('resume','Resume','strong')+button('reset','Reset view & activity')+(!mission&&['walk','rover'].includes(mode)?button('locate','Locations'):'')+(!mission?button('hover','Fly Eagle'):'')+(mission?button('ascent','Return to Eagle'):'')+button('exit','Home')+'</div>'
   }
   panel.innerHTML='<div role="dialog" aria-modal="true" aria-label="'+heading+'" class="exDialog">'+tool('resume','Close panel','close','closeField')+'<small>'+(mission?'Mission':modes[mode])+'</small><h2>'+heading+'</h2>'+body+'</div>'
   panel.querySelector('button').focus({preventScroll:true})
 }
 function relocate(x,z,yaw,look=-.17){
   Object.assign(s,{x,z,yaw,heading:yaw,look,y:ground(x,z),vx:0,vy:0,vz:0,speed:0,alt:0,steer:0,particles:[],takeoff:undefined})
   s.helmet=false;s.zoom=1;view.reset();dirty=true;layout()
 }
 function zoom(scale){
   s.zoom=clamp(s.zoom*scale,mode==='moon'?.73:.7,mode==='moon'?5.8:s.helmet?2.45:1.39)
   dirty=true
 }
 function shoot(){
   const scale=2048/Math.max(innerWidth,innerHeight),c=make(Math.round(innerWidth*scale),Math.round(innerHeight*scale))
   view.render(c.getContext('2d'),c.width,c.height,s)
   const a=document.createElement('a');a.download='One-Small-Step-'+modes[mode]+'.png';a.href=c.toDataURL();a.click()
 }
 function command(id){
   if(!active)return
   if(id in modes&&!mission){
     const riding=mode==='rover'&&id==='walk'
     const old=s
     enter(id)
     if(mode==='rover'&&states.walk){
       s.items=states.walk.items;s.footprints=states.walk.footprints
     }
     if(mode==='walk'&&states.rover)s.tracks=states.rover.tracks
     if(riding){
       let side=Math.hypot(old.x+1.83*cos(old.heading),old.z+1.83*sin(old.heading))<3.6?-1.83:1.83
       relocate(old.x+side*cos(old.heading),old.z+side*sin(old.heading),old.heading)
       s.parked={x:old.x,y:ground(old.x,old.z),z:old.z,heading:old.heading}
       old.speed=old.vx=old.vy=old.vz=0;old.y=ground(old.x,old.z);old.alt=0
     }
     return
   }
   if(['exit','ascent','hover'].includes(id)){exit(id);return}
   if(id==='pause'||id==='kit'||id==='locate'){modal(overlay===id?'':id);return}
   if(id==='resume'){modal('');return}
   if(id==='reset'){
     enter(mode,true)
     if(mode==='walk'&&states.rover){states.rover.items=s.items;states.rover.footprints=s.footprints;s.tracks=states.rover.tracks}
     if(mode==='rover'&&states.walk){states.walk.parked=null;states.walk.tracks=s.tracks;s.footprints=states.walk.footprints;s.items=states.walk.items}
     return
   }
   if(id==='camera'){shoot();return}
   if(id==='line'){
     if(!s.tether&&Math.hypot(s.x-1.42,s.y-1.17,s.z-.75)>21){message('Move within 21 m of the anchor to reconnect');return}
     s.tether=!s.tether;layout();dirty=true
     message(s.tether?'Safety line attached · 21 m':'Line released · free flight')
     return
   }
   if(id==='sound'){aud(!sound.enabled);layout();return}
   if(id==='helmet'&&mode!=='moon'){
     s.helmet=!s.helmet;s.zoom=1;layout();message(s.helmet?'Helmet view':'Follow camera',1300)
   }
   if(id==='bound'&&mode==='walk'&&Math.hypot(s.vx,s.vz)<.1)message('Hold Bound while moving for longer strides',1800)
   if(id==='jump'&&mode==='walk'&&!s.alt&&!s.vy){act(s,'jump');sound.tone(72,.145,.041)}
   if(id==='toss'&&mode==='walk'&&!mission)toss(s)
   if(id in kit&&mode==='walk'){
     let result=act(s,id);modal('');layout();message(result)
     sound.tone(864,.08,.037)
   }
   if(['base','little','west'].includes(id)){
     modal('')
     if(id==='base')relocate(10,11,-.978)
     if(id==='little')relocate(51,1,1.31,-.27)
     if(id==='west')relocate(420,95,1.68,-.24)
   }
   if(id==='more'||id==='less')zoom(id==='more'?1.31:1/1.31)
   if(['landing','near','far'].includes(id)){
     s.lon=id==='near'?0:id==='landing'?23.47314*rad:PI
     if(id==='landing'&&Math.abs(s.phase)>1.38){s.phase=.91;$('phaseValue').value=52}
     s.showBase=id==='landing'
     s.lat=id==='landing'?.67416*rad:0;s.zoom=id==='landing'?2.57:1
     if(id==='landing')message('Tranquility Base · 0.67° N  23.47° E')
   }
   dirty=true
 }
 root.addEventListener('click',e=>{
   const b=e.target.closest('button[data-op]')
   if(b)command(b.dataset.op)
   else if(e.target===panel)modal('')
 })
 root.addEventListener('input',e=>{
   if(e.target.id==='phaseValue'){s.phase=+e.target.value*rad;downTime=performance.now()}
   if(e.target.id==='sun'){s.light=Math.tan(+e.target.value*rad);$('deg').textContent=e.target.value+'°'}
   dirty=true
 })
 function input(e){
   if(!active||e.ctrlKey||e.altKey||e.metaKey)return
   let k=e.key.toLowerCase(),down=e.type==='keydown'
   if(k==='escape'||k==='p'){
     if(down&&!e.repeat)modal(overlay?'':'pause')
     return
   }
   if(overlay){
     if(k==='tab'&&down){
       const buttons=[...panel.querySelectorAll('button:not(:disabled),input')]
       let i=buttons.indexOf(document.activeElement)
       buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus()
       e.preventDefault()
     }
     return
   }
   if(e.target.tagName==='INPUT'&&k.startsWith('arrow'))return
   let hold=k==='shift'?(mode==='space'?'down':'bound'):k===' '?(mode==='space'?'up':mode==='rover'?'brake':null):inputActions[k]
   let tap=({' ':'jump',t:'toss',c:'helmet',g:mode==='walk'?'kit':'',r:'reset','+':'more','=':'more','-':'less',f:'camera'})[k]
   if(hold||tap)e.preventDefault()
   if(hold)keys[hold]=down?1:0
   else if(tap&&down&&!e.repeat)command(tap)
 }
 addEventListener('keydown',input);addEventListener('keyup',input)
 addEventListener('resize',()=>{if(active){dirty=true;sharp=false}})
 addEventListener('blur',()=>{if(active)clear()})
 document.addEventListener('visibilitychange',()=>{
   if(!active)return
   last=performance.now();clear();if(document.hidden&&!overlay)modal('pause')
 })
 const distance=()=>{let [a,b]=fingers.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0}
 function stick(e){
   let rect=$('joystick').getBoundingClientRect(),r=rect.width*.335,x=(e.clientX-rect.x-rect.width*.5)/r,z=(e.clientY-rect.y-rect.height*.5)/r
   let m=Math.max(1,Math.hypot(x,z));x/=m;z/=m
   $('thumb').style.transform='translate('+x*r+'px,'+z*r+'px)'
   sticks.x=x;sticks.z=z
 }
 root.addEventListener('pointerdown',e=>{
   if(!active||overlay)return
   let b=e.target.closest('[data-op]'),j=e.target.closest('#joystick')
   if(b&&['bound','up','down','brake'].includes(b.dataset.op)){
     pulse[b.dataset.op]=s.t+.115
     b.setPointerCapture(e.pointerId);sticks[e.pointerId]=b.dataset.op;b.classList.add('held')
   }else if(j){
     j.setPointerCapture(e.pointerId);joystick=e.pointerId;stick(e)
   }else if(e.target===world){
     world.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});zoomDist=distance()
   }
 })
 root.addEventListener('pointermove',e=>{
   if(!active||overlay)return
   if(joystick===e.pointerId){stick(e);return}
   let p=fingers.get(e.pointerId);if(!p)return
   const dx=e.clientX-p.x,dy=e.clientY-p.y
   p.x=e.clientX;p.y=e.clientY
   const gap=distance()
   if(zoomDist&&gap)zoom(gap/zoomDist)
   else if(mode==='moon'){
     let r=Math.min(innerWidth*.431,innerHeight*.385)*s.zoom
     s.lon-=dx/r;s.lat=clamp(s.lat+dy/r,-1.56,1.56)
   }else{
     const scale=(e.pointerType==='touch'?.0068:.0047)/s.zoom
     s.yaw+=dx*scale;s.look=clamp(s.look-dy*scale,-1.26,1.39)
   }
   zoomDist=gap;dirty=true;downTime=performance.now()
 })
 for(let event of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(event,e=>{
   if(joystick===e.pointerId){joystick=null;sticks.x=sticks.z=0;if($('thumb'))$('thumb').style.transform=''}
   if(sticks[e.pointerId]){delete sticks[e.pointerId];e.target.classList?.remove('held')}
   fingers.delete(e.pointerId);zoomDist=distance()
 })
 world.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0011));downTime=performance.now()},{passive:false})
 function controls(){
   let k={...keys}
   for(let id in pulse)if(pulse[id]>s.t)k[id]=1
   for(let id of Object.values(sticks))if(typeof id==='string')k[id]=1
   function axis(x,l,r){
     if(Math.abs(x)>.12)k[x>0?r:l]=Math.min(1,Math.abs(x))
   }
   axis(sticks.x,'left','right');axis(sticks.z,'forward','back')
   const pad=navigator.getGamepads?.()[0]
   if(pad){
     axis(pad.axes[0],'left','right');axis(pad.axes[1],'forward','back')
     axis(pad.axes[2],'turnLeft','turnRight');axis(pad.axes[3],'tiltUp','tiltDown')
     let b=pad.buttons.map(x=>x.pressed)
     if(b[0]&&!prevPad[0]&&mode==='walk')command('jump')
     if(b[0])k[mode==='space'?'up':'brake']=1
     if(b[1])k[mode==='space'?'down':'bound']=1
     if(b[4])k.brake=1
     if(b[3]&&!prevPad[3])command('helmet')
     prevPad=b
   }
   return k
 }
 function frame(now){
   if(!active||document.hidden)return
   const dt=clamp((now-last)*.001,0,.24);last=now
   if(overlay&&!dirty)return
   let k=overlay?{}:controls(),moving=Object.values(k).some(Boolean)||now-downTime<145
   if(!overlay){
     let before=s.foot,air=s.alt
     acc+=dt
     while(acc>=STEP){tick(s,k,STEP);acc-=STEP}
     if(s.foot!==before&&before)sound.tone(s.foot.impact?67:92,.1,s.foot.impact?.062:.023)
     if(air>0&&!s.alt&&s.takeoff!==undefined&&mode==='walk'){
       message('Airtime  '+f(s.t-s.takeoff,2)+' s   ·   '+G+' m/s²',2100);s.takeoff=undefined
     }
     if(mode!=='moon')sound.update(s,false,false)
     moving||=s.alt>0||Math.abs(s.vy)>.009||Math.hypot(s.vx,s.vz)>.01||s.particles.length>0||s.stones.some(p=>!p.still)||(s.landed&&s.t-s.landed<.36)
   }
   if(mode==='space'&&!moving&&!overlay&&now-screenTime>100)dirty=true
   if(!dirty&&!moving&&sharp)return
   let fast=!!moving&&!overlay,scale=Math.min((fast?1:1.7)*Math.max(1,devicePixelRatio||1),(fast?(mode==='moon'?800:view.gpu?1480:mode==='space'?960:690):mode==='space'?1300:1720)/Math.max(innerWidth,innerHeight))
   const w=Math.round(scale*innerWidth),h=Math.round(scale*innerHeight)
   if(world.width!==w||world.height!==h){world.width=w;world.height=h}
   view.render(g,w,h,s,fast)
   telemetry();screenTime=now;sharp=!fast;dirty=false
 }
 return {open,close,frame}
}
