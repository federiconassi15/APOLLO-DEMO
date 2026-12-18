import {drawCabin} from './cabin.mjs?v=fcbc3a8bcb12'
// Project the individual instruments onto surveyed face planes of the flight deck.
// Depth is in metres along the camera axis. The off-axis perspective is calibrated
// in Blender, never inferred from the contents of an image.
export function panel(make){
 const board=make(1600,450),b=board.getContext('2d'),dsky=make(548,628),d=dsky.getContext('2d')
 return function update(g,W,H,s,craft,cal,shutter=0){
  const [surfaces,anchors]=cal, hits=[],pad=Math.min(.024*W,25),lm=craft==='LM'
  b.clearRect(0,0,1600,450);d.clearRect(0,0,548,628)
  drawCabin(b,1600,450,s,craft,'faces');drawCabin(d,548,628,s,craft,'readouts')
  function uv(p){return [p[0]*W+shutter*W*(1/p[2]-1.22),p[1]*H]}
  function pick([x,y],action,label,r){
   const tr=g.getTransform()
   hits.push({x:tr.a*x+tr.c*y+tr.e-r,y:tr.b*x+tr.d*y+tr.f-r,w:2*r,h:2*r,action,label})
  }
  for(const [key,crop] of Object.entries({
   ball:[412,98,214,214],prop:[838,79,114,114],cmd:[838,208,114,114],alt:[663,97,66,201],rate:[737,97,66,201],
   alert:[530,34,126,34],contact:[396,34,125,34],clock:[668,32,282,37],dsky:[273,23,244,326],light:[30,38,227,292]
  })){
   let [a,h,j,k]=surfaces[key].map(uv),mid=[(a[0]+j[0])/2,(a[1]+j[1])/2]
   const rd=['ball','prop','cmd'].includes(key)
   const op=key==='alert'?'cab:reset':key==='dsky'||key==='light'?'view:dsky':key==='clock'?'cab:bright':'view:systems'
   pick(mid,op,op==='view:dsky'?'Guidance computer':op==='view:systems'?'Power and systems':op==='cab:bright'?'Adjust illumination':'Acknowledge alarm',Math.max(14,Math.abs(a[0]-h[0])*.48*g.getTransform().a))
   g.save()
   const ax=(h[0]-a[0]+j[0]-k[0])/2,ay=(h[1]-a[1]+j[1]-k[1])/2,bx=(k[0]-a[0]+j[0]-h[0])/2,by=(k[1]-a[1]+j[1]-h[1])/2
   g.transform(ax,ay,bx,by,mid[0]-(ax+bx)/2,mid[1]-(ay+by)/2)
   if(rd){g.beginPath();g.arc(.5,.5,.5,0,Math.PI*2);g.clip()}
   g.globalAlpha=key==='ball'?.83:key==='light'?.74:.97
   g.drawImage(['dsky','light'].includes(key)?dsky:board,...crop,0,0,1,1)
   if(rd){let ref=g.createRadialGradient(.285,.24,0,.285,.24,.31);ref.addColorStop(0,'#e1f3ff47');ref.addColorStop(1,'#e1f3ff00');g.fillStyle=ref;g.fillRect(0,0,1,1)}
   g.restore()
  }
  for(let [action,p,label] of anchors){
   if(action==='view:dsky')continue
   let [x,y]=uv(p),key=action.split(':')[2],num=action.startsWith('cab:key:'),sw=action.startsWith('cab:switch:'),breaker=label.includes('Breaker')
   let r=num?Math.max(5,W*.01):Math.max(11,W*.016)
   pick([x,y],action,label,num?r*g.getTransform().a:Math.max(pad,r*g.getTransform().a))
   g.save();g.translate(x,y)
   if(num&&s.cabin.key===key&&s.cabin.pressed>performance.now()){
    g.fillStyle='#ffcb72a8';g.fillRect(-r,-r,r*2,r*2)
   }
   if(sw&&!s[key]){
    g.fillStyle='#141413';g.strokeStyle='#7d7a70';g.lineWidth=r*.067
    g.beginPath();g.arc(0,0,.53*r,0,Math.PI*2);g.fill();g.stroke()
    if(!breaker){g.lineCap='round';g.strokeStyle='#aeaba5';g.lineWidth=r*.29;g.beginPath();g.moveTo(0,0);g.lineTo(0,.69*r);g.stroke()}
    g.fillStyle=breaker?'#dad6be':'#e7e1d3';g.beginPath();g.arc(0,breaker?0:.68*r,r*(breaker?.39:.18),0,Math.PI*2);g.fill()
   }
   g.restore()
  }
  if(!s.lights||s.cabin.bright<1){g.fillStyle='rgba(5,9,16,'+(!s.lights?.47:(1-s.cabin.bright)*.6)+')';g.fillRect(0,.46*H,W,.54*H)}
  return hits.reverse()
 }
}
