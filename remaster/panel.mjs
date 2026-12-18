import {createRequire} from 'node:module'
import fs from 'node:fs'
import {panel} from '../site/instruments.mjs'
import {create,start,advance} from '../site/flight.mjs'
import {initCabin} from '../site/cabin.mjs'
const {createCanvas,GlobalFonts}=createRequire(import.meta.url)('@napi-rs/canvas')
for(let w of [400,700])GlobalFonts.registerFromPath('site/inter-'+w+'.ttf','Inter')
let cal=JSON.parse(fs.readFileSync('work/v2/cabin.json')),D=createCanvas(2304,1296),g=D.getContext('2d'),faces=panel(createCanvas)
let s=create(7,2);start(s);advance(s,{},191.55);initCabin(s);s.cabin.noun='60';s.alarm=''
fs.mkdirSync('work/v2/dials',{recursive:true})
for(let f=0;f<144;f++){
 g.clearRect(0,0,2304,1296);advance(s,{},1/24)
 faces(g,2304,1296,s,'LM',cal)
 fs.writeFileSync('work/v2/dials/'+f+'.png',D.toBuffer('image/png'))
 if(!(f%7))global.gc?.()
}
