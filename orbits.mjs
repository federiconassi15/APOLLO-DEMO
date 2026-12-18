import {PI,TAU,clamp,sin,cos,mix} from './geometry.mjs?v=fcbc3a8bcb12'
import {chapter} from './flight.mjs?v=fcbc3a8bcb12'
const AU=149597870.7
// Two focus conics for the visual teaching plot. Time follows the chapter anchors.
export function orbitChart(g,W,H,t,z=1,spin=0,compact=false){
 const wide=W/H>1,unit=Math.min(W/1180,H/801),scale=unit*z,pixel=clamp(unit*1.15,.85,1.55)
 let a=t/86400,b=(a-3.23)*TAU/27.32166-.33
 let moon=[384400*cos(b),384400*sin(b)]
 let aspect=wide?.68:1
 let sc=Math.min(W*.66,H*.9)/384400*z
 let center=[W*.5,H*(compact?.51:.421)]
 let local=t>chapter[5].met&&t<=chapter[12].met
 function ship(T){
  let a=T/86400,phi=(a-3.23)*TAU/27.32166-.33
  if(T<chapter[2].met){let u=T/5350*TAU;return [6563*cos(u),6563*sin(u)]}
  if(T>=chapter[5].met&&T<=chapter[12].met){
   let u=(T-chapter[5].met)/7100*TAU,r=(T>chapter[8].met&&T<chapter[10].met)?1737:1848
   return [384400*cos(phi)+r*cos(u),384400*sin(phi)+r*sin(u)]
  }
  let back=T>chapter[12].met,lo=chapter[back?12:2].met,hi=chapter[back?13:5].met
  let x=clamp((T-lo)/(hi-lo)),p=back?1-x:x
  let e=.89,E=p*PI;for(let i=0;i<7;i++)E-=(E-e*sin(E)-p*PI)/(1-e*cos(E))
  let r=mix(6563,384400,(1-cos(E))*.5)
  let ang=(back?1:-1)*.84*(1-p)+phi
  return [r*cos(ang),r*sin(ang)]
 }
 let solar=z<.005,where=ship(t),focus=solar?[0,0]:z>1.3?where:[151000,0]
 function point(q){
  let dx=q[0]-focus[0],dy=q[1]-focus[1]
  return [center[0]+(dx*cos(spin)-dy*sin(spin))*sc,center[1]+(dx*sin(spin)+dy*cos(spin))*sc*aspect]
 }
 function line(path,color,w=1){
  g.beginPath();for(let i=0;i<path.length;i++)g[i?'lineTo':'moveTo'](...point(path[i]))
  g.lineWidth=w;g.strokeStyle=color;g.stroke()
 }
 function dot(q,r,fill,name,dy=21){
  let [x,y]=point(q);if(Math.abs(x)>8*W||Math.abs(y)>8*H)return
  g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()
  if(name){g.font=(compact?11:13*pixel)+'px monospace';g.fillStyle='#efece6';g.textAlign='center';g.fillText(name,x,y+dy+(dy>0?r:-r))}
 }
 g.save();g.fillStyle='#05080b';g.fillRect(0,0,W,H)
 g.lineWidth=1;g.strokeStyle='#ffffff0f';g.beginPath();for(let i=0;i<Math.max(W,H);i+=58*pixel){g.moveTo(0,i);g.lineTo(W,i);g.moveTo(i,0);g.lineTo(i,H)}g.stroke()
 const circle=(r,c=[0,0])=>Array.from({length:361},(_,j)=>[c[0]+r*cos(j*PI/180),c[1]+r*sin(j*PI/180)])
 if(solar){
  for(let [r,period,name,c,k] of [[.387,88,'Mercury','#a88',2],[.723,224.7,'Venus','#dcb483',3],[1,365.25,'Earth • Apollo 11','#8bb7e5',5],[1.524,687,'Mars','#c47352',3]]){
    line(circle(r*AU),'#6574846d')
    let phi=a*TAU/period+k
    dot([r*AU*cos(phi),r*AU*sin(phi)],k,c,name)
  }
  dot([0,0],9,'#ffb760','Sun',-15)
 }else{
  line(circle(384400),'#87949a50')
  line(circle(6563),'#a7cbe588');line(circle(1848,moon),'#cdd2d488')
  let arr=[],trail=[]
  for(let j=0;j<=640;j++){let v=chapter[14].met*j/640;arr.push(ship(v));if(v<=t)trail.push(ship(v))}
  line(arr,'#abb3b674',1.25);line(trail,'#eeb269',1.8)
  dot([0,0],Math.max(5,6371*sc),'#81adc9','Earth')
  dot(moon,Math.max(3,1737*sc),'#b2b1ad','Moon',-14)
  dot(where,5,'#ffb45c',compact?'':'11',-28)
 }
 if(!compact){g.fillStyle='#909ba3';g.font='12px monospace';g.textAlign='right';g.fillText(solar?'MEAN ORBITS  /  SCHEMATIC PHASES':'SCHEMATIC PATH   •   MARKERS ENLARGED',W*.95,H*.16)}
 g.restore()
}
