import {create,start,advance} from '../site/flight.mjs'
import fs from 'node:fs'
const s=create(7,2);start(s)
const frames=[]
for(let j=0;j<214*24;j++){
 advance(s,{},1/24)
 if(s.t>=166)frames.push([s.t,s.alt,s.x,s.y,s.z,s.vx,s.vy,s.vz,s.pitch,s.roll,s.fuel,s.throttle,s.met])
 if(s.outcome||s.result||s.done)break
}
console.log(frames.length,frames.at(-1),s.outcome,s.result,s.t)
fs.writeFileSync('work/v2/trajectory.json',JSON.stringify(frames))
