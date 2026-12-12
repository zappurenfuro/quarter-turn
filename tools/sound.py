import numpy as np,scipy.signal as sig
from scipy.io.wavfile import write
R=48000
rng=np.random.default_rng(406)
out=np.zeros((R*12,2))
def tt(n): return np.arange(round(R*n))/R
def place(start,y,pan=0):
 j=np.arange(len(y))+int(start*R)
 out[j%(R*12)]+=y[:,None]*np.sqrt([[.5-.43*pan,.5+.43*pan]])
def hiss(t,lo,hi):
 y=sig.sosfilt(sig.butter(3,[lo,hi],fs=R,btype='bandpass',output='sos'),rng.normal(size=len(t)))
 return y/y.std()
tau=np.pi*2
def note(s,n,vol,pan,d=2.4,attack=.008):
 t=tt(d);hz=440*2**((n-69)/12)
 wave=np.zeros_like(t)
 for i,g in [(1,1),(2.001,.27),(3.007,.15),(4.012,.07),(6.18,.022)]:
  wave+=g*np.sin(tau*hz*i*t)*np.exp(-t*(2.8+i*.6)/d)
 place(s,wave*vol*(1-np.exp(-t/attack))*np.minimum(1,(d-t)*7),pan)
for at,ns in [(11.45,[38,50,53,57,64]),(2.84,[34,50,53,57,60]),(5.54,[41,48,55,57,64]),(8.43,[36,48,55,62,65])]:
 t=tt(4.2)
 for i,n in enumerate(ns):
  for k in [-1,1]:
   f=440*2**((n-69)/12)
   ph=tau*(t*f*(1+.0019*k)+.038*np.sin(9*t+i)) + rng.uniform(0,6)
   y=(np.sin(ph)+.15*np.sin(ph*2.001)+.11*np.sin(ph*3.004))*np.sin(np.pi*t/4.2)**1.65
   place(at+.035*i,y*(.043 if i==0 else .020),.58*k)
for j in range(3):
 for i,(at,b) in enumerate([(.078,.75),(.245,1),(.617,.92),(.79,.67)]):
  t=tt(.38);s=(j+at)*3.2/3
  f=82+14*i+rng.uniform(-4,4)
  kick=np.sin(tau*(f*t+2.6*(1-np.exp(-60*t))))*np.exp(-25*t)
  knock=sum(np.sin(tau*freq*t)*np.exp(-t*rate)*amp for freq,rate,amp in [(315+13*i,59,.46),(565+18*i,88,.25),(1018+37*i,130,.18)])
  grit=hiss(t,370,2100)*.23*np.exp(-53*t)+hiss(t,80,660)*.135*np.exp(-17*t)
  place(s,.29*b*(kick+knock+grit)*(1-np.exp(-t*2100)),.15*(-1)**i)
  note(s, [50,57,64,69][i],.041,-.3+.18*i,d=1.1)
for at,n in [(3.28,81),(9.29,76)]:
 note(at,n,.119,0,d=2.7)
 note(at+.015,n+12,.035,.3,d=2)
 for i in range(33):
  p=rng.uniform(0,1)
  note(at+.23+2*p,rng.choice([72,74,76,77,81,84,88,89,93,96]),rng.uniform(.005,.018),2*p-1,d=rng.uniform(.45,1.45))
 t=tt(2.7)
 for k in [-1,1]:
  env=np.sin(t*np.pi/2.7)**3
  place(at-.024+k*.074,(hiss(t,190,1040)*.018+hiss(t,2300,6100)*.003+np.sin(tau*(55*t+20*t*t/2.7))*.056)*env,k*.89)
for j in range(3):
 s=6+j*(3.2/3)
 for pos,vol in [(.245,.048),(.788,.024)]:
  t=tt(.63)
  for k in [-1,1]:
   env=np.sin(tau*t/1.26)**3
   y=hiss(t,70,350)+.43*hiss(t,560,1090)+.143*hiss(t,2400,5800)
   y*=1+.18*np.sin(tau*t*24)
   place(s+pos-.28+.028*k,y*env*vol,.72*k)
 note(s+.023,[69,72,76][j],.093,-.25,2.8,.035)
 note(s+.39,[76,79,81][j],.068,.37,2.7,.025)
t=tt(2.95)
for k in range(2):
 ir=hiss(t,190,4300)*np.exp(-t*2.4)*(1-np.exp(-30*t))
 ir*=.32/np.linalg.norm(ir)
 wet=sig.fftconvolve(out[:,k],ir)
 out[:,k]+=wet[:len(out)]
 out[:len(ir)-1,k]+=wet[len(out):]
out=np.tanh(out*2.2)*.91
write('music.wav',R,(out*32767).astype('int16'))
