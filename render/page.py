"""opens a story page ready for drawing film frames"""
import http.server,functools,threading,os,base64,json,glob
H=os.path.dirname(os.path.abspath(__file__))
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(*a): pass
URLK=__import__('timeline').URL
INIT="window._hold=1;window._full=1;window._px=9e6;(function(){var s=1234567;Math.random=function(){s=(s*16807)%2147483647;return s/2147483647;};})();"
def fonts():
    N={'share-tech-mono':'Share Tech Mono','special-elite':'Special Elite','poppins':'Poppins','inter':'Inter'};L=[]
    for f in sorted(glob.glob(H+'/fonts/*.woff2')):
        b=os.path.basename(f);k=b.split('-latin-')[0];L.append([N[k],b.split('-latin-')[1].split('-')[0],'data:font/woff2;base64,'+base64.b64encode(open(f,'rb').read()).decode()])
    return L
def serve(root): s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(S,directory=root));threading.Thread(target=s.serve_forever,daemon=True).start();return 'http://127.0.0.1:%d'%s.server_port
def launch(pw): return pw.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--use-angle=vulkan','--enable-features=Vulkan','--ignore-gpu-blocklist','--use-gl=angle','--disable-gpu-watchdog','--disable-dev-shm-usage','--force-color-profile=srgb'])
def open_story(b,base,url,plan,w,h,dpr,er):
    c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,service_workers='block');g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)));g.set_default_timeout(900000);g.add_init_script(INIT);k=plan.get('id') or [q for q in('records','face','library','stock','route','drone') if URLK.get(q)==url][0];not os.environ.get("NOHI") and os.path.exists(H+'/../film-people/'+k) and g.add_init_script("window._people='/film-people/%s/';"%k);g.goto(base+url,wait_until='domcontentloaded');g.wait_for_function('window.DRStory&&DRStory.ready',timeout=900000);g.add_script_tag(path=H+'/direct.js');g.evaluate('([p,f])=>FILM.init(p,f)',[plan,fonts()]);return g
