import {calibration} from './calibration.mjs?v=fcbc3a8bcb12'
import {panel} from './instruments.mjs?v=fcbc3a8bcb12'
import {clamp} from './geometry.mjs?v=fcbc3a8bcb12'
// A narrow-baseline, depth-calibrated view of the same assembly as the 3D inspector.
// Changing head position never shifts the window footage together with the astronaut.
export function pressure(make,images){
 const deck=panel(make),cache={}
 function rack(key,shift){
  const pic=images[key]
  if(Math.abs(shift)<.0006)return pic
  if(!cache[key]){
   const w=pic.width,h=pic.height
   let plane=make(w,h),g=plane.getContext('2d',{willReadFrequently:true})
   g.drawImage(images[key+'-z'],0,0,w,h)
   let z=g.getImageData(0,0,w,h).data
   g.clearRect(0,0,w,h);g.drawImage(pic,0,0)
   let rgba=new Uint32Array(g.getImageData(0,0,w,h).data.buffer)
   let q=g.createImageData(w,h)
   cache[key]={g,plane,w,h,z,rgba,q,tgt:new Uint32Array(q.data.buffer)}
  }
  let o=cache[key],{w,h,z,q,rgba,tgt}=o
  if(o.last!==shift){
   let a=shift*w/66,b=shift*w*1.22
   for(let y=0;y<h;y++){
    let j=y*w
    for(let i=0;i<w;i++,j++){
     let d=Math.round(b-a*z[j*4])
     let k=i+d>0&&i+d<w?j+d:j
     d=Math.round(b-a*z[k*4])
     tgt[j]=rgba[i+d>0&&i+d<w?j+d:j]
    }
   }
   o.g.putImageData(q,0,0);o.last=shift
  }
  return o.plane
 }
 return function paint(ctx,W,H,top,bottom,s,craft,pan,look,zoom){
  let key=craft==='LM'?'console':'cmdeck'
  let r=W/(H-top-bottom), portrait=r<1.04
  let shift=Math.round(clamp(pan*.031,-.018,.018)*320)/320
  const image=rack(key,shift), h=H-top-bottom
  const w=Math.max(W,h*(portrait?1.39:1.7778))/clamp(zoom,.43,1),height=w*9/16
  const x=(W-w)*.5+clamp(pan*.615,-.5,.5)*(w-W)
  const y=top+(h-height)*.5+clamp(-look*.51,-.5,.5)*Math.abs(h-height)
  ctx.save()
  ctx.beginPath();ctx.rect(0,top,W,h);ctx.clip()
  if(height<h){
   ctx.fillStyle='#0c0c0b';ctx.fillRect(0,y+height-.5,W,H);ctx.fillRect(0,top,W,Math.max(0,y-top+1))
  }
  ctx.translate(x,y);ctx.drawImage(image,0,0,w,height)
  const hits=deck(ctx,w,height,s,craft,calibration[key==='console'?0:1],shift)
  ctx.restore()
  return hits.filter(a=>a.y+a.h>top&&a.y<H-bottom)
 }
}
