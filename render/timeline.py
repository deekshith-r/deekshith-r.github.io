"""When each part of a film starts, speaks and ends. Every change of scene is on a bar of the music."""
import json,math,os
H=os.path.dirname(os.path.abspath(__file__))
BPM=dict(drone=122,stock=128,face=104,library=86,records=140,route=120)
N=dict(drone=22,stock=14,face=10,library=9,records=8,route=14)
URL=dict(drone='/publications/ijert-2026/story/',stock='/stories/stock-forecast/',face='/stories/face-attendance/',library='/stories/library/',records='/stories/case-records/',route='/stories/visionroutex/')
BIG=dict(drone=(3,8,13,17),stock=(2,6,10),face=(3,6),library=(2,5),records=(2,5),route=(2,6,10))  # one more bar for the beat
GL=2.6;FPS=60
def plan(k):
    J=json.load(open(H+'/lines.json')) if os.path.exists(H+'/lines.json') else json.load(open('/home/claude/deekshith-r.github.io/assets/voice/lines.json'))
    b=240/BPM[k];t=0;L=[]
    for i in range(N[k]):
        v=t+(2*b if i==0 else b);e=v+J[f'{k}-{i}']['d'];z=math.ceil((e+(b if i in BIG[k] else 0)+max(.7,.42*b))/b-1e-9)*b
        if i==N[k]-1: z=math.ceil((e+.6)/b)*b+4*b
        L.append(dict(a=round(t,5),v=round(v,5),e=round(e,5),z=round(z,5)));t=z
    return dict(id=k,bar=b,n=N[k],parts=L,total=round(t,5),frames=int(round(t*FPS)))
def at(P,T):
    """camera position p between the parts, and how far each part has run"""
    L=P['parts'];i=0
    while i<len(L)-1 and T>=L[i]['z']: i+=1
    q=L[i];g=min(1,(T-q['a'])/GL) if i else 1;U={i:(T-q['a'])/(q['z']-q['a'])}
    if i: r=L[i-1];U[i-1]=(T-r['a'])/(r['z']-r['a'])
    if i<len(L)-1: U[i+1]=(T-L[i+1]['a'])/(L[i+1]['z']-L[i+1]['a'])
    return i-1+g if i else 0,U
if __name__=='__main__':
    for k in N: P=plan(k);print(k,P['total'],P['frames'])
