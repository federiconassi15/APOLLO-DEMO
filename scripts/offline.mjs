import fs from 'node:fs'
import vm from 'node:vm'
const read=n=>fs.readFileSync('site/'+n,'utf8')
let source="'use strict';const bundle=Object.create(null);\n"
for(let key of ['geometry','relief','flight','cabin','fleet','raster','scene','radio','archive','orbits','app']){
 let s=read(key+'.mjs').replace(/^import (.+?) from '\.\/(.+?)\.mjs'/gm,(_,items,id)=>'const '+items+'=bundle.'+id+';').replace(/^export /gm,'')
 const symbols=key==='app'?[]:Object.keys(await import('../site/'+key+'.mjs'))
 source+='bundle.'+key+'=(()=>{\n'+s+'\nreturn {'+symbols.join(',')+'}})();\n'
}
new vm.Script(source)
const data=(n,mime)=>'data:'+mime+';base64,'+fs.readFileSync('site/'+n).toString('base64')
const img={}
for(let q of fs.readdirSync('site/assets',{recursive:true})){
 let m={ogg:'audio/ogg',mp3:'audio/mpeg',jpg:'image/jpeg'}[q.split('.').at(-1)]
 if(m)img['assets/'+q]=data('assets/'+q,m)
}
let movie=Buffer.concat(Array.from({length:8},(_,j)=>fs.readFileSync('site/assets/reel-'+(j+1))))
img['assets/film.mp4']='data:video/mp4;base64,'+movie.toString('base64')
const css=read('style.css').replace(/url\('([^']+)'\)/g,(_,n)=>"url('"+(img[n]||data(n,'font/ttf'))+"')")
const html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style><!--\n'+read('OFL.txt')+'\n-->').replace('<script type="module" src="app.mjs"></script>',()=>'<script>globalThis.embedded='+JSON.stringify(img)+';</script><script>'+source+'</script>')
fs.mkdirSync('delivery',{recursive:true})
fs.writeFileSync('delivery/One-Small-Step.html',html)
console.log(html.length,'characters. Standalone build includes',Object.keys(img).length,'assets.')
