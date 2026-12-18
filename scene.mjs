import {PI,TAU,sin,cos,clamp,smooth,mix,T,S,M,mm,RY,RX,RZ,camera,screen,Y,O,I,add,mul,pt,rad,unit,pivot} from './geometry.mjs?v=3067a3dc3354'
import {random,model} from './fleet.mjs?v=3067a3dc3354'
import {groundMesh,Optics,shadow} from './raster.mjs?v=3067a3dc3354'
import {ejecta} from './lunar.mjs?v=3067a3dc3354'
import {makeMoon} from './sphere.mjs?v=3067a3dc3354'
import {ground,duration} from './flight.mjs?v=3067a3dc3354'
export function globe(make,maps,earth,N=1500,phase=.54){
 let c=make(N,N),ctx=c.getContext('2d'),im=ctx.createImageData(N,N),p=im.data
 let q=earth?maps.terre:maps.lune,f=maps.cloud
 let sx=Math.sqrt(1-phase*phase)*-.92,sy=.392*Math.sqrt(1-phase*phase)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  let a=(x+.5)*2/N-1,b=1-(y+.5)*2/N,r=1-a*a-b*b
  if(r<0)continue
  let z=Math.sqrt(r),u=(Math.atan2(a,z)/TAU+(earth?.433:.526))*2048,v=(.5-Math.asin(b)/PI)*1024,offset=((u&2047)+(v|0)*2048)*4
  let t=(a*sx+b*sy+z*phase),d=Math.sqrt(Math.max(0,t)),idx=(x+y*N)*4
  if(earth){
   let A=f[((((u*1.14)|0)&2047)+(((v*1.86)|0)&2047)*2048)*4]/255,air=(1-z)**2
   let f0=clamp(5*(t+.14)),l=.012+1.05*d+.154*f0
   let sc=Math.pow(clamp(-a*.4+b*.23+z*.887),75)*.6
   for(let j=0;j<3;j++){
    let ocean=q[offset+2]>q[offset]*1.33
    let surf=ocean?[4,38,72][j]+sc*174:q[offset+j]*.87
    let sky=([21,31,42][j]+air*[67,111,163][j]+(1-z)**12*[115,99,81][j])
    p[idx+j]=(surf*(1-A)+A*237)*l+f0*sky*(1-A*.5)
   }
  }else{
   let l=(q[offset]*.8+q[offset+1]*.2)*(.049+d*1.21)*(.91+.14*(1-z))
   p[idx]=l*1.022;p[idx+1]=l;p[idx+2]=l*.974+1
  }
  p[idx+3]=255
 }
 ctx.putImageData(im,0,0);return c
}
export function cameraPose(i,s,t){
 const a=t*.033
 switch(i){
  case 0:return {az:-.63,el:-.14,at:[0,t<8?54:45,0],span:t<8?140:48,lens:1.75}
  case 1:case 2:return {az:.32+a,el:.25,at:[0,14,0],span:33,lens:2}
  case 3:return {az:-.14+a,el:.1,at:[0,0,0],span:24,lens:1.7}
  case 4:case 5:case 6:case 12:return {az:.51+a,el:.15,at:[0,0,0],span:i===6?19:17,lens:2}
  case 7:case 8:case 10:return {az:.92+a*.26,el:i===7?.34:i===10?.24:.045,at:[0,3.04,0],span:12.45,lens:1.63}
  case 11:return {az:.34,el:.19,at:[0,0,0],span:15+s.z*.75,lens:1.64}
  case 13:case 14:return {az:.4,el:.095,at:[0,1.26,0],span:7.6,lens:2}
  default:return {at:O,span:12,el:.15,az:0}
 }
}
export const sizes={LMdeck:1.55,CMdeck:1.55,lm:11,csm:14,cm:5.8,saturn:140,suit:2.55,tower:151,chute:81,ascent:6.3,descent:11,flag:3.4,lr:1.1,seis:2.6}
export function scene(make,images,res=1220){
 const moon=images.height&&images.normal&&images['moon-2025']?makeMoon(make,images):null
 let maps={},spheres={},glows={},rnd=random(),dust=Array.from({length:390},()=>[rnd()*TAU,rnd(),rnd(),rnd()])
 for(let n of ['terre','lune','cloud','soil','field','plain']){
   if(!images[n])continue
   let img=images[n],q=make(img.width,img.height),cx=q.getContext('2d')
   cx.drawImage(img,0,0);maps[n]=cx.getImageData(0,0,img.width,img.height).data
 }
 let raster=new Optics(make,maps.soil,maps.field,maps.plain),terrain,lastKey,stones,stoneKey
 function render(ctx,W,H,s,opt={}){
  const i=s.i,t=opt.t??s.t,ratio=W/H,f=clamp(t/duration[i]),k=opt.kind,quality=opt.quality||1,base=opt.inside,view=opt.view
  const p={...cameraPose(i,s,t),...opt.cam}
  const land=[7,8,9,10].includes(i),walk=i===9&&!k&&!opt.outside,orbit=i===10&&s.alt>310
  let groundY=ground(s.x,s.z),sun=opt.sun||((land&&!orbit)?[1,i===9?.25:.198,-.044]:[-.85,.56,.52]),sky=false
  if(!k&&land&&!walk&&!orbit){
    p.at=add(p.at,[s.x,groundY+(i===10?s.alt:Math.max(s.alt,0)),s.z])
  }
  if(k){
   let parts=model(k).parts
   let lo=Math.min(...parts.map(q=>q.min[1])),hi=Math.max(...parts.map(q=>q.max[1]))
   Object.assign(p,{at:[0,(lo+hi)/2,0],span:sizes[k]*(1+(.435*(opt.explode||0))),el:.14,az:.48,...opt.cam})
   sun=[-.69,.56,.49]
  }
  if(walk||base){
   let yaw=(walk?s.yaw:s.yaw||0)+(opt.pan||0),el=walk?(.04-(s.look||0)):(i===7?.72:i===11?0:.1)-(opt.look||0),pos=walk?[s.x,s.y+1.64+.047*sin(t*5)*Math.min(1,Math.hypot(s.vx,s.vz)),s.z]:[s.x,groundY+s.alt+4.62,s.z]
   let aim=[sin(yaw)*cos(el),-sin(el),-cos(yaw)*cos(el)]
   Object.assign(p,{at:add(pos,aim),span:1.03,lens:1/1.03,el,az:-yaw,shift:[0,base&&view==='pilot'?.34:0]})
  }
  if(walk||base)p.lens/=opt.zoom||1
  else p.span*=opt.zoom||1
  if(!walk&&!base)p.span*=Math.max(1,(opt.fit||1.02)/ratio)
  const cam=camera(p,ratio)
  const w=Math.max(2,Math.floor(W*quality)),h=Math.max(2,Math.floor(H*quality))
  raster.light=null
  raster.begin(cam,w,h,sun,k?.29:i===0?.29:land?.244:.149)
  ctx.save()
  function disc(type,cx,cy,r,angle=0,phase=.54){
   let name=type+phase
   if(!spheres[name])spheres[name]=globe(make,maps,type==='earth',res,phase)
   ctx.save();ctx.translate(cx*W,cy*H);ctx.rotate(angle)
   const R=r*H
   if(type==='earth'){
     let b=ctx.createRadialGradient(0,0,R*.976,0,0,R*1.038)
     for(let [q,c] of [[0,'#4685bb'],[.398,'#467cab'],[.48,'#30639587'],[.64,'#1740794a'],[1,'#15305200']])b.addColorStop(q,c)
     ctx.fillStyle=b;ctx.fillRect(-R*1.05,-R*1.05,R*2.1,R*2.1)
   }
   ctx.drawImage(spheres[name],-R,-R,2*R,2*R);ctx.restore()
  }
  function gradient(c){let a=ctx.createLinearGradient(0,0,0,H);c.forEach((v,j)=>a.addColorStop(j/(c.length-1),v));ctx.fillStyle=a;ctx.fillRect(0,0,W,H)}
  function flare(x,y,r,c){
   if(!glows[c]){
    let q=glows[c]=make(96,96),g=q.getContext('2d'),a=g.createRadialGradient(48,48,0,48,48,48)
    a.addColorStop(0,c);a.addColorStop(1,'#ffb05f00');g.fillStyle=a;g.fillRect(0,0,96,96)
   }
   ctx.drawImage(glows[c],x-r,y-r,2*r,2*r)
  }
  function point(v){let q=screen(cam,v);return [q[0]*W,q[1]*H]}
  function draw(name,m=I,e=0,fun=null,sh=false){if(sh&&raster.light)return;raster.draw(name,m,e,fun,sh?shadow(groundY,sun):null)}
  function stack(matrix){
   draw('adapter',matrix)
   draw('csm',mm(matrix,T(0,29.87,0)))
  }
  ctx.fillStyle='#020305';ctx.fillRect(0,0,W,H)
  if(k){
    gradient(['#090d10','#1b2022','#080a0b'])
    if(opt.isolate>=0){
     let b=model(k);draw({...b,parts:[b.parts[opt.isolate]]},I,opt.explode||0,opt.move)
    }else draw(k,I,opt.explode||0,opt.move)
  }else{
   if(opt.disc)disc(...opt.disc)
   else if(i===0&&f<.25){
    gradient(['#254c75','#6596bf','#bbcccf','#f4e3cc'])
    const t0=smooth(f,.04,.25)
    ctx.save()
    ctx.globalAlpha=.16*(1-t0)
    if(images.cloud)ctx.drawImage(images.cloud,0,-H*.1+H*.41*t0,W,H*.95)
    ctx.restore()
    flare(W*.76,H*.29,H*.92,'#ffecbb5e')
    ctx.fillStyle='rgba(0,12,30,'+(t0*.77)+')';ctx.fillRect(0,0,W,H)
    sky=true
   }else if((i<=3||i===13&&s.alt>26000)&&images.limb){
    let ascent=i===0?smooth(f,.25,.90):1
    let heating=i===13?clamp(1-(s.alt-26000)/95920):0
    let w=Math.max(W*1.24,H*2.15)*(1+.74*(1-ascent)+heating*.61)
    if(i===0)gradient(['#040911','#0f283f','#255483'])
    ctx.save()
    ctx.globalAlpha=.72+.28*ascent
    ctx.drawImage(images.limb,(W-w)*.5+sin(t*.011)*w*.07,H*(.13-.45*heating-.25*(1-ascent)),w,w*.5625)
    ctx.restore()
   }
   else if(i<=3)disc('earth',.67,1.998-.21*sin(.025*t),1.565,.38+.013*t,.78)
   else if(i===4&&images.ocean){
    const l=Math.min(W*.78,H*(base?.79:1.1-f*.62))
    ctx.drawImage(images.ocean,W*(base?.46:.225)-l*.5,.352*H-l*.5,l,l)
   }
   else if((i===5||i===6||i===11||orbit)&&moon){
     moon.orbit(ctx,W,H,.46,-1.23+.01*Math.round(t/3),.19,1.21)
   }
   else if(i===4)disc('earth',base?.43:.27-f*.09,base?.31:.5,.24-f*.16,.41,.78)
   else if(i===5||i===6||i===11||orbit)disc('moon',.7,1.78-(orbit?.24:0),1.36,-.4+.014*t,.46)
   else if(i===12&&images.ocean){
    const l=H*(.28+1.12*f*f)
    ctx.drawImage(images.ocean,.76*W-l*.5,.31*H-l*.5,l,l)
   }
   else if(i===12)disc('earth',.73,.34,.071+.32*f*f,.24,.78)
   else if(i===13&&s.alt>26000)disc('earth',.43,2.38,1.96,.29,.78)
   else if(i===13||i===14){
    gradient(['#2c506a','#b8c5c6','#ffe8cb','#334c5f'])
    if(i===14||s.alt<1200){let line=i===14?.544:.83
     let a=ctx.createLinearGradient(0,line*H,0,H);a.addColorStop(0,'#617c83');a.addColorStop(1,'#091d2b');ctx.fillStyle=a;ctx.fillRect(0,H*line,W,H)
     ctx.fillStyle='#efdec25a';for(let j of dust){let y=(line+(1-line)*j[1])*H;ctx.fillRect(j[2]*W+sin(t+j[0])*15,y,j[3]*W*.024,1.3*j[1])}}
   }
   if(land&&!orbit){
    let key=Math.round(cam.eye[0]/16)+','+Math.round(cam.eye[2]/16)+','+(res>1600)
    if(key!==lastKey){terrain=groundMesh(cam.eye[0],cam.eye[2],res>1320?2:1);lastKey=key}
    const landAngle=-1.34
    let pose=M(T(s.x,groundY+(i===7?Math.max(0,s.alt):0),s.z),RY(landAngle-s.yaw),RZ(s.roll),RX(s.pitch))
    if(i===9)pose=M(T(0,0,0),RY(landAngle))
    let near=s.alt<42&&!s.abort
    if(near){
      let mark=Math.round(s.x/8)+','+Math.round(s.z/8)
      if(mark!==stoneKey){stones=ejecta(s.x,s.z);stoneKey=mark}
      raster.sunlight(s.x,groundY,s.z,sun[1]/sun[0],832,46)
      raster.cast(stones)
      if(i===10){
        raster.cast('descent',RY(landAngle))
        raster.cast('ascent',M(T(s.x,groundY+s.alt,s.z),RZ(-s.pitch),RY(landAngle)))
      }else raster.cast('lm',pose)
    }
    draw(terrain)
    if(near)draw(stones)
    if(i===10||s.abort){
     let dist=s.abort?s.t-s.atAbort:t
     const ap=M(T(s.x,groundY+s.alt,s.z),RZ(-s.pitch),RY(landAngle))
     if(!base){draw('ascent',ap,0,null,true);draw('ascent',ap)}
     if(dist<50){const q=M(T(s.abort?s.x:0,s.abort?groundY+Math.max(0,s.alt-dist*dist*2):0,s.abort?s.z:0),RY(landAngle));draw('descent',q,0,null,true);draw('descent',q)}
    }else if(!base||i===9){
     draw('lm',pose,0,null,true)
     if(opt.suit){let q=opt.suit,man=M(T(q.x,ground(q.x,q.z)+(q.y||0),q.z),RY(q.a)),fun=p=>{
      let d=p.group.endsWith('-1')?-1:1,arm=p.group.startsWith('arm'),leg=p.group.startsWith('leg')
      return arm||leg||p.group.startsWith('shin')?pivot([0,arm?1.33:.76,0],RX(d*(arm?-.31:.56)*sin(q.step))):I
     };draw('suit',man,0,fun,true);draw('suit',man,0,fun)}
     draw('lm',pose)
    }
    for(let o of s.items)if(o.type!=='sample'){let q=M(T(o.x,ground(o.x,o.z),o.z),RY(-.42));draw(o.type,q,0,null,true);draw(o.type,q)}
   }else if(!base){
    let arr=M(RZ(-1.32+sin(t*.084)*.125),RX(.25),RY(.18+s.roll))
    if(i===0){
     let dy=2.3*t*t
     if(t<9)draw('tower',M(T(-18,-dy,-4)),0,p=>p.group==='swing'?pivot([4,0,0],RY(1.43*smooth(t,0,3))):I)
     if(f<.25)draw('saturn',RZ(-.14*smooth(f,0,.25)))
     else stack(M(T(0,45,0),RZ(-.4-1*f),T(0,-14,0)))
    }else if(i===1||i===2)stack(M(T(0,14,0),RZ(-1.23),RY(t*.06),T(0,-14,0)))
    else if(i===3){draw('sivb',M(T(-7-f*20,0,0),RZ(-PI/2),T(0,-16,0)))
     draw('lm',M(T(-6,0,0),RZ(-PI/2)));draw('csm',M(T(9-5.67*f+3*sin(f*PI),0,0),RZ(-PI/2+s.yaw)))}
    else if(i===4||i===5||i===6){draw('lm',M(arr,T(0,-6.33,0)));draw('csm',M(arr,T(0,3.13+(i===6?s.z:0),0),RX(PI)))}
    else if(i===11){draw('ascent',M(T(-s.z/2,s.y,s.x),RZ(-PI/2+s.yaw),T(0,-6.33,0)));draw('csm',M(T(s.z/2,0,0),RZ(PI/2),T(0,-3.13,0)))}
    else if(orbit)draw('ascent',M(T(0,3,0),RZ(-s.pitch),RY(-.8),T(0,-4,0)))
    else if(i===12)draw('csm',M(arr,T(0,1.83,0)))
    else if(i===13||i===14){
     let a=i===13&&s.alt>17000?(s.bank-90)*.007:sin(t*.84)*.09
     draw('cm',M(T(0,i===14?-.39+.1*sin(t*1.6):0,0),RZ(a)))
     if(s.gear===2)draw('chute',RZ(a*.28))
     if(s.gear===1)draw('chute',M(T(0,2,0),S(.27)))
    }
   }
  }
  raster.finish(ctx,W,H)
  if(walk){
   if(s.alt<.22&&Math.hypot(s.vx,s.vz)>.3){
    for(let [a,b,c] of dust.slice(0,142)){
     let u=(t*1.35+c)%1,ox=s.x+sin(s.yaw)*1.38+u*.37*sin(a),oz=s.z-cos(s.yaw)*1.38+u*.37*cos(a)
     let [x,y]=point([ox,ground(ox,oz)+.44*u*(1-u),oz])
     ctx.fillStyle='rgba(204,199,187,'+(.55*(1-u))+')';ctx.fillRect(x,y,b*1.9+1,1.3)
    }
   }
   for(let o of s.footprints){
    let x=o.x+cos(o.a)*o.side*.109,z=o.z+sin(o.a)*o.side*.109,dx=x-s.x,dz=z-s.z
    if(dx*sin(s.yaw)-dz*cos(s.yaw)<.5)continue
    for(let j=0;j<8;j++){
     let A=point([x-.056*cos(o.a)+.031*j*sin(o.a),ground(x,z)+.02,z-.056*sin(o.a)-.031*j*cos(o.a)]),B=point([x+.056*cos(o.a)+.031*j*sin(o.a),ground(x,z)+.02,z+.056*sin(o.a)-.031*j*cos(o.a)])
     ctx.strokeStyle='#0c0b09ad';ctx.lineWidth=clamp(H*.022/Math.hypot(dx,dz),.4,8);ctx.beginPath();ctx.moveTo(...A);ctx.lineTo(...B);ctx.stroke()
    }
   }
  }
  if(!base&&!k&&i===0&&t>0&&f<.25){
    ctx.save();ctx.globalCompositeOperation='screen';for(let j=0;j<5;j++){let [x,y]=point(j===4?[0,0,0]:[3.64*sin(j*PI/2),0,3.64*cos(j*PI/2)]);flare(x,y,H*.143,'#ffb45236')
    for(let [a,b,c,d] of dust.slice(0,125)){
      let u=(t*.91+b+j*.23)%1
      flare(x+cos(a)*(.039+.22*u)*H*c,y+u*H*.34,H*(.011+u*.047),u<.33?'#ffa23ac9':'#e08a5a37')
    }}ctx.restore()
  }
  if(!k&&i===13&&s.heat>.13){ctx.globalCompositeOperation='screen';ctx.globalAlpha=clamp(s.heat)
    flare(W*.5,H*.77,H*.53,'#ff4800db');for(let j of dust.slice(0,70))flare(W*.5+sin(j[0])*H*.26,H*(.5+.24*j[1]),H*.037,'#ff5e0b54')
  }
  if(!k&&i===7&&s.engine&&s.alt<23&&s.run){
    for(let [a,b,c] of dust){
     let u=(s.t*.71+b)%1,dx=cos(a)*(2+u*(8+c*12)),dz=sin(a)*(2+u*(8+c*12))
     let [x,y]=point([s.x+dx,groundY+1.61*u*(1-u),s.z+dz])
     ctx.fillStyle='rgba(223,215,198,'+(.34*(1-u)*(1-s.alt/23))+')';ctx.fillRect(x,y,(1+c)*W*.0021,1)
    }
  }
  ctx.restore();return {cam,point,pick:(x,y)=>raster.pick(x*w/W,y*h/H)}
 }
 render.maps=maps;render.moon=moon
 return render
}
