import {test} from 'node:test'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {reels} from '../site/reels.mjs'
test('Shipping movie parts are contiguous and form one fast-start MP4',()=>{
 const names=fs.readdirSync('site/assets').filter(n=>n.startsWith('take-')).sort()
 assert.deepEqual(names,Array.from({length:reels},(_,j)=>'take-'+String(j+1).padStart(2,'0')))
 const movie=Buffer.concat(names.map(n=>fs.readFileSync('site/assets/'+n)))
 const boxes=[]
 let i=0
 while(i<movie.length){
  const n=movie.readUInt32BE(i)
  assert.ok(n>=8)
  boxes.push(movie.subarray(i+4,i+8).toString())
  i+=n
 }
 assert.equal(i,movie.length)
 assert.equal(boxes[0],'ftyp')
 assert.ok(boxes.indexOf('moov')>0&&boxes.indexOf('moov')<boxes.indexOf('mdat'))
})
test('English captions fit the film and do not overlap',()=>{
 const vtt=fs.readFileSync('site/assets/en.vtt','utf8')
 const sec=t=>t.split(':').reduce((s,n)=>60*s+Number(n),0)
 const cues=[...vtt.matchAll(/^([\d:.]+) --> ([\d:.]+)$/gm)]
 assert.ok(cues.length>15)
 let previous=0
 for(const [,a,b] of cues){
  assert.ok(sec(a)>=previous&&sec(a)<sec(b)&&sec(b)<=118)
  previous=sec(b)
 }
})
