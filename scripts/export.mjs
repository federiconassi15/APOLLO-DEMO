import fs from 'node:fs'
import {model,installVehicle} from '../site/fleet.mjs'
import {groundMesh} from '../site/raster.mjs'
import {ground} from '../site/flight.mjs'
import {T,M,mm,RY} from '../site/geometry.mjs'
for (const name of ['lm','saturn','csm']) {
 const bytes=fs.readFileSync('site/assets/'+name+'.mesh')
 installVehicle(name,bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
}
const doc={asset:{version:'2.0',generator:'FED-004 / Mission hardware and terrain'},scene:0,scenes:[{name:'One Small Step',nodes:[0]}],nodes:[],meshes:[],materials:[],buffers:[],bufferViews:[],accessors:[]}
let size=0
const buffers=[],materials=new Map()
function view(data,target){
 const buf=Buffer.isBuffer(data)?data:Buffer.from(data.buffer,data.byteOffset,data.byteLength)
 const i=doc.bufferViews.push({buffer:0,byteOffset:size,byteLength:buf.length,target})-1
 const pad=(4-buf.length%4)%4
 buffers.push(buf,Buffer.alloc(pad));size+=buf.length+pad;return i
}
function array(data,n,type,options={}){
 return doc.accessors.push({bufferView:view(data,n===1?34963:34962),componentType:type,type:n===1?'SCALAR':'VEC'+n,count:data.length/n,...options})-1
}
function node(name,parent,params={}){
 const idx=doc.nodes.push({name,...params})-1
 if(parent!==undefined)(doc.nodes[parent].children??=[]).push(idx)
 return idx
}
node('FED-004 / One Small Step')
const kinds=['Paint','Anodized metal','Basalt','Composite','Markings','Shadow','Annunciator','Glass','Instrument','Blanket','Regolith']
function material(k){
 if(materials.has(k))return materials.get(k)
 let [t,r]=k.split(' ').map(Number)
 const pbr={metallicFactor:t===1?.62:t===9?.82:t===7?.44:0,roughnessFactor:Math.max(.115,r)}
 const id=doc.materials.push({name:kinds[t]+' • '+r,pbrMetallicRoughness:pbr,doubleSided:true})-1
 materials.set(k,id);return id
}
for(let [id,name,x,y,z,yaw=0] of [
 ['lm','LM-5 Eagle',0,0,0,-1.34],['suit','A7L field study',-4.3,ground(-4.3,3.8),3.8,-.52],
 ['lr','Laser ranging retroreflector',-2.1,ground(-2.1,21.5),21.5],['seis','Passive seismic experiment',-6,ground(-6,26),26],
 ['flag','Lunar flag',-8.6,ground(-8.6,-6.3),-6.3,-.42],['terrain','Tranquility Base • stereo relief',0,-.045,0],
 ['csm','CSM-107 Columbia',0,32,28],['saturn','SA-506 Saturn V',-38,1.3,-61],['tower','Launch complex 39A',-56,1.3,-61],
 ['LMdeck','Interior • LM-5',-7,1,18],['CMdeck','Interior • CSM-107',-10,1,18],
 ['chute','Earth landing system',90,25,-40]
]){
 let b=id==='terrain'?groundMesh(0,0,2):model(id)
 let v=b.vertices,f=b.indices,parent=node(name,0,{matrix:M(T(x,y,z),RY(yaw))})
 for(const p of b.parts){
 const center=p.center
 const prims=new Map(),primitives=[]
 for(let j=p.start;j<p.start+p.count;j+=3){
  let k=f[j]*13,key=v[k+10]+' '+v[k+9].toFixed(2)
  if(!prims.has(key))prims.set(key,[])
  prims.get(key).push(f[j],f[j+1],f[j+2])
 }
 for(let [key,ix] of prims){
  const pos=[],nrm=[],rgb=[],tex=[],idx=[],remap=new Map(),min=[1e6,1e6,1e6],max=[-1e6,-1e6,-1e6]
  for(let i of ix){
   if(!remap.has(i)){
    let k=i*13
    remap.set(i,pos.length/3)
    const len=Math.hypot(v[k+3],v[k+4],v[k+5])
    for(let d=0;d<3;d++){
     let x=Math.fround(v[k+d]-center[d]);pos.push(x)
     min[d]=Math.min(min[d],x);max[d]=Math.max(max[d],x)
     nrm.push(len>1e-8?v[k+3+d]/len:+(d===1))
     rgb.push(Math.round(65535*Math.pow(Math.max(.003,v[k+6+d]),2.06)))
    }
    rgb.push(65535);tex.push(v[k+11],v[k+12])
   }
   idx.push(remap.get(i))
  }
  const attributes={POSITION:array(new Float32Array(pos),3,5126,{min,max}),NORMAL:array(new Float32Array(nrm),3,5126),COLOR_0:array(new Uint16Array(rgb),4,5123,{normalized:true})}
  if(key.startsWith('4 ')||key.startsWith('8 '))attributes.TEXCOORD_0=array(new Float32Array(tex),2,5126)
  const wide=remap.size>=65535
  primitives.push({attributes,indices:array(wide?new Uint32Array(idx):new Uint16Array(idx),1,wide?5125:5123),material:material(key)})
 }
 const mesh=doc.meshes.push({name:p.id,primitives})-1
 node(p.title+' ['+p.id+']',parent,{translation:center,mesh,extras:{id:p.id,materials:p.materials,action:p.action||'',explode:p.offset||[0,0,0]}})
 }
}
doc.buffers.push({byteLength:size})
const data=Buffer.from(JSON.stringify(doc)),json=Buffer.concat([data,Buffer.alloc((4-data.length%4)%4,32)])
const ints=(...a)=>Buffer.from(new Uint32Array(a).buffer)
const glb=Buffer.concat([ints(0x46546c67,2,28+json.length+size,json.length,0x4e4f534a),json,ints(size,0x004e4942),...buffers])
fs.mkdirSync('output2',{recursive:true})
fs.writeFileSync(process.argv[2]||'output2/Apollo-11-Remastered.glb',glb)
console.log(doc.meshes.length,'assembly meshes,',doc.materials.length,'finishes,',glb.length,'bytes')
