"""Physical sound design for OTHERLINE. No samples. Python 3, NumPy, SciPy."""
from pathlib import Path
import numpy as np
from scipy import signal as ss, io

root=Path(__file__).resolve().parent
rng=np.random.default_rng(317)
sr=48000
tau=2*np.pi
def uni(a,b): return rng.uniform(a,b)
def time(d): return np.arange(round(d*sr))/sr
T=time(2)
def smooth(v): return .5-.5*np.cos(np.pi*np.clip(v,0.,1.))
def env(t,a,d): return smooth(t/a)*smooth((len(t)/sr-t)/d)
def drift(t,hz):
    u=np.arange(0,t[-1]+2/hz,1/hz)
    return np.interp(t,u,rng.uniform(-1,1,len(u)))
def norm(x): return x/(x.std()+1e-11)
def bpf(x,lo,hi,n=2): return ss.sosfilt(ss.butter(n,[lo,hi],'band',fs=sr,output='sos'),x,axis=0)
def hiss(t,lo=350,hi=8400):
    return norm(bpf(rng.standard_normal(len(t)),lo,hi))
def integrate(v): return np.cumsum(v)*tau/sr
def tones(x,peaks):
    h=sum(ss.lfilter(*ss.iirpeak(fr,q,fs=sr),x)*v for fr,q,v in peaks)
    return norm(h)
def write_add(at,x,gain,p=0.0):
    s=int(round(at*sr))
    n=min(len(T)-s,len(x))
    if n<=0: return
    a=x[:n]*gain
    ang=(np.asarray(p)+1)*np.pi/4
    if ang.ndim: ang=ang[:n]
    field[s:s+n,0]+=a*np.cos(ang)
    field[s:s+n,1]+=a*np.sin(ang)
def contact(at,g,p,body,d=.1,crisp=.3,ct=.002):
    # Coupled resonant enclosure modes and impact noise.
    t=time(d)
    ring=sum(v*np.sin(tau*freq*(t+.000057*(1-np.exp(-t/.012)))+uni(-.7,.7))*np.exp(-t/decay)
            for freq,v,decay in body)
    stick=hiss(t,110,1560)*.62+hiss(t,1700,6400)*.48+hiss(t,5600,13300)*crisp
    x=.73*stick*np.exp(-t/ct)+ring
    write_add(at,x*env(t,.00027,min(.061,d*.31)),g,p)

def room(wet=.22):
    z=field.copy()
    mono=field.mean(1)
    t=time(.68)
    for i in range(2):
        kernel=np.zeros_like(t)
        for delay,g in [(.0069,.56),(.0091,-.33),(.0172,.32),(.025,.25),(.031,-.21),(.039,.16),(.061,.11)]:
            kernel[round((delay+uni(-.0012,.0012))*sr)]+=g
        for lo,hi,k,g in [(175,1820,.097,.49),(1420,4220,.076,.32),(4250,12100,.043,.27)]:
            ir=hiss(t,lo,hi)*smooth((t-.014)/.025)*np.exp(-t/k)
            kernel+=g*ir/np.linalg.norm(ir)
        z[:,i]+=wet*ss.fftconvolve(mono,kernel)[:len(T)]
    return z

def master(fname,x,drive=1.,amp=.75):
    x=bpf(x,40,15600,2)
    pre=x
    x=ss.resample_poly(x,3,1,axis=0)
    x=ss.resample_poly(np.tanh(x*drive),1,3,axis=0)
    x*=amp/np.max(abs(x))
    x*=env(T,.012,.075)[:,None]
    print(fname,'in',np.max(abs(pre)),pre.std(),'rms',20*np.log10(x.std()),'corr',np.corrcoef(x.T)[0,1])
    print(np.round(20*np.log10(x.reshape(20,-1).std(1)+1e-9),1))
    io.wavfile.write(root/fname,sr,np.round(x*32767).astype(np.int16))

# Cast aluminium latch, rust, weathered timber, loose mesh.
field=np.zeros((len(T),2))
latch=[(361,.41,.023),(822,.38,.046),(1241,.19,.030),(1566,.27,.024),(2067,.13,.056),(3534,.086,.013)]
body=[(93,.61,.077),(167,.44,.056),(267,.40,.041),(451,.24,.093),(912,.18,.062),(1541,.10,.075),(2309,.062,.048)]
mesh=[(548,.28,.055),(805,.21,.084),(1372,.23,.082),(1964,.16,.073),(3236,.122,.052),(5448,.049,.028)]
contact(.022,.205,-.32,latch,.114,.51,.0024)
contact(.068,.31,-.26,body,.27,.37,.005)
contact(.084,.249,-.30,latch,.17,.43,.0031)
contact(.128,.144,-.32,mesh,.18,.48,.0019)
t=time(1.49)
k=[0,.06,.126,.235,.30,.37,.52,.59,.67,.72,.84,.968,1.04,1.14,1.226,1.32,1.415,1.49]
pitch=np.interp(t,k,[167,194,184,236,244,243,253,249,208,231,247,328,331,313,333,290,206,166])
pressure=np.interp(t,k,[0,.22,.35,.74,.68,.85,.58,.62,.13,.26,.48,.84,.68,.87,.79,.57,.11,0])
# Stick-slip velocity modulates the pin tone and the resonant band of the loose screen.
rate=np.interp(t,[0,.29,.68,1.16,1.49],[14,43,24,61,8])
stick=integrate(rate*(1+.22*drift(t,33)))
force=pressure*(.69+.15*np.sin(stick)+.13*np.sin(stick*2+.5)+.12*drift(t,127)+.09*drift(t,61))*env(t,.12,.165)
w=integrate(pitch*(1+.012*np.sin(stick)+.012*np.sin(stick*.38)+.016*drift(t,32)+.018*drift(t,199)))
angle=np.interp(t,[0,.42,.97,1.49],[-.28,-.04,.18,.41])
roughness=.058*hiss(t,50,1300)+.083*hiss(t,1100,4200)
squeak=.63*np.sin(w+roughness)+.47*np.sin(2*w+.77+roughness*1.35)+.25*np.sin(3*w-1.73)+.11*np.sin(4*w)+.068*np.sin(7*w+.2)
squeak+=.23*np.sin(integrate(pitch*1.474*(1+.089*drift(t,21))))+.16*np.sin(.498*w+.35)
squeak+=.078*hiss(t,1180,8000)
dry=force*np.tanh(squeak*1.7)
res=tones(dry,[(248,16,1.2),(330,23,.83),(663,21,.42),(1171,31,.58),(2133,18,.11)])
write_add(.105,dry*.49+res*.053,.77,angle)
gravel=(.15+.81*pressure)*env(t,.031,.112)
grit=(.54*hiss(t,88,248)+.32*hiss(t,480,2470)+.18*hiss(t,3360,8200))
grit*=gravel*(.33+.61*np.maximum(0,np.cos(stick+.5))**2)
write_add(.105,grit,.106,-.68*angle)
for j in range(58):
    i=rng.integers(0,len(t))
    contact(.096+t[i],uni(.009,.084)*(.38+pressure[i]),angle[i]+uni(-.15,.15),mesh,.094,.18,.0022)
# The panel hits its stop. A spring and a loose catch rattle after it.
contact(1.562,.17,.33,latch,.14,.21,.0032)
contact(1.611,.83,.22,body,.381,.21,.0069)
contact(1.625,.42,.18,latch,.23,.51,.0026)
contact(1.649,.25,.32,mesh,.28,.20,.0018)
contact(1.694,.16,.29,latch,.21,.20,.0036)
contact(1.749,.095,.22,latch,.19,.24,.0019)
contact(1.823,.051,.29,mesh,.16,.43,.0012)
t=time(.39)
x=hiss(t,56,185)*.71+.24*hiss(t,185,571)+.15*hiss(t,1560,4300)
write_add(1.48,x*env(t,.12,.27),.092,.14)
master('door.wav',room(.27),1.66,.545)

# Photo booth. Interlocking leaf shutter blades, reflector relay, flash capacitor,
# then the paper drive, soft roller chatter, cutter and paper falling into the tray.
field*=0
leaf=[(413,.24,.018),(687,.38,.015),(955,.16,.025),(1785,.28,.023),(3508,.107,.020),(4982,.09,.013),(6307,.09,.009)]
shutter=[(136,.43,.047),(267,.54,.035),(445,.38,.048),(614,.31,.026),(974,.217,.031),(1837,.151,.030),(3408,.127,.016)]
tray=[(159,.29,.041),(279,.32,.042),(401,.43,.033),(676,.28,.051),(1242,.10,.023),(1828,.106,.027)]
contact(.033,.102,-.137,leaf,.092,.52,.0013)
contact(.058,.152,-.115,leaf,.128,.54,.0017)
contact(.117,.57,-.165,shutter,.243,.58,.0051)
for at,g in [(.121,.329),(.128,.181),(.136,.135),(.161,.109)]:
    contact(at,g,uni(-.25,.045),leaf,.126,.69,.0017)
contact(.214,.425,.041,shutter,.183,.46,.0039)
contact(.221,.281,.106,leaf,.124,.49,.0026)
contact(.258,.122,-.091,leaf,.11,.64,.0024)
t=time(.253)
blade=(.42*hiss(t,260,1554)+.53*hiss(t,2500,8300)+.14*hiss(t,7800,13900))
write_add(.078,blade*env(t,.037,.127)*(.58+.32*drift(t,125)),.215,np.linspace(-.315,.095,len(t)))
t=time(.534)
cap=np.sin(integrate(2830+2250*(1-np.exp(-t/.167))))*np.exp(-t/.241)*env(t,.038,.226)
write_add(.125,cap,.035,.30)
contact(.386,.21,-.09,tray,.18,.21,.0025)
contact(.419,.174,-.11,leaf,.19,.38,.0020)
t=time(1.146)
speed=np.interp(t,[0,.025,.098,.135,.277,.336,.385,.443,.70,.934,1.02,1.12,1.146],
                [.23,.45,.95,1.04,.95,.66,.87,.98,1.02,1.05,.99,.26,.0])
speed*=1+.017*drift(t,21)+.012*np.sin(tau*9.7*t)+.011*drift(t,183)
motor=integrate(speed*221.54)
carrier=np.sin(motor)+.51*np.sin(motor*2+.61)+.28*np.sin(motor*3-.42)+.19*np.sin(motor*4)+.12*np.sin(motor*6)
carrier+=.52*np.sin(motor*.5)+.23*np.sin(motor*3.06+.47)
chatter=np.maximum(0,np.cos(motor*.187))**5
carrier=carrier*(.69+.31*chatter)
roller=(.43*hiss(t,126,480)+.28*hiss(t,1550,3640)+.19*hiss(t,4360,7950))
roller*=.39+.59*chatter+.27*drift(t,88)
fp=env(t,.075,.105)*(.83+.17*drift(t,12))
write_add(.429,fp*(.118*carrier+.147*roller),1,np.linspace(-.175,.141,len(t)))
spokes=np.where(np.diff(np.floor(motor*.117/tau))>0)[0]
for j,i in enumerate(spokes):
    contact(.433+t[i],(.096 if j%4==0 else .069)*fp[i],uni(-.19,.17),tray,.071,.21,.0016)
t=time(.848)
rustle=hiss(t,290,1230)*.28+hiss(t,1140,5250)*.43+hiss(t,5450,9820)*.21
rustle*=env(t,.23,.123)*(.69+.3*drift(t,13)+.17*drift(t,100))
write_add(.819,rustle,.128,np.linspace(-.32,.30,len(t)))
contact(1.524,.27,.17,tray,.186,.44,.0044)
contact(1.554,.182,.185,leaf,.097,.43,.0018)
contact(1.615,.28,.207,leaf,.139,.55,.0031)
contact(1.631,.31,.162,tray,.24,.49,.0037)
t=time(.245)
z=(hiss(t,160,780)*.382+hiss(t,740,4880)*.63+hiss(t,4800,10410)*.24)*(.63+.39*drift(t,148))
write_add(1.56,z*env(t,.035,.165),.229,np.linspace(.16,-.22,len(t)))
for at,g in [(1.79,.131),(1.821,.065),(1.868,.041)]: contact(at,g,.16,tray,.12,.29,.0045)
master('booth.wav',room(.16),2.28,.69)
