import fs from 'node:fs'
import {draw,loadImage,createCanvas} from './stage.mjs'
import {create,start,advance,ground} from '../site/flight.mjs'
import {drawCabin,initCabin} from '../site/cabin.mjs'
import {clamp,sin,cos,smooth,mix,PI} from '../site/geometry.mjs'
const proof=!!process.env.STILLS
const W=proof?896:1920,H=proof?504:1080,C=createCanvas(W,H),g=C.getContext('2d')
const cuts=[0,5,9,13,16,19,24,29,34,40,47,53,59,64,69,75,80,85,91,96,101,106,111,118]
const roll={'0':['games-gantry',.33,1.66],'1':['launch-angle',.73,1.44],'2':['software-console',1,1.1],'4':['apollo-launch',2.4,1.04],'5':['games-gantry',10.91,1.04],'6':['apollo-launch',5.81,1.09],'15':['academic-console',2,1.07],'16':['eva-tv',.35,1],'17':['eva-tv',5.35,1]}
const memo={}
async function frame(j,u,at){
 let sec=cuts[j+1]-cuts[j],t=u*sec,T=t+cuts[j],opts={},s
 g.save();g.fillStyle='#030405';g.fillRect(0,0,W,H)
 function ink(str,x,y,size,track=1,bold=false,col='#f4f1e8',align='center'){
  g.font=(bold?'bold ':'')+(size*W/1920)+'px Inter';g.fillStyle=col;g.textAlign='left'
  let a=track*W/1920;let w=Array.from(str).reduce((a,c)=>a+g.measureText(c).width,0)+(str.length-1)*a
  let l=x*W-(align==='center'?w/2:0);for(let c of str){g.fillText(c,l,y*H);l+=a+g.measureText(c).width}
 }
 async function image(path,zoom=1,x=.5,y=.5,contain=false){
   let a=memo[path]||await loadImage(path)
   if(!path.includes('roll'))memo[path]=a
   let f=(contain?Math.min(W/a.width,H*.884/a.height):Math.max(W/a.width,.896*H/a.height))*zoom
   g.drawImage(a,(W-f*a.width)*x,(H-f*a.height)*y,a.width*f,a.height*f)
 }
 async function photo(id,zoom,x,y){await image('site/assets/archive/'+id+'.jpg',zoom,x,y)}
 if(j in roll){
  let [n,off,k]=roll[j],no=Math.floor(24*(off+t)),path='work/roll/'+n+'-'+(''+no).padStart(3,'0')+'.jpg'
  await image(path,k+(j===0?-.43*u:.016*u),j===0?.85:.5,j===0?.64:.5,j>=16)
  if(j===0||j===1){g.fillStyle='rgba(0,5,15,'+(.28-.14*u)+')';g.fillRect(0,0,W,H)}
  if(j>=16){g.fillStyle='#0000002a';for(let y=0;y<H;y+=4)g.fillRect(0,y,W,1)}
  if(j===0){g.globalAlpha=smooth(t,.72,1.95)*(1-smooth(t,4.23,4.94));ink('16 JUL 1969',.069,.73,30,7,true,'#ffffff','left');ink('KENNEDY SPACE CENTER     /     PAD 39A',.069,.778,19,4,false,'#faf6e9','left')}
  if(j===16){g.globalAlpha=smooth(t,.35,1.05)*(1-smooth(t,4,4.8));ink('LIVE TV',.049,.77,18,4,true,'#d7c091','left');ink('21 JUL 1969',.049,.806,17,3,false,'#eeeeea','left')}
 }else if(j===3){
  s=create(0);s.run=true
  opts={t:.2+t*.38,cam:{at:[0,1.37+u*1.04,0],az:.33-.14*u,el:-.162,span:9+u*5,shift:[.043*sin(83*t)*u*.32,cos(t*57)*.013*u]}}
  draw(g,W,H,s,opts)
  g.fillStyle='rgba(240,133,44,'+(.17+.18*u)+')';g.fillRect(0,0,W,H)
 }else if(j===14){
  await photo('as11-40-5927',1.12-u*.12,.5,.31)
 }else if(j===18){
  await photo('as11-40-5878',1.01+u*.086,.54,.79)
 }else if(j===21&&t>2.5){
  await photo('s69-21294',1.195-.185*u,.52,.52)
 }else{
  switch(j){
   case 7:s=create(1);opts={t:4+t,disc:['earth',.42,2.01-.126*u,1.77,.41-.11*u,.78],cam:{at:[0,14,0],az:-.62+.51*u,el:.34-.21*u,span:18+u*10,shift:[-.43+.61*u,.04]}};break
   case 8:s=create(4);s.roll=.7+.47*u;opts={t:7+t,disc:['earth',.257,.458,.297-.045*u,.53,.78],cam:{az:-.25+u*.72,el:.04+.12*u,span:13+u*6,shift:[.39-.08*u,-.08]}};break
   case 9:s=create(5);opts={t:4+t,disc:['moon',.774,.93-.145*u,.726+.07*u,-.14-.07*u,.46],cam:{az:2.56-u*.24,el:.31,span:26-8*u,shift:[-.49+.195*u,.18-.08*u]}};break
   case 10:s=create(6);s.z=u*8;opts={t:1+t,cam:{at:[-3,0,0],az:1.04-u*.41,el:-.24+.32*u,span:11.2+5.8*u,shift:[-.055,.035]}};break
   case 11:s=create(7,2);start(s);advance(s,{},83+t*3);initCabin(s);opts={inside:true,view:'pilot'};break
   case 12:s=create(7);start(s);advance(s,{},23+t*1.6);opts={cam:{az:-.195-u*.59,el:.13-.055*u,span:17.2-u*4.2,shift:[-.17+.16*u,.023]}};break
   case 13:s=create(7);start(s);advance(s,{},30+t);opts={cam:{az:-1.84+.54*u,el:-.056,span:10+.5*u,shift:[.25-.27*u,0]}};break
   case 19:s=create(10);s.alt=1.2*t*t;opts={cam:{az:-.27-u*.41,el:.19-u*.36,at:[0,3.8,0],span:13+u*7}};break
   case 21:s=create(13);s.alt=1200-u*1400;s.gear=2;opts={t,cam:{at:[0,22,0],az:-.7+.3*t,el:-.05,span:74-6*t,shift:[.04,.05]}};break
   case 20:if(t>=3){s=create(13);s.heat=1.1;s.bank=45;s.alt=46000;opts={t,cam:{at:[0,1.42,0],az:.21+.17*t,el:.1,span:8+t*.3}};break} s=create(12);opts={t:3+t,disc:['earth',.64,.77,.57+u*.16,.23,.78],cam:{az:2.83-u*.39,el:-.123+u*.13,span:17+5*u,shift:[-.49+.24*u,.14-.23*u]}};break
   case 22:s=create(4);opts={disc:['earth',.5,.436,.118-u*.027,.74,.78],inside:true};break
  }
  draw(g,W,H,s,opts)
  if(j===11)drawCabin(g,W,H,s,'LM','pilot')
  if(j===7){g.fillStyle='rgba(94,149,191,'+(.72*(1-smooth(u,0,.92)))+')';g.fillRect(0,0,W,H)}
  if(j===8){g.globalAlpha=.95*smooth(u,.06,.24)*(1-smooth(u,.72,.95));ink('TRANSLUNAR COAST',.065,.81,19,4,true,'#ddd7c8','left')}
  if(j===22){g.globalAlpha=smooth(u,.1,.3);ink('ONE SMALL STEP',.5,.699,55,14,true);ink('F E D   /   0 0 4      •      A P O L L O   1 1',.5,.759,17,2,false,'#e4bf87');ink('ARCHIVAL FILM, PHOTOGRAPHS AND RADIO    /    NASA',.5,.876,14,3)}
 }
 g.restore()
 let mask=g.createRadialGradient(W*.5,H*.47,H*.2,W*.5,H*.47,W*.58)
 mask.addColorStop(0,'#00000000');mask.addColorStop(.64,'#00030821');mask.addColorStop(1,'#000000a6')
 g.fillStyle=mask;g.fillRect(0,0,W,H)
 let edge=Math.max(1-smooth(T,0,1.53),smooth(T,116.15,117.95))
 for(let a of [29,40,69,80,96,106,111])edge=Math.max(edge,1-smooth(Math.abs(T-a),0,a===80?.8:.37))
 g.fillStyle='rgba(0,0,0,'+edge+')';g.fillRect(0,0,W,H)
 g.fillStyle='#000';g.fillRect(0,0,W,H/18);g.fillRect(0,H*17/18,W,H/18)
 if(proof)fs.writeFileSync('work/stills/F'+String(j).padStart(2,'0')+'.jpg',C.toBuffer('image/jpeg',90))
 else if(!process.stdout.write(C.data()))await new Promise(r=>process.stdout.once('drain',r))
}
let startAt=Number(process.argv[2]||0),stopAt=Number(process.argv[3]||23)
for(let j=startAt;j<stopAt;j++){
 const n=24*(cuts[j+1]-cuts[j]);if(proof)await frame(j,.47)
 else for(let i=0;i<n;i++){await frame(j,i/n);if(i%12===0)global.gc?.()}
}
