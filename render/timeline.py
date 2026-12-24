"""When each part of a film starts, speaks and ends. Every change of scene is on a bar of the music.
   Each film has an opening of its own (ro bars until its title appears, vo bars until the voice starts) and a closing of its own (en bars after the last word)."""
import json,math,os
H=os.path.dirname(os.path.abspath(__file__))
BPM=dict(drone=122,stock=128,face=104,library=86,records=140,route=120)
N=dict(drone=22,stock=14,face=10,library=9,records=8,route=14)
URL=dict(drone='/publications/ijert-2026/story/',stock='/stories/stock-forecast/',face='/stories/face-attendance/',library='/stories/library/',records='/stories/case-records/',route='/stories/visionroutex/')
BIG=dict(drone=(3,8,13),stock=(3,6,10),face=(3,6),library=(2,5),records=(2,5),route=(3,6,10))  # one more bar for the beat
RO=dict(drone=3,stock=3,face=2,library=2,records=3,route=3);VO=dict(drone=5,stock=5,face=4,library=3,records=5,route=5);EN=dict(drone=4,stock=4,face=3,library=3,records=4,route=4)
GL=2.6;FPS=60
def plan(k):
    J=json.load(open(H+'/lines.json')) if os.path.exists(H+'/lines.json') else json.load(open('/home/claude/deekshith-r.github.io/assets/voice/lines.json'))
    b=240/BPM[k];t=0;L=[]
    for i in range(N[k]):
        v=t+(VO[k]*b if i==0 else b);e=v+J[f'{k}-{i}']['d'];z=math.ceil((e+(b if i in BIG[k] else 0)+max(.7,.42*b))/b-1e-9)*b
        if i==N[k]-1: ou=math.ceil((e+.35)/b)*b;z=ou+EN[k]*b
        L.append(dict(a=round(t,5),v=round(v,5),e=round(e,5),z=round(z,5)));t=z
    return dict(id=k,bar=b,n=N[k],parts=L,rv=round(RO[k]*b,5),v0=round(VO[k]*b,5),ou=round(ou,5),total=round(t,5),frames=int(round(t*FPS)))
def at(P,T):
    """camera position p between the parts, and how far each part has run"""
    L=P['parts'];i=0
    while i<len(L)-1 and T>=L[i]['z']: i+=1
    q=L[i];g=min(1,(T-q['a'])/GL) if i else 1;U={i:(T-q['a'])/(q['z']-q['a'])}
    if i: r=L[i-1];U[i-1]=(T-r['a'])/(r['z']-r['a'])
    if i<len(L)-1: U[i+1]=(T-L[i+1]['a'])/(L[i+1]['z']-L[i+1]['a'])
    return i-1+g if i else 0,U
def cues(k,P):
    """sounds of the opening and the closing: time, name, loudness. direct.js draws to the same times"""
    r,v,o,z,b=P['rv'],P['v0'],P['ou'],P['total'],P['bar'];q=b/4;C=[]
    if k=='drone': C=[(.15,'boot',.5),(.7,'props',.5)]+[(1.3+i*.42,'lock',.22) for i in range(int((r-1.6)/.42))]+[(r-.12,'shutter',.7),(o+.1,'beep3',.4),(z-1.05,'off',.6)]
    if k=='stock': C=[(i*q,'tick',.35) for i in range(int(r/q))]+[(r,'bell',.7)]+[(r+.05+i*.075,'flap',.16) for i in range(22)]+[(o,'bell',.7)]+[(o+.15+i*.08,'flap',.16) for i in range(12)]+[(o+b*j,'switch',.5) for j in(1,2,3)]
    if k=='face': C=[(.35,'servo',.4),(1.2,'focus',.4),(2.1,'focus',.4),(3.0,'focus',.4)]+[(r-.9+i*.09,'lock',.2) for i in range(9)]+[(r,'shutter',.8),(r+.12,'beep3',.3)]+[(o+.25+i*.13,'lock',.25) for i in range(14)]+[(z-1.0,'shutter',.8)]
    if k=='library': C=[(.3,'page',.5),(1.6,'switch',.55),(2.9,'switch',.55),(4.2,'switch',.55)]+[(r+.35+i*.085,'type',.3) for i in range(24)]+[(r+2.55,'stamp',.8),(o+.2,'page',.5),(o+1.5,'stamp',.8)]+[(o+2.9+i*1.05,'switch',.55) for i in range(4)]
    if k=='records': C=[(.25,'switch',.6),(r-1.1,'buzz',.4),(r-.55,'buzz',.4),(r,'switch',.7)]+[(r+.25+i*.09,'type',.32) for i in range(12)]+[(r+1.75,'stamp',.9),(o+.9,'slam',.7),(o+1.75,'stamp',1.)]
    if k=='route': C=[(.2,'car',.5),(2.4,'car',.4),(r-.2,'whoosh',.6),(r+.55,'ping',.5),(o+.1,'whoosh',.5),(o+.75,'ping',.6),(o+1.25,'beep3',.4)]
    return C
if __name__=='__main__':
    for k in N: P=plan(k);print(k,P['total'],P['frames'],P['rv'],P['v0'],P['ou'])
