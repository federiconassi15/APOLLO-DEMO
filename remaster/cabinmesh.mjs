import fs from 'node:fs'
import {Mesh} from '../site/geometry.mjs'
import {buildCabin} from '../site/cabin.mjs'
for(let c of ['LM','CM']){
 let q=buildCabin(new Mesh(),c).finish()
 for(let n of ['vertices','indices'])fs.writeFileSync('work/v2/'+c+'-'+n,Buffer.from(q[n].buffer))
 fs.writeFileSync('work/v2/'+c+'-rack.json',JSON.stringify(q.parts))
}
