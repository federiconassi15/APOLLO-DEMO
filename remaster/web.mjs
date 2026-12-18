import {createRequire} from 'node:module'
import fs from 'node:fs'
const sharp=createRequire(import.meta.url)('sharp')
const p='work/v2/plates/',dir='site/assets/'
for(let [n,w,q] of [['horizon',1960,93],['orbit',2048,94],['train',1760,92],['console',1800,92],['cmdeck',1712,92],['base',1960,92],['gear',1520,91],['columbia',1600,91],['flight',1632,91]]){
 await sharp(p+n+'.png').resize(w).webp({quality:q,alphaQuality:94}).toFile(dir+n+'.webp')
}
for(let [n,w,file] of [['earth0',2310,'limb'],['down',1800,'down'],['atlas',2048,'field'],['plain',2048,'plain']]){
 if(!fs.existsSync(p+n+'.png'))continue
 await sharp(p+n+'.png').resize(w).jpeg({quality:93}).toFile(dir+file+'.jpg')
}
let mare=Buffer.concat(['aa','ab','ac'].map(k=>fs.readFileSync('remaster/input/mare.'+k)))
await sharp(mare).resize(2320).jpeg({quality:93}).toFile(dir+'mare.jpg')
let sky=await sharp('remaster/input/as11-36-5355.jpg').resize(1260).jpeg({quality:95}).toFile(dir+'ocean.jpg')
let cal=['console','cmdeck'].map(n=>JSON.parse(fs.readFileSync('work/v2/'+n+'.json')))
fs.writeFileSync('site/calibration.mjs','export const calibration='+JSON.stringify(cal)+'\n')
