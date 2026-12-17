// Right-handed metres. +Y altitude. +X east. +Z south.
export const PI=Math.PI, TAU=2*PI, rad=PI/180, {sin,cos,sqrt,abs,pow}=Math
export const mix=(a,b,t)=>a+(b-a)*t, clamp=(t,a=0,b=1)=>Math.max(a,Math.min(t,b))
export const smooth=(x,a=0,b=1)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const ease=(x,a=0,b=1)=>{let t=clamp((x-a)/(b-a));return t*t*t*(10+t*(-15+6*t))}
export const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,s)=>a.map(v=>v*s)
export const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)), dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u],unit=a=>mul(a,1/(Math.sqrt(dot(a,a))||1))
export const X=[1,0,0], Y=[0,1,0], Z=[0,0,1], O=[0,0,0], both=[-1,1]
export const T=(x=0,y=0,z=0)=>[1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1], I=T()
export const S=(x,y=x,z=x)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1]
export const RX=a=>[1,0,0,0,0,cos(a),sin(a),0,0,-sin(a),cos(a),0,0,0,0,1]
export const RY=a=>[cos(a),0,-sin(a),0,0,1,0,0,sin(a),0,cos(a),0,0,0,0,1]
export const RZ=a=>[cos(a),sin(a),0,0,-sin(a),cos(a),0,0,0,0,1,0,0,0,0,1]
export function mm(a,b){let m=new Array(16);for(let i=0;i<16;i+=4)for(let k=0;k<4;k++)m[i+k]=a[k]*b[i]+a[k+4]*b[i+1]+a[k+8]*b[i+2]+a[k+12]*b[i+3];return m}
export const M=(...a)=>a.reduce(mm),pt=(m,[x,y,z],w=1)=>[0,1,2].map(k=>m[k]*x+m[k+4]*y+m[k+8]*z+m[k+12]*w)
export function basis(t){let n=unit(t),u=unit(cross(n,Math.abs(n[1])<.94?Y:X));return [u,cross(n,u)]}
export function camera({at,az,el,span,shift=[0,0],lens=3.0},aspect){
 const n=[sin(az)*cos(el),sin(el),cos(az)*cos(el)],r=unit(cross(Y,n)),u=cross(n,r)
 const d=span*lens,eye=add(at,mul(n,d)), near=Math.max(.006,span*.035),far=1e7
 const view=[r[0],u[0],n[0],0,r[1],u[1],n[1],0,r[2],u[2],n[2],0,-dot(r,eye),-dot(u,eye),-dot(n,eye),1]
 const proj=[2*lens/aspect,0,0,0,0,2*lens,0,0,-shift[0],-shift[1],-(far+near)/(far-near),-1,0,0,-2*far*near/(far-near),0]
 return {vp:mm(proj,view),eye,near,r,u,n,span,at,d,aspect,shift}
}
export function screen(c,p){let v=sub(p,c.eye),k=c.d/-dot(c.n,v)/c.span
 return [.5+c.shift[0]*.5+k*dot(c.r,v)/c.aspect,.5-c.shift[1]*.5-k*dot(c.u,v)]}
// The last float in a finish controls the studio shader.
export const colors={
 plexi:[.081,.105,.135,.08,7],lcd:[.52,.57,.405,.3,0],white:[.973,.972,.964,.15,0],red:[1,.108,.056,.146,0], ruby:[.68,.04,.021,.22,0],
 tyre:[.109,.107,.116,.68,2],rubber:[.092,.096,.105,.62,0],carbon:[.126,.134,.15,.34,3],
 black:[.048,.052,.059,.4,0],enamel:[.082,.085,.093,.15,0],rim:[.104,.112,.127,.21,1],
 gold:[.93,.655,.24,.25,1],brass:[.71,.454,.185,.27,1],blue:[.055,.23,.55,.24,1],
 steel:[.43,.46,.49,.28,1],alloy:[.69,.706,.72,.28,1],chrome:[.84,.85,.85,.11,1],
 iron:[.26,.27,.288,.44,1],cast:[.45,.46,.478,.48,1],bronze:[.66,.47,.322,.32,1],
 hot:[.55,.33,.204,.31,1],navy:[.02,.12,.43,.22,0],green:[.01,.385,.22,.21,0],
 yellow:[1,.79,.016,.17,0],glass:[.06,.105,.13,.06,1],dark:[.033,.034,.039,.66,0],
 shadow:[0,0,0,1,5],fire:[1,.39,.07,.2,6],fresh:[.03,.59,.78,.26,6],
 label:[1,1,1,.26,4],glow:[1,.936,.63,.3,6]
}
const signed=(a,n)=>Math.sign(a)*pow(abs(a),n)
export function spline(path,t,k=1){
 const n=path.length-1,w=clamp(t)*n,i=Math.min(n-1,w|0),x=w-i
 const a=path[Math.max(0,i-1)],b=path[i],c=path[i+1],d=path[Math.min(n,i+2)]
 return b.map((v,j)=>mix(v,c[j],x*x*(3-2*x))+.5*k*x*(1-x)*((1-x)*(c[j]-a[j])+x*(v-d[j])))
}
export class Mesh {
 constructor(){this.vertices=[];this.indices=[];this.parts=[];this.local=I}
 group(matrix,fn){const last=this.local;this.local=mm(last,matrix);fn();this.local=last}
 part(id,title,info,group,options={}){
  const p={id,title,info,group,start:this.indices.length,count:0,materials:new Set(),min:[1e5,1e5,1e5],max:[-1e5,-1e5,-1e5],...options}
  this.parts.push(p);this.current=p;return p
 }
 // Indexed parametric patch. Derivatives use adjacent sections, including closed seams.
 patch(n,m,fn,mat,wrap=false,uv=null){
  const p=this.current,vert=this.vertices,idx=this.indices,A=this.local,B=vert.length/13,h=n+1
  const c=colors[mat]||mat;p.materials.add(mat)
  let a=[],l=0
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)a.push(pt(A,fn(i/n,j/m,i,j)))
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++,l++){
   let v=a[l],U=sub(a[i<n?l+1:wrap?l-n+1:l],a[i>0?l-1:wrap?l+n-1:l])
   let V=sub(a[j<m?l+h:l],a[j?l-h:l]),N=unit(cross(U,V))
   if(dot(N,N)<.1)N=unit(cross(sub(a[l+(j===0?h:-h)+(i===n?-1:1)],v),V))
   const tex=uv?uv(i/n,j/m):[i/n,j/m]
   vert.push(...v,...N,...c,...tex)
   for(let q=0;q<3;q++){p.min[q]=Math.min(p.min[q],v[q]);p.max[q]=Math.max(p.max[q],v[q])}
   if(i<n&&j<m){let b=B+l;idx.push(b,b+1,b+h,b+h,b+1,b+h+1);p.count+=6}
  }
 }
 // Curved body panel in longitudinal sections [x, bottom, top, half width, z offset].
 shell(sections,mat,power=.63,n=40,steps=4,band=null){
  let k=(sections.length-1)*steps,rows=Array.from({length:k+1},(_,i)=>steps===1?sections[i]:spline(sections,i/k))
  const f=(t,v,i,j)=>{let [x,lo,hi,r,z=0]=rows[j],a=t*TAU
   return [x,(hi+lo)/2+(hi-lo)*.5*signed(cos(a),power),z+r*signed(sin(a),power)]}
  this.patch(n,k,band?(...a)=>band(f(...a),a[0],a[1]):f,mat,true)
  for(let j of [0,k])this.patch(n,1,(t,v,i)=>{let [x,lo,hi,r,z=0]=rows[j];return v?f(t,0,i,j):[x,(lo+hi)/2,z]},mat,true)
 }
 lathe(base,axis,profile,mat,n=24){
  const [a,b]=basis(axis)
  this.patch(n,profile.length-1,(t,v,i,j)=>{let [s,r]=profile[j];return add(add(base,mul(axis,s)),add(mul(a,cos(TAU*t)*r),mul(b,sin(TAU*t)*r)))},mat,true)
 }
 cylinder(a,b,r,mat,n=16,s=r,cap=true){
  let u=sub(b,a),d=Math.sqrt(dot(u,u));this.lathe(a,unit(u),cap?[[0,0],[0,r*.98],[0,r],[d,s],[d,s*.98],[d,0]]:[[0,r],[d,s]],mat,n)
 }
 ring(o,a,r,t,mat,n=32,m=8){
  this.lathe(o,a,Array.from({length:m+1},(_,i)=>[t*sin(i/m*TAU),r+t*cos(i/m*TAU)]),mat,n)
 }
 hose(path,r,mat,n=10,steps=4){
  const m=(path.length-1)*steps,rows=[]
  let e
  for(let j=0;j<=m;j++){
   let v=j/m,p=spline(path,v),d=unit(sub(spline(path,v+.001),spline(path,v-.001)))
   if(!e)e=basis(d)[0]
   let f=unit(cross(d,e));e=cross(f,d);rows.push([p,e,f])
  }
  this.patch(n,m,(u,v,i,j)=>{let [p,e,f]=rows[j],w=typeof r=='number'?r:r(v);return add(p,add(mul(e,w*cos(TAU*u)),mul(f,w*sin(TAU*u))))},mat,true)
 }
 // Chamfered rectangular casting with radius on all twelve edges.
 box([x,y,z],[w,h,d],mat,r=0){
  const center=[x,y,z],s=[w/2,h/2,d/2]
  r=Math.min(r,...s.map(v=>v*.96))
  for(let k=0;k<3;k++)for(let side of both){
   let a=(k+1)%3,b=(k+2)%3
   this.patch(r?3:1,r?3:1,(u,v,i,j)=>{
    let q=[0,0,0],e=[0,0,0];q[k]=side*(s[k]-r);e[k]=side
    q[a]=Math.sign(u-.5)*(s[a]-r);q[b]=Math.sign(v-.5)*(s[b]-r)
    e[a]=i===0?-1:i===3?1:0;e[b]=j===0?-1:j===3?1:0
    return add(center,add(q,mul(unit(e),r)))
   },mat)
  }
 }
 decal(slot,origin,h,v,curve=null,n=1,m=1){
  const width=1
  this.patch(n,m,(a,b)=>curve?curve(a,b):add(origin,add(mul(h,a-.5),mul(v,.5-b))),'label',false,(a,b)=>[.5+(a-.5)*width,(slot+b)/32])
 }
 finish(){
  for(const p of this.parts){p.materials=[...p.materials];p.center=lerp(p.min,p.max,.5);p.size=Math.max(...sub(p.max,p.min))}
  return {parts:this.parts,vertices:new Float32Array(this.vertices),indices:new Uint32Array(this.indices)}
 }
}

Object.assign(colors,{
 white:[.951,.964,.982,.133,0], blue:[.042,.327,.832,.178,1],stripe:[.024,.265,.765,.19,0],
 ceramic:[.28,.306,.32,.5,1],suede:[.132,.144,.165,.86,0],leather:[.095,.108,.13,.47,0],
 led:[.869,.955,1,.08,6],tail:[1,.025,.049,.21,6],amber:[1,.565,.01,.17,6],display:[1,1,1,.42,8]
})
export const pivot=(x,rot)=>M(T(...x),rot,T(...mul(x,-1)))
