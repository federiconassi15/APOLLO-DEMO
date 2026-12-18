import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
import {create,start,advance} from '../site/flight.mjs'
import {initCabin} from '../site/cabin.mjs'
import {pressure} from '../site/pressure.mjs'
import {model,installVehicle} from '../site/fleet.mjs'
import {scene} from '../site/scene.mjs'
const folder='site/assets/'
for (const name of ['lm','saturn','csm']) installVehicle(name,Uint8Array.from(fs.readFileSync(folder+name+'.mesh')).buffer)
const total=vehicle=>model(vehicle).parts.reduce((n,p)=>p.count/3+n,0)
test('Installed flight meshes preserve scale, normals, grouping and staging',()=>{
 for (const [id,minimum,maxY] of [['lm',30000,7.07],['csm',20000,3.21],['saturn',10000,110.61]]) {
  const b=model(id)
  assert.ok(total(id)>minimum && total(id)*3===b.indices.length)
  assert.ok(Math.abs(Math.max(...b.parts.map(p=>p.max[1]))-maxY)<.06)
  assert.ok(b.vertices.every(Number.isFinite))
  for (const p of b.parts) assert.ok(p.count>0 && p.start+p.count<=b.indices.length)
 }
 assert.equal(total('ascent')+total('descent'),total('lm'))
 assert.ok(total('cm')>5000 && total('cm')<total('csm'))
 assert.ok(model('ascent').parts.every(p=>!model('descent').parts.includes(p)))
 assert.throws(()=>installVehicle('bad',new ArrayBuffer(17)))
})
async function images(names){
 const pairs=await Promise.all(names.map(async n=>[n.split('.')[0],await loadImage(folder+n)]))
 return Object.fromEntries(pairs)
}
test('Both physical panels have active switch and computer targets, including after a head movement',async()=>{
 const draw=pressure(createCanvas,await images(['console.webp','console-z.png','cmdeck.webp','cmdeck-z.png']))
 for(const [w,h,craft,pan] of [[1440,900,'LM',0],[1280,720,'CM',.16],[390,844,'LM',-.2],[412,850,'CM',0]]){
  const c=createCanvas(w,h),g=c.getContext('2d'),s=create(craft==='LM'?7:11)
  initCabin(s)
  const hits=draw(g,w,h,54,70,s,craft,pan,0,1)
  assert.ok(hits.length>10)
  assert.ok(hits.some(p=>p.action==='view:dsky'))
  assert.ok(hits.every(p=>[p.x,p.y,p.w,p.h].every(Number.isFinite)))
  assert.ok(hits.some(p=>p.x+p.w>0 && p.x<w && p.action.startsWith('cab:')))
 }
})
test('All 15 chapter cameras, orbital staging and 3D panel picking render with the release assets',async()=>{
 const pics=await images(['soil.jpg','field.jpg','plain.jpg','terre.jpg','lune.jpg','cloud.jpg','ocean.jpg','limb.jpg','mare.jpg'])
 const draw=scene(createCanvas,pics,400),w=480,h=270,g=createCanvas(w,h).getContext('2d')
 for(const i of [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14]){
  const state=create(i)
  start(state)
  advance(state,{},i===0?10:1)
  const r=draw(g,w,h,state,{})
  assert.ok(r.cam.vp.every(Number.isFinite))
  const pixels=g.getImageData(0,0,w,h).data
  let lit=0
  for(let j=0;j<pixels.length;j+=4) if (pixels[j]>40)lit++
  assert.ok(lit>100,'Chapter '+i+' has a visible subject')
  if(process.env.FRAME_PROOFS)fs.writeFileSync('work/check/ch-'+String(i).padStart(2,'0')+'.jpg',g.canvas.toBuffer('image/jpeg',92))
 }
 for(const kind of ['LMdeck','CMdeck']){
  const r=draw(g,w,h,create(7),{kind})
  const picked=new Set()
  for(let y=5;y<h;y+=5)for(let x=5;x<w;x+=5){
   const part=model(kind).parts[r.pick(x,y)]
   if(part?.action)picked.add(part.action)
  }
  assert.ok(picked.size>=10)
 }
})
