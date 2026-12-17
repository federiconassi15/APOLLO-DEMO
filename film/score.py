"""One Small Step. Original music, field reconstruction and radio edit, 48 kHz stereo."""
import numpy as np,subprocess
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
R=48000
mix=np.zeros((118*R,2),np.float32)
rng=np.random.default_rng(11607)
def put(when,signal,pan=0):
 i=round(when*R);n=min(len(mix)-i,len(signal))
 if n<1:return
 mix[i:i+n,0]+=signal[:n]*np.sqrt(1-pan)
 mix[i:i+n,1]+=signal[:n]*np.sqrt(1+pan)
def noise(n,lo,hi):
 q=sosfilt(butter(3,[lo,hi],btype='bandpass',fs=R,output='sos'),rng.standard_normal(n))
 return q/(np.std(q)+1e-8)
def osc(t,f,phase=0):return np.sin(t*(6.28318530718*f)+phase)
def time(d):return np.arange(int(d*R),dtype=np.float64)/R
def env(t,attack,tail):return np.clip(t/attack,0,1)*np.clip((t[-1]-t)/tail,0,1)
def radio(when,name,offset,dur,level):
 x=subprocess.check_output(['ffmpeg','-loglevel','error','-ss',str(offset),'-t',str(dur),'-i','site/assets/'+name,'-ar',str(R),'-ac','1','-f','f32le','-'])
 a=np.frombuffer(x,dtype='<f4');t=np.arange(len(a))/R
 a=sosfilt(butter(2,[108,6400],btype='bandpass',fs=R,output='sos'),a)
 put(when,np.tanh(a*level/np.std(a))*env(t,.095,.15))
def chord(a,d,notes,gain):
 t=time(d)
 for j,n in enumerate(notes):
  f=440*2**((n-69)/12)
  vibrato=.385*osc(t,.262,j*1.1);pan=.55*np.sin(j*3.93+.3)
  gate=env(t,1.35+.07*j,min(3.2,d*.48))**1.42
  for k in [-1,1]:
   phase=t*6.283185307*(f+k*f*.0012)+vibrato
   q=np.sin(phase)+.23*np.sin(2*phase+.3)+.13*np.sin(3*phase)+.067*np.sin(4*phase+t*.46)
   put(a+.048*j,q*gate*gain/(2.1+j*.35),pan+k*.22)
def bell(a,n,l):
 t=time(6);f=440*2**((n-69)/12);q=osc(t,f)*np.exp(-.69*t)+.47*osc(t,f*2.003)*np.exp(-1.37*t)+.14*osc(t,4.114*f)*np.exp(-2.2*t)
 for delay,level,pan in [(0,l,-.31),(.28,l*.31,.58),(.6,l*.16,-.51),(.91,l*.11,.48)]:put(a+delay,q*env(t,.009,.52)*level,pan)
for a,d,notes,l in [(0,10,[26,45,52,57],.063),(6,11,[26,38,53,60],.078),(14,16,[22,41,58,65],.077),(26,12,[29,48,57,60,67],.089),(34,10,[24,43,52,60,62],.078),(40,12,[22,41,53,57,60],.078),(48,10,[26,45,52,57],.077),(55,12,[26,38,48,53],.049),(66,12,[22,41,50,57],.042),(73,10,[24,43,55,60],.037),(84,12,[26,45,52,60],.045),(92,10,[22,41,50,60,65],.096),(98,10,[29,48,53,57,64,69],.094),(103,10,[24,43,55,62,64],.084),(109,9,[26,45,53,57,62,69],.088)]:chord(a,d,notes,l)
for a,n in [(1.2,69),(5,76),(29.2,69),(30.7,76),(32.2,77),(35,72),(40.1,69),(43,64),(48,62),(57,57),(69,74),(75,69),(91,69),(94,76),(96,77),(99,72),(102,69),(104,67),(106,69),(109,64),(111,62),(113,69)]:bell(a,n,.061)
for a in [4.23,7.22,10.22,12.9,14.4,15.92,16.3,96,101,104,111]:
 t=time(3.5);z=(osc(t,38+20*np.exp(-12*t))+.23*noise(len(t),50,125))*np.exp(-2.4*t)
 put(a,z*env(t,.018,.3)*.131)
for a in [4.72,7.61,9.3,11.3,13.07,53.42,55.02,56.72,58.17,64.22,96.1,106.24]:
 t=time(.244);put(a,noise(len(t),450,5700)*np.exp(-43*t)*.062+osc(t,334)*np.exp(-28*t)*.036,rng.uniform(-.45,.45))
for a,d,l in [(0,13,.013),(13,15.88,.21),(53,6,.032),(104,2.4,.071),(106.15,2.3,.019)]:
 t=time(d);x=noise(len(t),26,125)*.67+noise(len(t),90,480)*.42+noise(len(t),500,3400)*.112
 for k in [-1,1]:put(a,(x+noise(len(t),100,441)*.32)*(1+.094*osc(t,9.7)+.15*osc(t,1.648))*env(t,min(1,d*.22),min(1.7,d*.28))*l*.49,k*.81)
for a in [80.37,83.5,86.9,90.34]:
 t=time(2.4);put(a,noise(len(t),420,1490)*env(t,.76,1.45)**2*.017,-.36)
radio(8.17,'count.mp3',0,24.7,.139)
radio(66.08,'land.mp3',0,14.77,.159)
radio(80.95,'step.ogg',2.45,3.8,.108)
radio(84.66,'step.ogg',13.68,10.41,.148)
mix[-2*R:]*=np.linspace(1,0,2*R)[:,None]
write('work/score.wav',R,(np.tanh(mix*1.64)*30100).astype('<i2'))
