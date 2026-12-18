import {Mesh,T,RY,RZ,RX,M,S,Y,Z,X,PI,TAU,cos,sin,both,colors,mul,add,mix} from './geometry.mjs?v=3067a3dc3354'
Object.assign(colors,{kapton:[.98,.59,.185,.27,9],foil:[.97,.78,.37,.31,9],blanket:[.18,.16,.135,.55,9],mylar:[.85,.85,.83,.26,9],ivory:[.87,.849,.796,.47,0],skin:[.68,.7,.73,.28,1],oxide:[.64,.129,.054,.78,0],port:[.042,.09,.112,.1,7],visor:[.84,.51,.10,.08,7],cork:[.43,.30,.21,.65,0]})
export function random(seed=42){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
import {buildCabin} from './cabin.mjs?v=3067a3dc3354'
const db={}
export function model(id){
 if(db[id])return db[id]
 let g=new Mesh(),rng=random(),k=0
 function part(title,y=0,x=0,z=0,group=id){g.part(id+(++k),title,'',group,{offset:[x,y,z]})}
 const C=(...a)=>g.cylinder(...a),B=(...a)=>g.box(...a),rod=(a,b,r=.04,m='steel',n=7)=>C(a,b,r,m,n,r,false)
 const tube=(a,b,r,m,n=40,s=r)=>C([0,a,0],[0,b,0],r,m,n,s)
 const ring=(y,r,m='steel',t=.035)=>g.ring([0,y,0],Y,r,t,m,40,5)
 const ball=(q,size,mat,n=20)=>g.patch(n,n/2,(u,v)=>[q[0]+size[0]*sin(v*PI)*sin(u*TAU),q[1]-size[1]*cos(PI*v),q[2]+size[2]*sin(v*PI)*cos(u*TAU)],mat,true)
 const rep=(n,fn,offset=0)=>{for(let i=0;i<n;i++)g.group(RY(offset+i*TAU/n),()=>fn(i))}
 function nozzle(q,r,h,dir=Y,mat='iron'){
  g.lathe(q,dir,[[0,r],[.024*h,r*1.013],[.12*h,r*.99],[.4*h,.86*r],[.74*h,.57*r],[h,.34*r],[h,.28*r],[.7*h,.54*r],[.4*h,.81*r],[.01*h,.954*r],[0,r]],mat,24)
  C(add(q,mul(dir,h*.62)),add(q,mul(dir,h*.66)),r*.59,'dark',16)
 }
 function quilt([x,y,z],[w,h,d],mat,n=12){
  B([x,y,z],[w*.996,h*.998,d*.988],mat)
  for(let j=0;j<4;j++)g.group(M(T(x,y,z),RY(j*PI/2)),()=>{
    g.patch(n,n,(u,v)=>[(u-.5)*(j%2?d:w),(v-.5)*h,(j%2?w:d)*.5+(rng()-.3)*.035+sin((u*2+v)*35)*.005],mat)
  })
 }
 function usa(x,y,z,w,h){
  for(let i=0;i<13;i++)B([x,y+h*(.5-(i+.5)/13),z],[w,h/13,.003],i%2?'white':'red')
  B([x-.29*w,y+.228*h,z+.008],[w*.42,h*.55,.01],'navy')
  for(let j=0;j<9;j++)for(let i=0;i<6-j%2;i++)B([x+w*(-.464+i*.07+.035*(j%2)),y+h*(.468-j*.06),z+.017],[.019*w,.025*h,.005],'white')
 }
 function jet(x,y,z){
  B([x,y,z],[.34,.32,.34],'ivory')
  for(let v of [X,mul(X,-1),Y,mul(Y,-1)])nozzle(add([x,y,z],mul(v,.44)),.125,.27,mul(v,-1),'iron')
 }
 function cm(){
  part('Columbia • ablative shield',.4)
  tube(0,.27,1.81,'cork',56,1.96);ring(.23,1.95,'steel')
  part('Command module • pressure vessel',1.45)
  tube(.26,2.994,1.955,'skin',72,.61)
  for(let [y,r] of [[.36,1.913],[.53,1.823],[2.655,.782],[2.95,.645]])ring(y,r)
  rep(32,j=>{rod([0,.31,1.94],[0,2.98,.625],.009,j%4?'alloy':'steel',5)})
  rep(4,j=>g.group(M(T(0,1.59,1.316),RX(-.46)),()=>{
    B([0,0,.012],[j===0?1:.48,j===0?1.06:.48,.08],'steel',.035)
    if(!j)B([0,0,.064],[.91,1,.04],'alloy',.018)
    B([0,.06,.09],[.39,.38,.07],'dark',.031);B([0,.06,.128],[.32,.29,.02],'port')
    if(!j)for(let k of both)rod([.29*k,-.19,.12],[.29*k,-.32,.12],.028)
  }))
  part('Probe and capture latches',2.45)
  tube(3,3.21,.64,'iron');tube(3.21,3.26,.71,'skin');ring(3.26,.61,'white',.06)
  tube(3.26,3.78,.086,'steel');rep(3,()=>rod([0,3.26,.39],[0,3.63,.045]))
 }
 function sm(){
  part('SPS • expansion nozzle',-2.6)
  nozzle([0,-7.42,0],1.28,2.95)
  for(let j=0;j<8;j++)ring(-7.38+j*.079,1.28-.016*j,'steel',.014)
  part('Service module • six sectors',-1)
  tube(-4.81,-.14,1.921,'skin',72);tube(-.18,0,1.942,'dark',60)
  rep(24,i=>{B([0,-2.46,1.925],[.05,4.62,.028],'steel')
   if(i%6!==3){B([0,-3.84,1.935],[.42,1.44,.063],'ivory');for(let j=0;j<4;j++)B([.09*j-.133,-3.84,1.976],[.02,1.4,.015],'alloy')}
   if(!(i%6))B([0,-1.98,1.944],[.42,1.55,.064],'white')
  })
  for(let y of [-4.78,-4.65,-3.01,-.43])ring(y,1.94,'alloy')
  rep(2,()=>usa(0,-2.1,1.996,.62,.345),PI/6)
  part('RCS • four thruster quads',-.33,.62)
  rep(4,()=>jet(0,-.96,2.118))
  part('High-gain S-band antenna',-1.6,-1.5)
  rod([-1.53,-4.62,0],[-3.13,-5.58,0],.065)
  for(let x of both)for(let y of both){let a=-3.13+x*.43,b=-5.58+y*.43
   g.lathe([a,b,0],Z,[[0,.03],[.022,.24],[.085,.414]],'ivory',20);rod([a,b,0],[a,b,.29],.018)
   rod([a,b,0],[-3.13,-5.58,0],.021)}
 }
 if(id==='LMdeck'||id==='CMdeck')buildCabin(g,id.slice(0,2))
 else if(['lm','ascent','descent'].includes(id)){
  if(id!=='ascent'){
   part('DPS • throttleable engine',-1.75,0,0,'base')
   nozzle([0,.46,0],.79,1.36);ring(.49,.785,'steel',.025)
   part('Descent propellant tanks',-.9,0,0,'base')
   rep(4,()=>ball([0,1.99,1.05],[.66,.794,.63],'skin'))
   part('Descent stage • thermal blankets',-.12,0,0,'base')
   tube(1.02,2.78,2.075,'kapton',8);tube(2.78,2.93,2.08,'black',8)
   rep(8,i=>{
    quilt([0,1.91,1.864],[1.55,1.74,.215],i===5?'blanket':i%3?'kapton':'foil',11)
    B([0,2.71,1.994],[1.59,.18,.04],'black')
    for(let d of both)B([d*.76,1.95,1.991],[.034,1.59,.039],'brass')
    if(i===1)usa(0,2.08,2.003,.83,.46)
    if(i===7){B([0,1.93,2.02],[1.26,.97,.06],'black');B([0,2.06,2.055],[1.13,.64,.04],'foil')}
   },PI/8)
   for(let j=0;j<4;j++)g.group(RY(j*PI/2),()=>{
    let a=j*PI/2
    part(j?'Landing gear • outrigger '+j:'Forward gear • access ladder',-1.2,sin(a)*1.5,cos(a)*1.5,'base')
    for(let d of both){
     rod([.85*d,1.16,1.9],[0,.77,3.8],.065,'foil')
     rod([.78*d,2.73,1.85],[0,2.6,2.76],.064,'kapton')
     rod([.72*d,1.11,1.86],[0,2.6,2.78],.065,'kapton')
     rod([.85*d,1.16,1.9],[.31*d,.58,2.81],.043,'black')
     rod([.31*d,.58,2.81],[0,.77,3.8],.048,'black')
    }
    rod([0,2.63,2.7],[0,.18,4.21],.13,'kapton',12)
    rod([0,.67,3.91],[0,.16,4.23],.084,'alloy')
    C([0,.025,4.22],[0,.18,4.22],.475,'foil',24,.31)
    g.ring([0,.066,4.22],Y,.46,.033,'kapton',20,5)
    if(!j){
     B([0,2.86,2.13],[.94,.075,1.31],'skin')
     for(let d of both)rod([.24*d,3.23,2.65],[.24*d,.68,4.18],.035,'skin')
     for(let a=0;a<9;a++)rod([-.24,2.87-a*.267,2.88+a*.159],[.24,2.87-a*.267,2.88+a*.159],.029,'skin')
    }else rod([0,.09,4.2],[0,.052,4.87],.012,'alloy')
   })
  }
  if(id!=='descent'){
   part('APS • fixed thrust bell',.42);nozzle([0,2.48,0],.335,.85)
   part('Aft equipment bay',1.01,0,-1.5)
   quilt([0,4.11,-1.24],[2.13,1.97,1.19],'mylar')
   quilt([.04,3.57,-1.51],[2.21,1,.77],'blanket')
   part('Crew cabin • forward hatch',1.18)
   g.lathe([0,4.244,-.7],Z,[[0,.03],[0,1.14],[.5,1.48],[1.81,1.49],[2.21,1.12],[2.21,0]],'skin',12)
   tube(4.53,5.84,.98,'alloy',12,.78)
   B([0,3.72,1.554],[1.4,1.46,.16],'iron')
   B([0,3.64,1.655],[1.08,1.05,.098],'ivory',.03)
   B([0,3.64,1.712],[.925,.9,.03],'skin')
   B([0,3.75,1.751],[.28,.071,.044],'dark')
   for(let d of both){
    B([.64*d,3.69,1.69],[.061,1.21,.043],'black')
    g.group(M(T(d*.696,4.934,1.76),RY(.31*d),RX(-.335)),()=>{
      for(let [q,z,m] of [[1.14,0,'alloy'],[1,.025,'black'],[.82,.043,'port']])
       g.patch(1,1,(u,v)=>[(u-.5)*q*(1-v)+v*.12*q*d,(v-.44)*q*.83,z],m)
      B([0,-.51,.005],[1.15,.087,.11],'black')
    })
    g.group(M(T(d*1.22,3.72,1.065),RY(.51*d)),()=>{quilt([0,0,0],[.85,1.25,.78],'blanket',7);B([0,.5,.432],[.83,.24,.057],'steel')})
    g.group(M(T(d*.87,5.34,.69),RZ(d*-.5)),()=>B([0,0,0],[.92,.52,1.12],'ivory'))
    B([d*.65,5.68,.25],[.38,.22,.53],'black')
    part(d>0?'Oxidizer tank and RCS':'Fuel tank and RCS',1.27,d*1.63)
    ball([1.54*d,d===1?4.04:4.29,-.06],[.69,.75,.765],d===1?'skin':'mylar')
    for(let f of both){
     quilt([d*1.67,4.04,f*1],[.55,.67,.67],'blanket',6)
     g.group(M(T(d*1.87,4.16,f*1.31),RY(.7*d*f)),()=>jet(0,0,0))
    }
   }
   part('Rendezvous radar and antennae',2.13)
   tube(5.81,6.11,.635,'iron');ring(6.11,.627,'white',.073)
   rod([0,5.48,1.01],[0,6.08,1.4],.075)
   g.lathe([0,6.07,1.42],Z,[[0,.03],[.055,.33],[.164,.61]],'ivory',32)
   for(let d of both)rod([.39*d,6.07,1.54],[0,6.07,1.91],.026)
   rod([-1.3,4.4,-.54],[-1.42,6.23,-.81],.042,'white')
   g.lathe([-1.42,6.23,-.81],X,[[0,.01],[-.045,.24],[-.113,.437]],'alloy',20)
   rod([1.34,4.67,-.23],[1.62,6.67,-.25],.026)
  }
 }else if(id==='cm'||id==='csm'){if(id==='csm')sm();cm()}
 else if(id==='saturn'||id==='sivb'||id==='stack'||id==='adapter'){
  if(id==='saturn'){
   part('S-IC • five F-1 engines',-13)
   for(let i=0;i<5;i++)g.group(M(RY(i*PI/2),T(0,0,i===4?0:3.64)),()=>{
    nozzle([0,0,0],1.82,3.62);for(let n=0;n<6;n++)ring(.17+n*.175,1.82-.066*n,'steel',.052)
   })
   part('S-IC • kerosene and LOX',-7)
   tube(3.4,42,5.05,'ivory',72)
   rep(4,j=>{
     g.patch(9,1,(u,v)=>[5.08*sin((u-.5)*.81),3.49+9*v,5.08*cos((u-.5)*.81)],'black')
     B([0,5.2,5.03],[2.34,5.73,1.37],'ivory')
     g.patch(1,1,(u,v)=>[0,2.5+v*5*(1-u),5.08+u*3.97],'ivory')
     usa(0,33.2,5.08,2.8,1.58)
     for(let n=0;n<3;n++)for(let [row,line] of ['101101101101111','111100111001111','010101111101101'][n].match(/.../g).entries())
      for(let j=0;j<3;j++)if(line[j]==='1')B([.52*(j-1),28.4-row*.47-n*3.27,5.066],[.53,.48,.055],'oxide')
   })
   tube(37.56,42.01,5.084,'black',64)
   part('S-II • five J-2 engines',0)
   tube(42,66.2,5.05,'white',72);tube(64.42,66.3,5.052,'black',64)
   rep(8,i=>{if(i%2===0)g.patch(8,1,(u,v)=>[5.08*sin((u-.5)*.663),42+v*4.85,5.08*cos((u-.5)*.663)],'black')
    B([0,50.75,5.078],[.19,27.3,.16],'ivory')})
   for(let [start,y] of [[6.2,11],[35,37.4],[42,44.7],[61.3,64.4]])rep(104,()=>B([0,(start+y)/2,5.077],[.072,y-start,.056],'alloy'))
   for(let y of [5.66,11.3,18,29.3,35,37.5,42.1,46.94,58,60.9,64.2,66.3])ring(y,5.068,'steel',.052)
   tube(66.3,70.07,5.05,'ivory',56,3.31)
  }
  const pos=id==='saturn'?70:0
  g.group(T(0,pos,0),()=>{
   part('S-IVB • orbital restart',4)
   if(id!=='saturn')nozzle([0,-2.66,0],1.04,2.98)
   tube(0,15.88,3.307,'white',64);tube(14.55,15.83,3.33,'black',64)
   rep(64,()=>B([0,1.6,3.31],[.096,3.18,.104],'skin'))
   for(let y of [.15,3.26,10.45,14.48,15.87])ring(y,3.318)
   rep(4,()=>B([0,4.1,3.31],[.23,7.94,.13],'ivory'))
   if(id!=='sivb'){
    part('Spacecraft adapter',8)
    tube(15.86,24.5,3.31,'ivory',56,1.962)
    if(id!=='adapter')g.group(T(0,29.32,0),()=>{sm();cm()})
    if(id==='saturn'){
     part('Launch escape tower',15)
     rep(4,()=>{rod([0,31.4,.88],[0,35.6,.41],.083,'ivory');for(let j=0;j<4;j++)rod([0,31.7+j,.82-j*.1],[.73-j*.1,32.7+j,0],.051,'white')})
     tube(35.41,40.44,.479,'white');tube(40.44,41.02,.48,'iron',24,.08)
    }
   }
  })
 }else if(id==='tower'){
  part('LC-39A • mobile launcher')
  B([0,-4,0],[41,7.4,45],'steel')
  for(let j=0;j<18;j++){
   let y=j*6.46
   B([0,y,0],[11,.34,11],'oxide');B([1,y+3,0],[2.55,6.46,3.47],'steel')
   rep(4,()=>{B([4.94,y+3.23,4.94],[.56,6.46,.56],'oxide')
     rod([-4.9,y,4.93],[4.9,y+6.46,4.93],.23,'oxide',5)
     rod([4.9,y,4.93],[-4.9,y+6.46,4.93],.19,'oxide',5)
     B([0,y+1.1,5.3],[10.61,.083,.086],'steel')})
   if([1,4,6,9,10,12,13,14,15].includes(j)){
    part('Service arm '+j,0,3,0,'swing')
    B([9.64,y,0],[10.41,.4,2.27],'oxide')
    for(let a=0;a<5;a++){rod([4.7+a*2,y,1],[6.71+a*2,y+2,1],.13,'oxide');rod([4.7+a*2,y+2,1],[6.71+a*2,y,1],.13,'oxide')}
    B([9.6,y+2,1],[10.46,.21,.21],'oxide');part('Service tower • '+j)
   }
  }
  B([6,116,0],[31,2,2.4],'oxide');rod([0,116,0],[0,123,0],.2,'alloy')
 }else if(id==='suit'){
  // Tailored beta-cloth covers. Redistribute the folds at elbows and knees.
  const cloth=[.851,.848,.815,.8,13],tape=[.692,.684,.633,.63,13],canvas=[.79,.786,.733,.6,13]
  function joint(y0,y1,r0,r1,freq,seed,bend=0){
    g.patch(22,31,(u,v)=>{
      let a=u*TAU,t=v*freq*TAU+seed+1.6*cos(a+5*v)+.74*sin(3*a+9*v)
      let r=mix(r0,r1,v)*(1+sin(v*PI)*.084)+(.009*sin(t)+.004*sin(2*t+.45)+.004*cos(a*7+v*18)+.0027*cos(a*12-v*37+seed))
      return [r*sin(a),mix(y0,y1,v),r*cos(a)+bend*v*v]
    },cloth,true)
  }
  function cover(x,y,z,w,h,d){
    const p=a=>Math.sign(a)*Math.pow(Math.abs(a),.28)
    g.patch(52,21,(u,v)=>{
      let a=u*TAU,q=.49+.014*sin(PI*v)
      let t=.002*sin(a*22+47*v)+.004*cos(a*11+19*v)+.003*cos(a*9-38*v)
      return [x+(w*q+t)*p(sin(a)),y+h*(v-.5)+.0035*sin(a*5+v*6),z+(d*q+t)*p(cos(a))]
    },cloth,true)
    B([x,y,z],[w*.984,h*1.013,d*.973],canvas,.035)
  }
  part('PLSS • life support pack',0,0,-.38)
  cover(0,1.131,-.281,.515,.715,.291);cover(0,1.582,-.294,.482,.155,.269)
  // Sewn pack cover, fold-over flap, hoses, latches and VHF aerial.
  for(let i=0;i<5;i++){
    let y=.9+i*.021
    B([.067,y,-.436],[.112,.011,.007],i===3?'iron':tape)
  }
  for(let h of [.803,1.041,1.458,1.53,1.634]){
    g.hose([[-.253,h,-.33],[-.231,h,-.42],[-.103,h+.004,-.433],[.138,h-.003,-.433],[.226,h,-.424],[.252,h,-.33]],.0062,tape,5)
  }
  for(let d of both){
    B([d*.169,1.586,-.433],[.038,.169,.019],tape,.006)
    B([d*.171,1.569,-.444],[.05,.04,.019],'iron',.007)
    B([d*.171,1.569,-.456],[.036,.025,.01],cloth,.003)
    g.hose([[d*.166,.856,-.433],[d*.171,.943,-.436],[d*.194,1.042,-.438],[d*.183,1.2,-.44],[d*.191,1.417,-.44]],.0095,canvas,6)
    g.hose([[d*.186,.827,-.405],[d*.147,.788,-.441],[d*.07,.781,-.422],[d*.129,.818,-.424]],.007,'ivory',5)
  }
  B([0,1.49,-.434],[.462,.022,.015],'steel',.004)
  B([0,1.286,-.431],[.351,.222,.021],canvas,.009)
  B([0,1.371,-.446],[.346,.044,.009],cloth)
  B([0,1.343,-.448],[.361,.005,.006],'steel')
  g.group(RY(PI),()=>usa(0,1.259,.449,.132,.069))
  for(let d of both){
    B([d*.219,1.144,-.424],[.028,.718,.028],'ivory',.008)
    for(let j of [.864,1.065,1.485,1.595])B([d*.225,j,-.44],[.043,.056,.018],'steel',.006)
    g.hose([[d*.19,.799,-.37],[d*.254,.746,-.268],[d*.297,.862,-.142],[d*.307,1.07,-.005]],.024,'ivory',7)
    for(let i=0;i<3;i++)B([d*.257,1.56+i*.025,-.28],[.006,.011,.1],'iron')
  }
  rod([.197,1.65,-.345],[.22,2.143,-.382],.006,'steel',6)
  part('A7L pressure garment')
  ball([0,1.07,0],[.327,.44,.227],'ivory')
  B([0,1.254,.223],[.298,.206,.103],'ivory',.022);B([0,1.27,.28],[.235,.123,.02],'steel')
  for(let d of both)for(let i=0;i<2;i++){
   let p=[d*.137,1.058-i*.124,.215];C(p,add(p,[0,0,.098]),.046,i?'red':'blue')
   g.hose([add(p,[0,0,.08]),[.244*d,.92-i*.09,.36],[d*.382,.78-i*.046,.107],[d*.315,1.039,-.24]],.027,'white',7)
  }
  part('Helmet • sun visor',.41)
  tube(1.389,1.462,.191,'black');ring(1.44,.19,'red',.023)
  ball([0,1.65,.018],[.236,.238,.238],'white',28)
  ball([0,1.64,.119],[.216,.196,.183],'iron',28)
  ball([0,1.633,.13],[.205,.18,.189],'visor',36)
  for(let d of both){
   C([.193*d,1.64,.075],[.233*d,1.64,.075],.063,'ivory',12)
   C([.232*d,1.64,.075],[.239*d,1.64,.075],.034,'steel',12)
   part('A7L • sleeve '+d,0,d*.47,0,'arm'+d)
   g.group(M(T(d*.304,1.33,0),RZ(d*.246)),()=>{
    ball([0,-.038,0],[.14,.167,.142],cloth)
    joint(-.054,-.524,.134,.093,6,d,.088)
    for(let i of [.239,.458])g.ring([0,-i,.088*(i/.524)**2],Y,.131-.063*i,.009,tape,16,5)
    C([0,-.494,.084],[0,-.526,.088],.101,'iron',18)
    C([0,-.522,.088],[0,-.558,.1],.097,'steel',18)
    if(d===-1)g.group(RY(-1.28),()=>usa(0,-.128,.128,.16,.092))
    C([0,-.55,.099],[0,-.566,.108],.099,d<0?'blue':'ruby',18)
    ball([0,-.617,.127],[.078,.101,.091],cloth,14)
    for(let i=0;i<4;i++)ball([d*.012,-.713+i*.007,.098+.034*i],[.053,.055,.022],tape,8)
    ball([-d*.062,-.619,.202],[.041,.07,.044],'steel',10)
   })
   part('A7L • boot '+d,-.34,d*.27,0,'leg'+d)
   g.group(T(d*.155,0,0),()=>{
    ball([0,.624,0],[.165,.251,.161],'ivory',14)
    joint(.781,.411,.157,.127,4.2,d*.74)
    B([d*.141,.608,.025],[.056,.215,.193],'white',.022)
    B([d*.169,.673,.025],[.019,.05,.198],'ivory',.009)
    part('A7L • knee and overshoe '+d,-.34,d*.27,0,'shin'+d)
    ball([0,.416,0],[.132,.124,.134],canvas,12)
    joint(.42,.159,.129,.116,3.8,d+.89)
    g.ring([0,.27,0],Y,.127,.014,canvas,18,6)
    const boot=[.408,.396,.364,.83,13]
    ball([0,.141,.064],[.124,.126,.214],boot,16)
    B([0,.074,.058],[.242,.087,.428],'iron',.032)
    B([0,.052,.058],[.247,.021,.425],boot,.009)
    C([0,.118,0],[0,.227,0],.133,boot,18,.127)
    g.ring([0,.21,0],Y,.133,.012,tape,18,6)
    g.ring([0,.162,0],Y,.133,.009,'iron',18,4)
    B([0,.164,-.133],[.063,.041,.016],tape,.004)
    for(let j=0;j<9;j++)B([0,.013,.046*j-.136],[.234,.024,.021],'black')
   })
  }
 }else if(id==='jetpack'){
  part('Training maneuvering unit')
  for(let d of both){
    B([d*.296,1.151,-.353],[.134,.704,.237],'ivory',.034)
    for(let j of [0,1]){
      let h=.852+.59*j
      B([d*.307,h,-.358],[.144,.104,.242],'steel',.021)
      const tail=[d*.301,h,-.506]
      for(let dir of [[d,0,0],[0,2*j-1,0],[0,0,-1]]){
        let start=dir[2]?tail:add([d*.307,h,-.38],mul(dir,.075)),end=add(start,mul(dir,.061))
        C(start,end,.019,'brass',10,.036)
        C(end,add(end,mul(dir,.006)),.029,'dark',10)
      }
    }
    g.hose([[d*.275,1.11,-.411],[d*.328,1.254,-.504],[d*.313,1.398,-.461]],.013,'white',6)
  }
 }else if(id==='rover'){
  // Open-frame electric rover study. Local +Z points towards the front axle.
  part('Hinged chassis and battery covers')
  B([0,.542,0],[1.14,.093,2.52],'alloy',.024)
  for(let d of both){
    B([d*.49,.475,0],[.082,.114,2.63],'steel',.009)
    B([d*.268,.654,.957],[.49,.18,.63],'foil',.034)
    for(let i=0;i<5;i++)B([d*.269,.75,.73+i*.109],[.468,.012,.014],'steel')
    B([d*.25,.82,-1.03],[.46,.45,.54],'kapton',.032)
    for(let i of both)B([d*.249+i*.126,.82,-1.03],[.032,.462,.552],'alloy')
    for(let t of both)rod([d*.44,.529,t*.69],[d*.835,.412,t*1.05],.051,'steel')
    for(let i of both){
      let x=d*.33+i*.266
      rod([x,.58,.134],[x,.79,-.29],.023,'alloy')
      rod([x,.76,.22],[x,.76,-.44],.019,'chrome')
      rod([x,.76,-.43],[x,1.31,-.553],.018,'alloy')
      g.hose([[x,.69,-.38],[x,1.025,-.235],[x,.99,.152],[x,.72,.167]],.018,'alloy',6)
    }
    B([d*.33,.732,-.1],[.5,.049,.62],'ivory',.021)
    g.group(M(T(d*.33,1.029,-.49),RX(-.21)),()=>B([0,0,0],[.496,.566,.047],'ivory',.016))
    for(let t of both){
      let x=.83*d,z=1.05*t
      part('Fender and struts')
      g.patch(18,1,(u,v)=>[x+(v-.5)*.303,.412+.45*cos((u-.5)*2.65),z+.45*sin((u-.5)*2.65)],'oxide')
      for(let j of both)rod([x,.417,z],[x,.81,z+j*.205],.022,'brass')
      part('Wire wheel',0,0,0,'wheel')
      g.group(T(x,.412,z),()=>{
        g.lathe([0,0,0],X,[[-.126,.20],[-.129,.335],[-.09,.401],[0,.412],[.09,.401],[.129,.335],[.126,.20]],'tyre',28)
        C([-.138,0,0],[.138,0,0],.193,'steel',18)
        C([-.153,0,0],[.153,0,0],.105,'alloy',14)
        for(let i=0;i<22;i++)g.group(RX(i*TAU/22),()=>{
          for(let k of both)rod([0,.419,0],[k*.114,.395,.054],.012,'iron',4)
          rod([.138*d,.23,0],[.137*d,.33,.06],.006,'iron',4)
        })
      })
      g.current.hub=[x,.412,z]
    }
  }
  part('Television camera, steering and high gain antenna')
  rod([0,.6,.386],[0,1.08,.46],.036,'iron')
  B([0,1.09,.457],[.33,.24,.21],'ivory',.02)
  B([0,1.09,.335],[.29,.19,.04],'iron')
  rod([.39,.61,1.191],[.39,1.41,1.191],.028,'steel')
  B([.39,1.427,1.178],[.211,.212,.31],'white',.032)
  C([.39,1.44,1.32],[.39,1.44,1.48],.076,'dark')
  rod([-.37,.57,1.16],[-.37,1.89,1.16],.026,'alloy')
  g.group(M(T(-.37,1.92,1.16),RX(.829),RZ(.47)),()=>{
    g.lathe([0,0,0],Y,[[0,.03],[.035,.199],[.13,.436]],'brass',28)
    for(let i=0;i<12;i++)g.group(RY(i*TAU/12),()=>rod([0,-.014,0],[.44,.13,0],.009,'steel'))
    rod([0,0,0],[0,.35,0],.018,'black')
    tube(.31,.39,.051,'white')
  })
 }else if(id==='flag'){
  part('Lunar flag assembly')
  rod([0,0,0],[0,2.52,0],.023,'alloy');rod([0,2.48,0],[1.21,2.48,0],.019,'alloy')
  for(let i=0;i<13;i++)g.patch(40,3,(u,v)=>[u*1.18,2.46-(i+v)*.071-.046*sin(PI*u),.068*sin(23*u+(i+v)*.23)+.031*sin(36*u-(i+v)*.39)],i%2?'white':'red')
  B([.227,2.194,.068],[.449,.514,.084],'navy');for(let j=0;j<5;j++)for(let b=0;b<6;b++)B([.04+b*.074,2.37-j*.09,.118],[.023,.024,.016],'ivory')
 }else if(id==='lr'||id==='seis'){
  part(id==='lr'?'Laser ranging array':'Passive seismic experiment')
  if(id==='lr')g.group(M(T(0,.274,0),RX(.443)),()=>{
   B([0,0,0],[.51,.063,.51],'alloy');for(let i=0;i<10;i++)for(let j=0;j<10;j++)C([i*.048-.218,.031,j*.048-.218],[i*.048-.218,.046,j*.048-.218],.019,'port',8)
  })
  else{tube(0,.52,.245,'foil');for(let d of both){B([d*.679,.29,0],[.794,.054,.69],'navy');for(let j=0;j<7;j++)B([d*(.32+j*.111),.321,0],[.01,.017,.693],'skin')}rod([0,0,0],[0,1.41,0],.015)}
  for(let j of both)rod([j*.2,0,-.25],[j*.2,.36,-.18],.022)
 }else if(id==='chute'){
  part('Recovery • ring-sail canopies')
  rep(3,()=>g.group(M(T(0,39,13.4),RX(.31)),()=>{
    for(let j=0;j<28;j++)g.patch(5,12,(u,v)=>{let r=12.4*sin(v*1.56)*(1+.018*sin(u*PI));return [r*sin((j+u)*TAU/28),9*cos(v*1.56),r*cos((j+u)*TAU/28)]},j%7<3?'oxide':'ivory')
    rep(20,()=>rod([0,0,12.4],[0,-34,0],.027,'alloy',4))
  }))
 }
 return db[id]=g.finish()
}

// Runtime levels of detail baked from the same Y-up NASA derivatives as the film.
export function installVehicle(id,source){
 const view=new DataView(source),n=view.getUint32(0,true)
 const [scale,groups]=JSON.parse(new TextDecoder().decode(new Uint8Array(source,4,n)))
 const count=(view.byteLength-4-n)/25
 if(!Number.isInteger(count)||count!==groups.reduce((a,g)=>a+g[3],0))throw Error('Invalid vehicle data')
 const vertices=new Float32Array(count*3*13),indices=new Uint32Array(count*3)
 const parts=[];let pos=4+n,j=0
 for(const [title,offset,stage,tris] of groups){
  let start=j, min=[1e6,1e6,1e6],max=[-1e6,-1e6,-1e6]
  for(let i=0;i<tris;i++,pos+=25){
   let nx=view.getInt8(pos+18)/127,ny=view.getInt8(pos+19)/127,nz=view.getInt8(pos+20)/127
   let r=view.getUint8(pos+21)/255,g=view.getUint8(pos+22)/255,b=view.getUint8(pos+23)/255,k=view.getUint8(pos+24)
   for(let v=0;v<3;v++,j++){
    indices[j]=j
    let at=j*13
    for(let d=0;d<3;d++){
     let x=view.getInt16(pos+v*6+d*2,true)/scale
     min[d]=Math.min(min[d],x);max[d]=Math.max(max[d],x);vertices[at+d]=x
    }
    vertices[at+3]=nx;vertices[at+4]=ny;vertices[at+5]=nz
    vertices[at+6]=r;vertices[at+7]=g;vertices[at+8]=b;vertices[at+9]=.3;vertices[at+10]=k
   }
  }
  let center=min.map((x,i)=>(x+max[i])/2),size=Math.max(...max.map((x,i)=>x-min[i]))
  parts.push({id:id+parts.length,title,offset,stage,start,count:j-start,min,max,center,size,group:stage?'upper':'base',materials:[],info:''})
 }
 db[id]={vertices,indices,parts}
 if(id==='lm'){
  db.ascent={vertices,indices,parts:parts.filter(p=>p.stage)}
  db.descent={vertices,indices,parts:parts.filter(p=>!p.stage)}
 }
 if(id==='csm')db.cm={vertices,indices,parts:parts.filter(p=>p.stage)}
}
