import {M,T,I,Y,mm,unit,clamp,pt,dot,Mesh,screen,cos,sin,PI,rad,add,sub,mul} from './geometry.mjs?v=fcbc3a8bcb12'
import {model,random} from './fleet.mjs?v=fcbc3a8bcb12'
import {relief} from './relief.mjs?v=fcbc3a8bcb12'
export function groundMesh(x,z,quality=1){
 const g=new Mesh(),r=random(1776)
 g.part('soil','Mare Tranquillitatis','LROC DTM','soil')
 let n=quality>1?174:116
 let u0=Math.round(x/8)*8,w0=Math.round(z/8)*8
 const fs=(u)=>u*(17+122*u*u+1630*u**10)
 g.patch(n,n,(u,v)=>{let a=u0+fs(2*u-1),b=w0+fs(2*v-1),r=Math.hypot(a,b);return [a,relief(a,b)+clamp((r-630)/580)*(sin(.009*a+.012*b)*6+cos(.015*b-.024*a)*4+sin(.019*b+.064*a)*3),b]},[.67,.66,.635,.7,10])
 g.part('ejecta','Ejecta fragments','Sub-grid scatter','rock')
 for(let j=0;j<1150;j++){
   let x=Math.floor(u0/32)*32+(r()-.5)*95,z=Math.floor(w0/32)*32+(r()-.5)*95,d=r()**7*.31+.021
   let y=relief(x,z)
   g.patch(6,3,(u,v)=>[x+d*cos(6.283*u)*(1-.91*v),y+d*(v-.25)*(r()*.36+.68),z+d*sin(6.283*u)*(1-.9*v)],j%2?[.48,.46,.44,.7,2]:[.34,.32,.29,.7,2],true)
 }
 return g.finish()
}
export class Optics{
 constructor(make,soil,field,plain){
   this.plain=plain
   this.field=field
   this.buffer=make(8,8);this.ctx=this.buffer.getContext('2d');this.soil=soil
   this.p=new Float32Array(2e6);this.stride=8;this.useDepth=true
 }
 begin(cam,W,H,sun,fill=.166){
   this.cam=cam;this.sun=unit(sun);this.fill=fill;this.w=W;this.h=H
   if(this.buffer.width!==W||this.buffer.height!==H){
    this.buffer.width=W;this.buffer.height=H
    this.im=this.ctx.createImageData(W,H);this.z=new Float32Array(W*H)
   }else{this.im.data.fill(0);this.z.fill(0)}
 }
 pick(x,y){return this.partIndex?.[Math.floor(x)+this.w*Math.floor(y)]-1}
 draw(name,m=I,explode=0,move=null,shade=null){
   const b=typeof name==='string'?model(name):name,V=b.vertices,F=b.indices,cam=this.cam
   let sun=this.sun,eye=cam.n,p=this.p,h=this.h,w=this.w,fill=this.fill
   this.partIndex=null
   if(typeof name==='string'&&name.endsWith('deck'))this.partIndex=new Uint16Array(w*h)
   let idx=0
   for(let part of b.parts){
     this.activePart=++idx
     let a=m
     if(explode&&part.offset)a=mm(m,T(...part.offset.map(v=>v*explode)))
     if(move)a=mm(a,move(part)||I)
     if(shade)a=mm(shade,a)
     let vp=mm(cam.vp,a)
     let begin=F[part.start],last=F[part.start+part.count-1]+1
     if(last*8>p.length)p=this.p=new Float32Array(last*8)
     for(let i=begin;i<last;i++){
       let j=i*8,k=i*13,x=V[k],y=V[k+1],z=V[k+2],D=vp[3]*x+vp[7]*y+vp[11]*z+vp[15]
       p[j+2]=D<=.022?-1:1/D
       if(D<=.022)continue
       p[j]=w*.5*(1+(vp[0]*x+vp[4]*y+vp[8]*z+vp[12])/D)
       p[j+1]=h*.5*(1-(vp[1]*x+vp[5]*y+vp[9]*z+vp[13])/D)
       if(shade)continue
       let nx=V[k+3],ny=V[k+4],nz=V[k+5],kind=V[k+10]
       let l=a[0]*nx+a[4]*ny+a[8]*nz,u=a[1]*nx+a[5]*ny+a[9]*nz,v=a[2]*nx+a[6]*ny+a[10]*nz
       let front=l*eye[0]+u*eye[1]+v*eye[2]
       if(kind===10?u<0:front<0){l=-l;u=-u;v=-v;front=-front}
       let di=l*sun[0]+u*sun[1]+v*sun[2]
       let high=2*front*di-(sun[0]*eye[0]+sun[1]*eye[1]+sun[2]*eye[2])
       let step=2*front*u-eye[1],metal=kind===1||kind===9
       let shine=Math.max(0,high),edge=1-Math.abs(front)
       let lit=fill*.77+1.079*Math.sqrt(Math.max(0,di))+.047*u,glow=0,cold=.008
       if(metal||kind===7){
         let horizon=Math.max(0,1-Math.abs(step+.38)*1.32)
         lit=lit*(kind===7?.38:kind===9?.677:.81)+.23*horizon+.08*(u+.3)
         glow=.055*edge*edge+(kind===9?.91:.52)*shine**21+.091*Math.max(0,1-Math.abs(step+.54)*11)
         cold+=.042*horizon
         if(kind===7){lit=.115+.47*horizon+.25*Math.max(0,di);glow+=.15*edge+.41*shine**55}
       }else if(kind===10){
         lit=.185+1.25*Math.sqrt(Math.max(.001,di));cold=.001
       }
       if(kind===6)lit=1.28
       p[j+3]=255*(V[k+6]*lit*1.024+glow)
       p[j+4]=255*(V[k+7]*lit+glow+cold*.31)
       p[j+5]=255*(V[k+8]*lit+glow+cold)
       p[j+6]=(kind===9?x+y*.71:x)/D;p[j+7]=(kind===9?z-y*.49:z)/D
     }
     for(let k=part.start;k<part.start+part.count;k+=3)this.triangle(F[k]*8,F[k+1]*8,F[k+2]*8,shade?-1:V[F[k]*13+10])
   }
 }
 triangle(A,B,C,kind){
   const p=this.p,zBuf=this.z,w=this.w,h=this.h
   let da=p[A+2],db=p[B+2],dc=p[C+2]
   if(da<=0||db<=0||dc<=0)return
   let x=p[A],y=p[A+1],b=p[B],c=p[B+1],d=p[C],e=p[C+1]
   let left=Math.max(0,Math.ceil(Math.min(x,b,d))),right=Math.min(w-1,Math.floor(Math.max(x,b,d)))
   if(left>right)return
   let top=Math.max(0,Math.ceil(Math.min(y,c,e))),bottom=Math.min(h-1,Math.floor(Math.max(y,c,e)))
   if(top>bottom)return
   let div=(c-e)*(x-d)+(d-b)*(y-e)
   if(Math.abs(div)<.00001)return
   let U=(c-e)/div,V=(e-y)/div,ds=(d-b)/div,dt=(x-d)/div
   let pix=this.im.data,soil=this.soil
   for(let row=top;row<=bottom;row++){
     let s=U*(left-d)+ds*(row-e),t=V*(left-d)+dt*(row-e)
     for(let col=left;col<=right;col++,s+=U,t+=V){
       let r=1-s-t;if(s<-.00001||t<-.00001||r<-.00001)continue
       let i=row*w+col,q=da*s+db*t+dc*r,j=i*4
       if(kind===-1){
         if(pix[j+3]!==0){pix[j]=12;pix[j+1]=12;pix[j+2]=14}
         continue
       }
       if(zBuf[i]>q)continue
       zBuf[i]=q;if(this.partIndex)this.partIndex[i]=this.activePart
       let f=1
       if(kind===9||kind===10){
        let X=(p[A+6]*s+p[B+6]*t+p[C+6]*r)/q,Z=(p[A+7]*s+p[B+7]*t+p[C+7]*r)/q
        if(kind===9){
         let a=soil[((((X*291)|0)&2047)+((((Z*362)|0)&2047)<<11))*4]
         f=.988+(a-127)*.0053*Math.min(1,13*q)
        }else{
         let a=soil[(((X*73|0)&2047)+(((Z*73|0)&2047)<<11))*4]
         let b=soil[(((X*9|0)&2047)+(((Z*9|0)&2047)<<11))*4]
         let c=soil[(((X*2|0)&2047)+(((Z*2|0)&2047)<<11))*4]
         f=.92+(b-127)*.0024+(c-127)*.00143+(a-127)*.0032*Math.min(1,38*q)
         const t=Math.max(Math.abs(X),Math.abs(Z))
         if(t<222&&this.plain){
          const u=X*(2048/448)+1023.5,v=Z*(2048/448)+1023.5,ix=u|0,iy=v|0,S=this.plain
          const j=(ix+(iy<<11))*4,du=u-ix,dv=v-iy
          const al=(S[j]*(1-du)+S[j+4]*du)*(1-dv)+(S[j+8192]*(1-du)+S[j+8196]*du)*dv
          const mix=Math.min(1,(222-t)/40)
          f=f*(1-mix)+mix*(.042+al*.0081)*(1+(b-127)*.0015)
         }
         if(t<27.9&&this.field){
          const u=X*36.571428+1023.5,v=Z*36.571428+1023.5,ix=u|0,iy=v|0,S=this.field
          const j=(ix+(iy<<11))*4,du=u-ix,dv=v-iy
          const al=(S[j]*(1-du)+S[j+4]*du)*(1-dv)+(S[j+8192]*(1-du)+S[j+8196]*du)*dv
          const mix=Math.min(1,(27.9-t)/6)
          f=f*(1-mix)+mix*(.041+al*.0081)*(1+(a-127)*.002)
         }
        }
       }
       pix[j]=(s*p[A+3]+t*p[B+3]+r*p[C+3])*f
       pix[j+1]=(s*p[A+4]+t*p[B+4]+r*p[C+4])*f
       pix[j+2]=(s*p[A+5]+t*p[B+5]+r*p[C+5])*f
       pix[j+3]=255
     }
   }
 }
 finish(ctx,w,h){this.ctx.putImageData(this.im,0,0);ctx.drawImage(this.buffer,0,0,w,h)}
}
export function shadow(y,s){return [1,0,0,0,-s[0]/s[1],0,-s[2]/s[1],0,0,0,1,0,s[0]*y/s[1],y,s[2]*y/s[1],1]}

