import test from 'node:test'
import assert from 'node:assert/strict'
import {create,start,advance,act,chapter,ground,duration,STEP} from '../site/flight.mjs'
import {model} from '../site/fleet.mjs'
import {initCabin,operateCabin} from '../site/cabin.mjs'
import {Mesh} from '../site/geometry.mjs'
function run(i=7,m=0){let s=create(i,m);initCabin(s);start(s);return s}
test('fifteen ordered checkpoints with finite self-terminating sequences',()=>{
 assert.equal(chapter.length,15)
 for(let i=0;i<15;i++){
  if(i)assert.ok(chapter[i].met>chapter[i-1].met)
  if([7,9,10,11,13].includes(i))continue
  let s=run(i);advance(s,{},duration[i]+.5);assert.ok(s.result);assert.ok(Number.isFinite(s.alt))
 }
})
test('assist brings all four pads to the local surface',()=>{
 let s=run();advance(s,{},50);assert.equal(s.result,'Touchdown');assert.ok(s.contact&&s.accuracy<.5&&s.fuel<s.maxFuel&&s.vy>-1);assert.equal(s.engine,false)
})
test('historical terminal profile includes timed guidance, radar loss and recovery',()=>{
 let s=run(7,2);advance(s,{},4);assert.equal(s.alarm,'1201')
 advance(s,{},25);assert.equal(s.alarm,'1202')
 advance(s,{},39);assert.equal(s.program,'66')
 advance(s,{},50);assert.equal(s.radarDrop,true)
 advance(s,{},12);assert.equal(s.radarDrop,false)
 advance(s,{},84);assert.equal(s.result,'Touchdown')
 assert.ok(Math.abs(s.met-chapter[8].met)<2);assert.ok(s.accuracy<2)
})
test('uncontrolled drift is unsafe and is assessed',()=>{
 let s=run(7,1);advance(s,{},80);assert.equal(s.result,'Hard landing');assert.ok(s.accuracy>10)
})
test('manual throttle can land, cut-off conserves fuel, lunar acceleration persists',()=>{
 let s=run(7,1);s.x=s.z=s.vz=s.vx=0;s.y=s.alt=1;s.vy=-.45
 s.throttle=.274;advance(s,{},4);assert.equal(s.result,'Touchdown')
 s=run(7,1);let f=s.fuel,w=s.vy;operateCabin(s,'cab:switch:engine');advance(s,{},1)
 assert.equal(s.fuel,f);assert.ok(Math.abs(s.vy-w+1.624)<.01)
})
test('rotation persists without a damping command and RCS uses propellant',()=>{
 let s=run(7,1);advance(s,{'pitch+':1,'roll-':1,'yaw+':1},.4);let a=s.wp
 assert.ok(a>0&&s.wr<0&&s.wy>0);advance(s,{},.5);assert.equal(a,s.wp);assert.ok(s.rcsFuel<112)
 let fuel=s.rcsFuel;operateCabin(s,'cab:switch:rcs');advance(s,{brake:1},.5);assert.equal(s.rcsFuel,fuel)
})
test('fuel exhaustion allows freefall',()=>{
 let s=run(7,1);s.fuel=.05;advance(s,{},40)
 assert.equal(s.fuel,0);assert.ok(s.dry);assert.equal(s.result,'Hard landing')
})
test('abort removes the descent stage and allows ascent',()=>{
 let s=run();act(s,'abort');advance(s,{},12);assert.equal(s.result,'Abort');assert.ok(s.alt>92)
})
test('guidance can insert the ascent stage, while losing thrust fails',()=>{
 let s=run(10);advance(s,{},490);assert.equal(s.result,'Insertion');assert.ok(s.alt>15000&&s.vx>=1660)
 let k=run(10,1);k.engine=false;advance(k,{},4);assert.equal(k.result,'Ascent lost')
})
test('terminal docking supports automatic and manual capture plus miss',()=>{
 let s=run(11);s.autoDock=true;advance(s,{},90);assert.equal(s.result,'Docked')
 s=run(11);s.x=s.y=s.yaw=0;s.z=1;advance(s,{},7);assert.equal(s.result,'Docked')
 s=run(11);advance(s,{},135);assert.equal(s.result,'Missed capture')
})
test('entry requires staged parachutes and can fail',()=>{
 let s=run(13);s.autoEntry=true;advance(s,{},1300);assert.equal(s.result,'Splashdown');assert.equal(s.gear,2);assert.ok(s.peak>4)
 s=run(13);act(s,'main');assert.equal(s.result,'Loss of vehicle')
 s=run(13);advance(s,{},1300);assert.equal(s.result,'Impact')
})
test('terrain has measured crater relief and no step at grid boundary',()=>{
 assert.ok(Math.abs(ground(0,0))<.02&&ground(70,-8)<-3&&ground(554,105)<-20)
 for(let x of [200,240,900,1000])assert.ok(Math.abs(ground(x-.0001,6)-ground(x+.0001,6))<.01)
})
test('low gravity walk and experiment inventory prevent duplicate placement',()=>{
 let s=run(9);act(s,'jump');advance(s,{},1);assert.ok(s.alt>.7&&s.alt<.91)
 advance(s,{back:1},2);act(s,'flag');act(s,'flag');assert.equal(s.items.length,1)
 for(let q of ['lr','seis','sample']){advance(s,{back:1},1.7);act(s,q)}
 assert.equal(s.items.length,4);assert.ok(s.footprints.length>5)
})
test('all exhibits contain finite geometry and correctly indexed named groups',()=>{
 for(let id of ['suit','saturn','lm','csm','cm','seis','lr','tower','chute','LMdeck','CMdeck','sivb','stack','ascent','flag','descent']){
   let b=model(id);assert.ok(b.parts.length&&b.indices.length);assert.ok(b.vertices.every(Number.isFinite))
   assert.ok(b.indices.every(x=>x<b.vertices.length/13));assert.equal(b.parts.reduce((n,p)=>n+p.count,0),b.indices.length)
 }
})
test('time acceleration leaves fixed-step outcomes invariant',()=>{
 let a=run(),b=run();advance(a,{},20);for(let i=0;i<20;i++)advance(b,{},1);assert.ok(Math.abs(a.alt-b.alt)<1e-8)
})
