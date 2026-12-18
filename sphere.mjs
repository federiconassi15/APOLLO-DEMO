import {PI,TAU,sin,cos,clamp} from './geometry.mjs?v=3067a3dc3354'

// NASA SVS 4720. The source images use cylindrical coordinates.
// All three maps stay in selenographic coordinates as the observer moves.
export function makeMoon(make,images){
 let color,normal,height,prior,buffer
 const read=img=>{
   const cv=make(img.width,img.height),g=cv.getContext('2d',{willReadFrequently:true})
   g.drawImage(img,0,0)
   let p=g.getImageData(0,0,img.width,img.height).data
   cv.width=cv.height=1
   return p
 }
 function paint(ctx,w,h,o){
   let {cx=w/2,cy=h/2,r=.41*Math.min(w,h),lon=0,lat=0,phase=1.13,roll=0}=o
   let id=[w,h,cx,cy,r,lon,lat,phase,roll].join('/')
   if(id===prior){ctx.drawImage(buffer,0,0);return}
   if(!color){
     color=read(images['moon-2025']);normal=read(images.normal);height=read(images.height)
   }
   if(!buffer)buffer=make(w,h)
   if(buffer.width!==w||buffer.height!==h){buffer.width=w;buffer.height=h}
   let g=buffer.getContext('2d'),im=g.createImageData(w,h),p=im.data
   const c=cos(lat),s=sin(lat),a=cos(roll),b=sin(roll)
   // Convert the view-space light into the same tilted reference frame.
   let tx=-sin(phase)*.98,ty=.199*sin(phase),tz=cos(phase)
   let sx=a*tx+b*ty,sy=c*(a*ty-b*tx)+s*tz,sz=c*tz-s*(a*ty-b*tx)
   const left=Math.max(0,Math.floor(cx-r*1.01)),right=Math.min(w,Math.ceil(cx+r*1.01))
   for(let j=Math.max(0,Math.floor(cy-r*1.01));j<Math.min(h,cy+r*1.01);j++){
     let y=(cy-j-.5)/r
     for(let i=left;i<right;i++){
       let x=(i+.5-cx)/r,r2=x*x+y*y
       if(r2>1.015)continue
       let X=a*x+b*y,Y=a*y-b*x,Z=Math.sqrt(Math.max(0,1-r2)),v0=Y*c+Z*s,k0=Z*c-Y*s
       let u=2048+(Math.atan2(X,k0)+lon)*(4096/TAU),v=1024-Math.asin(clamp(v0,-1,1))*(2048/PI)
       let hi=(Math.min(1023,v>>1)*2048+((u>>1)&2047))*4
       const radius=1+(height[hi]-126)*.000046
       if(r2>radius*radius)continue
       // Refine the ray intersection to vary the silhouette and foreshorten ridges.
       Z=Math.sqrt(radius*radius-r2)
       let Y1=(Y*c+Z*s)/radius,Z1=(Z*c-Y*s)/radius,X1=X/radius
       u=2048+(Math.atan2(X1,Z1)+lon)*(4096/TAU)
       v=clamp(1024-Math.asin(clamp(Y1,-1,1))*(2048/PI),0,2046.99)
       let ix=Math.floor(u),iy=v|0,du=u-ix,dv=v-iy,t=(iy*4096+(ix&4095))*4,t2=(iy*4096+((ix+1)&4095))*4
       const m=(1-du)*(1-dv),n=du*(1-dv),q=(1-du)*dv,f=du*dv
       let l=(normal[t]*m+normal[t2]*n+normal[t+16384]*q+normal[t2+16384]*f-128)/96
       let d=(normal[t+1]*m+normal[t2+1]*n+normal[t+16385]*q+normal[t2+16385]*f-128)/96
       let flat=X1*sx+Y1*sy+Z1*sz,cosLat=Math.sqrt(Math.max(.000001,1-Y1*Y1))
       let incidence=(flat+(l*(Z1*sx-X1*sz)+d*(sy-Y1*flat))/cosLat)/Math.sqrt(1+l*l+d*d)
       // Particulate reflectance with a small indirect component beyond the terminator.
       let direct=Math.max(0,incidence)*clamp((flat+.105)*8)
       let light=.024+.75*Math.sqrt(direct)+.32*direct/(direct+Z+.0001)
       let o=(j*w+i)*4
       for(let ch=0;ch<3;ch++){
         let al=color[t+ch]*m+color[t2+ch]*n+color[t+16384+ch]*q+color[t2+16384+ch]*f
         p[o+ch]=Math.max(14,al*1.24-49)*light
       }
       p[o+3]=255
     }
   }
   g.putImageData(im,0,0);prior=id
   ctx.drawImage(buffer,0,0)
 }
 // In orbit the camera points across the limb. Match the tangent angle at centre.
 function orbit(ctx,w,h,top=.47,lon=-.54,tilt=.2,phase=1.27){
    let r=Math.max(1.46*w,1.53*h),cx=w*.5+sin(tilt)*r,cy=h*top+cos(tilt)*r
    paint(ctx,w,h,{cx,cy,r,roll:-tilt+.14,lon,lat:-.85,phase})
 }
 // A co-orbiting observer, looking along a camera ray at the lunar sphere.
 // Work in lunar radii so even the near limb stays well-conditioned.
 function sky(ctx,w,h,cam,lon){
   if(!color){
     color=read(images['moon-2025']);normal=read(images.normal);height=read(images.height)
   }
   const img=ctx.createImageData(w,h),p=img.data,ax=cam.r,ay=cam.u,n=cam.n
   const D=1+(110000+cam.eye[1])/1737400,edge=D*D-1,zz=-.38,c=cos(zz),s=sin(zz),f=h*cam.d/cam.span
   const sx=-.692,sy=.59*c+s*.415,sz=.415*c-.59*s
   for(let j=0;j<h;j++){
     let dy=(h*.5-j-.5)/f
     for(let i=0;i<w;i++){
       let dx=(i+.5-w*.5)/f
       const a=dx*ax[0]+dy*ay[0]-n[0],b=dx*ax[1]+dy*ay[1]-n[1],d=dx*ax[2]+dy*ay[2]-n[2]
       let K=1+dx*dx+dy*dy,Q=b*b*D*D-edge*K
       if(b>=0||Q<0)continue
       let ray=(-D*b-Math.sqrt(Q))/K
       let x=a*ray,y=-d*ray,z=D+ray*b
       let Y=c*y+s*z,Z=c*z-s*y
       let u=2048+(Math.atan2(x,Z)+lon)*(4096/TAU),v=clamp(1024-Math.asin(clamp(Y,-1,1))*(2048/PI),0,2046.99)
       let ix=Math.floor(u),iy=v|0,du=u-ix,dv=v-iy,t=(iy*4096+(ix&4095))*4,t2=(iy*4096+((ix+1)&4095))*4
       const A=(1-du)*(1-dv),B=du*(1-dv),C=(1-du)*dv,F=du*dv
       let l=(normal[t]*A+normal[t2]*B+normal[t+16384]*C+normal[t2+16384]*F-128)/84
       let r=(normal[t+1]*A+normal[t2+1]*B+normal[t+16385]*C+normal[t2+16385]*F-128)/84
       // Additional fine-scale slopes below the global map's ground sample
       // distance, tied to the surface so they move with the planet.
       const k1=(((Math.floor(u*6)&4095)+(Math.floor(v*6)&2047)*4096)*4)
       const k2=(((Math.floor(u*23)&4095)+(Math.floor(v*23)&2047)*4096)*4)
       l+=(normal[k1]-128)/167+(normal[k2]-128)/310
       r+=(normal[k1+1]-128)/167+(normal[k2+1]-128)/310
       let flat=x*sx+Y*sy+Z*sz,cl=Math.sqrt(Math.max(.000001,1-Y*Y))
       let direct=Math.max(0,(flat+(l*(Z*sx-x*sz)+r*(sy-Y*flat))/cl)/Math.sqrt(1+l*l+r*r))*clamp((flat+.15)*9)
       let light=.028+.81*Math.sqrt(direct)+.19*direct/(direct+Math.sqrt(Q/K)+.0001)
       let out=(j*w+i)*4
       for(let ch=0;ch<3;ch++){
         let al=color[t+ch]*A+color[t2+ch]*B+color[t+16384+ch]*C+color[t2+16384+ch]*F
         p[out+ch]=Math.max(14,al*1.35-63)*light
       }
       p[out+3]=255
     }
   }
   ctx.putImageData(img,0,0)
 }
 return {paint,orbit,sky}
}
