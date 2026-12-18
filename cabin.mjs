// Flight-deck and Block II DSKY trainer. See docs/Cockpit.md for representation limits.
const pi=Math.PI, ft=1/.3048, cap=(v,l,h)=>Math.max(l,Math.min(h,v)), pad=(v,n=2)=>(''+v).padStart(n,'0')
const time=()=>globalThis.performance?.now?.()??Date.now()
const names={radar:'Landing radar',rcs:'Reaction control',engine:'Engine arm',radio:'Communications',lights:'Flood lighting',agc:'Computer display',fdai:'Attitude indicator',tapes:'Tape meters'}
const modes={'00':'Idle','11':'Earth ascent monitor','30':'External ΔV','40':'Service propulsion','63':'Braking','64':'Approach','66':'Rate of descent','68':'Landing confirmation','71':'Entry initialisation'}
const inputs={'20':'Gimbal angles','36':'Mission clock','60':'Surface motion','09':'Alarm registers'}
export function initCabin(s){
 const cabin=s.cabin={
   craft:'LM', guided:true, msg:'', verb:'16',noun:'36', active:[],input:'',typing:'', alarmLog:[],previous:'',err:false,
   manual:'', hold:null,test:0,offset:0,bright:1,key:'',pressed:0,load:null
 }
 for(const k of Object.keys(names)) if(s[k]===undefined)s[k]=true
 return cabin
}
function monitor(s,c){
 if(s.alarm && s.alarm!==c.previous) c.alarmLog.push(String(s.alarm).slice(-4))
 c.previous=s.alarm||''
}
function registers(s,c,n){
 const tm=Math.max(0,Math.floor(((s.met||0)+c.offset)*100)), log=c.alarmLog
 if(n==='09')return [log[0]||0,log[1]||0,log.length>3?'4'+log.at(-1):log.at(-1)||0]
 if(n==='20')return [s.roll,s.pitch,s.yaw].map(v=>Math.round((((v||0)*180/pi)%360+360)%360*100)%36000)
 if(n==='60')return [Math.hypot(s.vx||0,s.vz||0)*ft*10,(s.vy||0)*ft*10,Math.max(0,(s.alt||0))*ft].map(Math.round)
 return [Math.floor(tm/360000),Math.floor(tm/6000)%60,tm%6000]
}
function program(s,c){return c.manual||pad(s.program??'00').slice(-2)}
function defaults(s,c){
 c.verb='16';c.noun=c.craft==='LM' && ['66','64','63'].includes(program(s,c))?'60':'36';c.hold=null
}
function keypress(s,c,k){
 let ans=m=>(c.msg=m,m)
 let release=()=>{c.typing='';c.input='';c.active=[];c.load=null}
 let err=m=>{c.err=true;release();return ans(m)}
 if(!s.agc)return ans('Close the display breaker first')
 c.key=k;c.pressed=time()+160
 if(k==='RSET'){
   c.err=false;c.alarmLog=[];c.previous=s.alarm='';c.test=0
   release();if(c.noun==='09')defaults(s,c)
   return ans('Alarm registers reset')
 }
 if(k==='KEY REL'){release();c.manual='';defaults(s,c);return ans('Released to flight display')}
 if(k==='CLR'){c.input='';c.err=false;return ans('Entry cleared')}
 if(c.err)return ans('Press RSET to clear OPR ERR')
 if(k==='VERB'||k==='NOUN'){
   if(c.typing==='verb'&&c.input.length===2)c.active[0]=c.input
   if(k==='VERB')c.active=[]
   c.input='';c.load=null;c.typing=k.toLowerCase();return ans('Key two '+c.typing+' digits')
 }
 if(k==='PRO'){
  if(c.typing==='program'&&c.input.length===2)return keypress(s,c,'ENTR')
  return ans('No pending proceed request')
 }
 if(/[0-9+-]/.test(k)&&k.length===1){
   if(!c.typing)return err('Press VERB first')
   if(c.typing==='data'){
    if(k==='+'||k==='-'){c.input=k;return ans('Enter decimal magnitude')}
    if(!c.input)return err('Start decimal input with + or −')
    if(c.input.length>=6)return err('Five digits maximum')
   }else if(c.input.length===2||isNaN(+k))return err('Enter a two-digit code')
   c.input+=k
   return ans(c.typing==='data'?'ENTR to store register':c.typing==='verb'?'NOUN or ENTR to continue':'Press ENTR')
 }
 if(k!=='ENTR')return ans('Press VERB to begin')
 if(c.typing==='program'){
   if(!modes[c.input]||!(c.craft==='LM'?['00','63','64','66','68']:['00','11','30','40','71']).includes(c.input))return err('Program not in this trainer')
   c.manual=c.input;release();defaults(s,c);return ans('Rehearsal · '+modes[c.manual])
 }
 if(c.typing==='data'){
   const i=c.load.length,v=Number(c.input)
   if(c.input.length<2||Math.abs(v)>[999,59,5999][i])return err('Register out of range')
   c.load.push(v);c.input=''
   if(i<2)return ans(i===0?'Load minutes with sign':'Load hundredths of seconds')
   c.offset=c.load[0]*3600+c.load[1]*60+c.load[2]/100-(s.met||0)
   release();c.verb='16';c.noun='36';c.hold=null;return ans('Local computer time set')
 }
 const v=c.typing==='verb'?c.input:c.active[0]||c.verb, n=c.typing==='noun'?c.input:c.noun
 release()
 if(v==='37'){c.typing='program';return ans('Program number then ENTR')}
 if(v==='35'){
  if(program(s,c)!=='00')return err('Select P00 for lamp test')
  c.test=time()+5000;return ans('Five-second light test')
 }
 if(v==='25'&&n==='36'){c.typing='data';c.load=[];return ans('Load hours with sign')}
 if((v==='05'&&n==='09')||(['06','16'].includes(v)&&['20','36','60'].includes(n)&&!(n==='60'&&c.craft!=='LM'))){
   c.verb=v;c.noun=n;c.hold=v==='16'?null:registers(s,c,n)
   return ans(inputs[n]+' · '+(v==='16'?'live':'snapshot'))
 }
 return err('Unsupported combination')
}
export function operateCabin(s,action){
 const c=s.cabin||initCabin(s);monitor(s,c)
 const [,op,k]=action.split(':')
 if(op==='key')return keypress(s,c,k)
 if(op==='guide'){c.guided=!c.guided;return c.guided?'Guided entry':'Advanced entry'}
 if(op==='fault'){s.alarm=c.previous==='1202'?'1201':'1202';monitor(s,c);return c.msg='Executive overflow · '+s.alarm}
 if(op==='reset'){return keypress(s,c,'RSET')}
 if(op==='bright'){c.bright=c.bright===1?.42:c.bright===.42?.72:1;return 'Panel illumination '+Math.round(c.bright*100)+'%'}
 if(op==='switch'&&names[k]){s[k]=!s[k];return names[k]+(s[k]?' on':' off')}
 return ''
}
// Instrument artwork is constructed in local panel coordinates. Apply the same
// projected face transform to both the paint and each physical interaction region.
export function drawCabin(g,W,H,s,craft='LM',view='pilot'){
 const c=s.cabin||initCabin(s),lm=craft==='LM',hits=[],t=time()
 if(c.craft!==craft){c.craft=craft;c.manual='';c.typing='';c.active=[];c.hold=null;c.verb='16';c.noun='36';c.load=null;c.input=''}
 if(!c.initial){defaults(s,c);c.initial=true}
 monitor(s,c)
 const bg='#101213',edge='#0a0c0d',silver='#c0bdb4',ink='#ddd9ca',green='#a0fc97',amber='#ffb963'
 const mm=(x,y)=>g.translate(x,y),sv=()=>g.save(),rs=()=>g.restore()
 const grad=(x,y,X,Y,...arr)=>{const a=g.createLinearGradient(x,y,X,Y);arr.forEach((v,i)=>a.addColorStop(i/(arr.length-1),v));return a}
 const rad=(x,y,r,...arr)=>{const a=g.createRadialGradient(x,y,0,x,y,r);arr.forEach((v,i)=>a.addColorStop(i/(arr.length-1),v));return a}
 function hit(x,y,w,h,action,label){
  const m=g.getTransform(),px=m.a*x+m.c*y+m.e,py=m.b*x+m.d*y+m.f
  hits.push({x:px+Math.min(0,m.a*w)+Math.min(0,m.c*h),y:py+Math.min(0,m.b*w)+Math.min(0,m.d*h),w:Math.abs(m.a*w)+Math.abs(m.c*h),h:Math.abs(m.b*w)+Math.abs(m.d*h),action,label})
 }
 function fill(k,stroke,width=1){if(k){g.fillStyle=k;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}}
 function rect(x,y,w,h,col,r=0,st,l=1){
  if(!r&&!st){g.fillStyle=col;g.fillRect(x,y,w,h);return}
  g.beginPath();if(r)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);fill(col,st,l)
 }
 function circ(x,y,r,col,st,l=1){g.beginPath();g.arc(x,y,r,0,2*pi);fill(col,st,l)}
 function path(xy,k,st,l=1){
   g.beginPath();g.moveTo(xy[0],xy[1]);for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);if(k)g.closePath();fill(k,st,l)
 }
 const line=(x,y,X,Y,k,l=1)=>path([x,y,X,Y],null,k,l)
 function txt(q,x,y,h,col=ink,w=400,align='center',face='Inter,sans-serif',max=900){
  g.fillStyle=col;g.font=w+' '+h+'px '+face;g.textAlign=align;g.textBaseline='middle';g.fillText(String(q),x,y,max)
 }
 const mono=(q,x,y,h,col=ink,w=400,align='center')=>txt(q,x,y,h,col,w,align,'monospace')
 function screw(x,y,r=5){
  circ(x+1.4,y+2,r+1.4,'#0a0b0daa');circ(x,y,r,grad(x,y-r,x,y+r,'#ece8d9','#6e6e65','#252521','#8d8780'),edge)
  const a=3.14*Math.sin(x*5+y*3)
  line(x-r*.77*Math.cos(a),y-r*.77*Math.sin(a),x+r*.77*Math.cos(a),y+r*.77*Math.sin(a),edge,r*.39)
 }
 function box(x,y,w,h,tone=0,r=6){
   rect(x+2,y+5,w,h,'#030404bb',r)
   rect(x,y,w,h,grad(x,y,x+12,y+h,...(tone===1?['#676865','#464946','#303232']:tone===2?['#3c3d39','#242522','#191b1a']:['#41474a','#293438','#1a2126'])),r,edge,2)
   line(x+r,y+1.6,x+w-r,y+1.6,'#e1decb66',1.8);line(x+1,y+r,x+1,y+h-r,'#dddac855')
   line(x+r,y+h-2,x+w-r,y+h-2,'#141616',2)
 }
 function bolts(x,y,w,h,d=10,r=4){
   for(const a of [x+d,x+w-d]) for(const b of [y+d,y+h-d])screw(a,b,r)
 }
 function glow(x,y,r,color='#fdaf52'){
   circ(x,y,r,rad(x,y,r,color+'60',color+'1a',color+'00'))
 }
 function label(x,y,w,h,q,on=false,col=amber,sz=11){
  rect(x,y,w,h,edge,3,'#696861',1)
  rect(x+3,y+3,w-6,h-6,on?grad(x,y,x,y+h,'#fff2c0',col,col):grad(x,y,x,y+h,'#252622','#34362e','#3e3d32'),2)
  if(on)glow(x+w/2,y+h/2,w*.8,col)
  txt(q,x+w/2,y+h/2+.5,sz,on?'#161409':'#8c8d7f',700,'center','Inter,sans-serif',w-10)
 }


 // Electroluminescent segments are individually drawn rather than relying on a webfont.
 function digits(str,x,y,step,test=false){
  const seg=[63,6,91,79,102,109,125,7,127,111],hex=[[2,0,15,0],[17,2,17,14],[17,18,17,30],[2,32,15,32],[0,18,0,30],[0,2,0,14],[2,16,15,16]]
  sv();mm(x,y);g.scale(step/26,step/26);g.lineCap='butt'
  for(const z of str){
   if(z==='+'||z==='-'){
    line(0,16,17,16,green,3.8);if(z==='+')line(8.5,7,8.5,25,green,3.8)
   }else{
    const b=test?127:(z===' '?0:seg[Number(z)]||0)
    for(let i=0;i<7;i++)line(...hex[i],b&(1<<i)?green:'#18221a',3.65)
   }
   mm(26,0)
  }
  rs()
 }
 function dsky(close){
  const test=c.test>t, editing=c.typing, stage=editing==='program',loading=editing==='data', keypad=[
     ['VERB',0,.5],['NOUN',0,1.5],['+',1,0],['-',1,1],['0',1,2],['7',2,0],['4',2,1],['1',2,2],['8',3,0],['5',3,1],['2',3,2],['9',4,0],['6',4,1],['3',4,2],['CLR',5,0],['PRO',5,1],['KEY REL',5,2],['ENTR',6,.5],['RSET',6,1.5]]
  rect(-7,-8,562,646,'#090a0a',18,'#111313',3)
  box(0,0,548,628,1,13);bolts(0,0,548,628,20,8)
  for(const x of [18,530])screw(x,355,7)
  const ann=[['UPLINK ACTY',false],['NO ATT',!s.fdai],['STBY',false],['KEY REL',!!editing],['OPR ERR',c.err],['',false],['',false],['TEMP',false],['GIMBAL LOCK',Math.abs(s.pitch||0)>1.46],['PROG',!!s.alarm],['RESTART',!!s.alarm],['TRACKER',false],[lm?'ALT':'',lm&&(!s.radar||s.radarDrop)],[lm?'VEL':'',lm&&(!s.radar||s.radarDrop)]]
  rect(29,38,227,292,edge,8,'#a8a496',2)
  rect(35,44,215,280,'#52514c',4,'#1b1b19',1.7)
  ann.forEach(([q,b],i)=>{
    const x=40+Math.floor(i/7)*104,y=50+(i%7)*38.4,on=s.agc&&q&&(b||test)
    rect(x,y,100,35,on?(i>6?'#ffbf57':'#faf8d6'):grad(x,y,x,y+34,'#979791','#817f73'),3,'#151616',2)
    if(on)glow(x+50,y+16,69,i>6?'#f8bc39':'#e5e9ca')
    txt(q,x+50,y+18,13,'#24221c',700,'center','Inter,sans-serif',92)
   })
  rect(273,22,244,326,'#191a17',12,'#85847c',1)
  rect(280,29,230,312,'#121611',9,'#050504',4)
  if(s.agc){
   let v=editing==='verb'?c.input.padEnd(2):c.active[0]||(stage?'37':loading?'25':c.verb),
     n=editing==='noun'?c.input.padEnd(2):loading?'36':stage?'  ':c.noun
   const comp=test||Boolean(editing)||Math.floor((s.t||0)*3)%7===0
   function tag(x,y,q){
    rect(x,y,76,21,green,1);txt(q,x+38,y+11,16,'#162517',700)
   }
   if(comp){rect(304,38,76,51,green,2);txt('COMP',342,53,16,edge,700);txt('ACTY',342,74,16,edge,700)}
   tag(413,38,'PROG');digits(program(s,c),433,66,21,test)
   tag(304,101,'VERB');tag(413,101,'NOUN')
   if(test||!stage||Math.floor(t/440)%2) digits(v,321,129,24,test)
   digits(n,431,129,24,test)
   const values=c.hold||registers(s,c,c.noun)
   for(let i=0;i<3;i++){
    const y=174+i*55, val=values[i]
    line(297,y,493,y,green,2.4)
    let value=(c.noun==='09'?' ':(val<0?'-':'+'))+pad(Math.min(99999,Math.abs(val)),5)
    if(stage)value=i?'      ':'    '+c.input.padEnd(2)
    if(loading)value=i<c.load.length?((c.load[i]<0?'-':'+')+pad(Math.abs(c.load[i]),5)):i===c.load.length?c.input.padEnd(6):'      '
    if(test)value='+88888'
    digits(value,307,y+10,31,test)
   }
   if(close){
    sv();g.globalCompositeOperation='screen'
    rect(285,33,219,299,grad(292,31,417,329,'#b4d7ac1c','#6799760d','#0d140c22'),5);rs()
   }
  }
  rect(34,367,480,237,'#2b2b26',9,'#191a19',2)
  rect(20,399,508,173,'#2b2b26',9,'#191a19',2)
  rect(104,376,341,222,'#2b2b26',6)
  for(const [k,i,j] of keypad){
   const x=30+i*71,y=380+j*72,b=c.key===k&&c.pressed>t, dy=b?5:0
   path([x-2,y+55,x+56,y+3,x+75,y+15,x+74,y+74,x+13,y+74],'#0607076e')
   rect(x-3,y-2,68,70,'#050505',8,'#5c5b52',1.4)
   rect(x,y+dy,62,64-dy,grad(x,y,x+62,y,'#393938','#1d1d19','#101112'),7)
   rect(x+1,y+dy-1,59,57,grad(x,y,x+19,y+60,'#4e4f49','#343532','#3e3d39','#222320'),6,'#66655e',1)
   line(x+6,y+dy,x+54,y+dy,'#a09e8c',1.2)
   const textCol=(!s.lights?'#d9b677':'#efe8d5')
   k.split(' ').forEach((q,m)=>txt(q,x+31,y+dy+(k==='KEY REL'?20+m*17:29),k.length===1?31:16,textCol,700,'center','Inter,sans-serif',54))
   if(close)hit(x-4,y-4,70,72,'cab:key:'+k,k)
  }
  if(!close)hit(0,0,548,628,'view:dsky','Guidance computer')
 }
 function card(){
  const m=program(s,c),p=lm?'00   63   64   66   68':'00   11   30   40   71'
  box(0,0,395,625,2)
  rect(12,9,371,604,grad(12,9,390,630,'#e1d8b8','#d0caaf','#e3d9b8','#b9ac8c'),4,'#36342e',2)
  for(let i=0;i<25;i++)line(24,60+i*20,370,60+i*20,'#5b635b22')
  rect(135,-4,129,25,'#1b1c19',4);rect(139,0,121,15,grad(139,0,140,17,'#504f46','#a19e8e','#59564c'),3)
  const type=(q,y,h=15,k='#242526',w=400)=>mono(q,32,y,h,k,w,'left')
  type((lm?'LM-5     EAGLE':'CSM-107  COLUMBIA')+'    /    PGNCS',42,17,'#333831',700)
  line(30,60,366,60,'#22231e',3);type('P'+m+'   '+(modes[m]||'Flight display'),83,18,'#6e391d',700)
  type(c.manual?'PROGRAM REHEARSAL':'FLIGHT DATA',106,13)
  if(c.guided){
   type('Key VERB 1 6 NOUN 3 6 ENTR',148,18,'#243545',700)
   type('Watch mission time in R1–R3.',173)
   type('V16 N20 E    Gimbal angles',210);type(lm?'V16 N60 E    Descent data':'V06 N36 E    Clock snapshot',235)
   type('V05 N09 E    Alarm registers',260)
   type('V37 E xx E   Rehearse program',285)
   type('xx    '+p,307)
   type('V35 E        Lamp test in P00',330)
   type('KEY REL      Return to flight',353)
   type('RSET         Clear alarms',376)
  }else{
   type('V06   DISPLAY     V16   MONITOR',148);type(lm?'N20    N36    N60    V05 N09':'N20     N36     V05 N09',174)
   type('V37 E   '+p+'   E',210)
   type('V35 E    P00 ONLY',234)
   type('V25 N36 E    Set local clock',276,17,'#243545',700)
   type('R1   ±HHH   E     hours',306);type('R2   ±MM    E     minutes',330);type('R3   ±SSss  E     seconds',354)
   type('KEY REL    Restore flight data',380)
  }
  line(30,398,365,398,'#2e302a',2)
  type('N'+c.noun+'   '+inputs[c.noun].toUpperCase(),426,16,'#323638',700)
  type(({36:'Hours  /  min  /  0.01 s',60:'H 0.1 ft/s  /  V 0.1 ft/s  /  ft',20:'X  /  Y  /  Z    0.01 deg','09':'First  /  second  /  latest'})[c.noun],449,15)
  type(c.msg||'Ready for entry',490,16,c.err?'#a12013':'#263829',700)
  type(s.alarm?'Overflow '+s.alarm+'    RSET to clear':'Practice controls',523,15,'#803519',700)
  for(const [x,op,q] of [[31,'guide',c.guided?'GUIDED':'ADVANCED'],[207,'fault','INJECT ALARM']]){
    rect(x,544,154,47,'#2e3532',3);mono(q,x+77,568,16,'#f0e5c7',700);hit(x,539,154,57,'cab:'+op,q)
  }
 }


 function fdai(x,y,r){
  sv();mm(x,y);g.scale(r/100,r/100)
  circ(0,4,103,'#090a0b');circ(0,0,101,grad(-45,-104,51,97,'#93958f','#1a1b1b','#16191a','#636058'),edge,2)
  circ(0,0,94,'#171a1a',edge,2)
  for(let i=0;i<72;i++){sv();g.rotate(i*pi/36);line(0,-91,0,i%6===0?-79:-86,i%6===0?ink:'#a29f95',i%6===0?2:1);rs()}
  if(s.fdai){
   sv();circ(0,0,76,'#dedbca','#080909',3);g.clip()
   const p=(s.pitch||0)*48
   g.rotate(-(s.roll||0)-(lm?0:(s.bank||0)*pi/180))
   rect(-90,p,180,180,'#171a1c')
   for(let i=-4;i<=4;i++){
    let y=p+i*18,col=i<0?'#202629':'#dedaca'
    if(i===0){line(-82,p,82,p,amber,2);continue}
    line(-70,y,70,y,col,1)
    for(let j=-4;j<=4;j++){let x=j*18-(s.yaw*45||0)%18;line(x,y-2,x,y+2,col,1.3)}
    mono(Math.abs(i)*20,0,y-7,10,col,700)
   }
   for(let i=-4;i<=4;i++){let x=i*36-(s.yaw*45||0)%36
    line(x,-80,x,p,'#171c1eaa');line(x,p,x,80,'#f8f6ddbb')}
   circ(0,2,78,rad(-17,-18,99,'#ededf318','#050b1110','#070d13ad','#040406fc'))
   rs()
   line(-83,0,-13,0,'#e1a032',4);line(13,0,83,0,'#e1a032',4)
   path([-14,-2,-8,6,0,-3,8,6,14,-2],null,amber,3)
   line(0,-90,0,-63,'#e59035',4)
   line(cap(s.vx*4||0,-61,61),-50,cap(s.vx*4||0,-61,61),50,'#c24e23',2.2)
   line(-50,cap(-s.vy*5||0,-61,61),50,cap(-s.vy*5||0,-61,61),'#c24e23',2.2)
   circ(0,0,77,grad(-42,-81,48,65,'#d0e7ed50','#e7e8d30c','#9ba6b400','#464f4f3d'))
  }
  rs()
 }
 function gauge(x,y,r,q,value,low,high){
  circ(x+2,y+3,r+1,'#0e1114dd');circ(x,y,r,grad(x,y-r,x,y+r,'#b1aa9c','#4f4f46','#131210'),edge,2)
  circ(x,y,r-5,'#141819',edge,2)
  sv();mm(x,y)
  for(let i=0;i<=24;i++){sv();g.rotate((i/24-.5)*4.2);line(0,7-r,0,(i%4?11:16)-r,i<3?'#ce522d':ink,1.4);rs()}
  txt(q,0,r*.39,r*.2,ink,700)
  mono((value||0).toFixed(0),0,r*.66,r*.2,'#eece8f')
  g.rotate((cap(((value||0)-low)/(high-low),0,1)-.5)*4.2)
  path([-2,6,0,13-r,2,6],'#dedbd0');circ(0,0,4,'#423f36',silver)
  rs()
 }
 function tape(x,y,q,v,unit,show){
   rect(x,y,66,201,grad(x,y,x+62,y,'#171716','#080909','#121416'),3,'#696961',2)
   txt(q,x+33,y+16,11,ink,700);txt(unit,x+33,y+185,10,ink)
   if(!show){label(x+7,y+85,52,30,'OFF',true,'#e1693e');return}
   sv();rect(x+5,y+29,56,143,'#bebba9');g.clip()
   const unitStep=Math.max(1,10**Math.floor(Math.log10(Math.abs(v)||1)-1))
   for(let i=-12;i<=12;i++){
    const av=Math.round(v/unitStep)+i,ty=y+100-(av-v/unitStep)*7.5
    line(x+6,ty,x+(av%5===0?23:14),ty,edge,1)
    if(av%5===0)mono(av*unitStep,x+41,ty,10,edge,700)
   }
   rect(x+5,y+29,56,143,grad(x,y+29,x,y+172,'#1c1c18ab','#17171300','#18181300','#171513a8'))
   rect(x+5,y+87,56,26,'#1a1c18',2,amber,1)
   mono(Math.abs(v)<100?v.toFixed(1):v.toFixed(0),x+33,y+100,13,'#fff2bf',700);rs()
 }
 function toggle(x,y,k,q,cb=false){
  const on=!!s[k]
  txt(q,x,y-37,12,ink,700,'center','Inter,sans-serif',93)
  if(cb){
   path([x-15,y+9,x+5,y-12,x+32,y+12,x+18,y+28],'#05070891');circ(x+2,y+3,21,'#06080888');circ(x,y,20,'#131413',silver,1.2)
   if(!on)circ(x,y-1,15,'#ece8d9')
   const a=on?0:-7
   circ(x+a,y+a,13,grad(x-10,y-12,x+11,y+12,'#515453','#1c1e1e','#141516'),edge,2)
   txt(({agc:'5',radar:'10',rcs:'7½',radio:'2',tapes:'2',fdai:'5',lights:'5',engine:'5'})[k],x+a,y+a,11,ink,700)
   mono(on?'IN':'OUT',x,y+34,11,on?'#acaea5':amber)
  }else{
   const dy=on?-17:17
   path([x-3,y+12,x+9,y-9,x+34,y+19+dy,x+21,y+27+dy],'#0506088a');circ(x+4,y+2,16,'#111313');circ(x,y,16,grad(x-12,y-11,x+10,y+18,'#767970','#bab7ac','#333531','#212322'),edge,2)
   circ(x,y,11,'#181917','#989888',1)
   line(x+6,y+6,x+9,y+dy+8,'#08080680',13)
   path([x-5,y,x-7,y+dy,x+6,y+dy,x+5,y],grad(x-7,y,x+7,y,'#313530','#fcf8de','#979283','#22231e'))
   circ(x,y+dy,6.6,grad(x,y+dy-5,x+1,y+dy+8,'#eee8d7','#807d6d','#4c4a43'),edge)
   txt(on?'ON':'OFF',x,y+35,11,on?ink:amber,700)
  }
  hit(x-43,y-49,86,97,'cab:switch:'+k,names[k])
 }
 function dial(x,y){
  for(let i=0;i<9;i++){
   const a=(i/8-.5)*4.3
   line(x+38*Math.sin(a),y-38*Math.cos(a),x+45*Math.sin(a),y-45*Math.cos(a),ink,2)
  }
  circ(x+4,y+6,32,'#08090988')
  circ(x,y,33,grad(x,y-38,x,y+36,'#abaa9e','#323532','#191a1a'),edge,2)
  for(let i=0;i<28;i++){
   const a=i/28*2*pi;line(x+28*Math.sin(a),y+28*Math.cos(a),x+32*Math.sin(a),y+32*Math.cos(a),edge,2.4)
  }
  circ(x,y,25,'#242622',edge,2)
  const a=(c.bright-.72)*7.1
  line(x,y,x+29*Math.sin(a),y-29*Math.cos(a),ink,4)
  txt('INTEGRAL',x,y+44,11,ink,700)
  hit(x-46,y-46,92,102,'cab:bright','Instrument brightness')
 }
 function switches(){
  box(0,0,680,504,lm?2:0);bolts(0,0,680,504,13,5)
  txt(lm?'LUNAR MODULE   •   CONTROL & DISPLAYS':'COMMAND MODULE   •   CONTROL & DISPLAYS',340,28,16,ink,700)
  rect(29,53,621,153,'#13161455',8,'#b4b1a3')
  txt('CIRCUIT BREAKERS',340,73,11,silver,700)
  const pairs=[['agc',lm?'LGC DSKY':'CMC DSKY'],['fdai','FDAI'],['tapes','METERS'],['rcs','RCS'],[lm?'radar':'lights',lm?'LDG RDR':'FLOOD'],['radio','VHF']]
  pairs.forEach(([k,q],i)=>toggle(89+i*100,149,k,q,true))
  rect(29,229,621,120,'#37393477',7,'#b4b1a3')
  const rows=[['engine',lm?'ENG ARM':'SPS ARM'],['rcs','RCS'],['radio','VOICE'],['lights','FLOOD']]
  rows.forEach(([k,q],i)=>toggle(86+i*100,287,k,q))
  dial(484,286)
  label(542,253,85,62,'COMM',s.radio,'#a8cbae',14);hit(539,248,91,72,'radio','Play transmission')
  gauge(94,419,54,'RCS KG',s.rcsFuel,0,112);gauge(218,419,54,'PROP %',100*s.fuel/Math.max(1,s.maxFuel||s.fuel),0,100)
  gauge(342,419,54,'CMD %',s.throttle*100,0,100)
  label(424,374,182,42,'MASTER ALARM',!!s.alarm||c.err,'#ff9545')
  hit(423,370,184,52,'cab:reset','Acknowledge alarm')
  label(424,433,182,40,'GUIDANCE DISPLAY',s.agc,'#acae97')
  hit(423,426,184,54,'view:dsky','Guidance computer')
 }
 function red(x,y,q,op,press,bright=false){
  rect(x-4,y-4,86,63,'#0b0d0e',7,'#817f74',2)
  rect(x,y,77,54,grad(x,y,x,y+55,...(bright?['#ea582f','#b83213','#630f07']:['#76786b','#3a3b33','#1d1d1b'])),5,edge,2)
  line(x+4,y+3,x+72,y+3,'#ffffff60',2);txt(q,x+38,y+27,12,'#fedfcc',700)
  hit(x-5,y-6,88,67,op,press)
 }
 function stick(x,y){
  sv();mm(x,y)
  for(let i=0;i<6;i++)rect(-46+i*3,40-i*7,92-i*6,10,grad(-40,0,40,0,'#16191a','#383633','#080b0c'),5,edge,1)
  g.rotate(cap(s.roll||0,-.4,.4))
  rect(-26,-83,52,104,grad(-27,0,27,0,'#232423','#41423d','#161817','#081010'),18,edge,2)
  for(let j=0;j<20;j++)line(-23,-60+j*3,19,-60+j*3,'#0b0d0d80',1.9)
  rect(-54,-126,108,76,grad(-48,-124,37,-61,'#57584e','#1c1d1a','#11130f'),18,edge,3)
  for(let i=0;i<4;i++){sv();mm(0,-90);g.rotate(i*pi/2);path([-7,-20,0,-28,7,-20],'#e8e4d1');rs()}
  circ(0,-90,16,'#3c3b38',edge,3);circ(0,-90,11,'#1b1c19',silver,1)
  for(const [u,v,w,h,k] of [[-18,-130,36,39,'forward'],[-18,-91,36,40,'back'],[-56,-125,38,76,'left'],[18,-125,38,76,'right']])hit(u,v,w,h,k,'Translate '+k)
  rs()
 }


 function rail(X,Y,x,y,w){
   const len=Math.hypot(x-X,y-Y)
   sv();mm(X,Y);g.rotate(Math.atan2(y-Y,x-X));rect(-3,-w/2,len+6,w,grad(0,-w/2,0,w/2,'#0b0c0c','#212425','#090a0b','#85867c','#4f554f','#282d2b','#111210','#454740','#090b0d'))
   for(let i=40;i<len;i+=76)screw(i,0,Math.min(w*.11,5.5));rs()
 }
 function viewport(large){
  const y=large?865:526
  const side=lm?[[ -460,14, -678,y],[254,22,487,y]]:[[-383,14,-565,y],[351,14,484,y]]
  let a=side[0],b=side[1]
  path([-2100,0,2100,0,2100,51,-2100,43],bg)
  rect(-2100,y-3,4200,900-y+4,grad(0,y-4,0,920,'#252621','#0d1010','#030606'))
  // Angled pressure-shell reveals. The cutouts remain transparent to the scene.
  path([-2100,0,a[0],0,a[2],y,-2100,y],grad(-960,65,-540,590,'#090905','#171917','#2b312f','#0a0c0c'))
  path([b[0],5,b[0]+251,0,b[2]+214,y,b[2],y],grad(b[0],54,b[2]+72,y,'#2d3230','#0b0c0c','#202726','#0a0d0e'))
  if(!lm)path([b[0]+175,0,2100,0,2100,y,b[2]+108,y],'#0a0d0e')
  for(const [x0,y0,x1,y1] of side)rail(x0,y0,x1,y1,66)
  rail(-875,30,950,30,80);rail(-1300,y-4,1300,y-4,56)
  // The field of view is through a pressure window, with a second thermal
  // pane and offset highlights across the deep machined reveal.
  for(const [x0,y0,x1,y1] of side){
   const sign=x0<0?1:-1
   path([x0+sign*25,60,x0+sign*60,60,x1+sign*74,y-34,x1+sign*24,y-31],grad(x0,60,x1,y,'#b4b198','#54544f','#222a29','#777562','#151918'))
   line(x0+sign*54,64,x1+sign*69,y-32,'#010507b0',9)
   line(x0+sign*49,64,x1+sign*63,y-32,'#e1e3cd8d',2)
   for(let j=1;j<5;j++){
    const u=j/5,dx=x0+(x1-x0)*u+sign*37,dy=60+(y-90)*u
    screw(dx,dy,4.5)
   }
  }
  path([a[0]-18,58,b[0]+22,58,b[0]+84,133,a[0]+32,113],'#070b0d53')
  // Canvas straps, fasteners, etched flight-equipment tags, glare baffles.
  for(const sideSign of [-1,1]){
   const u=sideSign<0?a[0]-142:b[0]+114
   sv();mm(u,92);g.rotate(-sideSign*.33)
   rect(-35,-24,70,51,grad(-30,-20,26,22,'#1b2020','#414745','#0d0e0e'),4,edge,2)
   rect(-24,-12,48,21,'#070909',3,silver,1.3);rect(-19,-8,38,103,'#181815',3)
   line(-15,0,-15,89,'#626056',1);line(15,0,15,89,'#626056',1)
   for(let j=0;j<21;j++)line(-11,7+j*3,11,7+j*3,'#93908440',1.3)
   screw(0,83,4.5);rs()
  }
  if(!lm){
   for(const [i,x] of [-634,649].entries()){
    const s=i?1:-1
    sv();mm(x,y*.54);g.rotate(-s*.34)
    for(let j=0;j<3;j++){
     circ(0,0,156-j*16,grad(-113,-103,126,122,j===1?'#050607':'#515553','#262b2c',j===1?'#151b1c':'#080a09'),edge,3)
    }
    circ(0,0,111,grad(-70,-50,89,80,'#142124','#020608','#0b0e11'),edge,3)
    for(let j=0;j<20;j++){const a=j*pi/10;screw(Math.sin(a)*145,Math.cos(a)*145,4.6)}
    rect(-86,-44,172,92,'#ada787',4,edge,2)
    mono(i?'CM / RNDZ':'CSM 107',0,-20,15,edge,700)
    line(-70,-4,70,-4,edge,2);mono(i?'RIGHT':'LEFT',0,14,16,edge,700);rs()
   }
   for(let j=0;j<5;j++){
    const x=-234+j*96
    label(x,41,90,35,['CM RCS','SPS','G & N','SCS','MAIN BUS'][j],j===2&&!!s.alarm,'#ffb554',11)
   }
  }
  if(lm){
   rail(b[0]+242,0,b[2]+200,y,67)
   rail(a[0]-172,0,a[2]-172,y,46)
   for(let j=0;j<3;j++){
    const u=(j+1)*.218+.085,dx=b[0]+(b[2]-b[0])*u+118,dy=y*u
    rect(dx-48,dy-22,97,46,'#121414',4,'#434639',1)
    txt(['CABIN','PRESS','DIFF'][j],dx,dy-7,10,'#b3b09e',700)
    line(dx-38,dy+5,dx+35,dy+5,'#827c71',2)
    for(let i=0;i<10;i++)line(dx-36+i*8,dy+4,dx-36+i*8,dy+10,'#bdb9ac')
   }
   // The LPD scale is engraved on the commander's glass.
   sv();mm(-30,y*.57);g.rotate(-.045)
   for(let i=-13;i<=13;i++){
    const u=i*(large?16:9), l=i%5===0?37:i%2?10:17
    line(-l,u,l,u,'#f8f6df9e',1.4)
    if(i%5===0)mono(45-i,l+17,u,12,'#f4f3dfb0',700)
   }
   line(0,-(large?240:139),0,large?240:139,'#f8f6df9e',1.4)
   rs()
  }else{
   sv();mm(0,y*.56)
   for(const r of [12,47,85])circ(0,0,r,null,'#fcf2d594',1.45)
   for(let i=0;i<4;i++){g.rotate(pi/2);line(10,0,114,0,'#fcf2d594',1.5)}
   rs()
  }
  path([a[0]+48,69,b[0]-14,69,b[2]-50,y-35,a[2]+50,y-35],grad(-180,67,0,y,'#a6c1ca1c','#bed0d309','#5c858d04','#04060848'))
  path([a[0]+64,78,a[0]+102,78,a[2]+192,y-54,a[2]+108,y-54],'#dee2de07')
  if(!large)hit(-264,79,480,y-127,'view:window','Lean toward the window')
 }
 function board(){
  const met=+s.met||0
  // Center panel, surrounded by canted side panels and protruding switches.
  box(-427,527,607,400,lm?2:0)
  bolts(-427,527,607,391,13)
  label(-404,544,125,34,lm?'LUNAR CONTACT':'RCS ENABLE',lm?s.contact:s.rcs,lm?'#78bcee':'#e9b46b')
  label(-269,544,125,34,'MASTER ALARM',!!s.alarm||c.err,'#ff9348')
  hit(-271,541,129,42,'cab:reset','Acknowledge alarm')
  rect(-132,542,282,37,edge,4,'#79796d');txt('MISSION TIMER',-66,560,12,ink,700)
  mono(pad(Math.floor(met/3600),3)+':'+pad(Math.floor(met/60)%60)+':'+pad(Math.floor(met)%60),68,562,20,'#c6e7c5',700)
  box(-405,591,249,250,2);bolts(-405,591,249,250,14,5);fdai(-281,715,111)
  if(!s.fdai)label(-322,698,82,33,'OFF',true)
  hit(-404,592,246,247,'view:systems','Attitude and power systems')
  box(-147,591,166,250,lm?1:0)
  const show=s.tapes&&(!lm||s.radar&&!s.radarDrop)
  tape(-137,607,'ALT',(s.alt||0)*ft/(s.alt>3000?1000:1),s.alt>3000?'KFT':'FT',show)
  tape(-63,607,'RATE',(s.vy||0)*ft,'FT/S',show)
  hit(-145,592,163,247,'view:systems','Radar and tape meter power')
  gauge(95,646,58,'PROP %',100*s.fuel/Math.max(1,s.maxFuel||s.fuel),0,100)
  gauge(95,775,58,lm?'CMD %':'RCS KG',lm?100*s.throttle:s.rcsFuel,0,lm?100:112)
  hit(28,591,128,250,'view:systems','System controls')
  for(const [j,k] of (lm?['radar','rcs','engine','radio','lights']:['agc','rcs','engine','radio','lights']).entries()){
   toggle(-362+j*119,898,k,[lm?'LDG RDR':'CMC DSKY','RCS',lm?'ENG ARM':'SPS ARM','VHF','FLOOD'][j])
  }
  sv();mm(194,538);g.transform(.557,.017,0,.557,0,0);dsky(false);rs()
  sv();mm(517,550);g.transform(.7,.058,0,.7,0,0);switches();rs()
  sv();mm(-774,554);g.transform(.99,-.074,.03,1,0,0)
  box(0,0,336,375,lm?1:0);bolts(0,0,336,375)
  txt(lm?'DESCENT PROPULSION':'SERVICE PROPULSION',168,27,15,ink,700)
  for(const [i,k] of ['rcs','engine','lights'].entries())toggle(68+i*100,99,k,['RCS','ENG ARM','FLOOD'][i])
  line(16,151,318,151,silver)
  if(lm){
   red(26,176,'ABORT','abort','Abort descent',true)
   red(130,176,'INCR','throttle+','Increase throttle')
   red(233,176,'DECR','throttle-','Decrease throttle')
  }else{
   red(26,176,'VHF','radio','Play transmission')
   red(130,176,'PROG','view:dsky','Guidance computer')
   red(233,176,'SYS','view:systems','Power circuits')
  }
  for(const [i,k] of ['agc','fdai','tapes'].entries())toggle(68+i*100,298,k,['DSKY','FDAI','METERS'][i],true)
  rs()
  // Hard-edged sunlight occluded by the two pressure-window jambs.
  const skew=cap((s.yaw||0)*35,-64,64)+(lm?85:121)
  path([-1900,526,-550,526,-500+skew,950,-1900,950],grad(-960,566,-360,833,'#01102378','#090b0f31','#080d1170'))
  path([258,526,560,526,646+skew,960,373+skew,960],grad(258,570,692,760,'#08121953','#09121c1f','#070a0d4f'))
  path([-550,526,258,526,370+skew,960,-500+skew,960],grad(-267,508,125,937,'#ffd89912','#e6bb760c','#75675406'))
  const cy=527
  rect(-930,cy,1860,20,grad(0,cy,0,cy+21,'#00000095','#02040444','#070b0b00'))
  for(let i=0;i<95;i++){
    const x=-807+((i*2027)%1597),y=536+((i*3761)%362)
    line(x,y,x+(i%11)*.4,y+(i%3)*.65,i%3?'#ece3cd38':'#09141a85',.75)
  }
  stick(-487,913)
 }
 function focusDeck(){
  rect(0,0,W,H,grad(0,0,W,H,'#202528','#121414','#060708'))
  const phone=W/H<.95,dskyZoom=view==='dsky',a=dskyZoom?(phone?562:1016):692,b=dskyZoom?(phone?(c.guided?1008:733):656):514
  const z=Math.min(W*.967/a,H*.82/b)
  sv();mm(W/2,H*.51);g.scale(z,z);mm(-a/2,-b/2)
  box(-940,-50,a+1880,b+130,2);rail(-425,-34,a+520,-34,24)
  for(const x of [-309,a+46]){box(x,-12,263,b+31,lm?1:0);bolts(x,-12,263,b+31)
    for(let y=64;y<b-10;y+=78)for(let i=0;i<5;i++){
     let X=x+32+i*49;circ(X,y,16,'#101110',silver,2);circ(X,y-2,11,'#181917','#3f4140');txt([5,2,5,10,5][i],X,y,9,silver)
     mono(['AC','DC','BUS','AC','DC'][i],X,y-28,10)
    }
  }
  if(dskyZoom){
   sv();mm(7,12);dsky(true);rs()
   if(!phone){sv();mm(595,14);g.transform(.999,-.013,.018,1,0,0);card();rs()}
   else{
    sv();mm(0,652)
    if(c.guided){
     rect(0,0,562,330,'#d4cbb0',6)
     mono('P'+program(s,c)+'     /     '+inputs[c.noun].toUpperCase(),281,31,20,edge,700)
     mono('VERB 1 6 NOUN 3 6 ENTR   ·   Clock',281,77,22,edge)
     mono(lm?'V16 N60 E   ·   Surface motion':'V16 N20 E   ·   Gimbal angles',281,108,22,edge)
     mono('V05 N09 E   ·   Alarm registers',281,139,22,edge)
     mono('V37 E 00 E   ·   Select idle',281,170,22,edge)
     mono(c.msg||'RSET clears alarms',281,210,21,c.err?'#8a2414':edge,700)
    }
    const y=c.guided?252:5
    for(const [x,op,q] of [[12,'guide',c.guided?'GUIDED':'ADVANCED'],[291,'fault','INJECT ALARM']]){
     rect(x,y,255,59,'#262b28',4,'#aaac9e');mono(q,x+127,y+29,20,ink,700);hit(x,y,255,59,'cab:'+op,q)
    }
    rs()
   }
  }else{sv();mm(6,4);switches();rs()}
  rect(-410,-60,a+820,b+155,grad(-246,-34,a+206,b+144,'#03091391','#03070e08','#ffdda908','#070a1042'))
  path([-525,-32,45,-32,202,b+134,-515,b+114],'#050c132c')
  path([a*.75,-34,a+420,-34,a+520,b+118,a*.75+205,b+134],'#171c1e19')
  for(let i=0;i<260;i++){
    const x=-252+((i*1511)%(a+579)),y=((i*397)%(b+110))-60
    line(x,y,x+(i%9)*.35,y+(i%4)*.52,i%3?'#ece3cd27':'#09141a45',.9)
  }
  rs()
 }
 sv();g.lineJoin='round'
 if(view==='faces'){mm(800,-510);board();rs();return hits.reverse()}
 if(view==='readouts'){dsky(false);rs();return hits.reverse()}
 if(view==='dsky'||view==='systems'){
  focusDeck()
  if(!s.lights)rect(0,0,W,H,'#21150651')
 }else{
  const large=view==='window',z=H/900
  sv();mm(W/2,0);g.scale(z,z);viewport(large)
  if(!large){
    // Within a small viewport, move the controls closer together. Retain sight over the coaming.
    if(W/H<1.17){const m=Math.max(.56,W/H/1.17);mm(0,534*(1-m));g.scale(m,m)}
    board()
   if(W/H<1.17){
     box(-418,942,832,170,2)
     red(-296,985,lm?'ABORT':'VHF',lm?'abort':'radio',lm?'Abort descent':'Play transmission',lm)
     red(-154,985,'SYS','view:systems','System controls')
     red(-12,985,'DSKY','view:dsky','Guidance display')
     red(130,985,'INCR','throttle+','Increase throttle')
     red(272,985,'DECR','throttle-','Decrease throttle')
   }
  }else{
    label(-89,829,178,42,'FLIGHT PANEL',true,'#b6b9a2',15)
    hit(-96,794,192,105,'view:pilot','Return to flight panel')
  }
  rs()
  if(!s.lights)rect(0,H*(large?.95:.576),W,H*.43,'#100d0b93')
 }
 if(c.bright<1)rect(0,view==='pilot'?H*.588:0,W,H,'rgba(4,5,6,'+((1-c.bright)*.66)+')')
 rect(0,0,W,H,rad(W*.5,H*.48,Math.hypot(W,H)*.57,'#00000000','#00010200','#00030728','#00020394'))
 rs()
 return hits.reverse().filter(a=>a.x+a.w>0 && a.y+a.h>0 && a.x<W && a.y<H)
}


// Editable instrument geometry, front facing +Z. One shared part ID per actuator.
// The origin is at the center of the sill. Units are metres in the finished mesh.
export function buildCabin(g,craft='LM'){
 const lm=craft==='LM',id=craft+'deck',panel=lm?'iron':'ceramic'
 let serial=0
 const part=(title,offset=[0,0,0],options={})=>g.part(id+(++serial),craft+' • '+title,'',id,{offset,...options})
 const tx=(x,y,z,a=0,sc=1)=>[Math.cos(a)*sc,0,-Math.sin(a)*sc,0,0,sc,0,0,Math.sin(a)*sc,0,Math.cos(a)*sc,0,x,y,z,1]
 const block=(x,y,z,w,h,d,m='iron',r=0)=>g.box([x,y,z],[w,h,d],m,r)
 const bar=(a,b,r,m='steel',n=8)=>g.cylinder(a,b,r,m,n,r,false)
 const knob=(x,y,z,r,d,mat='alloy',n=10)=>g.cylinder([x,y,z],[x,y,z+d],r,mat,n)
 const disk=(x,y,r,m='dark')=>{
  knob(x,y,0,r,15,'black',32);knob(x,y,15,r*.94,4,m,32)
  g.ring([x,y,17],[0,0,1],r*.966,3,'steel',32,5)
  for(let i=0;i<32;i++){
   const a=pi*.62+i*pi*1.76/32
   bar([x+r*.86*Math.sin(a),y+r*.86*Math.cos(a),20],[x+r*(i%4?.8:.7)*Math.sin(a),y+r*(i%4?.8:.7)*Math.cos(a),20],1.2,'alloy',4)
  }
  bar([x,y,22],[x+r*.37,y+r*.49,22],2.2,'white');knob(x,y,21,5,4,'brass')
 }
 const actuator=(x,y,k,cb=false)=>{
  part((cb?'Breaker • ':'Switch • ')+names[k],[0,0,.104],{action:'cab:switch:'+k})
  knob(x,y,0,cb?18:15,10,'alloy')
  knob(x,y,10,cb?15:11,7,'dark')
  if(cb)knob(x,y,17,14,14,'enamel')
  else {
   g.cylinder([x,y,14],[x,y+20,50],4,'alloy',9,7)
   knob(x,y+21,49,6,3,'steel')
  }
 }
 g.group(tx(0,0,0,0,.00078),()=>{
  part('Sill and pressure window surrounds')
  block(0,0,-18,2050,62,90,panel,9)
  block(0,510,-72,2020,80,113,panel,11)
  for(const [a,b] of (lm?[[-678,-460],[487,254],[701,505]]:[[-565,-383],[484,351]])){
   bar([a,0,-26],[b,502,-77],48,panel,8)
   bar([a,0,15],[b,502,-31],9,'steel',8)
   for(let j=1;j<8;j++)knob(a+(b-a)*j/8,j*62,16-j*6,7,5,'alloy',6)
  }
  block(0,-432,-72,1980,94,111,'iron',10)
  part('Flight instrument casting',[0,0,.057])
  block(-122,-218,-58,608,390,116,panel,7)
  for(let i=0;i<4;i++)knob(i%2?-410:161,i<2?-40:-391,0,6,7,'alloy',6)
  part('Attitude indicator and meters',[0,0,.153])
  block(-281,-205,0,242,242,28,'iron',8);disk(-281,-205,109)
  g.patch(32,12,(u,v)=>[-281+78*Math.sin(2*pi*u)*Math.cos(v*pi/2),-205+78*Math.cos(2*pi*u)*Math.cos(v*pi/2),22+44*Math.sin(v*pi/2)],'alloy',true)
  bar([-356,-205,69],[-207,-205,69],2,'amber')
  disk(95,-141,56);disk(95,-267,56)
  for(let i=0;i<2;i++){
   const x=-107+72*i
   block(x,-205,7,68,226,28,'enamel');block(x,-205,22,57,191,4,'alloy')
   for(let j=0;j<21;j++)block(x-15,-113-j*9,25,j%5===0?20:11,2,2,'iron')
   block(x,-205,26,57,26,7,'dark')
   block(-339+i*130,-54,8,121,35,16,'black')
   block(-339+i*130,-54,17,114,27,3,i===0?'glass':'bronze')
  }
  block(15,-54,11,266,38,22,'dark')
  for(let i=0;i<7;i++)block(116-i*23,-54,23,12,23,2,'green')
  for(let i=0;i<5;i++)actuator(-361+i*118,-367,[lm?'radar':'agc','rcs','engine','radio','lights'][i])
  g.group(tx(194,-30,0,-.045,.56),()=>{
   part('DSKY • machined enclosure',[0,0,.065],{action:'view:dsky'})
   block(274,-314,-88,548,628,176,'cast',12)
   for(const x of [18,530])for(const y of [-20,-355,-608])knob(x,y,0,9,7,'alloy',6)
   block(142,-182,6,227,292,12,'iron',5)
   for(let j=0;j<7;j++)for(let i=0;i<2;i++)block(90+i*104,-67-j*38,13,99,34,7,'alloy')
   block(396,-185,9,245,325,18,'dark',7)
   for(const [x,y] of [[342,-111],[451,-111],[451,-48]])block(x,y,20,76,21,3,'green')
   for(const y of [-174,-229,-284])block(396,y,19,196,3,2,'green')
   const glyph=(x,y,mask)=>{
    for(let i=0;i<7;i++)if(mask&(1<<i)){
     const [a,b,w,h]=[[0,15,16,3],[8,8,3,12],[8,-8,3,12],[0,-15,16,3],[-8,-8,3,12],[-8,8,3,12],[0,0,16,3]][i]
     block(x+a,y+b,21,w,h,4,'green')
    }
   }
   for(let i=0;i<3;i++){
    glyph(315,-203-i*55,64)
    for(let j=0;j<5;j++)glyph(347+31*j,-203-i*55,63)
   }
   for(const [x,y,n] of [[328,-143,6],[354,-143,125],[438,-143,lm?125:79],[464,-143,lm?63:125],[438,-80,lm?125:63],[464,-80,lm?125:63]])glyph(x,y,n)
   const columns=[['VERB','NOUN'],['+','-','0'],['7','4','1'],['8','5','2'],['9','6','3'],['CLR','PRO','KEY REL'],['ENTR','RSET']]
   columns.forEach((column,i)=>column.forEach((key,j)=>{
    part('DSKY • '+key,[0,-.048,.13],{action:'cab:key:'+key})
    const x=61+i*71,y=-409-j*72-(column.length===2?36:0)
    block(x,y,6,69,69,14,'dark');block(x,y,26,61,61,38,'ceramic',5)
   }))
  })
  for(const side of [-1,1])g.group(tx(side<0?-427:514,-32,7,-side*.28),()=>{
   let w=side<0?337:471
   part('Canted console '+(side<0?'A':'B'),[side*.075,0,0])
   block(side*w*.5,-192,-63,w,390,126,panel,7)
   if(side<0){
    for(let i=0;i<3;i++)block(-67-i*103,-198,18,79,59,38,!i&&lm?'red':'ceramic',7)
    for(let i=0;i<3;i++)actuator(-67-i*103,-85,['lights','engine','rcs'][i])
    for(let i=0;i<3;i++)actuator(-67-i*103,-290,['tapes','fdai','agc'][i],true)
   }else{
    for(let i=0;i<3;i++)disk(69+i*90,-311,39)
    knob(331,-201,0,24,52,'dark',20)
    block(384,-315,12,116,32,25,'bronze');block(384,-355,10,116,31,20,'dark')
    for(let i=0;i<4;i++)actuator(65+i*73,-205,['engine','rcs','radio','lights'][i])
    for(let i=0;i<6;i++)actuator(64+i*70,-93,['agc','fdai','tapes','rcs',lm?'radar':'lights','radio'][i],true)
   }
  })
  part('Hand controller',[0,-.08,.063])
  bar([-501,-495,19],[-501,-412,216],25,'dark',14)
  block(-501,-342,213,50,154,48,'rubber',15)
  block(-501,-274,215,95,71,81,'ceramic',17);knob(-501,-274,256,17,19,'enamel')
 })
 return g
}
