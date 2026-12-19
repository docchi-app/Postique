#!/usr/bin/env python3
"""Cut the licensed track (NOT in the repo; pass its path) into out/music.wav and out/music-15.wav, unmastered.
Track grid (measured): 96.000 BPM, kick transients at G0 + n*0.3125 s, G0 = 0.0245 s.
usage: make-music.py track.mp3 outdir"""
import sys,subprocess,numpy as np,wave
src,out=sys.argv[1],sys.argv[2];SR=44100;G0=0.0245;E=0.3125
raw=subprocess.run(['ffmpeg','-v','error','-i',src,'-ar',str(SR),'-ac','2','-f','s16le','-'],capture_output=True,check=True).stdout
x=np.frombuffer(raw,'<i2').reshape(-1,2).astype(np.float64)/32768
g=lambda n:G0+n*E
def seg(a,b):return x[int(round(a*SR)):int(round(b*SR))]
def join(parts,dur,xf=0.015):
    n=int(xf*SR);o=parts[0].copy()
    for p in parts[1:]:
        t=np.linspace(0,np.pi/2,n)[:,None];a,b=np.cos(t)**2,np.sin(t)**2   # equal-power-ish, a+b=1
        # overlap last n of o with first n of p (p starts n/2 earlier than the cut: caller passes extra n/2 each side)
        o=np.concatenate([o[:-n],o[-n:]*a+p[:n]*b,p[n:]])
    o=o[:int(dur*SR)]
    if len(o)<int(dur*SR):o=np.concatenate([o,np.zeros((int(dur*SR)-len(o),2))])
    o[:int(.005*SR)]*=np.linspace(0,1,int(.005*SR))[:,None]
    return o
h=0.0075  # half crossfade
def tail(o,F,L=1.5):
    # the track ends on a hard cut at its last hit: give it a 1.5 s reverb tail + fade instead of silence
    a,b=int((F-.40)*SR),int((F+.012)*SR);seg=o[a:b].copy();f=int(.008*SR);seg[-f:]*=np.linspace(1,0,f)[:,None];o[a:b]=seg
    n=int(L*SR);rng=np.random.default_rng(7);ir=rng.standard_normal((n,2))*np.exp(-np.arange(n)/SR/0.45)[:,None]
    k=np.ones(30)/30;ir=np.stack([np.convolve(ir[:,c],k,'same') for c in (0,1)],1)
    N=len(seg)+n;y=np.stack([np.fft.irfft(np.fft.rfft(seg[:,c],N)*np.fft.rfft(ir[:,c],N),N) for c in (0,1)],1)[len(seg)//2:len(seg)//2+n]
    y*=0.5*np.abs(seg).max()/np.abs(y).max()
    y*=(np.cos(np.linspace(0,np.pi/2,len(y)))**2)[:,None]
    m=min(len(y),len(o)-b);o[b:b+m]+=y[:m];return o
def mk(S,p,q,dur,name):
    # film: [g(S), g(p)] then [g(q), ...]; crossfade centred on the cut
    A=seg(g(S),g(p)+h);B=seg(g(q)-h,g(q)+dur)
    o=join([A,B],dur);F=(g(p)-g(S))+(105.6495-g(q));o=tail(o,F)
    w=wave.open(f'{out}/{name}','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR)
    w.writeframes((np.clip(o,-1,1)*32767).astype('<i2').tobytes());w.close()
mk(182,267,331,31.25,'music-raw.wav')   # 56.8995->83.462, then 103.462->  (20.000 s = 8 bars, identical phrase)
mk(189,227,331,16.25,'music-15-raw.wav')# 59.087->70.962, then 103.462->  (32.5 s = 13 bars)
