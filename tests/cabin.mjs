import {createRequire} from 'node:module'
import {create, start} from '../site/flight.mjs'
import {initCabin, operateCabin, drawCabin} from '../site/cabin.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {createCanvas,GlobalFonts}=createRequire(import.meta.url)('@napi-rs/canvas')
GlobalFonts.registerFromPath('site/inter-400.ttf','Inter')
GlobalFonts.registerFromPath('site/inter-700.ttf','Inter')
const s=create(7);initCabin(s)
for(const [w,h,craft,view] of [[1440,810,'LM','pilot'],[1120,704,'LM','dsky'],[1040,695,'CM','systems'],[412,870,'LM','pilot'],[412,870,'LM','dsky'],[1440,810,'CM','pilot'],[1280,720,'LM','window']]){
 const cv=createCanvas(w,h),g=cv.getContext('2d');g.fillStyle='#77726b';g.fillRect(0,h*.36,w,h);g.fillStyle='#040404';g.fillRect(0,0,w,h*.36)
 let a=performance.now();const hits=drawCabin(g,w,h,s,craft,view)
 console.log(w,h,craft,view,(performance.now()-a).toFixed(2),hits.length)
 writeFileSync('work/cabin-'+w+'-'+craft+'-'+view+'.jpg',cv.toBuffer('image/jpeg',96))
 if(view==='dsky')assert.equal(hits.filter(a=>a.action.startsWith('cab:key:')).length,19)
}
const seq=(s1)=>s1.split(' ').map(k=>operateCabin(s,'cab:key:'+k)).at(-1)
console.log(seq('VERB 1 6 NOUN 6 0 ENTR'));assert.equal(s.cabin.noun,'60')
seq('VERB 0 6 NOUN 3 6 ENTR');assert.equal(s.cabin.hold[0],102)
seq('VERB 2 5 NOUN 3 6 ENTR + 1 2 ENTR + 4 5 ENTR + 0 0 ENTR');assert.equal(s.cabin.offset,45900-s.met)
seq('VERB 3 5 ENTR');assert(s.cabin.err)
seq('RSET VERB 3 7 ENTR 0 0 ENTR VERB 3 5 ENTR');assert(s.cabin.test>0)
seq('RSET');operateCabin(s,'cab:fault');seq('VERB 0 5 NOUN 0 9 ENTR');assert.equal(s.cabin.hold[0],'1202')
seq('RSET');assert.equal(s.alarm,'')
console.log('PASS')
