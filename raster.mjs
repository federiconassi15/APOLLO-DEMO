import {M,T,I,Y,mm,unit,clamp,pt,dot,Mesh,screen,cos,sin,PI,rad,add,sub,mul} from './geometry.mjs?v=3067a3dc3354'
import {model,random} from './fleet.mjs?v=3067a3dc3354'
import {landform} from './lunar.mjs?v=3067a3dc3354'
export function groundMesh(x,z,quality=1){return landform(x,z,quality,.198)}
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
 // Orthographic depth as seen from the Sun. Vertical axis is y - x*tan(el).
 // Store static geometry separately so a moving suit can shadow its own gear.
 sunlight(x,y,z,slope,N=1024,span=32){
   const f=N/span
   this.light={N,f,slope,U:N*.5-z*f,V:N*.37-(y-x*slope)*f,D:new Float32Array(N*N)}
   this.light.D.fill(-1e5)
 }
 cast(name,m=I,move=null){
   const {D,N,f,U,V,slope}=this.light,b=typeof name==='string'?model(name):name,L=b.vertices,F=b.indices,p=this.p
   for(let part of b.parts){
     let a=move?mm(m,move(part)||I):m,end=part.start+part.count
     for(let i=F[part.start];i<=F[end-1];i++){
       let j=i*8,k=i*13,x=L[k],y=L[k+1],z=L[k+2],h=a[0]*x+a[4]*y+a[8]*z+a[12]
       p[j]=(a[2]*x+a[6]*y+a[10]*z+a[14])*f+U
       p[j+1]=(a[1]*x+a[5]*y+a[9]*z+a[13]-h*slope)*f+V
       p[j+2]=h
     }
     for(let k=part.start;k<end;k+=3){
       let A=F[k]*8,B=F[k+1]*8,C=F[k+2]*8
       let x=p[A],y=p[A+1],b=p[B],c=p[B+1],d=p[C],e=p[C+1]
       let l=Math.max(0,Math.ceil(Math.min(x,b,d))),r=Math.min(N-1,Math.floor(Math.max(x,b,d)))
       if(l>r)continue
       let top=Math.max(0,Math.ceil(Math.min(y,c,e))),bottom=Math.min(N-1,Math.floor(Math.max(y,c,e)))
       if(top>bottom)continue
       let div=(c-e)*(x-d)+(d-b)*(y-e)
       if(Math.abs(div)<1e-6)continue
       let du=(c-e)/div,dv=(e-y)/div,ds=(d-b)/div,dt=(x-d)/div
       for(let row=top;row<=bottom;row++){
         let s=du*(l-d)+ds*(row-e),t=dv*(l-d)+dt*(row-e)
         for(let col=l;col<=r;col++,s+=du,t+=dv){
           let q=1-s-t;if(s<0||t<0||q<0)continue
           let idx=row*N+col
           D[idx]=Math.max(D[idx],s*p[A+2]+t*p[B+2]+q*p[C+2])
         }
       }
     }
   }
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
       let lit=fill*(.86-.18*u)+1.15*Math.sqrt(Math.max(0,di))+.033*u,glow=0,cold=.008
       if(metal||kind===7){
         let horizon=Math.max(0,1-Math.abs(step+.38)*1.32)
         lit=lit*(kind===7?.38:kind===9?.677:.81)+.23*horizon+.08*(u+.3)
         glow=.055*edge*edge+(kind===9?.91:.52)*shine**21+.091*Math.max(0,1-Math.abs(step+.54)*11)
         cold+=.042*horizon
         if(kind===7){lit=.115+.47*horizon+.25*Math.max(0,di);glow+=.15*edge+.41*shine**55}
       }else if(kind===10){
         lit=.071+1.46*Math.sqrt(Math.max(0,di))*V[k+9];cold=.002
       }
       if(kind===6)lit=1.28
       if(kind===13)lit=.22+.89*Math.sqrt(Math.max(0,di))+.09*Math.max(0,-u)
       if(this.light&&kind!==10){
         if(kind===12)lit=.081+1.01*Math.sqrt(Math.max(0,di))
         else if(!metal&&kind!==7&&kind!==13)lit=.222+.807*Math.sqrt(Math.max(0,di))+.09*Math.max(0,-u)
       }
       p[j+3]=255*(V[k+6]*lit*1.024+glow)
       p[j+4]=255*(V[k+7]*lit+glow+cold*.31)
       p[j+5]=255*(V[k+8]*lit+glow+cold)
       p[j+6]=(kind===10?x:x+.54*z+.11*y)/D;p[j+7]=(kind===10?z:y-.48*z-.136*x)/D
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
   const cam=this.cam,light=this.light,eye=cam.eye,hx=w*.5*(1+cam.shift[0]),hy=h*.5*(1-cam.shift[1]),vscale=cam.span/(h*cam.d)
   const right0=cam.r[0],right1=cam.r[1],right2=cam.r[2],up0=cam.u[0],up1=cam.u[1],up2=cam.u[2],n0=cam.n[0],n1=cam.n[1],n2=cam.n[2]
   for(let row=top;row<=bottom;row++){
     let s=U*(left-d)+ds*(row-e),t=V*(left-d)+dt*(row-e)
     let start=0,stop=right-left
     if(stop>28){
       if(U>0)start=Math.max(0,Math.ceil((-.00001-s)/U));else if(U<0)stop=Math.min(stop,Math.floor((-.00001-s)/U))
       if(V>0)start=Math.max(start,Math.ceil((-.00001-t)/V));else if(V<0)stop=Math.min(stop,Math.floor((-.00001-t)/V))
       if(U+V<0)start=Math.max(start,Math.ceil((1.00001-s-t)/(U+V)));else if(U+V>0)stop=Math.min(stop,Math.floor((1.00001-s-t)/(U+V)))
       s+=U*start;t+=V*start
     }
     for(let col=left+start;col<=left+stop;col++,s+=U,t+=V){
       let r=1-s-t;if(s<-.00001||t<-.00001||r<-.00001)continue
       let i=row*w+col,q=da*s+db*t+dc*r,j=i*4
       if(kind===-1){
         if(pix[j+3]!==0){pix[j]=12;pix[j+1]=12;pix[j+2]=14}
         continue
       }
       if(zBuf[i]>q)continue
       zBuf[i]=q;if(this.partIndex)this.partIndex[i]=this.activePart
       let f=1
       if(kind===9||kind===10||kind===12||kind===13||kind===1||kind===0){
        let X=(p[A+6]*s+p[B+6]*t+p[C+6]*r)/q,Z=(p[A+7]*s+p[B+7]*t+p[C+7]*r)/q
        if(kind===13||kind===12){
         let fine=soil[(((X*947|0)&2047)+(((Z*947|0)&2047)<<11))*4]-128
         let broad=soil[(((X*194|0)&2047)+(((Z*194|0)&2047)<<11))*4]-128
         let medium=soil[(((X*371|0)&2047)+(((Z*399|0)&2047)<<11))*4]-128
         f=kind===12?.93+fine*.0041+medium*.0047+broad*.0059:.96+fine*.00057+medium*.00072+broad*.00094
        }else if(kind===1||kind===0){
         let grain=soil[(((X*336|0)&2047)+(((Z*285|0)&2047)<<11))*4]-128
         let fold=soil[(((X*31|0)&2047)+(((Z*38|0)&2047)<<11))*4]-128
         f=1+Math.min(1,21*q)*(grain*.00069+fold*.00125)
        }else if(kind===9){
         let a=soil[((((X*291)|0)&2047)+((((Z*362)|0)&2047)<<11))*4]
         f=1.04+(a-127)*.0071*Math.min(1,18*q)
        }else{
         const grain=soil[(((X*573+Z*31|0)&2047)+(((Z*573-X*31|0)&2047)<<11))*4]-128
         const mid=soil[(((X*118|0)&2047)+(((Z*118|0)&2047)<<11))*4]-128
         const broad=soil[(((X*7|0)&2047)+(((Z*7|0)&2047)<<11))*4]-128
         let al=0,detail=0
         if(this.field){
           const u=X*36.571428+1024,v=Z*36.571428+1024
           const S=this.field
           al=S[(((u|0)&2047)+(((v|0)&2047)<<11))*4]-109
           detail=S[(((X*191+Z*53|0)&2047)+(((Z*191-X*53|0)&2047)<<11))*4]-109
         }
         if(this.plain){
           let k=this.plain[(((X*4.57143+1024|0)&2047)+(((Z*4.57143+1024|0)&2047)<<11))*4]-110
           f+=k*.0024
         }
         f+=broad*.0013+al*.0027*Math.min(1,63*q)+(mid*.0018+detail*.0029)*Math.min(1,16*q)+grain*.0029*Math.min(1,4.7*q)
         f=Math.max(.15,f)
        }
       }
       if(light){
         let t=(hy-row)*vscale
         let X=eye[0]+((col-hx)*vscale*right0+t*up0-n0)/q
         let Y=eye[1]+((col-hx)*vscale*right1+t*up1-n1)/q
         let Z=eye[2]+((col-hx)*vscale*right2+t*up2-n2)/q
         let U=Z*light.f+light.U,L=(Y-X*light.slope)*light.f+light.V
         if(U>0&&L>0&&U<light.N-1&&L<light.N-1){
           let j=(L|0)*light.N+(U|0),D=light.D,M=light.N,du=U-(U|0),dv=L-(L|0)
           let cutoff=X+(kind===10?.014:.083)
           let obscured=((D[j]>cutoff?1-du:0)+(D[j+1]>cutoff?du:0))*(1-dv)+((D[j+M]>cutoff?1-du:0)+(D[j+M+1]>cutoff?du:0))*dv
           f*=1-(kind===10?.89:.68)*obscured
         }
       }
       pix[j]=(s*p[A+3]+t*p[B+3]+r*p[C+3])*f
       pix[j+1]=(s*p[A+4]+t*p[B+4]+r*p[C+4])*f
       pix[j+2]=(s*p[A+5]+t*p[B+5]+r*p[C+5])*f
       pix[j+3]=255
     }
   }
 }
 // Small contact shadows. Compare opposed depth pairs to reject a sloping
 // ground plane. Fade against distant silhouettes instead of outlining them.
 contact(){
   const w=this.w,h=this.h,D=this.z,p=this.im.data,f=this.cam.d*h/this.cam.span
   for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
     let i=x+y*w,q=D[i]
     if(q<.029)continue
     let R=Math.min(17,1+(.057*f*q|0),x-1,w-x-2,y-1,h-y-2)
     if(R<2)continue
     let occ=0
     for(let k=0;k<8;k++){
       let s=k<4?R:1+(R>>2)
       let n=(k&3)===0?s:(k&3)===1?s*w:(k&3)===2?(s-(s>>2))*(w+1):(s-(s>>2))*(w-1)
       let a=(D[i+n]-q)*f/(q*s),b=(D[i-n]-q)*f/(q*s)
       if(a>10||a< -10)a=0
       if(b>10||b< -10)b=0
       occ+=Math.max(0,Math.min(1,(a+b-.14)*.76))
     }
     let j=i*4,t=1-occ*.038
     p[j]*=t;p[j+1]*=t;p[j+2]*=t
   }
 }
 finish(ctx,w,h){this.ctx.putImageData(this.im,0,0);ctx.drawImage(this.buffer,0,0,w,h)}
}
export function shadow(y,s){return [1,0,0,0,-s[0]/s[1],0,-s[2]/s[1],0,0,0,1,0,s[0]*y/s[1],y,s[2]*y/s[1],1]}

