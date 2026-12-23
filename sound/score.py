"""OTHERLINE | original score and sound design. 48 kHz. No samples.
Run with Python 3, NumPy and SciPy. Generates trailer.wav and ring.wav.
"""
from pathlib import Path
import numpy as np
from scipy import signal as ss, ndimage, io
import sys

S=48000
DUR=45
rng=np.random.default_rng(15273)
directory=Path(__file__).resolve().parent
pi2=2*np.pi
def rand(a,b): return rng.uniform(a,b)
def f(m): return 440*2**((m-69)/12)
def T(d): return np.arange(round(d*S))/S
tall=T(DUR)
def frph(freq,t,phase=0): return np.sin(pi2*freq*t+phase)
def integrate(freq): return pi2*np.cumsum(freq)/S
def noise(t): return rng.standard_normal(len(t))
def filt(x,fr,kind='lowpass',order=2):
    return ss.sosfilt(ss.butter(order,fr,kind,fs=S,output='sos'),x,axis=0)
def hiss(t,lo,hi):
    x=filt(noise(t),[lo,hi],'bandpass')
    return x/(x.std()+1e-10)
def clip(z): return np.clip(z,0,1)
def curve(t,x,y): return np.interp(t,x,y)
def ramp(v): return .5-.5*np.cos(np.pi*clip(v))
def env(t,att,rel,hold=0,d=None):
    if d is None: d=t[-1]+1/S
    return ramp(t/att)*ramp((d-t)/rel)
def shimmer(t,rate=1.3):
    return curve(t,np.arange(0,t[-1]+2/rate,1/rate),rng.uniform(-1.,1.,len(np.arange(0,t[-1]+2/rate,1/rate))))
def panmix(p): return np.array([np.cos((p+1)*np.pi/4),np.sin((p+1)*np.pi/4)])
class Bus:
    def __init__(self,name):
        self.name=name
        self.main=np.zeros((len(tall),2))
        self.wash=np.zeros(len(tall))
        self.near=np.zeros(len(tall))
    def add(self,at,x,a=1,p=0,w=.15,r=.16,delay=0):
        s=round(at*S); off=max(0,-s); s=max(0,s)
        n=min(len(x)-off,len(tall)-s)
        if n<=0: return
        z=x[off:off+n]*a
        if len(z)>10:
            z[-min(24,n):]*=ramp(np.linspace(1,0,min(24,n)))
        c=panmix(p)
        if delay>0:
            m=round(S*delay*(.32+.4*abs(p)))
            j=0 if p>0 else 1
            self.main[s:s+n,1-j]+=z*c[1-j]
            if n>m: self.main[s+m:s+n,j]+=z[:n-m]*c[j]
        else: self.main[s:s+n]+=z[:,None]*c[None,:]
        self.wash[s:s+n]+=z*w
        self.near[s:s+n]+=z*r
    def finish(self):
        self.main+=.31*space(self.near,False)+.36*space(self.wash,True)
        return self.main

def space(src,long):
    # Soft anisotropic room IR, frequency-dependent decay.
    src=filt(filt(src,145,'highpass'),11800)
    t=T(4.8 if long else 1.14)
    ir=np.zeros((len(t),2))
    pd=.038 if long else .009
    for k in range(2):
        for time,g in [(.0,.36),(.007,.30),(.013,-.24),(.023,.21),(.037,-.18),(.064,.16),(.107,.11)]:
            ir[round((pd+time+rand(0,.0038))*S),k]+=g*(1 if rng.random()>.32 else -1)
        for low,high,rt,gain in [(80,580,4.6,1.0),(540,2500,3.9,.72),(2200,6900,2.5,.48),(6300,14200,1.32,.22)]:
            if not long: rt*=.224
            z=filt(noise(t),[low,high],'bandpass',3)*np.exp(-6.91*t/rt)*ramp((t-pd)/(.075 if long else .018))
            ir[:,k]+=z*gain/np.sqrt(np.sum(z*z)) * np.sqrt((high-low)/4800)*1.23
    return ss.oaconvolve(src[:,None],ir,axes=0)[:len(src)]

phone=Bus("telephone")
piano=Bus("felt")
score=Bus("strings")
motion=Bus("pulses")
fx=Bus("air")

def tick(at,a,p=0,lo=650,hi=7000):
    t=T(.082)
    x=hiss(t,lo,hi)*np.exp(-t/.0038)*.55+frph(1930,t)*np.exp(-t/.009)*.28+frph(445,t)*np.exp(-t/.018)*.48
    phone.add(at,x*env(t,.0003,.006),a,p,.09,.21)

def vibration(at,d,a,p,base=165):
    t=T(d+.085)
    drive=curve(t,[0,.032,.083,.115,d,d+.03,d+.085],[.61,.90,1.02,1.0,.98,.83,.48])
    w=integrate(base*drive*(1+.019*shimmer(t,31)+.006*frph(36,t)))
    z=np.sin(w)+.25*np.sin(2*w+.28)+.22*np.sin(3*w+.7)+.058*np.sin(4*w+.33)
    z=np.tanh(z*.98)
    z+=.12*hiss(t,245,1280)*(.24+np.maximum(0,np.sin(w-.5))**5)
    z+=.105*np.sin(5*w+.55)+.045*np.sin(6*w)+.014*hiss(t,1820,6200)
    z+=.28*frph(110,t)*np.exp(-t/.027)
    z*=env(t,.023,.085)*(.93+.08*frph(19.5,t)+.09*shimmer(t,22))
    phone.add(at,z,a,p,.05,.19)
    tick(at+.001,.115*a,p,380,4100)
    tick(at+d,.085*a,p,680,2500)

def bell(at,m,a,p,d=1.42,slow=1,second=False,bus=None,wet=.33,echo=True):
    if bus is None: bus=phone
    t=T(d); base=f(m)
    pm=frph(base*2.01,t)*np.exp(-t/.064)*.20
    x=np.zeros_like(t)
    for ratio,amp,decay in [(1,1,.39),(2.001,.219,.26),(3.033,.046,.15),(4.005,.036,.145),(5.41,.023,.061),(7.01,.009,.076)]:
        if second and ratio>1.5: ratio*=1.007; amp*=1.4
        if ratio*base>14200: continue
        z=np.sin(pi2*base*ratio*t+pm+(.047*frph(4.4,t)))*np.exp(-t/(decay*slow))
        z+=.35*frph(base*ratio*1.00178,t)*np.exp(-t/(decay*slow*.83))
        x+=amp*z
    if second: x*=.77+.23*frph(11.2,t)
    x=x*.75*env(t,.010,.135)
    bus.add(at,x,a,p,wet,.15,.00012)
    if echo:
        bus.add(at+.273,x,.135*a,-p*.77,wet,.11)
        bus.add(at+.545,x,.072*a,p,wet,.075)
    return x

def pop(at,m,a,p):
    t=T(.33)
    w=integrate(f(m)*(1-.175*np.exp(-t/.015)))
    x=(np.sin(w)+.12*np.sin(2*w-.12)+.045*np.sin(3*w))*env(t,.003,.073)*np.exp(-t/.053)
    phone.add(at,x,a,p,.21,.17)
    bell(at+.078,m+7,a*.48,-p,d=.61,slow=.36,echo=False)
    tick(at,.127*a,p)
def inrush(end,d,a,centre=1,stereo=0,wet=.18):
    t=T(d)
    for sign in [-1,1]:
        s=hiss(t,520*centre,5900*centre)*.3+hiss(t,150*centre,710*centre)*.60+.06*hiss(t,6800,10500)
        e=clip(t/d)**3 * ramp((d-t)/(.11*d))
        x=s*e*(.97+.09*shimmer(t,7.8))
        fx.add(end-d,x,a,sign*.68+stereo,wet,.12)
def fall(at,d,a,p=0,deep=False):
    t=T(d)
    x=0
    base=45 if deep else 65
    w=integrate(base+98*np.exp(-t/.045)+21*np.exp(-t/.20)+157*np.exp(-t/.0056))
    x=np.sin(w)*.82+.28*np.sin(w*2)+.12*np.sin(w*3+.23)+.3*hiss(t,170,930)*np.exp(-t/.047)
    x*=env(t,.002,.15*d)*np.exp(-t/(d*.212))
    motion.add(at,x,a,p,.09,.23)
def pulse(at,a,p=0):
    t=T(.35)
    w=integrate(61+53*np.exp(-t/.037)+21*np.exp(-t/.006))
    x=np.sin(w)+.29*np.sin(2*w)+.135*np.sin(3*w+.2)+.17*hiss(t,160,510)*np.exp(-t/.042)
    phone.add(at,x*env(t,.008,.10)*np.exp(-t/.070),a,p,.12,.12)

def felt(at,m,a,hold=1.35,p=None,wet=.34,colour=1,key=True,reverse=False):
    """Coupled strings with inharmonicity and a separate soundboard/key action."""
    if p is None: p=np.clip((m-64)/57,-.56,.56)+rand(-.065,.065)
    d=hold+.52
    t=T(d)
    base=f(m+rand(-.013,.013))
    stiff=.000092+.000012*2**((m-51)/7)+.0001*2**((37-m)/5)
    x=0
    for h,amp in enumerate([1,.556,.36,.218,.098,.073,.041,.016,.022,.012,.009,.006,.004,.003,.0015,.001],1):
        freq=base*h*np.sqrt((1+stiff*h*h)/(1+stiff))
        if freq>11000: break
        g=amp*(1.04 if h==1 else colour**min(h-1,3))*(1 if h<2 else rand(.90,1.10))/(1+(freq/3100)**1.68)
        if h==1 and m<48: g*=.79
        if h==2 and m<48: g*=1.25
        phase=rand(-.42,.42)+.058*h
        w=pi2*freq*t+phase
        decay=(1.64 * 2**((64-m)/41))/(1+.30*(h-1))
        on=.002+.0014*(m<50)
        z=np.sin(w)
        if m>=44 and h<=7:
            z=.61*z+.28*np.sin(w*1.00162+rand(-.26,.26))+.19*np.sin(w*.99842+.13)
        e=(.71*np.exp(-t/(decay*.75))+.255*np.exp(-t/(decay*1.66))+.035*np.exp(-t/.044))
        x+=z*g*e
    x*=env(t,.005,.56)
    if key:
        # hammer, broad wooden keybed and a little felt friction
        v=hiss(t,95,280)*.53+hiss(t,360,1160)*.26+hiss(t,1860,4500)*.11+hiss(t,4800,9800)*.057
        x+=v*env(t,.0012,.11)*(.192*np.exp(-t/.020)+.026*np.exp(-t/.092))
        x+=.049*hiss(t,1500,7100)*np.exp(-t/.008)*env(t,.0008,.017)
        if not reverse:
            r=T(.14)
            bed=(.65*hiss(r,180,470)+.3*hiss(r,1300,2300)+.08*hiss(r,4100,6100))*np.exp(-r/.034)*env(r,.004,.036)
            piano.add(at+hold+rand(-.07,.025),bed,a*.047,p,.01,.17)
    if reverse: x=x[::-1]
    piano.add(at,x,a,p,wet,.28,.00021)
    return x

def roll(at,notes,amp,hold,wet=.38):
    j=at
    for i,m in enumerate(notes):
        felt(j,m,amp*(1.06 if i==0 else (.92 if i==len(notes)-1 else .68))*rand(.96,1.04),hold+at-j,wet=wet,colour=.94)
        j+=rand(.013,.039)

def bowed(at,d,notes,a,att,rel,bright=.85,pitchRise=False,layer=3):
    """Desynchronised bowed desk. Harmonics open during crescendi."""
    t=T(d)
    for ii,m in enumerate(notes):
        for i in range(layer):
            off=rand(0,.045)
            pan=np.clip(rand(-.18,.18)+.54*(2*i/(layer-1)-1)+(m-65)/114,-.95,.95)
            base=f(m+rand(-.071,.071))
            freq=base*(1+.0009*shimmer(t,2.1)+.00195*frph(rand(4.7,5.38),t,rand(0,pi2))*(.13+.8*ramp(t/.66)))
            if pitchRise: freq*=1-.008*np.exp(-t/.24)
            w=integrate(freq)
            u=rand(0,pi2)
            e=env(t,att*rand(.81,1.16),rel*rand(.91,1.18))
            e*=.86+.12*shimmer(t,1.71)+.07*shimmer(t,4)
            x=0
            for h in range(1,14):
                if base*h>9200: break
                g=(1/h**1.10)*(.84+.18*rand(0,1))
                if 640<base*h<1230: g*=1.14
                if 2050<base*h<2600: g*=1.15
                if h%2==0: g*=.79
                g/=1+(base*h/(2600*bright))**2
                x+=g*np.sin(h*w+u*h+rand(-1,1))*(1 if h<=2 else .47+.66*e)
            x+=.047*bright*hiss(t,1700,6900)
            score.add(at+off,x*e,a*(1.13 if ii==0 else 1)/np.sqrt(layer),pan,.34,.13,.00014)
def mist(at,d,notes,a,att,rel):
    t=T(d)
    for m in notes:
        base=f(m)
        for sign in [-1,1]:
            w=integrate(base*(1+.0023*sign+.0016*shimmer(t,1.47)))
            x=np.sin(w)+.205*np.sin(2*w+.3)+.073*np.sin(3*w+.44)+.031*np.sin(5*w)
            e=env(t,att,rel)*(.82+.10*shimmer(t,1.34)+.05*shimmer(t,2.7))
            score.add(at+rand(0,.087),x*e,a*.77,sign*.77,.44,.16)
def bass(at,m,d,a,grit=.8):
    t=T(d)
    w=integrate(f(m)*(1+.018*np.exp(-t/.045)))
    z=np.sin(w)+grit*(.45*np.sin(2*w+.14)+.239*np.sin(3*w)+.124*np.sin(4*w)+.067*np.sin(6*w+.31))
    x=np.tanh(z*1.26)*(.71+.32*np.exp(-t/.44))
    x*=env(t,min(.022,.08*d),min(.17,.24*d))
    motion.add(at,x,a,0,.038,.04)
def arp(at,m,a,p,d=.46,wet=.34):
    t=T(d)
    base=f(m)
    w=integrate(base*(1+.008*np.exp(-t/.019)))
    x=np.sin(w+.42*np.sin(2*w)*np.exp(-t/.031))+.25*np.sin(2*w+.4)+.08*np.sin(3*w)+.025*np.sin(4*w+.4)
    x=x*np.exp(-t/(d*.34))*env(t,.003,.10)
    motion.add(at,x,a,p,wet,.19,.00024)
    motion.add(at+.28,x,.16*a,-p,wet,.15)
def bowpluck(at,m,a,p,d=.29):
    t=T(d)
    base=f(m)
    w=integrate(base*(1+.004*shimmer(t,11)))
    x=sum((np.sin(h*w+.17)+.71*np.sin(h*w*1.0038+.03*h))/(h**1.28) for h in range(1,14))
    x+=.22*hiss(t,1250,4600)*np.exp(-t/.05)
    x=x*env(t,.036,.53*d)*np.exp(-t/(d*.61))
    score.add(at,x,a,p,.25,.12)
def cym(at,d,a,p):
    t=T(d)
    z=.5*hiss(t,4340,9100)+.27*hiss(t,7900,15800)+.23*hiss(t,1300,5200)
    z*=env(t,.0014,d*.49)*np.exp(-t/(.27*d))
    motion.add(at,z,a,p,.36,.23)
def sn(at,a,p=0):
    t=T(.55)
    x=.43*hiss(t,700,7100)*np.exp(-t/.056)+.25*hiss(t,140,1500)*np.exp(-t/.084)
    x+=.71*np.sin(integrate(177+89*np.exp(-t/.011)))*np.exp(-t/.066)
    x+=.35*np.sin(integrate(249+121*np.exp(-t/.027)))*np.exp(-t/.048)
    motion.add(at,x*env(t,.0006,.05),a,p,.40,.29)
    tick(at-.011,a*.20,p)
    tick(at+.02,a*.25,p)
def dust(at,d,a):
    t=T(d)
    for sign in [-1,1]:
        x=(.49*hiss(t,110,710)+.29*hiss(t,690,1800)+.11*hiss(t,2650,10300))
        x*=env(t,.28,.65)*(.8+.21*shimmer(t,1.6)+.06*shimmer(t,8.3))
        fx.add(at,x,a,sign*.73,.09,.1)
def stem(label): print(label,flush=True)

# 00.00 | A phone on the table.
stem("incoming")
for t,d,a,p in [(.064,.415,.233,-.12),(.734,.34,.17,.085),(1.519,.40,.223,-.08),(2.19,.33,.174,.105)]:
    vibration(t,d,a,p)
for at,m,a,p in [(.16,76,.373,-.16),(.52,83,.29,.18),(.93,80,.349,.03),(1.59,76,.309,.12),(1.95,83,.26,-.18),(2.36,80,.322,-.07)]:
    bell(at,m,a,p)
ring=phone.finish()
ring[:round(3*S)]*=ramp((3-tall[:3*S,None])/.135)
ring[3*S:]=0
phone=Bus("receiver")
dust(0,3.07,.012)
mist(-.36,3.64,[37,49,56],.026,.85,1.12)
inrush(3.05,.65,.067,1.2)
pulse(2.845,.109,.03)
tick(3,.332,.03,365,6890)
tick(3.018,.17,.005,145,7100)
tick(3.078,.063,-.08,480,2350)
# A relay spring and a narrow-band line opening onto the first camera.
tc=T(.47)
phone.add(3.01,hiss(tc,460,3250)*env(tc,.003,.27)*np.exp(-tc/.13),.064,.05,.07,.09)

# 03.00 | Behind the voice. First statement in C# minor.
stem("felt")
dust(2.71,9.42,.0129)
roll(3.111,[49,56,59,64],.144,2.25)
felt(3.764,76,.226,1.47,colour=.91)
felt(4.328,83,.173,1.19,colour=.915)
felt(4.721,80,.211,1.11)
felt(5.224,78,.143,1.17)
pop(5.5,76,.193,.29)
roll(6.025,[45,52,61,68],.158,2.28)
felt(6.737,71,.180,1.40,colour=.94)
felt(7.484,73,.179,1.27,colour=.93)
felt(7.928,76,.187,1.32)
felt(8.273,71,.150,.94)
pop(8.5,73,.189,-.235)
roll(9.009,[44,51,59,64],.156,1.17)
felt(9.73,66,.135,.77)
felt(10.12,64,.099,.52)
roll(10.499,[47,54,59,63,71],.127,1.04)
felt(11.24,66,.169,.57,colour=.87)
mist(2.84,4.12,[49,56,64,71],.031,1.7,1.25)
mist(5.54,4.51,[45,52,61,68,71],.032,1.49,1.25)
mist(8.6,2.46,[44,59,64,68],.029,.87,.91)
mist(10.19,2.05,[47,54,63,66],.031,.84,.83)
bowed(5.06,4.91,[52,59,68],.026,2.11,1.48,.62,layer=2)
bowed(8.81,3.51,[51,59,66],.031,1.31,.84,.64,layer=2)
felt(10.051,71,.104,1.39,wet=.34,reverse=True,key=False)
inrush(12.04,1.16,.095,.87)

# 12.00 | The other frequency. Same three notes, reflected in time.
stem("fold")
fall(12,1.05,.472,deep=True)
tick(12.012,.195,-.06,245,2890)
vibration(12.049,.43,.234,.195,146.83)
vibration(12.886,.28,.193,-.19,146.83)
vibration(13.534,.36,.187,.20,146.83)
for at,m,p,g in [(12.07,68,-.41,.37),(12.47,71,.42,.289),(12.827,64,-.26,.319),(13.57,68,.31,.247),(13.88,71,-.36,.21),(14.17,64,.28,.256)]:
    z=bell(at,m,g,p,d=1.21,slow=.83,second=True,wet=.41)
    phone.add(at+.69,z[::-1],g*.29,-p,.21,.17)
for j in range(16):
    at=12.01+3*(1-(1-j/16)**1.61)
    p=.7*np.sin(j*1.97)
    tick(at,.049+.15*j/16,p)
    if j%3==0: cym(at,.20,.034,p)
for i,m in enumerate([56,59,64,68,71,76,80,83]):
    e=14.972-i*.025
    d=2.4-i*.17
    felt(e-d,m,.105+(m<65)*.049,d-.52,p=(i%2-.5)*1.2,wet=.26,reverse=True,key=False,colour=.82)
mist(11.88,3.34,[44,52,56,59,68],.05,.82,.21)
inrush(15.022,2.17,.256,.76)
inrush(14.99,1.23,.143,1.19)

# 15.00 | Parallel rooms. 80 BPM / four-quarter bars.
stem("two rooms")
dust(14.54,15.47,.014)
for at,base,voicing,clear,bed,cells in [
    (15,37,[49,56,59,63,64,68],[49,56,64,71],[49,52,59,64,68,71],[49,56,59,64,56,59,68,64]),
    (18,33,[45,52,56,59,61,64],[45,52,61,71],[45,52,59,61,64,68],[45,52,56,61,52,59,64,61]),
    (21,40,[47,52,56,59,64,66],[40,47,56,66],[47,52,56,59,64,71],[40,47,52,56,47,54,59,56]),
    ]:
    ampl=1+(at-15)*.039
    mist(at-.24,3.64,voicing,.034,.65,.63)
    bowed(at-.19,3.65,bed,.059*ampl,.87,.82,.84,pitchRise=True)
    roll(at+.034,clear,.143,2.12)
    fall(at,1.30,.566,deep=True)
    cym(at,1.365,.127,.26)
    for b,mult in [(0,1),(.75,.68),(1.5,.85),(2.27,.52)]:
        md=base+(12 if b==.75 else 0)
        if b==2.27: md={37:35,33:35,40:39}[base]
        bass(at+.018+b,md,.755,.268*mult*ampl)
        if b: fall(at+b,.486,.273*mult)
    for i,m in enumerate(cells):
        at2=at+i*.375
        bowpluck(at2+rand(-.012,.012),m,.120*ampl*(1 if i%2==0 else .74),(-1)**i*.41,.343)
        if i%2 or at>=18:
            arp(at2+.017,m+12,ampl*.104,(-1)**i*-.52)
        tick(at2+.010,.092 if i%2 else .05,(-1)**i*.53)
        cym(at2+.182,.115,.046,.29*(-1)**i)
    sn(at+1.50,.272*ampl,-.02)
    if at>=18:
        sn(at+2.813,.127*ampl,.23)
        for i in range(8):
            arp(at+.183+i*.375,cells[(i+2)%8]+24,.074,(.69 if i%2==0 else -.69),.365)
    if at<21: inrush(at+3.046,1.46,.087)
for x,m,v,d,p in [(15.055,76,.26,1.02,-.25),(15.579,83,.222,1.15,.25),(15.994,80,.234,1.23,.06),(16.866,78,.20,1.06,-.20),(17.243,75,.175,.65,.31),(17.619,71,.161,.88,.04),
                   (18.00,73,.218,1.1,-.2),(18.725,76,.245,1.66,.15),(19.482,71,.23,1.53,-.23),(20.268,68,.19,.92,.18),
                   (21.02,71,.249,1.25,-.25),(21.746,76,.24,1.28,.25),(22.132,78,.22,.81,-.17),(22.466,80,.23,1.21,.22),(23.224,83,.205,1.21,.21)]:
    felt(x,m,v,d,p,wet=.42,colour=1.02)
    bell(x+.009,m,v*.32,p*.8,d=d+.28,slow=1.39,bus=score,wet=.45)
inrush(24.056,1.72,.167,.95)

# 24.00 | Contraction. Integrating 80→160 BPM: b=4t/3 + t²/9.
stem("acceleration")
def hit(b): return 18+np.sqrt(36+9*b)
for j,(root,v,upper) in enumerate([
        (30,[42,49,57,61,64,68],[66,73,76,80,81,76,73,69]),
        (37,[49,56,59,63,64,68],[68,71,76,80,83,80,76,71]),
        (35,[47,54,59,64,66,71],[66,71,76,78,83,78,76,71])]):
    at=hit(4*j)
    d=hit(4*j+4)-at
    mist(at-.13,d+.44,v,.047,.32,.45)
    bowed(at-.12,d+.44,v,.075+j*.004,.32,.47,.98+.05*j,pitchRise=True)
    bowed(at-.04,d+.41,[n+12 for n in v[2::2]],.048,.68,.36,1.14,layer=2)
    roll(at+.01,[v[0],v[1],v[3],v[4]],.158,d-.19)
    fall(at,1.45,.634,deep=True)
    cym(at,1.41,.17,-.11)
    for i in range(16):
        n=4*j+i/4
        t=hit(n); dt=hit(n+.25)-t
        m=upper[i%8]
        arp(t+.008,m,.156 if i%4==0 else .113,(-1)**i*.49,d=dt*3.5)
        if j>0 or i%2==0:
            arp(t+.014,m-12,.107,.39*np.sin(n*3.92),d=dt*2.65)
        if i%2==0:
            bowpluck(t,v[(i//2)%len(v)],.152,.35*(-1)**(i//2),dt*2.54)
            cym(t-.007,.148,.082,.28*(-1)**(i//2))
        if i%4==0:
            d2=hit(n+1)-t
            bass(t+.014,root if i!=12 else root+12,d2,.341)
            if i>0: fall(t,.428,.342)
            felt(t+.022,m,.183,.62,colour=1.12)
            if i%8==4: sn(t,.269)
        if j==1 and i%4==2: sn(t,.138,.31)
        if j==2 and i%2==0: sn(t,.167+i*.007,-.16)
        if j==2 and i%2 and i>8: sn(t,.164,.23)
        tick(t+.021,.087 if i%2 else .066,(-1)**i*.64)
    inrush(at+d+.036,d*.75,.13+.047*j,.75)
# Glinting high octave; fixed over the descending harmonic ground.
bowed(23.87,6.75,[76,83],.048,3.65,.66,1.12,layer=2)
inrush(30.11,4.31,.287,.90)
inrush(30.073,1.13,.28,1.27)
for sign in [-1,1]:
    t=T(5.15)
    w=integrate(65.41*2**(t*.862+.008*sign))
    x=(np.sin(w)+.36*np.sin(2*w)+.13*np.sin(3*w))*ramp(t/4.94)*env(t,.17,.14)
    fx.add(24.91,x,.083,sign*.64,.18,.08)
# 30.00 | Cut all the preceding buses before the heartbeat.
stem("cut")
out=ring
for bus in [phone,piano,score,motion,fx]:
    stem(bus.name)
    out+=bus.finish()
out*=ramp((30-tall[:,None])/.026)
del bus,ring,phone,piano,score,motion,fx
piano=Bus("last notes")
phone=Bus("pulse")
fx=Bus("room")
score=Bus("answer")
motion=Bus("body")
dust(30.01,2.34,.006)
for at,amp in [(30.253,.235),(31.167,.192)]:
    pulse(at,amp)
    pulse(at+.179,amp*.60)
    vibration(at+.006,.105,amp*.45,.025,145)
tick(31.92,.089,-.05,240,2400)
tc=T(.39)
phone.add(31.90,hiss(tc,640,3710)*env(tc,.012,.22)*np.exp(-tc/.103),.037,-.09,.05,.09)

# 32.00 | Dry, a single player one octave down.
stem("return")
dust(31.87,7.89,.011)
for at,m,a,d,p in [
    (32.079,64,.281,2.13,-.12),(32.859,71,.219,1.43,.13),(33.675,68,.239,1.60,.01),
    (34.462,66,.148,.90,.07),(34.981,64,.143,1.21,-.16),(35.329,56,.134,1.22,-.26),
    (36.376,76,.196,1.42,.24),(36.922,71,.175,1.06,.10),(37.475,66,.167,1.14,.21),(38.032,63,.149,1.10,-.08)]:
    felt(at,m,a,d,p,wet=.276 if at<34 else .39,colour=.81)
roll(33.721,[49,56,59],.108,1.42,.28)
roll(35.651,[45,52,61,68],.134,1.61)
roll(37.452,[47,54,59],.123,1.32)
mist(34.79,3.34,[45,52,59,64,68],.021,1.17,.87)
mist(37.17,2.05,[47,54,59,63,66],.039,.72,.46)
bowed(36.14,3.16,[47,59,66],.034,2.39,.37,.64,layer=2)
for i,m in enumerate([52,59,64,68,71]):
    felt(36.688+.119*i,m,.069,1.76-.12*i,reverse=True,key=False,colour=.82)
inrush(39.044,1.44,.141,.83)

# 39.00 | E major with an open ninth; original caller, no longer on the phone.
stem("logo")
fall(39.003,1.67,.46,deep=True)
bass(39.024,28,3.72,.176,.62)
bass(39.084,40,3.32,.131,.56)
mist(38.944,5.45,[40,47,52,56,59,66,71],.053,.31,3.64)
bowed(38.96,4.51,[47,52,56,59,64,66,71],.058,.41,3.28,.66)
roll(39.0,[40,47,52,56,59,66],.174,3.12,.46)
for p,at,m,g in [(-.18,39.16,76,.229),(.18,39.52,83,.196),(.04,39.93,80,.205)]:
    bell(at,m,g,p,3.26,1.96,bus=score,wet=.47)
    felt(at+.003,m-12,g*.67,2.13,wet=.44,colour=.94)
for i,m in enumerate([68,71,76,78,83,88]):
    bell(39.045+i*.137,m,.059,(-1)**i*.57,2.6,1.39,bus=score,wet=.6)
cym(39,2.3,.091,.25)
dust(38.65,5.18,.011)
for bus in [phone,piano,score,motion,fx]:
    stem(bus.name)
    out+=bus.finish()
# Fading instead of truncating long reverb.
out*=ramp((DUR-tall[:,None])/2.41)

# Stereo master. Correlated 16 ms RMS compression, linked true-peak protection.
def db(x): return 20*np.log10(np.maximum(x,1e-8))
def gain(v): return 10**(v/20)
def master(x):
    stem('master')
    x=filt(x,31,'highpass',2)
    x=filt(x,17200,'lowpass',2)
    t=np.arange(len(x))/S
    mix=curve(t,[0,2.99,3.2,11.1,11.94,14.8,15.0,23.4,24,29.97,30.02,31.99,32.1,36.5,38.74,39,44.99],
                [0,0,.5,.5,0,0,-1,-1,-1.0,-1.5,2.6,2.6,.6,.6,0,-.7,-.7])
    x=x*gain(mix)[:,None]
    rms=np.sqrt(np.maximum(0,ndimage.uniform_filter1d(np.mean(x*x,axis=1),int(S*.045))))
    reduction=np.logaddexp(0,(db(rms)+16)*.63)/.63*.31
    reduction=ndimage.uniform_filter1d(reduction,int(S*.086))
    x=x*gain(-reduction)[:,None]
    # Gentle tape-style high level roundoff, 3x oversampled.
    x=ss.resample_poly(x,3,1,axis=0)
    x=np.tanh(x*1.12)/1.12
    x=ss.resample_poly(x,1,3,axis=0)
    return x

def limit(x,drive):
    x=x*gain(drive)
    pk=ndimage.maximum_filter1d(abs(x).max(axis=1),int(S*.022))
    red=np.maximum(0.,db(pk)+1.78)
    red=ndimage.uniform_filter1d(red,int(S*.010))
    red=ndimage.uniform_filter1d(red,int(S*.008))
    x=x*gain(-red)[:,None]
    print('Max reduction',np.max(red),'Mean',np.mean(red),flush=True)
    return x
def print_stats(x):
    print('sec   peak     rms    corr',flush=True)
    for i in range(len(x)//S):
        a=x[i*S:(i+1)*S]
        print('%02d    %6.1f   %6.1f   %.2f' % (i,db(np.max(abs(a))),db(np.sqrt(np.mean(a*a))),np.corrcoef(a.T)[0,1]))
def save(name,x):
    dither=rng.random(x.shape)-rng.random(x.shape)
    io.wavfile.write(directory/name,S,np.int16(np.clip(np.round(x*32767+dither),-32767,32767)))

def render():
    if '--cache' in sys.argv: np.save(directory/'mix.npy',out.astype(np.float32))
    x=master(out)
    if '--cache' in sys.argv: np.save(directory/'premaster.npy',x.astype(np.float32))
    x=limit(x,.70)
    print_stats(x)
    save('trailer.wav',x)
    save('ring.wav',x[:S*3]*ramp((3-tall[:S*3,None])/.132))
render()
