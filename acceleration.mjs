import {I,mm,unit} from './geometry.mjs?v=3067a3dc3354'
import {model} from './fleet.mjs?v=3067a3dc3354'

// Shared vertex stream and pose matrices for the depth and colour passes.
export const vertexSource=`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 albedo;
layout(location=3) in vec2 surface;
uniform mat4 world,view;
out vec3 loc,N,col,base;
out vec2 param;
void main(){
 vec4 p=world*vec4(position,1.);
 loc=p.xyz;
 base=position;
 N=mat3(world)*normal;
 col=albedo;
 param=surface;
 gl_Position=view*p;
}`
export const shadowSource=`#version 300 es
precision highp float;
void main(){}`
export const fragmentSource=`#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 loc,N,col,base;
in vec2 param;
uniform vec3 sun,eye;
uniform float fill;
uniform sampler2D grain,field,plainMap;
uniform sampler2DShadow depthMap;
uniform mat4 sunlight;
uniform bool lunar;
out vec4 outPixel;
float shade(vec3 p,float bias){
 vec3 uv=(sunlight*vec4(p,1.)).xyz*.5+.5;
 if(any(greaterThan(abs(uv-.5),vec3(.497))))return 1.;
 uv.z-=bias;
 vec2 d=vec2(.00039,0.);
 float l=texture(depthMap,uv);
 l+=texture(depthMap,uv+vec3(d.xy,0.));
 l+=texture(depthMap,uv-vec3(d.xy,0.));
 l+=texture(depthMap,uv+vec3(d.yx,0.));
 l+=texture(depthMap,uv-vec3(d.yx,0.));
 return l*.2;
}
void main(){
 int k=int(param.y+.5);
 bool soil=k==10,rock=k==12,metal=k==1||k==9;
 vec3 n=normalize(N+vec3(.000001)),v=normalize(eye-loc);
 if(soil?n.y<0.:dot(n,v)<0.)n=-n;
 vec2 uv=vec2(base.x+.54*base.z+.11*base.y,base.y-.48*base.z-.136*base.x);
 vec3 c=col;
 float detail=1.;
 if(soil){
   vec2 p=loc.xz;
   float a=texture(grain,p*.282).r-.5;
   float b=texture(grain,p*.059).r-.5;
   float f=texture(field,p/56.+.5).r-.427;
   float t=texture(field,mat2(.093,-.025,.025,.093)*p).r-.427;
   float m=texture(plainMap,p/448.+.5).r-.435;
   detail=max(.22,1.+a*.86+b*.71+f*.87+t*.81+m*.74);
   vec2 grad=texture(grain,p*.069+vec2(.962,.532)).rr-.5;
   n=normalize(n+vec3(grad.x,0.,b)*.23);
 }else{
   float a=texture(grain,uv*.47).r-.5;
   float b=texture(grain,uv*.14).r-.5;
   float f=texture(grain,uv*.018).r-.5;
   if(rock){detail=max(.22,.96+a*1.12+b*1.51+f*.74);n=normalize(n+.4*vec3(a,b,f));}
   else if(k==13){detail=.99+.17*a+.23*b+.19*f;n=normalize(n+.11*vec3(b,a,f));}
   else if(k==9){detail=1.04+1.26*b+.75*a;n=normalize(n+.47*vec3(a,b,f));}
   else detail=1.+.21*b+.29*f;
 }
 float incidence=dot(n,sun);
 float cosV=clamp(dot(n,v),0.,1.);
 float direct=sqrt(max(0.,incidence));
 float visibility=lunar?shade(loc,soil?.00047:.00125):1.;
 float spec=pow(max(0.,dot(reflect(-v,n),sun)),k==7?84.:33.);
 float edge=pow(1.-cosV,3.);
 float ground=max(0.,-reflect(-v,n).y);
 float lit=fill*(.86-.18*n.y)+1.085*direct;
 vec3 glow=vec3(.0);
 if(metal||k==7){
   float side=max(0.,1.-abs(reflect(-v,n).y+.34)*1.48);
   lit=lit*(k==9?.64:.79)+side*.22+ground*.15;
   glow=vec3(.045*edge+spec*(k==9?.96:.61));
   if(k==7){lit=.091+.46*side+.31*ground+.14*direct;glow+=vec3(.13*edge+spec*.6);}
 }else if(soil){
   lit=.067+1.46*direct*param.x;
 }else if(rock)lit=.111+.98*direct;
 else if(k==13)lit=.206+.91*direct+.09*max(0.,-n.y);
 else if(k==6)lit=1.28;
 else lit=.218+.824*direct+.058*max(0.,-n.y);
 vec3 light=(c*lit*vec3(1.021,1.,.992)+glow)*detail;
 light*=mix(soil?.115:.39,1.,visibility);
 if(k==14)light=c*mix(.18,1.,visibility);
 // Soft shoulder above diffuse white.
 vec3 bright=max(vec3(.0),light-.82);
 light=min(vec3(.82),light)+.18*(1.-exp(-bright*5.56));
 outPixel=vec4(light,1.);
}`

// WebGL is optional. No external runtime, remote textures, or GPU-specific assets.
export function accelerated(make,maps){
 let c=make(8,8),gl=c.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:false})
 if(!gl)return null
 const compile=(source,type)=>{
   let shader=gl.createShader(type)
   gl.shaderSource(shader,source);gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
   return shader
 }
 function program(fragment){
   let p=gl.createProgram()
   for(let [source,type] of [[vertexSource,gl.VERTEX_SHADER],[fragment,gl.FRAGMENT_SHADER]]){
     let shader=compile(source,type)
     gl.attachShader(p,shader);gl.deleteShader(shader)
   }
   gl.linkProgram(p)
   if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
   const u={}
   for(let k of ['world','view','sun','eye','fill','grain','field','plainMap','depthMap','sunlight','lunar'])u[k]=gl.getUniformLocation(p,k)
   return {p,u}
 }
 const main=program(fragmentSource),depth=program(shadowSource),N=1536
 const meshes=new WeakMap(),replaceable={}
 function bind(b){
   let m=meshes.get(b)
   if(!m){
     let key=b.parts.length===1&&b.parts[0].group
     let transient=key==='soil'||key==='rock'||key==='tracks'||key==='lead'
     if(transient&&replaceable[key]){
       let item=replaceable[key]
       gl.deleteBuffer(item.v);gl.deleteBuffer(item.i);gl.deleteVertexArray(item.vao)
     }
     m={v:gl.createBuffer(),i:gl.createBuffer(),vao:gl.createVertexArray()}
     if(transient)replaceable[key]=m
     else meshes.set(b,m)
     gl.bindVertexArray(m.vao)
     gl.bindBuffer(gl.ARRAY_BUFFER,m.v)
     gl.bufferData(gl.ARRAY_BUFFER,b.vertices,gl.STATIC_DRAW)
     gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.i)
     gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,b.indices,gl.STATIC_DRAW)
     for(let [id,size,off] of [[0,3,0],[1,3,3],[2,3,6],[3,2,9]]){
       gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,size,gl.FLOAT,false,52,off*4)
     }
     if(transient){m.source=b;meshes.set(b,m)}
   }else gl.bindVertexArray(m.vao)
 }
 const target=gl.createFramebuffer()
 gl.useProgram(main.p)
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,1)
 for(let [slot,name,data] of [[0,'grain',maps.soil],[1,'field',maps.field],[2,'plainMap',maps.plain],[3,'depthMap',null]]){
   gl.activeTexture(gl.TEXTURE0+slot)
   const tex=gl.createTexture(),t=gl.TEXTURE_2D
   gl.bindTexture(t,tex)
   gl.uniform1i(main.u[name],slot)
   if(slot===3){
     gl.texImage2D(t,0,gl.DEPTH_COMPONENT24,N,N,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null)
     gl.texParameteri(t,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
     gl.texParameteri(t,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
     gl.texParameteri(t,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
     gl.texParameteri(t,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
     gl.texParameteri(t,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
     gl.texParameteri(t,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL)
     gl.bindFramebuffer(gl.FRAMEBUFFER,target)
     gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,t,tex,0)
     gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
     if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Depth buffer unavailable')
   }else{
     let red=new Uint8Array(2048*2048)
     for(let i=0;i<red.length;i++)red[i]=data[i*4]
     gl.texImage2D(t,0,gl.R8,2048,2048,0,gl.RED,gl.UNSIGNED_BYTE,red)
     gl.generateMipmap(t)
     gl.texParameteri(t,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   }
 }
 gl.enable(gl.DEPTH_TEST)
 gl.depthFunc(gl.LEQUAL)
 gl.clearColor(0,0,0,0)
 if(gl.getError()!==gl.NO_ERROR)throw Error('Texture allocation failed')
 let width,height,light,cam,fill,sun,current,broken=false
 c.addEventListener('webglcontextlost',()=>{broken=true})
 const matrix=(location,m)=>gl.uniformMatrix4fv(location,false,m)
 const emit=(name,m=I,move)=>{
   const b=typeof name==='string'?model(name):name
   bind(b)
   if(!move&&b.parts.length===1){
     matrix(current.u.world,m)
     gl.drawElements(gl.TRIANGLES,b.indices.length,gl.UNSIGNED_INT,0)
   }else for(let p of b.parts){
     matrix(current.u.world,move?mm(m,move(p)||I):m)
     gl.drawElements(gl.TRIANGLES,p.count,gl.UNSIGNED_INT,4*p.start)
   }
 }
 return {
   gpu:true,contact(){},get lost(){return broken||gl.isContextLost()},
   begin(view,W,H,s,ambient){
     if(c.width!==W||c.height!==H){c.width=W;c.height=H}
     width=W;height=H;cam=view;sun=unit(s);fill=ambient;current=null;light=null
   },
   sunlight(x,y,z,slope){
     let f=2/40
     light=[0,-slope*f,-1/42,0,0,f,0,0,f,0,0,0,-z*f,(slope*x-y)*f-.23,x/42,1]
     gl.bindFramebuffer(gl.FRAMEBUFFER,target)
     gl.viewport(0,0,N,N)
     gl.clear(gl.DEPTH_BUFFER_BIT)
     current=depth;gl.useProgram(current.p);matrix(current.u.view,light)
   },
   cast:emit,
   draw(name,m=I,explode=0,move=null){
     if(current!==main){
       current=main
       gl.bindFramebuffer(gl.FRAMEBUFFER,null)
       gl.viewport(0,0,width,height)
       gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
       gl.useProgram(main.p)
       matrix(main.u.view,cam.vp);matrix(main.u.sunlight,light||I)
       gl.uniform1i(main.u.lunar,light?1:0)
       gl.uniform3fv(main.u.sun,sun);gl.uniform3fv(main.u.eye,cam.eye)
       gl.uniform1f(main.u.fill,fill)
     }
     emit(name,m,move)
   },
   finish(g,W,H){
     if(gl.getError()!==gl.NO_ERROR)throw Error('GPU drawing failed')
     g.drawImage(c,0,0,W,H)
   }
 }
}
