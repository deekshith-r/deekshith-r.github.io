"""Draws frames FROM..TO of one film with the site's own 3D scene and puts them into a video.
   python3 render.py <story> <w|p> <from> <to> <out.mp4>   (site served from ROOT)"""
import sys,os,subprocess,threading,base64,time,http.server,functools
from playwright.sync_api import sync_playwright
from timeline import plan,at,URL,FPS
k,shape,a,z,out=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),sys.argv[5];ROOT=os.environ.get('ROOT','.')
W,H={'w':(2560,1440),'p':(1080,1920),'s':(960,540)}[shape];P=plan(k);z=min(z,P['frames']);WARM=int(os.environ.get('WARM','36'))
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(S,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start();B='http://127.0.0.1:%d'%srv.server_port
X265='crf=%s:keyint=60:min-keyint=60:scenecut=0:open-gop=0:bframes=4:aq-mode=3:psy-rd=1.6:repeat-headers=1:log-level=error'%os.environ.get('CRF','23')
vf='scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p10le'
if os.environ.get('X264'): enc=['-c:v','libx264','-preset','veryfast','-crf','16','-vf',vf.replace('p10le','p')]
elif shape=='p': enc=['-c:v','libx264','-preset','slow','-profile:v','high','-level','4.2','-crf',str(int(os.environ.get('CRF','25'))-3),'-maxrate','11M','-bufsize','16M','-g','60','-keyint_min','60','-sc_threshold','0','-bf','2','-vf',vf.replace('p10le','p')]   # every phone can play this
else: enc=['-c:v','libx265','-preset',os.environ.get('PRESET','medium'),'-x265-params',X265,'-tag:v','hvc1','-vf',vf]
TAG=['-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-color_range','tv','-movflags','+faststart']
MEZ=['-c:v','libx264','-preset','superfast','-crf','13','-g','60','-vf',vf]+TAG+[os.environ['MEZ']] if os.environ.get('MEZ') else []   # a nearly lossless copy, so another size can be made without drawing again
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate',str(FPS),'-i','-']+enc+TAG+[out]+MEZ,stdin=subprocess.PIPE)
INIT="window._hold=1;window._px=9e6;(function(){var s=1234567;Math.random=function(){s=(s*16807)%2147483647;return s/2147483647;};})();"
DRAW="""([p,U,t])=>{var m=DRStory.mood;m.side=0;for(var k in U)m.U[k]=U[k];DRStory.draw(p,t,1/60);return 1;}"""
SHOT="""([p,U,t])=>{var m=DRStory.mood;m.side=0;for(var k in U)m.U[k]=U[k];DRStory.draw(p,t,1/60);var c=document.querySelector('#sky canvas')||document.querySelector('canvas#sky');return c.toDataURL('image/jpeg',.965).slice(23);}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--use-angle=vulkan','--enable-features=Vulkan','--ignore-gpu-blocklist','--use-gl=angle','--disable-gpu-watchdog','--disable-dev-shm-usage','--force-color-profile=srgb'])
    c=b.new_context(viewport={'width':W,'height':H},service_workers='block');g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)));g.set_default_timeout(900000);g.add_init_script(INIT);t0=time.time();g.goto(B+URL[k],wait_until='domcontentloaded')
    g.wait_for_function('window.DRStory&&DRStory.ready',timeout=900000);print(k,shape,a,z,'ready %.0fs'%(time.time()-t0),g.evaluate("""()=>{var c=document.querySelector('#sky canvas')||document.querySelector('canvas#sky'),gl=c.getContext('webgl2'),e=gl.getExtension('WEBGL_debug_renderer_info');return [gl.getParameter(e.UNMASKED_RENDERER_WEBGL),c.width,c.height,document.fonts.check('700 40px Poppins'),JSON.stringify(DRStory.stats())].join(' ')}"""),flush=True)
    t1=time.time()
    for f in range(max(0,a-WARM),z):
        T=f/FPS;p,U=at(P,T);q=[p,{str(i):v for i,v in U.items()},4+T]
        if f<a: g.evaluate(DRAW,q);continue
        ff.stdin.write(base64.b64decode(g.evaluate(SHOT,q)))
        if (f-a)%60==59: print(f-a+1,'of',z-a,'%.2f s a frame'%((time.time()-t1)/(f-a+1+min(WARM,a))),er[:2],flush=True)
    b.close()
ff.stdin.close();r=ff.wait();print('done',out,os.path.getsize(out)//1024,'KB',er[:3]);sys.exit(r or (1 if er else 0))
