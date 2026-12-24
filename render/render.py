"""Draws frames FROM..TO of one film with the site's own 3D scene and puts them into a video.
   python3 render.py <story> <w|p> <from> <to> <out.mp4>   (site served from ROOT)"""
import sys,os,subprocess,base64,time
from playwright.sync_api import sync_playwright
from timeline import plan,at,URL,FPS
from page import serve,launch,open_story
k,shape,a,z,out=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),sys.argv[5];ROOT=os.environ.get('ROOT','.')
W,H,D={'w':(1280,720,2),'p':(540,960,2),'s':(960,540,1)}[shape];P=plan(k);z=min(z,P['frames']);WARM=int(os.environ.get('WARM','36'));CRF=os.environ.get('CRF','23')
vf='scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p10le'
X265='crf=%s:keyint=60:min-keyint=60:scenecut=0:open-gop=0:bframes=4:aq-mode=3:psy-rd=1.6:repeat-headers=1:log-level=error'%CRF
if shape=='p': enc=['-c:v','libx264','-preset','slow','-profile:v','high','-level','4.2','-crf',str(int(CRF)-3),'-maxrate','11M','-bufsize','16M','-g','60','-keyint_min','60','-sc_threshold','0','-bf','2','-vf',vf.replace('p10le','p')]   # every phone can play this
else: enc=['-c:v','libx265','-preset',os.environ.get('PRESET','medium'),'-x265-params',X265,'-tag:v','hvc1','-vf',vf]
TAG=['-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-color_range','tv','-movflags','+faststart']
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate',str(FPS),'-i','-']+enc+TAG+[out],stdin=subprocess.PIPE)
with sync_playwright() as pw:
    b=launch(pw);er=[];t0=time.time();g=open_story(b,serve(ROOT),URL[k],P,W,H,D,er)
    print(k,shape,a,z,'ready %.0fs'%(time.time()-t0),g.evaluate("""()=>{var c=document.querySelector('#sky canvas')||document.querySelector('canvas#sky');return [c.width,c.height,document.fonts.check('700 40px Poppins'),JSON.stringify(DRStory.stats())].join(' ')}"""),flush=True);t1=time.time();n=0
    for f in range(max(0,a-WARM),z):
        T=f/FPS;p,U=at(P,T);r=g.evaluate('([T,p,U,d,s])=>FILM.frame(T,p,U,d,s)',[T,p,{str(i):v for i,v in U.items()},1/60,.965 if f>=a else 0]);n+=1
        if f>=a: ff.stdin.write(base64.b64decode(r))
        if n%60==0: print(f-a+1,'of',z-a,'%.2f s a frame'%((time.time()-t1)/n),er[:2],flush=True)
    b.close()
ff.stdin.close();r=ff.wait();print('done',out,os.path.getsize(out)//1024,'KB',er[:3]);sys.exit(r or (1 if er else 0))
