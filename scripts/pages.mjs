import fs from 'node:fs'
import {createHash} from 'node:crypto'
let dest='work/pages'
fs.mkdirSync(dest,{recursive:true})
const files=fs.readdirSync('site',{recursive:true}).filter(p=>fs.statSync('site/'+p).isFile()&&p!=='assets/film.mp4').sort()
const h=createHash('sha256')
for(let file of files)h.update(file).update(fs.readFileSync('site/'+file))
const version=h.digest('hex').slice(0,12)
for(let file of files){
 let data=fs.readFileSync('site/'+file)
 if(file.endsWith('.mjs'))data=Buffer.from(data.toString().replace(/(from '\.\/[^']+\.mjs)'/g,'$1?v='+version+"'"))
 if(file==='app.mjs')data=Buffer.from(data.toString().replace("const suffix=''","const suffix='?v="+version+"'"))
 if(file==='index.html')data=Buffer.from(data.toString().replace('app.mjs"','app.mjs?v='+version+'"').replace('style.css"','style.css?v='+version+'"'))
 fs.mkdirSync(dest+'/'+file.split('/').slice(0,-1).join('/'),{recursive:true})
 fs.writeFileSync(dest+'/'+file,data)
}
console.log(version)
