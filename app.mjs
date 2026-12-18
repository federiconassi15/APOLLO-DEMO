import {explorer} from './explorer.mjs?v=3067a3dc3354'
import {reels} from './reels.mjs?v=3067a3dc3354'
import {pressure} from './pressure.mjs?v=3067a3dc3354'
import {create,start,advance,act,chapter,modes,clock,ground,duration} from './flight.mjs?v=3067a3dc3354'
import {initCabin,drawCabin,operateCabin,buildCabin} from './cabin.mjs?v=3067a3dc3354'
import {scene,cameraPose,sizes} from './scene.mjs?v=3067a3dc3354'
import {model,installVehicle} from './fleet.mjs?v=3067a3dc3354'
import {PI,TAU,sin,cos,rad,clamp,smooth,mix,Mesh,I,T,RX,pivot} from './geometry.mjs?v=3067a3dc3354'
import {orbitChart} from './orbits.mjs?v=3067a3dc3354'
import {archive} from './archive.mjs?v=3067a3dc3354'
import {radio,cue,lines} from './radio.mjs?v=3067a3dc3354'

const $=q=>document.getElementById(q),canvas=$('screen'),ctx=canvas.getContext('2d',{alpha:true}),make=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c}
const suffix='?v=3067a3dc3354'
const asset=f=>globalThis.embedded?.[f]||(f+suffix)
let opticDeck
const imagery={}
const sound=radio(asset)
let inPlay=false,play,queued,coverTimer
const home=$('home'),sky=$('sky'),hud=$('hud'),rail=$('rail'),strip=$('strip'),nav=$('views'),sheet=$('sheet'),player=$('player'),film=$('film')
const data={LMdeck:['Eagle flight deck','Pick a control on the 3D assembly to operate it. The pilot view adds instrument markings, a sight and live flight data.'],CMdeck:['Columbia flight deck','Open the DSKY for step-by-step command entry. Pick a switch or breaker here to change power to that instrument.'],lm:['Eagle','The descent stage carried the engine, landing gear and most of the scientific cargo. The crew left it on the Moon.'],csm:['Columbia','The crew rode in the conical command module. The service module supplied electricity, oxygen and the big engine for lunar orbit.'],cm:['Command module','A honeycomb heat shield protected the blunt end during re-entry. A probe at the nose captured the lunar module.'],saturn:['Saturn V','Three stages, 110.6 metres tall. Five F-1 engines burned kerosene and liquid oxygen on the first stage.'],tower:['Launch umbilical tower','Swing arms carried propellants, power and access platforms to the vehicle at Pad 39A.'],suit:['A7L pressure suit','A removable backpack circulated oxygen and cooling water. A gold-coated visor protected the eyes from direct sunlight.'],lr:['Laser reflector','An array of 100 fused-silica corners returns light toward observatories on Earth, allowing precise ranging.'],seis:['Seismometer','Solar arrays powered a passive experiment that measured ground movement, including vibrations from the crew.'],chute:['Earth landing system','Three main parachutes slowed the command module after its two drogue parachutes released.']}
const commandNames={0:'Launch',7:'Land Eagle',9:'Explore',10:'Ascend',11:'Dock',13:'Enter'}
let hardwarePick=null,lastPick='',hotPart=-1,capRate=1
let s=create(7),page='home',inside=false,craft='LM',view='pilot',mode=0,kind='lm',explode=0,part=-1,
 zoom=1,az=0,el=0,rate=1,quality=1,orbitZoom=1,orbitSpin=0,seek=s.met,photo=false,paused=false,session=false,
 label='',runMenu='',hits=[],timer,ready=false,render,focus='',last=performance.now(),mark=0,cached=false,filmUrl='',alerted=false,
 width=1,height=1,dpr=1,dirty=true,fade=0,accum=0,keys={},pressed=new Map(),grab=null,held=new Map(),prevChoice='',band='',lastPad=[],padOn=false
initCabin(s)
const btn=(a,t,c='btn',attrs='')=>'<button class="'+c+'" data-act="'+a+'" '+attrs+'>'+t+'</button>'
const hold=(a,t,l)=>btn(a,t,'btn','data-hold="1" aria-label="'+l+'" title="'+l+'"')
const tag=t=>'<small>'+t+'</small>',row=(a,b,c)=>btn(a,b+tag(c),'idx')
const n=v=>String(v+1).padStart(2,'0'),f=(x,d=1)=>Number(x).toFixed(d),dist=v=>v<1e3?f(v)+' m':(v/1e3).toLocaleString('en-US',{maximumFractionDigits:1})+' km',compact=()=>width<760||width/height<.8
const makeS=(i,m)=>{s=create(i,m);initCabin(s);seek=s.met;alerted=false;rate=1;pending=false;accum=0;inside=false;view='pilot';craft=[6,7,8,9,10,11].includes(i)?'LM':'CM';resetCam();band='';s.rcs=true}
function resetCam(){az=0;el=0;zoom=1;part=-1;dirty=true}
function toast(msg){if(!msg)return;clearTimeout(timer);$('toast').textContent=msg;$('toast').className='show';timer=setTimeout(()=>$('toast').className='',2600)}
function aud(v=true){try{sound.enable(v);$('sound').classList.toggle('on',v);$('sound').setAttribute('aria-pressed',String(v))}catch{toast('Audio unavailable in this browser')}}
function receive(i=cue(s.i)){if(!s.radio){toast('Restore communications on the systems panel');return}if(!sound.enabled)aud();sound.play(i);toast(['Archive · Launch','Archive · Landing','Archive · EVA'][i])}
function speed(){let ns=[1,2,5,10,25,50];return btn('speed',rate+'×','btn','aria-label="Simulation speed '+rate+' times"')}
function resize(){width=innerWidth;height=innerHeight;dpr=Math.max(.56,Math.min(devicePixelRatio||1.25,1.8,[900,1400,2100][quality]/Math.max(width,height)));canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);dirty=true}
function clearKeys(){keys={};held.clear();pressed.clear();grab=null;document.querySelectorAll('.down').forEach(b=>b.classList.remove('down'))}
function indexLine(i){let q=chapter[i];return btn('chapter:'+i,'<span class="mono">'+n(i)+'</span>'+q.title+tag(q.time),'idx jump '+(s.i===i?'on':''))}
function openSheet(type,body){
 if(sheet.hidden)focus=document.activeElement
 clearKeys();runMenu=type;sheet.hidden=false;sheet.innerHTML=btn('close','×','exit','aria-label="Close"')+body;sheet.scrollTop=0;sheet.querySelector('button').focus({preventScroll:true})
 sound.pause();$('app').inert=true
}
function closeSheet(){runMenu='';sheet.hidden=true;sheet.replaceChildren();$('app').inert=false;dirty=true;focus?.focus?.({preventScroll:true})}
function title(k,t){return '<div class="eyebrow">'+k+'</div><h2>'+t+'</h2>'}
function menu(){
 openSheet('menu',title('FED — 004   /   APOLLO 11','Mission index')+'<div class="grid"><div class="col">'+(page!=='home'?row('return','Return to flight',chapter[s.i].title):'')+row('playground','Playground','Free exploration')+row('chapters','Flight plan','15 chapters')+row('chapter:7','Land Eagle','Simulator')+row('lm','Inside Eagle','LM-5')+row('cm','Inside Columbia','CSM-107')+row('chapter:9','Lunar walk','EVA')+row('control','Mission Control','Houston')+row('orbit','Trajectory','Earth • Moon')+'</div><div class="col">'+row('hangar','Engineering','Exploded views')+row('sandbox','Free flight','Sandbox')+row('archive','Mission archive','Photos & radio')+row('film','Watch film','01:58')+row('help','Flight manual','Controls')+row('settings','Display & sound','Settings')+row('home','Title screen','Home')+'</div></div>')
}
function chapters(){openSheet('chapters',title('Ground elapsed time','Flight plan')+'<div class="grid"><div>'+chapter.slice(0,8).map(q=>indexLine(q.i)).join('')+'</div><div>'+chapter.slice(8).map(q=>indexLine(q.i)).join('')+'</div></div>')}
function help(){
 openSheet('help',title('Operator reference','Flight manual')+'<div class="grid"><div class="col"><h3>Landing</h3><p>Choose Assisted to let Eagle reduce drift and settle automatically. Use the direction pad to take over horizontal motion. Hold thrust up or down for vertical speed. In Simulation, throttle and attitude rates persist until you change them. Historical starts over West crater with reconstructed alarms and guidance. Select Manual to take over.</p><div class="k">Touchdown limits for this trainer</div><p>Keep vertical speed below 2.6 m/s, lateral speed below 1.3 m/s and tilt below 11°. The radar is north-up. Steer the white drift line toward the amber target. The triangle tracks heading. Brake drift as you approach. The contact light can appear before the pads touch.</p><h3>Docking and ascent</h3><p>During docking, match X and Y offsets to zero. Use yaw to correct the angle. Brake before contact. Aim for under 0.35 m/s closure, under 0.12 m/s drift, within 0.38 m of the port. On ascent, guided pitch is available. In manual ascent, pitch downrange gradually and use Brake to arrest rotation.</p><h3>Re-entry</h3><p>Bank left or right to control lift. Keep loads below 12 g. Deploy drogues below 7,800 m and 195 m/s. Deploy mains below 3,200 m and 120 m/s. Slow time before deployment.</p></div><div class="col"><h3>Controls</h3><p><kbd>Space</kbd> Begin or pause. <kbd>W S</kbd> thrust or vertical translation. <kbd>Arrows</kbd> translate. <kbd>A D</kbd> roll. <kbd>I K</kbd> pitch. <kbd>Q E</kbd> yaw. <kbd>B</kbd> brake rotation. <kbd>X</kbd> abort. <kbd>C</kbd> cockpit. <kbd>P</kbd> photo mode. <kbd>Esc</kbd> back. Drag to turn, pinch or scroll to zoom.</p><p>Touch and hold the flight pads. Tap the axis label to change control sets. On a gamepad the left stick translates, right stick tips the craft, triggers control thrust, bumpers yaw, A starts or jumps, B brakes, Y enters a cockpit and Start pauses.</p><h3>Guidance computer</h3><p>Enter a cockpit, then select DSKY. Key VERB 16 NOUN 36 ENTR to monitor mission time. VERB 05 NOUN 09 ENTR recalls alarms. Use RSET to acknowledge one. Guided mode includes key sequences. This is a training subset of the computer.</p><h3>Mission time</h3><p>The chapters compress long transfers and skip to historical checkpoints. The lander, ascent, docking and entry run at adjustable physical time. Surface equipment can be placed freely. Mission Control follows the active state.</p></div></div>')
}
function settings(){openSheet('settings',title('Preferences','Display & sound')+'<p>Rendering resolution</p><div class="actions">'+['Low','Balanced','High'].map((q,i)=>btn('quality:'+i,q,'btn '+(i===quality?'on':''))).join('')+'</div><p>Choose Low on slower phones. The simulator still integrates at 120 steps per simulated second.</p>'+btn('audio',sound.enabled?'Mute sound':'Enable sound')+'<p>Exterior views in space use radio calls. Mechanical vibration is audible in the cabin. The film includes a separate musical score.</p>'+btn('help','Flight manual'))}
function gallery(j=0){
 let a=archive[j]
 openSheet('archive',title('NASA photography    /    '+n(j)+' of 07','Mission archive')+'<div class="grid" id="archive"><article><img src="'+asset(a.file)+'" alt="'+a.title+'"><p>'+a.caption+'</p><a target="_blank" rel="noopener" href="'+a.url+'">'+a.id+' · NASA</a></article><div>'+archive.map((x,k)=>btn('photo:'+k,x.title+tag(x.id.replace('NASA ','')),'idx '+(j===k?'on':''))).join('')+'<div class="k">Historical audio • NASA</div><div class="actions">'+['Launch','Landing','First step'].map((q,i)=>btn('clip:'+i,q)).join('')+'</div><p id="quote">Choose a recording to follow its transcript.</p><p><a href="https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf" target="_blank" rel="noopener">Mission report</a> &nbsp; <a href="https://www.nasa.gov/history/diagrams/apollo.html" target="_blank" rel="noopener">Spacecraft drawings</a> &nbsp; <a href="https://www.nasa.gov/historical-sounds/" target="_blank" rel="noopener">Radio archive</a></p><p class="meta">Independent educational reconstruction • NASA imagery and audio • LROC terrain • Contains modified EUMETSAT data • No agency endorsement</p></div></div>')
}
function plan(){
 let o=page==='home',i=o?0:s.i,q=chapter[i]
 rail.innerHTML='<div class="railtitle">'+btn('chapters',o?'Flight plan':n(i)+' / '+q.title,'')+'<span id="scrub">'+(o?'15 chapters':q.loc)+'</span>'+btn('chapters',o?'195 h 18 m':q.time,'')+'</div><div id="ticks">'+chapter.map((v,j)=>btn('chapter:'+j,n(j),i===j?'on':'','title="'+v.title+'" aria-label="Chapter '+n(j)+' '+v.title+'"')).join('')+'</div>'
 for(let b of rail.querySelectorAll('#ticks button')){b.onpointerenter=()=>$('scrub').textContent=b.title;b.onpointerleave=()=>$('scrub').textContent=o?'15 chapters':q.loc}
}
function select(i,now=false){
 makeS(i,i===7||i===10?mode:0);session=false;page='flight';sound.pause();closeSheet();layout()
 if(now)launch()
}
function hero(){
 if(!render?.moon||inPlay||page!=='home')return
 let q=$('limb'),scale=Math.min(1.7,1840/Math.max(width,height),window.devicePixelRatio||1)
 let w=q.width=Math.round(width*scale),h=q.height=Math.round(height*scale)
 render.moon.orbit(q.getContext('2d'),w,h,compact()?.398:.585,-1.19,.24,1.14)
}
function field(name='walk',mission=false){
 if(!player.hidden)exitFilm()
 clearKeys();closeSheet();sound.pause();s.run=false;inPlay=true;pending=false
 $('app').hidden=true;$('sky').hidden=true;$('screen').hidden=true;$('still').hidden=true;photo=false
 $('explorer').hidden=false
 if(!ready){queued=[name,mission];$('statusLine').textContent='Preparing lunar terrain…';return}
 if(!play)play=explorer($('explorer'),make,render,sound,aud,exitField)
 queued=null;play.open(name,mission)
 if(mission&&!manualMute){if(!sound.enabled)aud();if(sound.enabled)sound.play(2)}
}
function exitField(to='home'){
 inPlay=false;queued=null;$('app').hidden=false;$('explorer').hidden=true
 sound.pause();clearKeys();last=performance.now()
 if(location.hash)history.replaceState(null,'',location.pathname+location.search)
 if(to==='ascent')select(10)
 else if(to==='hover')command('sandbox')
 else{command('home');hero()}
}
function launch(){
 if(s.i===9&&!inside){field('walk',true);return}
 if(s.result)return
 if(!ready){pending=true;toast('Preparing the instruments…');return}
 if(!sound.enabled&&page==='flight'&&!manualMute)aud()
 if(!session){start(s);session=true;if(sound.enabled&&![0,8,9].includes(s.i)){sound.tone(470+s.i*19,.18,.039);sound.tone(790+s.i*11,.18,.032,'sine',.14)}paused=false;if([0,8,9].includes(s.i)&&sound.enabled&&s.radio)receive(s.i===0?0:s.i===8?1:2)}
 else{s.run=!s.run;paused=!s.run;if(paused)sound.pause()}
 layout()
}
let manualMute=false

function navline(arr){return arr.map(([a,t,c])=>btn(a,t,c?'on':'')).join('')}
function stats(){
 const hyp=Math.hypot(s.vx,s.vz),to=(v,d=1)=>f(v,d),v=x=>s.radar&&!s.radarDrop?x:'—',t=clock(s.met)
 let arr=[['GET',t],['Altitude',dist(s.alt)],['Speed',f(Math.hypot(s.vx,s.vy,s.vz),0)+' m/s'],['Propellant',f(s.fuel,0)+' kg']]
 if(s.i===7)arr=[['Altitude',v(f(Math.max(0,s.alt)))+' m'],['Vertical',v(f(s.vy,2))+' m/s'],['Drift',v(f(hyp,2))+' m/s'],['Fuel',f(s.fuel,0)+' kg'],['Throttle',s.engine?f(s.throttle*100,1)+'%':'OFF'],['Tilt',f(Math.hypot(s.roll,s.pitch)/rad)+'°']]
 if(s.i===11)arr=[['Range',f(s.z,2)+' m'],['Closure',f(-s.vz,2)+' m/s'],['Yaw',f(s.yaw/rad)+'°'],['X',f(s.x,2)+' m'],['Y',f(s.y,2)+' m'],['Fuel',f(s.fuel)+' kg']]
 if(s.i===10)arr=[['Altitude',dist(s.alt)],['Radial',f(s.vy)+' m/s'],['Along track',f(s.vx)+' m/s'],['Pitch',f(s.pitch/rad)+'°'],['Fuel',f(s.fuel,0)+' kg']]
 if(s.i===13)arr=[['Altitude',dist(s.alt)],['Speed',f(s.speed||11020)+' m/s'],['G load',f(s.g||0)],['Peak',f(s.peak)],['Bank',f(s.bank,0)+'°'],['Chutes',['Stowed','Drogues','Mains'][s.gear]]]
 if(s.i===9)arr=[['From LM',dist(Math.hypot(s.x,s.z))],['Bearing',f((s.yaw/rad%360+360)%360,0)+'°'],['Survey',s.items.length+' / 4']]
 return arr
}
function numbers(ar){return ar.map(([l,v])=>'<div class="stat"><small>'+l+'</small><b>'+v+'</b></div>').join('')}
function modepick(){return '<div class="modes">'+(s.i===10?modes.slice(0,2):modes).map((q,j)=>btn('mode:'+j,q,mode===j?'on':'')).join('')+'</div>'}
function flightPads(){
 const pad=(head,body)=>'<div class="pad"><label class="tag">'+head+'</label>'+body+'</div>'
 const dir=hold('left','←','Left')+hold('back','↓','Back')+hold('right','→','Right')
 const H=hold
 let first='',second='',u='',i=s.i
 if([7,9,11].includes(i)){
  first=pad(i===9?'Moonwalk':band?'Attitude':'Translate',band&&i===7?H('yaw-','Y−','Yaw left')+H('pitch+','P+','Pitch up')+H('yaw+','Y+','Yaw right')+H('roll-','R−','Roll left')+H('pitch-','P−','Pitch down')+H('roll+','R+','Roll right'):(i===11?H('yaw-','Y−','Yaw left'):'<i></i>')+H('forward','↑','Forward')+(i===11?H('yaw+','Y+','Yaw right'):'<i></i>')+dir)
  if(i===7||i===11)second=pad(i===7?'Thrust':'Vertical','<i></i>'+H('throttle+','+','Increase')+'<i></i>'+H('brake','B','Brake')+H('throttle-','−','Decrease')+btn('abort','X','btn alert','aria-label="Abort"'))
  else second=pad('Turn',H('yaw-','↶','Turn left')+btn('jump','Hop')+H('yaw+','↷','Turn right'))
 }
 if(i===10)first=pad('Pitch',H('pitch-','−','Pitch back')+H('brake','B','Arrest rotation')+H('pitch+','+','Pitch forward'))
 if(i===13)first=pad('Bank',H('left','−','Bank left')+'<i></i>'+H('right','+','Bank right'))
 if(i===7)u=btn('axes',band?'Translate':'Attitude')+btn('assist',s.assist||s.auto?'Manual':'Assist')+btn('thrust','Set %')
 if(i===11)u=btn('dock',s.autoDock?'Disengage':'Auto dock')
 if(i===13)u=btn('drogue','Drogues')+btn('main','Mains')+btn('entry',s.autoEntry?'Disengage':'Auto chute')
 if(i===9)u=['flag','lr','seis','sample'].map((q,k)=>btn(q,['Flag','Reflector','Seismic','Sample'][k],s.items.some(x=>x.type===q)?'btn on':'btn')).join('')+btn('done','Return')
 if(i===10)u=btn('guide',s.assist?'Manual':'Auto pitch')+btn('abort','Abort','btn alert')
 let base=btn('pause',s.run?'Pause':session?'Resume':'Start')+speed()
 if(![9,11,13,10,7].includes(i))u=btn('next','Next chapter')
 return first+'<div class="tools">'+base+u+'</div>'+second
}
function brief(){
 let q=chapter[s.i]
 hud.className='vignette'
 hud.innerHTML='<div class="brief"><div class="eyebrow">'+n(s.i)+'   /   '+q.loc+'</div><h2>'+q.title+'</h2><p>'+q.brief+'</p>'+([7,10].includes(s.i)?modepick():'')+'<div class="actions">'+btn('pause',q.action,'primary')+(s.i===9?'':btn('cockpit','Cockpit'))+btn('help','Controls')+'</div></div><div class="gear briefgear">'+btn('next','Skip chapter','')+'</div>'
 plan()
}
function deck(){
 let active=inside||session||s.result
 if(!active)return brief()
 if(inside){
  strip.innerHTML='<div class="actions cocktools">'+btn('outside','Exterior')+['pilot','window','dsky','systems','hardware'].map((v,i)=>btn('view:'+v,['Panel','Window','DSKY','Systems','3D'][i],'btn '+(v===view?'on':''))).join('')+btn('pause',s.run?'Pause':session?'Resume':'Start')+speed()+'</div>'
  if(view==='hardware')hud.innerHTML='<div id="hardware"><div class="meta">Flight hardware • '+craft+'</div><p>Drag to orbit. Tap a switch or breaker.</p><span id="partread"></span></div>'
  if(view==='pilot'&&s.i===7)hud.innerHTML='<div class="deckCue">'+btn('thrust','Throttle')+btn('assist',s.assist||s.auto?'Manual':'Assist')+'</div>'
  if(view==='window'){strip.innerHTML=flightPads();hud.innerHTML='<div class="gear briefgear">'+btn('view:pilot','Panel','')+btn('outside','Exterior','')+'</div>'}
 }else{
   hud.className='flight'
   hud.innerHTML='<div id="read">'+numbers(stats())+'</div><div id="landmark" hidden><span></span></div>'+(s.i===7?'<canvas id="radar" width="300" height="335" aria-label="Landing radar and drift vector"></canvas>':'')+'<div class="gear">'+(s.i!==9?btn('cockpit','Cockpit',''):'')+btn('photoMode','Camera','')+btn('help','Controls','')+(s.i===7?btn('abort','Abort','alert'):'')+'<span id="alarm" class="mono amber"></span></div>'
   strip.innerHTML=flightPads()
 }
 if(s.result)strip.innerHTML='<div class="actions">'+btn('assess','Assessment')+btn('restart','Retry')+btn('next','Continue')+'</div>'
}
function assess(){
 let a=s.i===7,success=s.result==='Touchdown',q=s.reason,score=success?Math.max(1,Math.round(100-Math.abs(s.vy)*7-Math.hypot(s.vx,s.vz)*8-Math.min(55,s.accuracy*.6))):0
 let data=a?[['Site error',s.accuracy==null?'—':dist(s.accuracy)],['Vertical',f(s.vy,2)+' m/s'],['Lateral',f(Math.hypot(s.vx,s.vz),2)+' m/s'],['DPS left',f(s.savedFuel??s.fuel,0)+' kg'],['Elapsed',f(s.t)+' s'],['Assessment',score+' / 100']]:stats()
 openSheet('debrief','<div id="debrief">'+title(n(s.i)+' / '+chapter[s.i].title,s.result)+'<p>'+q+'</p><div class="numbers">'+numbers(data)+'</div><div class="actions">'+(success?btn('eva','Step outside','primary'):'')+btn('next',s.i===14?'Mission archive':'Next chapter',success?'btn':'primary')+btn('restart','Retry')+btn('chapters','Flight plan')+'</div></div>')
}
function hangar(){
 let items=Object.entries(data).map(([v,[q]])=>'<option value="'+v+'" '+(kind===v?'selected':'')+'>'+q+'</option>').join('')
 hud.className='vignette'
 hud.innerHTML='<div class="explabel"><div class="meta">Engineering   /   Drag to rotate</div><h2>'+(part<0?data[kind][0]:model(kind).parts[part].title)+'</h2><p>'+(part<0?data[kind][1]:'Component isolated. Drag to orbit, zoom to inspect, or reset to see the assembly.')+'</p><div class="row"><select aria-label="Select assembly" id="object">'+items+'</select>'+btn('reset','Reset')+'</div><div class="row"><small>Assembled</small><input type="range" min="0" max="1" value="'+explode+'" step=".01" id="explode" aria-label="Separate the components"><small>Exploded</small></div></div><div class="gear" style="bottom:auto;top:15vh"><div id="parts">'+model(kind).parts.map((p,j)=>btn('part:'+j,p.title,part===j?'on':'')).join('')+'</div></div>'
 $('object').onchange=e=>{kind=e.target.value;resetCam();explode=0;layout()}
 $('explode').oninput=e=>{explode=+e.target.value;part=-1;dirty=true}
}
function control(){
 hud.innerHTML='<div id="control"><div class="col"><div class="meta">01    /    '+chapter[s.i].title+'   ·   <span id="get"></span></div><canvas id="feed" width="640" height="330"></canvas></div><div class="col"><div class="meta">02    /    '+(s.i===9?'Landing site':'Forward window')+'</div><canvas id="feed2" width="640" height="330"></canvas></div><div class="col"><canvas id="map" width="640" height="300"></canvas></div><div class="col"><div class="meta">Flight dynamics   /   <span id="systems"></span></div><div class="numbers" id="tele"></div><div class="log" id="log"></div><p id="comms"></p></div></div>'
 strip.innerHTML='<div class="actions">'+btn('return','Flight')+btn('pause',s.run?'Pause':session?'Resume':'Start')+speed()+btn('radio','Radio')+btn('orbit','Plot')+btn('chapters','Plan')+'</div>'
}
function mapPage(){
 hud.innerHTML='<div id="chart"><div class="eyebrow">Trajectory   /   <span id="get"></span></div><h3 id="where"></h3><div class="actions">'+btn('earth','Earth–Moon')+btn('local','Spacecraft')+btn('solar','Solar system')+'</div><input id="seek" type="range" min="0" max="'+chapter[14].met+'" value="'+seek+'" aria-label="Mission time"><div class="actions">'+btn('goto','Open chapter')+btn('control','Mission Control')+'</div></div>'
 $('seek').oninput=e=>{seek=+e.target.value;dirty=true}
}
function layout(){
 if(inPlay)return
 dirty=true;cached=false;hits=[];hardwarePick=null;canvas.title='';strip.innerHTML='';hud.innerHTML='';hud.className=''
 let o=page==='home'
 sky.hidden=home.hidden=!o;canvas.hidden=o;rail.hidden=!(o||page==='flight'&&!session&&!inside&&!s.result)
 nav.innerHTML=navline(o?[['chapters','Chapters'],['chapter:7','Land Eagle'],['lm','Cockpit'],['hangar','Engineering'],['archive','Archive']]:[['chapters','Flight plan'],['return','Flight',page==='flight'],['control','Mission Control',page==='control'],['orbit','Trajectory',page==='orbit'],['hangar','Engineering',page==='hangar']])
 if(o)plan()
 if(page==='flight')deck()
 if(page==='control')control()
 if(page==='orbit')mapPage()
 if(page==='hangar')hangar()
}
function localFilm(uri){
 const pieces=[]
 for(let i=uri.indexOf(',')+1;i<uri.length;i+=262144){
  let raw=atob(uri.slice(i,i+262144)),bytes=new Uint8Array(raw.length)
  for(let k=0;k<bytes.length;k++)bytes[k]=raw.charCodeAt(k)
  pieces.push(bytes)
 }
 return URL.createObjectURL(new Blob(pieces,{type:'video/mp4'}))
}
function filmPlay(){
 if(!film.querySelector('track')){
  const captions=document.createElement('track')
  Object.assign(captions,{kind:'captions',srclang:'en',label:'English',src:asset('assets/en.vtt')})
  film.appendChild(captions)
 }
 if(!filmUrl){
  if(globalThis.embedded?.['assets/film.mp4'])filmUrl=localFilm(asset('assets/film.mp4'))
  else {
   let loaded=0
   $('buffering').textContent='Loading film…'
   filmUrl=Promise.all(Array.from({length:reels},async (_,i)=>{
    const uri=asset('assets/take-'+String(i+1).padStart(2,'0'))
    const res=await fetch(uri)
    if(!res.ok)throw Error('Missing reel '+(i+1))
    const part=await res.blob()
    $('buffering').textContent='Loading film · '+Math.round(++loaded*100/reels)+'%'
    return part
   })).then(blobs=>URL.createObjectURL(new Blob(blobs,{type:'video/mp4'})))
  }
 }
 player.hidden=false;$('buffering').hidden=!!film.src;sound.pause();clearKeys();$('app').inert=true
 Promise.resolve(filmUrl).then(url=>{if(player.hidden)return;if(!film.src)film.src=url;film.play().catch(()=>{});playerIdle()}).catch(()=>{filmUrl='';exitFilm();toast('Film unavailable. Check your connection.')})
}
let timer2
function playerIdle(){player.classList.remove('idle');clearTimeout(timer2);timer2=setTimeout(()=>{if(!film.paused)player.classList.add('idle')},2100)}
function exitFilm(){film.pause();player.hidden=true;$('app').inert=false;player.classList.remove('idle');dirty=true}
film.onerror=()=>{
 if(player.hidden)return
 filmUrl='';exitFilm();film.removeAttribute('src');film.load()
 toast('This browser could not play the H.264 film.')
}
film.onloadeddata=()=>$('buffering').hidden=true;player.onpointermove=playerIdle;player.onpointerdown=playerIdle;film.onended=exitFilm;film.onpause=playerIdle
function command(a){
 let [op,q]=a.split(':'),i=s.i
 if(op==='playground'){field(q||'walk');return}
 if(op==='audio'){manualMute=sound.enabled;aud(!sound.enabled);if(runMenu==='settings')settings();return}
 if(op==='clip'){receive(+q);return}
 if(op==='photo'){gallery(+q);return}
 if(op==='quality'){quality=+q;resize();settings();return}
 if(op==='close'){closeSheet();sound.pause();return}
 if(runMenu)closeSheet()
 dirty=true
 if(op==='cab'){
  let message=operateCabin(s,a);toast(message);if(!s.radio)sound.pause()
  if($('partread'))$('partread').textContent=message
  if(q==='key'&&page==='hangar'){page='flight';inside=true;view='dsky';layout()}
  return
 }
 if(op==='view'){if(page==='hangar')craft=kind.slice(0,2);page='flight';view=q;inside=true;resetCam();layout();return}
 if(op==='part'){part=part===+q?-1:+q;explode=part>=0?.78:0;zoom=1;layout();return}
 if(op==='chapter'){select(+q);return}
 if(op==='mode'){mode=+q;select(i);return}
 if(op==='home'){if(location.hash)history.replaceState(null,'',location.pathname+location.search);pending=false;page='home';sound.pause();layout();return}
 if(op==='film'){filmPlay();return}
 if(op==='exitfilm'){exitFilm();return}
 if(op==='begin'){select(0,true);return}
 if(op==='menu'){menu();return}
 if(op==='archive'){gallery();return}
 if(op==='help'){help();return}
 if(op==='settings'){settings();return}
 if(op==='chapters'){chapters();return}
 if(op==='assess'){assess();return}
 if(op==='radio'){receive();return}
 if(op==='restart'){select(i);return}
 if(op==='pause'){launch();return}
 if(op==='next'){if(i===14)gallery(6);else select(i+1);return}
 if(op==='eva'){select(9,true);return}
 if(op==='done'){select(10);return}
 if(op==='lm'||op==='cm'){if(op==='lm'&&s.i===7&&session){inside=true;view='pilot';craft='LM';resetCam();layout();return}select(op==='lm'?7:4);inside=true;craft=op.toUpperCase();view='pilot'}
 if(op==='speed'){let a=[1,2,5,10,25,50];rate=a[(a.indexOf(rate)+1)%a.length]}
 if(op==='orbit'){sound.pause();seek=s.met;orbitZoom=1;page='orbit'}
 if(op==='earth')orbitZoom=1
 if(op==='local')orbitZoom=21
 if(op==='solar')orbitZoom=.00073
 if(op==='goto'){select(chapter.findLastIndex(c=>c.met<=seek));return}
 if(op==='control'){page='control'}
 if(op==='return'){page='flight'}
 if(op==='hangar'){sound.pause();page='hangar';resetCam();explode=0}
 if(op==='reset'){resetCam();explode=0}
 if(op==='sandbox'){mode=1;select(7);s.alt=250;s.y=s.alt+ground(s.x,s.z);s.vx=s.vz=s.vy=0;s.throttle=(6720+s.fuel+s.rcsFuel)*1.624/45040;toast('Sandbox · 250 m hover. Try the RCS controls.')}
 if(op==='cockpit'||op==='outside'){inside=op==='cockpit'?!inside:false;view='pilot';resetCam();page='flight'}
 if(op==='abort'||op==='jump'||op==='main'||op==='drogue'||op==='flag'||op==='lr'||op==='seis'||op==='sample'){
  if(!session)launch()
  toast(act(s,op));if(op==='abort')toast('Abort command')
  if(s.result){layout();assess();return}
 }
 if(op==='axes')band=band?'':'rotation'
 if(op==='assist')act(s,s.assist||s.auto?'manual':'assist')
 if(op==='guide')s.assist=!s.assist
 if(op==='dock')s.autoDock=!s.autoDock
 if(op==='entry')s.autoEntry=!s.autoEntry
 if(op==='thrust'){
  if(s.assist||s.auto)act(s,'manual')
  layout();openSheet('thrust',title('Manual control','Throttle')+'<p>Guidance is disengaged. The current hover setting is about '+f(100*(6720+s.fuel+s.rcsFuel)*1.624/45040,1)+'%. A constant setting will drift as mass changes.</p><h3 id="val">'+f(s.throttle*100,1)+'%</h3><input id="th" type="range" aria-label="Throttle %" min="0" max="100" step="0.1" value="'+s.throttle*100+'">'+btn('close','Set throttle','primary'))
  $('th').oninput=e=>{s.throttle=+e.target.value/100;$('val').textContent=f(s.throttle*100,1)+'%'};return
 }
 if(op==='photoMode'||op==='exitphoto'){photo=op==='photoMode';$('app').hidden=photo;$('still').hidden=!photo;clearKeys()}
 if(op==='shutter'){let a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download='Apollo11-'+clock(s.met).replaceAll(':','-')+'.png';a.click();return}
 layout()
}
function click(a){if(sound.enabled)sound.click(s.i%4);command(a)}
document.addEventListener('click',e=>{let b=e.target.closest('button[data-act]');if(b&&!b.dataset.hold)click(b.dataset.act)})

const moving=['throttle+','throttle-','left','right','back','forward','yaw+','yaw-','pitch+','pitch-','roll+','roll-','brake']
function locate(e){let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height
 if(hardwarePick){
  let j=hardwarePick(x,y),p=model(page==='hangar'?kind:craft+'deck').parts[j]
  if($('partread')&&p&&lastPick!==p.title){lastPick=p.title;$('partread').textContent=p.title}
  if(!p?.action)return
  return {action:p.action,label:p.title}
 }
 return hits.find(h=>x>=h.x&&y>=h.y&&x<=h.x+h.w&&y<=h.y+h.h)}
const gap=()=>{let [a,b]=[...pressed.values()];return b?Math.hypot(a.x-b.x,a.y-b.y):0}
document.addEventListener('pointerdown',e=>{
 const b=e.target.closest('button[data-hold]'),h=e.target===canvas?locate(e):null,op=b?.dataset.act||h?.action
 if(op){
   if(moving.includes(op)){
    if(!session)launch()
    held.set(e.pointerId,op);b?.classList.add('down');e.target.setPointerCapture?.(e.pointerId)
   }else click(op)
   e.preventDefault();return
 }
 if(e.target!==canvas)return
 canvas.setPointerCapture(e.pointerId)
 pressed.set(e.pointerId,{x:e.clientX,y:e.clientY});grab={x:e.clientX,y:e.clientY,gap:gap()}
})
document.addEventListener('pointermove',e=>{
 if(e.target===canvas&&inside&&!pressed.size){let h=locate(e);canvas.style.cursor=h?'pointer':'grab';canvas.title=h?.label||''}
 if(!grab||!pressed.has(e.pointerId))return
 pressed.set(e.pointerId,{x:e.clientX,y:e.clientY})
 let dx=e.clientX-grab.x,dy=e.clientY-grab.y,d=gap()
 if(d&&grab.gap)zoom=clamp(zoom*grab.gap/d,.35,3.8)
 else if(page==='orbit')orbitSpin+=dx*.005
 else if(page==='flight'&&s.i===9&&!inside){s.yaw+=dx*.0055;s.look=clamp((s.look||0)-dy*.005,-1.16,1.04)}
 else {az+=dx*.005;el=clamp(el+dy*(inside&&view!=='hardware'?-.005:.005),-1.11,1.16)}
 grab={x:e.clientX,y:e.clientY,gap:d};dirty=true
})
for(let name of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(name,e=>{
 held.delete(e.pointerId);pressed.delete(e.pointerId)
 e.target.classList?.remove('down')
 const last=[...pressed.values()][0];grab=last?{...last,gap:0}:null
})
canvas.addEventListener('wheel',e=>{e.preventDefault();let fac=Math.exp(e.deltaY*.0012);if(page==='orbit')orbitZoom=clamp(orbitZoom/fac,.00055,84);else zoom=clamp(zoom*fac,.3,4);dirty=true},{passive:false})
const keyMap={w:'throttle+',s:'throttle-',arrowup:'forward',arrowdown:'back',arrowright:'right',arrowleft:'left',a:'roll-',d:'roll+',q:'yaw-',e:'yaw+',i:'pitch+',k:'pitch-',b:'brake'}
function key(e){
 if(inPlay){if(queued&&e.key==='Escape')exitField();return}
 let k=e.key.toLowerCase(),down=e.type==='keydown'
 if(!down){delete keys[keyMap[k]];return}
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(k==='escape'){
   if(!player.hidden)exitFilm();else if(photo)command('exitphoto');else if(runMenu)closeSheet();else if(inside)command('outside');else menu()
   return
 }
 if(runMenu||!player.hidden||photo||e.target.matches('input,select'))return
 if(e.repeat){if(keyMap[k]||k===' ')e.preventDefault();return}
 if(inside&&view==='dsky'&&('0123456789+-'.includes(k)||['v','n','enter','r','backspace'].includes(k))){
  e.preventDefault();click('cab:key:'+({v:'VERB',n:'NOUN',enter:'ENTR',r:'RSET',backspace:'CLR'}[k]||k));return
 }
 if(k===' '&&e.target.matches('button:focus-visible'))return
 if(k===' '){e.preventDefault();click(page==='home'?'begin':s.i===9&&s.run?'jump':'pause');return}
 if(k==='h'){click('help');return}
 if(page!=='flight')return
 if(keyMap[k]){keys[keyMap[k]]=1;e.preventDefault()}
 if(k==='x'&&[7,10,11].includes(s.i))click('abort')
 if(k==='c'&&s.i!==9)click('cockpit')
 if(k==='p')click('photoMode')
}
addEventListener('keydown',key);addEventListener('keyup',key);addEventListener('resize',()=>{resize();layout();clearTimeout(coverTimer);coverTimer=setTimeout(hero,180)})
addEventListener('blur',clearKeys);document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden){clearKeys();sound.pause();if(s.run){s.run=false;layout()}}})
function input(){
 const k={...keys};for(let a of held.values())k[a]=1
 let pad
 try{pad=navigator.getGamepads?.()[0]}catch{}
 if(!pad)return k
 let b=pad.buttons.map(x=>x.pressed),v=pad.axes.map(q=>Math.abs(q)<.15?0:q)
 function axis(u,a,c){if(u)k[u>0?c:a]=Math.abs(u)}
 axis(v[0],'left','right');axis(v[1],'forward','back')
 if(s.i===9){axis(v[2],'yaw-','yaw+');s.look=clamp((s.look||0)-.02*(v[3]||0),-1,1)}
 else{axis(v[2],'roll-','roll+');axis(v[3],'pitch+','pitch-')}
 if(b[4])k['yaw-']=1;if(b[5])k['yaw+']=1
 if(b[6])k['throttle-']=pad.buttons[6].value;if(b[7])k['throttle+']=pad.buttons[7].value
 k.brake=b[1]||k.brake
 for(let [j,a] of [[0,page==='home'?'begin':s.i===9&&s.run?'jump':'pause'],[9,'pause'],[3,'cockpit'],[2,s.i===13?(s.gear?'main':'drogue'):'assist'],[8,'abort']])if(b[j]&&!lastPad[j]&&(page==='flight'||a==='begin'))click(a)
 lastPad=b;return k
}
function radar(){
 const g=$('radar').getContext('2d')
 g.clearRect(0,0,300,335);g.save();g.translate(150,145)
 g.fillStyle='rgba(6,10,13,.83)';g.strokeStyle='#c0c6c783';g.lineWidth=1.5
 function ring(r,fill=false){g.beginPath();g.arc(0,0,r,0,TAU);if(fill)g.fill();g.stroke()}
 function line(x,y,a,b){g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()}
 ring(137,true);g.strokeStyle='#b9cac94f';ring(78);ring(32);line(-127,0,127,0);line(0,-125,0,125)
 g.textAlign='center';g.fillStyle='#eee';g.font='20px monospace'
 if(!s.radar||s.radarDrop){g.fillText('NO RADAR',0,8);g.restore();return}
 let r=Math.hypot(s.x,s.z),scale=104/Math.max(14,r*1.17)
 let x=-s.x*scale,y=-s.z*scale
 g.fillText('N',0,-109)
 g.lineWidth=3.5;g.strokeStyle='#f2b768'
 g.save();g.translate(x,y);ring(15);line(-22,0,-10,0);line(10,0,22,0);line(0,-22,0,-10);line(0,10,0,22);g.restore()
 let v=clamp(23,0,95/Math.max(.05,Math.hypot(s.vx,s.vz)))
 g.strokeStyle='#eeeeed';g.lineWidth=4;line(0,0,s.vx*v,s.vz*v)
 g.save();g.rotate(s.yaw);g.beginPath();g.moveTo(0,-12);g.lineTo(8,9);g.lineTo(-8,9);g.closePath();g.fill();g.restore()
 g.fillStyle='#0c1012ed';g.fillRect(-142,138,284,46);g.fillStyle='#ffd598'
 g.fillText(s.contact?'CONTACT':(r>999?f(r/1000,2)+' km':f(r)+' m')+'  /  '+f(s.yaw/rad,0)+'°',0,168)
 g.restore()
}
function drawFlight(W,H){
 if(inside&&view==='hardware'){
  let deck=craft+'deck'
  let r=render(ctx,W,H,s,{kind:deck,cam:{az:az+.09,el:.1+el,span:1.04,shift:[0,.148]},fit:1.81,zoom,move:hardwareMove})
  hits=[];hardwarePick=r.pick;return
 }
 let i=s.i,brief=!session&&!inside&&!s.result,p=cameraPose(i,s,s.t)
 if(!inside&&s.i===10&&s.alt>310)p.at=[0,3.8,0];p.az+=az;p.el=clamp(p.el+el,-1.18,1.38)
 if(brief&&i!==9){
  if(compact()&&height>610){p.shift=[0,.34];p.span*=i===0?2.36:1.38}
  else {p.shift=[.375,.04];p.span*=i===0?1.09:1.21}
 }else if(!inside&&i!==9){
  if(compact()){p.span*=i===0?1.1:1.12;p.shift=[0,.036]}
  if(i===13&&s.gear){p.at=[0,s.gear===1?8:23,0];p.span=s.gear===1?23:69}
  if(i===7&&s.alt>3&&session){p.el=clamp(.65+el,-.37,1.45);p.span*=1.24}
  if(i===0&&s.t<8)p.span=141;else if(i===0){p.span=45;p.at=[0,45,0]}
  if(i===6)p.span+=s.z*.5
 }
 let cab=inside&&view!=='window'
 let cut=cab?Math.min(H*.12,72*dpr):0,bot=cab?Math.min(H*.17,(compact()?108:70)*dpr):0
 let q=(quality===0?.81:1)*(s.run&&!photo?capRate:1)
 let opt={inside,view,cam:p,zoom,pan:az,look:el,quality:q}
 if(i===9&&!session&&!inside)opt={...opt,outside:true,cam:{at:[0,3.15,0],az:-.48+az,el:.09+el,span:12.4,shift:compact()?[0,.34]:[.37,0]}}
 let z=render(ctx,W,H,s,opt)
 if(brief&&Math.abs(az)+Math.abs(el)<.0001&&zoom===1)photograph(ctx,W,H,s.i)
 hits=[]
 if(cab){
  if(view==='pilot'){
   hits=opticDeck(ctx,W,H,cut,bot,s,craft,az,el,zoom)
  }else{
   ctx.save();ctx.translate(0,cut)
   hits=drawCabin(ctx,W,H-cut-bot,s,craft,view)
   ctx.restore()
  }
  ctx.fillStyle='#050709';ctx.fillRect(0,0,W,cut);ctx.fillRect(0,H-bot,W,bot)
 }
 let q1=$('landmark')
 if(q1){
   q1.hidden=true
   if(i===11){
    let u=[s.z/2,0,0]
    let [x,y]=z.point(u);x/=W;y/=H

    q1.style.left=x*100+'%';q1.style.top=y*100+'%';q1.hidden=false
    q1.firstChild.textContent=f(Math.hypot(s.x,s.y),2)+' m offset'
   }
 }
}
function doControl(){
 let c=$('feed'),u=$('feed2'),q=$('map')
 if(!c||!u||!q)return
 let p=cameraPose(s.i,s,s.t)
 render(c.getContext('2d'),640,330,s,{cam:{...p,az:p.az-.22}})
 render(u.getContext('2d'),640,330,s,s.i===9?{outside:true,cam:{...p,at:[0,2,0],span:16,az:-.33}}:{inside:true,view:'window'})
 orbitChart(q.getContext('2d'),640,300,s.met,1,0,true)
 $('get').textContent=clock(s.met)
 $('systems').textContent=(s.rcs?'RCS on':'RCS off')+' • '+(s.radarDrop?'Radar data invalid':s.radar?'Radar on':'Radar off')+' • '+(s.alarm||s.result||'Nominal')
 $('tele').innerHTML=numbers(stats())
 $('log').innerHTML=s.events.map(e=>'<div>'+e.time+'   '+e.msg+'</div>').join('')||'Standing by'
 $('comms').textContent=sound.transcript||'Radio archive · '+['Liftoff','Tranquility Base','First step'][cue(s.i)]
}
function photograph(g,W,H,i){
 if(i===0&&imagery['archive/s69-39961']){
  const img=imagery['archive/s69-39961'],mobile=compact(),w=mobile?W:Math.min(W*.66,H*.91),h=w*img.height/img.width
  const x=mobile?0:W-w,y=mobile?H*.018:H*.47-.36*h
  g.fillStyle='#030506';g.fillRect(0,0,W,H)
  g.drawImage(img,x,y,w,h)
  const tint=mobile?g.createLinearGradient(0,y,0,y+h):g.createLinearGradient(x,0,x+w,0)
  tint.addColorStop(0,mobile?'#03050666':'#030506')
  tint.addColorStop(mobile?.42:.44,'#03050600')
  tint.addColorStop(1,mobile?'#030506':'#03050620')
  g.fillStyle=tint;g.fillRect(x,y,w,h);return
 }
 const item=({3:'columbia',4:'train',5:'train',6:'orbit',7:'flight',8:'horizon',9:'base',10:'gear',12:'columbia'})[i]
 if(!item||!imagery[item])return
 g.fillStyle='#020304';g.fillRect(0,0,W,H)
 const small=compact()
 const bg=i<=4||i===12?'limb':i<=7?'mare':null
 if(bg==='mare'&&render?.moon)render.moon.orbit(g,W,H,small?.34:.56,-1.06,.22,1.15)
 else if(bg){
  const m=imagery[bg],w=Math.max(W*1.14,H*1.84)
  g.save();g.globalAlpha=bg==='mare'?.69:.91;g.translate(.48*W,H*(small?.31:.58))
  g.rotate(-.128);g.drawImage(m,-w/2,bg==='mare'?0:-w*.145,w,w*m.height/m.width);g.restore()
 }
 const photo=imagery[item],w=['base','gear','horizon'].includes(item)?Math.max(W*1.43,H*1.91):Math.min(W*(small?1.54:.85),H*(small?1.06:1.26)),h=w*photo.height/photo.width
 const focus=item==='horizon'?.716:.5
 g.drawImage(photo,W*(small?.52:.667)-w*focus,H*(small?.315:.455)-h*.5,w,h)
}
function hardwareMove(p){
 let action=p.action||''
 if(action.startsWith('cab:switch:')&&!s[action.split(':')[2]])return p.title.includes('Breaker')?T(0,0,.011):pivot(p.center,RX(1.06))
 if(action.startsWith('cab:key:')&&s.cabin.key===action.split(':')[2]&&s.cabin.pressed>performance.now())return T(0,0,-.013)
 return I
}
function renderHangar(W,H){
 let p=model(kind).parts[part],shift=compact()?[0,.264]:[.18,.05],cam={az:.41+az,el:.088+el,shift}
 if(p){cam.at=p.center.map((v,j)=>v+p.offset[j]*explode);cam.span=Math.max(p.size*1.73,sizes[kind]*.029)}
 let r=render(ctx,W,H,s,{kind,explode,cam,isolate:part,zoom:zoom*(compact()?1.37:1),quality:quality?1:.86,move:hardwareMove})
 hardwarePick=kind.endsWith('deck')&&part<0?r.pick:null
}
function frame(now){
 requestAnimationFrame(frame)
 if(inPlay){if(ready)play?.frame(now);return}
 let dt=Math.min(.35,Math.max(0,(now-last)/1000));last=now
 if(runMenu||!player.hidden){
   if($('quote')&&sound.transcript)$('quote').textContent=sound.transcript
   return
 }
 const k=input()
 if(!ready||page==='home'||document.hidden)return
 let flying=(page==='flight'||page==='control')&&!photo
 if(s.run&&flying){
   if(s.i===7&&s.auto&&['left','right','back','forward','pitch+','pitch-','roll+','roll-','throttle+','throttle-'].some(k1=>k[k1])){act(s,'manual');toast('Manual control');layout()}
   accum+=dt*rate
   let d=Math.floor(accum*120)/120
   if(d>0){advance(s,k,d);accum-=d}
   if(s.result){if(sound.enabled)sound.tone(s.result==='Touchdown'?880:320,.25);layout();assess();return}
   if(s.i===7&&s.contact&&!alerted){alerted=true;sound.tone(910,.36);toast('Contact light')}
   if(s.i===7&&s.dry&&!alerted){alerted=true;toast('Fuel exhausted')}
 }
 sound.update(s,inside&&!photo,!flying)
 let w=canvas.width,h=canvas.height
 if(!dirty&&(!s.run||!flying)&&!(inside&&now-mark>200)&&page!=='control')return
 if(!dirty&&now-mark<(page==='control'?215:quality===0?48:30))return
 dirty=false;mark=now
 if(page==='flight'){
  let stamp=performance.now()
  drawFlight(w,h)
  if(quality===1&&s.run&&!photo&&performance.now()-stamp>67)capRate=.7
  if($('read'))$('read').innerHTML=numbers(stats());if($('radar'))radar()
  if($('alarm'))$('alarm').textContent=s.radarDrop?'RADAR DATA':s.alarm?'PROG '+s.alarm:s.dry?'NO FUEL':s.contact?'CONTACT':!s.rcs?'RCS OFF':!s.run?'PAUSED':''
 }else if(page==='hangar')renderHangar(w,h)
 else if(page==='control'){ctx.clearRect(0,0,w,h);doControl()}
 else if(page==='orbit'){
  $('get').textContent=clock(seek);$('where').textContent=chapter.findLast(c=>c.met<=seek)?.title||'Liftoff'
  orbitChart(ctx,w,h,seek,orbitZoom,orbitSpin)
 }
}
resize();layout();requestAnimationFrame(frame)
const routes={land:'chapter:7',playground:'playground:walk',walk:'eva',rover:'playground:rover',spacewalk:'playground:space',moon:'playground:moon',dock:'chapter:11',entry:'chapter:13',launch:'chapter:0',engineering:'hangar',archive:'archive',control:'control',eagle:'lm',columbia:'cm',map:'orbit',manual:'help',film:'film'}
function route(){let a=routes[location.hash.slice(1)];if(inPlay){play?.close();exitField()}if(a)command(a)}
addEventListener('hashchange',route)
async function load(){
 let imgs=imagery
 const pictures={jpg:['archive/s69-39961','plain','terre','lune','soil','cloud','limb','field','mare','ocean'],webp:['height','normal','moon-2025','horizon','console','cmdeck','flight','orbit','train','base','gear','columbia'],png:['console-z','cmdeck-z']}
 async function image(k,file){
  let pic=new Image();pic.src=asset('assets/'+k+'.'+file);await pic.decode();imgs[k]=pic
 }
 await Promise.all([...Object.entries(pictures).flatMap(([ext,names])=>names.map(k=>image(k,ext))),...['lm','csm','saturn'].map(async k=>{
  let url=asset('assets/'+k+'.mesh'),buffer
  if(url.startsWith('data:'))buffer=Uint8Array.from(atob(url.split(',')[1]),ch=>ch.charCodeAt(0)).buffer
  else {let r=await fetch(url);if(!r.ok)throw Error('Missing '+k);buffer=await r.arrayBuffer()}
  installVehicle(k,buffer)
 })])
 opticDeck=pressure(make,imgs)
 if(page==='hangar'){part=-1;layout()}
 render=scene(make,imgs,Math.min(1680,Math.max(870,Math.round(canvas.width))))
 ready=true;dirty=true
 if(queued)field(...queued);else hero()
 if(page!=='home'&&!session&&pending){pending=false;launch()}
}
let pending=false
route()
load().catch(e=>{console.error(e);if(inPlay)$('statusLine').textContent='A map failed to load. Reload to try again.';else toast('A map did not load. Reload to try again.')})
