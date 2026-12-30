# a phone-sized browser holding the real app, talking to the real server running on this computer (see run.sh).
# MADE holds the pictures and sample logs from make.py; screenshots land in OUT, side by side, one file per test
import json,ssl,urllib.request,os,sys,datetime
from playwright.sync_api import sync_playwright
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); MADE=HERE+'/.made/'; OUT=HERE+'/.out/'; os.makedirs(OUT,exist_ok=True)
B='https://localhost:8787'
EXE=os.environ.get('CHROME_PATH') or None   # Claude Code's cloud has Chrome here; otherwise Playwright's own Chromium is used
TODAY=lambda: (datetime.datetime.now()-datetime.timedelta(hours=3)).date()   # the app's day ends at 3 am, so at 1 am it's still yesterday. date.today() fails between midnight and 3
class A:
    def __init__(s,pw,w=402,h=874,st=0,sb=34,engine='chromium',args=[],reduced=False,perms=['camera','clipboard-read','clipboard-write'],state=None,scale=1,css='',url=B,init='',ask=False):
        s.b=getattr(pw,engine).launch(args=args+['--ignore-certificate-errors'],executable_path=EXE) if engine=='chromium' else getattr(pw,engine).launch()
        k=dict(viewport={'width':w,'height':h},device_scale_factor=scale,has_touch=True,is_mobile=True,ignore_https_errors=True,reduced_motion='reduce' if reduced else 'no-preference',storage_state=state)
        if engine=='chromium': k['permissions']=perms
        s.x=s.b.new_context(**k); s.p=s.x.new_page(); s.e=[]; s.S=[]
        s.p.on('pageerror',lambda e:s.e.append('PAGE '+str(e)+' '+str(e.stack)[:300])); s.p.on('console',lambda m:s.e.append(m.type+' '+m.text[:300]) if m.type in('error','warning') else None)
        s.p.add_init_script("addEventListener('DOMContentLoaded',()=>{const c=document.createElement('style');c.textContent='#safe{padding-top:%dpx!important;padding-bottom:%dpx!important}%s';document.head.append(c)})"%(st,sb,css))
        off=(datetime.datetime.fromisoformat(os.environ['DAY']+'T12:00')-datetime.datetime.now()).total_seconds()*1000 if os.environ.get('DAY') else 0
        if off: s.p.add_init_script('(()=>{const D=Date,o=%d;window.Date=class extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+o)}static now(){return D.now()+o}}})()'%off)
        if not ask: s.p.add_init_script("addEventListener('DOMContentLoaded',()=>{App.prototype.greet=()=>{}})")   # about_you.py is the one that answers the questions
        s.p.add_init_script(init) if init else None; s.p.goto(url); s.w(1200); s.c=s.x.new_cdp_session(s.p) if engine=='chromium' else None
    def w(s,ms): s.p.wait_for_timeout(ms)
    def T(s,kind,x=0,y=0): s.c.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[] if kind in('End','Cancel') else [{'x':x,'y':y}]})
    def drag(s,x0,y0,x1,y1,n=14,wait=12):
        s.T('Start',x0,y0)
        for i in range(1,n+1): s.T('Move',x0+(x1-x0)*i/n,y0+(y1-y0)*i/n); s.w(wait)
        s.T('End')
    def eatback(s,ms=900):   # Food, the day before: a slide on the white block
        s.js("document.querySelector('[data-a=p2]').scrollTop=0"); s.w(150); b=s.p.locator('[data-a=foodTop]').bounding_box(); s.drag(200,b['y']+30,165,b['y']+31); s.w(ms)
    def tap(s,sel,ms=500): s.p.locator(sel).first.tap(timeout=5000); s.w(ms)
    def btn(s,name,ms=500): s.p.get_by_role('button',name=name,exact=True).first.tap(timeout=5000); s.w(ms)
    def dlg(s,name,ms=500): s.p.locator('[data-a=sheet]').get_by_role('button',name=name,exact=True).first.tap(timeout=5000); s.w(ms)
    def pref(s,name,ms=900): s.btn('Settings',800); s.p.locator('[data-a=sheet]').get_by_text(name,exact=True).first.tap(); s.w(ms)
    def code(s,c,ms=900):
        for d in c: s.btn(d,60)
        s.w(ms)
        s.p.locator('[data-a=cells][aria-label^="6 of"]').wait_for(state='detached',timeout=15000)   # still being checked. Typing it again now would hit a screen that's about to go
    def into(s):   # past the passcode and first-time setup, however slow the computer is. A button that's been tapped goes away until the next step is ready
        for _ in range(60):
            t=s.text(); b=[n for n in ('Do this later','Start fresh') if s.p.get_by_role('button',name=n,exact=True).count()]
            if 'Check-in' in t or 'Finish' in t: return
            if b: s.btn(b[0],900)
            elif s.p.locator('[data-a=cells]').count(): s.code('482915',900)
            else: s.w(250)
    def shot(s): f=OUT+f'u{id(s)%9999}_{len(s.S)}.png'; s.p.screenshot(path=f); s.S.append(f)
    def sheet(s,o):
        im=[Image.open(f) for f in s.S]; W=sum(i.width+8 for i in im); H=max(i.height for i in im); q=Image.new('RGB',(W,H),'#888'); x=0
        for i in im: q.paste(i,(x,0)); x+=i.width+8
        q.save(o); s.S.clear()
    def js(s,x): return s.p.evaluate(x)
    def day(s): return s.js("Store.day(Object.keys(Store.data.days).sort().pop()||'')")
    def text(s): return s.js("document.querySelector('#app').innerText")
def errs(a):
    from collections import Counter
    for k,n in Counter(x[:230] for x in a.e).most_common(6): print('   !',n,k)
def ok(c,m):
    print(('  ok   ' if c else '  FAIL ')+m)
    if not c: ok.bad+=1
ok.bad=0
