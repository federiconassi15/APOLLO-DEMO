export const tracks=['count.mp3','land.mp3','step.ogg']
export const cue=i=>i===9?2:i>4&&i<13?1:0
export const lines=[
 [[0,'Ignition sequence start.'],[1.9,'Six, five, four, three, two, one, zero.'],[8.3,'All engines running.'],[10.1,'Liftoff! We have a liftoff.'],[12.4,'Thirty-two minutes past the hour. Liftoff on Apollo 11.'],[20,'Tower cleared.'],[22.5,'We got a roll program.']],
 [[0,'Houston, Tranquility Base here.'],[4.4,'The Eagle has landed.'],[6.15,'Roger, Tranquility. We copy you on the ground.'],[9,'You got a bunch of guys about to turn blue.'],[12,'We’re breathing again. Thanks a lot.']],
 [[0,'[Suit loop]'],[3.08,'I’m going to step off the LM now.'],[6,'[Carrier noise]'],[16.33,'That’s one small step for man.'],[20.48,'One giant leap for mankind.']]
]
export function radio(asset){
 let ac,main,rumble,hiss,hum,rec,current=-1,alarm='',last=0,audible=false
 function load(){
   if(ac){ac.resume();return}
   ac=new (window.AudioContext||window.webkitAudioContext)()
   main=ac.createGain();main.gain.value=.8;main.connect(ac.destination)
   let wave=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),d=wave.getChannelData(0)
   for(let j=0;j<d.length;j++)d[j]=Math.random()*2-1
   function band(f,t){
    let src=ac.createBufferSource(),filter=ac.createBiquadFilter(),v=ac.createGain()
    src.buffer=wave;src.loop=true;filter.type=t;filter.frequency.value=f;v.gain.value=0
    src.connect(filter).connect(v).connect(main);src.start()
    return v.gain
   }
   rumble=band(138,'lowpass');hiss=band(1275,'bandpass');hum=band(504,'lowpass')
 }
 function tone(f,d,g=.05,type='sine',delay=0){
  if(!ac||!audible)return
  let src=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime+delay
  src.frequency.value=f;src.type=type;v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.0001,t+d)
  src.connect(v).connect(main);src.start(t);src.stop(t+d)
 }
 function click(i=0){tone(1260+i*85,.036,.034,'triangle');tone(188,.087,.07,'square',.026)}
 function pause(){rec?.pause();if(ac)for(let q of [rumble,hum,hiss])q.setTargetAtTime(0,ac.currentTime,.022)}
 function enable(v){load();audible=v;main.gain.value=v?.76:0;if(!v)pause();else click()}
 function play(i){
   if(!audible)enable(true)
   rec?.pause();current=i;rec=new Audio(asset('assets/'+tracks[i]));rec.volume=.83;rec.play().catch(()=>{})
 }
 function update(s,inside,mute){
  if(!ac||!audible||mute)return
  const t=ac.currentTime
  if(s.alarm&&alarm!==s.alarm){tone(820,.24);tone(820,.24,.05,'sine',.28)}alarm=s.alarm
  if(t-last<.075)return
  last=t
  const cabin=inside||s.i===9
  let a=s.run?(s.i===0?Math.min(1,s.t*.28,Math.max(0,(22-s.t)/9)):inside&&s.engine?s.throttle*.45:0):0
  rumble.setTargetAtTime(a*1.35,t,.13)
  hum.setTargetAtTime(cabin?.09:0,t,.17)
  hiss.setTargetAtTime(s.i===9?.057*(.5+.45*Math.sin(s.t*1.68)):s.run&&s.i===14?.075:inside?.015:0,t,.12)
 }
 return {get enabled(){return audible},enable,play,pause,click,update,tone,
 get transcript(){return rec&&!rec.paused?lines[current].filter(q=>rec.currentTime>=q[0]).at(-1)?.[1]||'':''}}
}
