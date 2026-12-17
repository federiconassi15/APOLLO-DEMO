import {createRequire} from 'node:module'
import {scene} from '../site/scene.mjs'
import {create,advance,start} from '../site/flight.mjs'
import {drawCabin,initCabin} from '../site/cabin.mjs'
import fs from 'node:fs'
const {createCanvas,GlobalFonts,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
GlobalFonts.registerFromPath('site/inter-400.ttf','Inter')
GlobalFonts.registerFromPath('site/inter-700.ttf','Inter')
let images={}
for(let k of ['lune','terre','soil','cloud'])images[k]=await loadImage('site/assets/'+k+'.jpg')
export {createCanvas,loadImage}
export const draw=scene(createCanvas,images,process.env.PROOF?1120:2100)
if(process.env.PROOF){
 const W=864,H=486,C=createCanvas(W,H),g=C.getContext('2d')
 for(let i of [0,1,3,4,5,7,8,9,10,11,13,14,15,16,17]){
   let s=create(i>14?7:i);initCabin(s);let a=performance.now()
   draw(g,W,H,s,i===15?{kind:'lm'}:i===16?{kind:'suit'}:i===17?{inside:true,view:'pilot'}:{})
   if(i===17)drawCabin(g,W,H,s,'LM','pilot')
   console.log(i,Math.round(performance.now()-a));fs.writeFileSync('work/check'+i+'.jpg',C.toBuffer('image/jpeg',92))
 }
}
