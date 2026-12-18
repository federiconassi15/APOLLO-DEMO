import {relief} from './relief.mjs?v=3067a3dc3354'
import {sin,cos,clamp,smooth} from './geometry.mjs?v=3067a3dc3354'

// A repeatable layer of sub-grid relief. Each bowl and its apron fit entirely
// inside a cell so particles, boots and the visual surface can use the same height.
function hash(x,z){
 let n=Math.imul(x,1597334677)^Math.imul(z,3812015801)
 n=Math.imul(n^(n>>>16),0x7feb352d)
 n=Math.imul(n^(n>>>15),0x846ca68b)
 return (n^(n>>>16))>>>0
}
function bowl(x,z,r,d){
 let a=x*x+z*z
 if(a>=2.89*r*r)return 0
 let q=Math.sqrt(a)/r
 let t=1-Math.min(1,Math.abs((q-.99)/(q<.99?.37:.71)))
 return r*(d*Math.min(0,q*q-1)+.072*t*t*(3-2*t))
}
function pits(x,z,k){
 let a=Math.floor(x/k),b=Math.floor(z/k),n=hash(a+13,b-29)
 if(n<1080000000)return 0
 let dx=x-(a+.378+(n&255)*.00096)*k,dz=z-(b+.378+((n>>>8)&255)*.00096)*k
 let r=(.078+((n>>>16)&127)*.001)*k
 return bowl(dx+.06*dz,dz,r,.135+(n>>>24)*.00052)
}
export function terrainHeight(x,z){
 const r=Math.sqrt(x*x+z*z),h=relief(x,z)
 if(r<=4.6)return h
 let small=0
 if(r<340){
   let u=x+.19*sin(z*1.12)+.08*cos(4.1*x),v=z+.16*cos(.78*x)
   small=pits(u,v,13)+pits(x+.3,z+.67,3.8)
     +bowl(u-14,v+13,5.6,.22)+bowl(u+8,v-10,3.6,.19)+bowl(u-18,v-6,2.9,.2)
     +.048*sin(1.81*x+.52*z)*cos(z*1.1-.27*x)+.024*cos(3.21*z-1.6*x)*sin(2.82*x+z)
     +.012*sin(6.7*x-2.8*z)*cos(7.5*z+x*2)
   small*=smooth(r,4.6,8)*(1-smooth(r,270,340))
 }
 let far=0
 if(r>56){
   far+=smooth(r,56,180)*(pits(x+63,z-82,52)+.56*sin(.164*x+.086*z)*cos(.147*z-.041*x))
   if(r>240)far+=smooth(r,240,600)*(pits(x-143,z+160,180)+2.4*sin(.061*z+.019*x)*cos(.041*x-.013*z))
   if(r>700)far+=smooth(r,700,1100)*(9+7*cos(.012*x+.025*z)+4*sin(.031*x-.023*z)+3*cos(.046*z-.078*x))
 }
 return h+small+far-r*r/3474800
}

// World-space coordinates, metres. Each axis is dense at the observer and
// samples more broadly towards the horizon. A sunlight sweep runs east to west.
export function landform(x,z,quality=1,slope=.25){
 const c=quality>1?96:72,n=2*c+1,K=n*n
 const V=new Float32Array(13*K),F=new Uint32Array(6*(n-1)*(n-1)),axis=new Float64Array(n)
 x=Math.round(x/4)*4;z=Math.round(z/4)*4
 for(let i=0;i<n;i++){
   let t=(i-c)/c
   axis[i]=t*(11+27*t*t+104*t**6+1510*t**22)
 }
 let index=0
 for(let j=0;j<n;j++){
   let Z=z+axis[j],horizon=-1e5
   for(let i=n-1;i>=0;i--){
     const X=x+axis[i],y=terrainHeight(X,Z),p=j*n+i,o=p*13
     V[o]=X;V[o+1]=y;V[o+2]=Z
     let l=y-X*slope,vis=clamp(1+(l-horizon)*19,0,1)
     horizon=Math.max(l,horizon)
     V[o+6]=.539;V[o+7]=.533;V[o+8]=.518;V[o+9]=vis;V[o+10]=10
     if(i+1<n&&j+1<n){
       index=6*(j*(n-1)+i)
       F[index++]=p;F[index++]=p+1;F[index++]=p+n
       F[index++]=p+n;F[index++]=p+1;F[index++]=p+1+n
     }
   }
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const k=(i+j*n)*13,L=i?k-13:k,H=i<n-1?k+13:k,U=j?k-13*n:k,D=j<n-1?k+13*n:k
   let dx=(V[L+1]-V[H+1])/(V[H]-V[L]),dz=(V[U+1]-V[D+1])/(V[D+2]-V[U+2]),q=1/Math.sqrt(1+dx*dx+dz*dz)
   V[k+3]=dx*q;V[k+4]=q;V[k+5]=dz*q
 }
 return {vertices:V,indices:F,parts:[{start:0,count:F.length,group:'soil',title:'Tranquility Base'}]}
}

// Low-poly fragments with fractured faces. Reuse coordinates and sizes across LODs.
export function ejecta(x,z){
 const v=[],f=[],points=[]
 let X=Math.round(x/8),Z=Math.round(z/8)
 for(let b=Z-5;b<=Z+5;b++)for(let a=X-5;a<=X+5;a++){
   let seed=hash(a+271,b-17),rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   let limit=Math.max(Math.abs(a-X),Math.abs(b-Z))
   for(let i=0;i<35;i++){
     let u=(a+rand()-.5)*8,w=(b+rand()-.5)*8,r=.032+.38*rand()**8
     let h=(.38+.89*rand())*r,c=.31+.29*rand(),q=.67+.74*rand()
     if((limit>2&&r<.2)||(limit>1&&r<.09)||u*u+w*w<21)continue
     const y=terrainHeight(u,w)
     points.length=0
     for(let j=0;j<5;j++){
       let t=1.256637*j+.28*sin(13*u+3*j),m=r*(.84+.25*sin(w*13+j))
       points.push([u+cos(t)*m,y-.36*r,w+sin(t)*m*q],[u+cos(t+.31)*m*.68,y+h*(.48+.3*sin(t+u+w)),w+sin(t+.31)*m*q*.7])
     }
     points.push([u+.22*r,y+h,w+.09*r])
     const face=(a,b,d)=>{
       let A=points[a],B=points[b],D=points[d],u=B[0]-A[0],v1=B[1]-A[1],w=B[2]-A[2],i=D[0]-A[0],j=D[1]-A[1],k=D[2]-A[2]
       let l=v1*k-w*j,m=w*i-u*k,n=u*j-v1*i,s=1/(Math.sqrt(l*l+m*m+n*n)||1)
       for(let p of [A,B,D]){
         let shade=c*(p[1]<y?.53:1)
         f.push(v.length/13);v.push(...p,l*s,m*s,n*s,shade,shade*.977,shade*.947,.75,12,0,0)
       }
     }
     for(let j=0;j<10;j+=2){
       let next=(j+2)%10
       face(j,j+1,next);face(next,j+1,next+1);face(j+1,10,next+1)
     }
   }
 }
 return {vertices:Float32Array.from(v),indices:Uint32Array.from(f),parts:[{start:0,count:f.length,group:'rock'}]}
}
