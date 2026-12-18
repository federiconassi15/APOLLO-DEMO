import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import fs from 'node:fs'
import {expedition,meanMotion,tick,toss} from '../site/expedition.mjs'
import {G,STEP,act,ground} from '../site/flight.mjs'
import {ejecta,landform} from '../site/lunar.mjs'
import {installVehicle,model} from '../site/fleet.mjs'
import {viewport} from '../site/viewport.mjs'
import {scene} from '../site/scene.mjs'

const run=(s,k,sec)=>{for(let i=0;i<Math.round(sec/STEP);i++)tick(s,k,STEP)}
const close=(v,t,eps=1e-8)=>assert.ok(Math.abs(v-t)<=eps,v+' != '+t)
test('a standing leap reaches the analytical apex and returns to the same elevation',()=>{
  let s=expedition(),initial=s.y
  act(s,'jump');act(s,'jump')
  run(s,{},1.016)
  close(s.alt,1.65**2/(2*G),.00003)
  const vy=s.vy
  act(s,'jump');close(s.vy,vy)
  while(s.alt>0&&s.t<3)tick(s,{},STEP)
  close(s.t,2*1.65/G,STEP)
  close(s.y,initial);close(s.vy,0);assert.equal(s.footprints.length,1)
})
test('launch momentum survives a midair turn and changing ground height',()=>{
  let s=expedition()
  Object.assign(s,{vx:.9,vz:.47})
  let {x,y,z}=s
  act(s,'jump')
  run(s,{back:1,left:1,turnRight:1},1.42)
  close(s.x,x+s.t*.9);close(s.z,z+s.t*.47)
  close(s.y,y+1.65*s.t-.5*G*s.t*s.t)
  close(s.alt,s.y-ground(s.x,s.z))
  assert.equal(s.footprints.length,0);assert.equal(s.items.length,0)
  assert.ok(act(s,'flag').includes('contact'))
  run(s,{},1.4);close(s.alt,0)
  assert.ok(s.footprints.length>=1)
})
test('a thrown rock uses the same vacuum acceleration, bounces and settles',()=>{
  let s=expedition()
  toss(s)
  let p=s.stones[0],{x,y,z,vx,vy,vz}=p
  run(s,{},1);close(p.vy,vy-G);close(p.y,y+vy-.5*G);close(p.x,x+vx);close(p.z,z+vz)
  run(s,{},10);assert.ok(p.still);close(p.y,ground(p.x,p.z)+.058)
})
test('co-orbiting jets produce relative drift, not a 1.624 m/s² fall',()=>{
  let s=expedition('space'),vy=s.vy
  run(s,{},1)
  close(s.vy,vy+3*meanMotion**2*s.y,1e-7)
  run(s,{right:1},1);const vx=s.vx
  assert.ok(vx>.52)
  run(s,{},2);close(s.vx,vx,.01)
  run(s,{brake:1},1);close(Math.hypot(s.vx,s.vy,s.vz),0)
})
test('rover produces tracks, steers and stops under braking',()=>{
  let s=expedition('rover'),a=s.heading
  run(s,{forward:1,right:1},3);assert.ok(s.speed>1);assert.ok(s.heading>a+.2)
  assert.ok(s.tracks.length>12)
  run(s,{brake:1},6);close(s.speed,0);close(s.alt,0)
})
test('sub-grid relief stays attached to the collision field and covers all rows',()=>{
  let b=landform(9,8,2,.26)
  assert.equal(b.indices[0],0);assert.equal(b.indices.at(-1),b.vertices.length/13-1)
  for(let i=0;i<b.vertices.length;i+=13*29){
    let [x,y,z]=b.vertices.subarray(i,i+3)
    close(y,ground(x,z),.004)
  }
  for(let m of [b,ejecta(9,8),model('suit'),model('rover')]){
    assert.ok(m.vertices.every(Number.isFinite))
    assert.ok(m.indices.every(x=>x<m.vertices.length/13))
  }
})
test('landmark views remain finite on either side of the global map seam',()=>{
 let s=expedition('moon')
 run(s,{right:1,forward:1},25);assert.ok(s.lat<Math.PI/2&&s.lon>Math.PI*2)
})
test('surface, rover, orbital EVA and both Moon hemispheres draw distinct frames',async()=>{
 const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
 let maps={}
 for(let k of ['lm','csm'])installVehicle(k,Uint8Array.from(fs.readFileSync('site/assets/'+k+'.mesh')).buffer)
 for(let k of ['soil','field','plain','terre','cloud','height','normal','moon-2025']){
   maps[k]=await loadImage('site/assets/'+k+(['height','normal','moon-2025'].includes(k)?'.webp':'.jpg'))
 }
 const engine=scene(createCanvas,maps,250)
 const v=viewport(createCanvas,engine.maps,engine.moon),w=386,h=252,c=createCanvas(w,h),g=c.getContext('2d')
 let seen=new Set()
 for(let mode of ['walk','rover','space','moon','far']){
   let s=expedition(mode==='far'?'moon':mode)
   if(mode==='far')s.lon=Math.PI
   let cam=v.render(g,w,h,s)
   if(cam)assert.ok(cam.vp.every(Number.isFinite))
   let p=g.getImageData(0,0,w,h).data,n=0
   for(let j=0;j<p.length;j+=4)if(p[j]>45)n++
   assert.ok(n>1200,mode);seen.add(n)
 }
 assert.equal(seen.size,5)
})
test('a taut safety line cancels outward drift without cancelling tangential velocity',()=>{
  let s=expedition('space')
  Object.assign(s,{x:1.42,y:1.17,z:21.75,vz:3,vx:.83})
  tick(s,{},STEP)
  close(Math.hypot(s.x-1.42,s.y-1.17,s.z-.75),21)
  assert.ok(Math.abs(s.vz)<.002&&s.vx>.81)
  s.tether=false
  run(s,{back:1},2)
  assert.ok(Math.hypot(s.x-1.42,s.y-1.17,s.z-.75)>21.5)
})
