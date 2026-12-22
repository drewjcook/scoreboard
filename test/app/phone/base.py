# the screens on their own, with a made-up server inside the page. Quicker than app.py, and good for gestures
import http.server,threading,functools,json,datetime,random,sys,os
from playwright.sync_api import sync_playwright
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=HERE+'/../.out/'; os.makedirs(OUT,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=HERE+'/../../../public')); port=srv.server_address[1]
threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(HERE+'/server.js').read()
class A:
    def __init__(s,pw,w=402,h=740,seed=None,reduced=False,mock=True,scale=1):
        s.b=pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH') or None); s.x=s.b.new_context(viewport={'width':w,'height':h},device_scale_factor=scale,has_touch=True,is_mobile=True,reduced_motion='reduce' if reduced else 'no-preference',permissions=['clipboard-read','clipboard-write'])
        s.p=s.x.new_page(); s.e=[]; s.p.on('pageerror',lambda e:s.e.append(str(e)+' '+str(e.stack)[:300])); s.p.on('console',lambda m:s.e.append(m.text) if m.type in('error','warning') else None)
        off=(datetime.datetime.fromisoformat(os.environ['DAY']+'T12:00')-datetime.datetime.now()).total_seconds()*1000 if os.environ.get('DAY') else 0
        if off: s.p.add_init_script('(()=>{const D=Date,o=%d;window.Date=class extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+o)}static now(){return D.now()+o}}})()'%off)
        if mock: s.p.add_init_script(MOCK)
        s.p.add_init_script("addEventListener('DOMContentLoaded',()=>{App.prototype.greet=()=>{}})")   # no questions here; about_you.py answers them
        if seed is not None: s.p.add_init_script("if(!localStorage.getItem('MOCK-SERVER'))localStorage.setItem('MOCK-SERVER',%s)"%json.dumps(json.dumps(seed)))
        s.p.goto(f'http://127.0.0.1:{port}/index.html'); s.p.wait_for_timeout(900); s.c=s.x.new_cdp_session(s.p); s.S=[]; s.W=w; s.H=h
    def T(s,kind,x=0,y=0): s.c.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[] if kind in('End','Cancel') else [{'x':x,'y':y}]})
    def drag(s,x0,y0,x1,y1,n=14,wait=12,start=True,end=True):
        if start: s.T('Start',x0,y0)
        for i in range(1,n+1): s.T('Move',x0+(x1-x0)*i/n,y0+(y1-y0)*i/n); s.w(wait)
        if end: s.T('End')
    def w(s,ms): s.p.wait_for_timeout(ms)
    def tap(s,x,y): s.p.touchscreen.tap(x,y)
    def tapt(s,sel,ms=450): 
        b=s.p.locator(sel).first.bounding_box(); s.tap(b['x']+b['width']/2,b['y']+b['height']/2); s.w(ms)
    def shot(s): f=OUT+f'k{id(s)%9999}_{len(s.S)}.png'; s.p.screenshot(path=f); s.S.append(f)
    def sheet(s,o):
        im=[Image.open(f) for f in s.S]; W=sum(i.width+8 for i in im); H=max(i.height for i in im); q=Image.new('RGB',(W,H),'#888'); x=0
        for i in im: q.paste(i,(x,0)); x+=i.width+8
        q.save(o); s.S.clear()
    def js(s,x): return s.p.evaluate(x)
    def server(s): return s.js('MOCK.load()')
def ok(c,m):
    print(('  ok   ' if c else '  FAIL ')+m); 
    if not c: ok.bad+=1
ok.bad=0
