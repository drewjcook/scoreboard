# opening the app: the days slide up into place, can be tapped or held on the way, and stay out of the way of a lift that's going
from app import *
# HOLD stops every frame where it is, once the top day is part of the way up. It gets in just before main.js starts the app
SLOW="""(()=>{const r=requestAnimationFrame.bind(window),q=[],at=+sessionStorage.getItem('stop');sessionStorage.removeItem('stop');
window.HOLD=false;window.requestAnimationFrame=f=>window.HOLD?(q.push(f),1e9):r(f);window.GO=()=>{window.HOLD=false;q.splice(0).forEach(f=>r(f))};let did=!at;
new MutationObserver((_,o)=>{if(!document.querySelector('script[src="main.js"]'))return;o.disconnect();const d=App.prototype.draw;
App.prototype.draw=function(){window.APP=this;d.call(this);if(!did&&this.came&&this.coming(0)<this.BH*at){did=true;window.HOLD=true}}}).observe(document,{childList:true,subtree:true})})()"""
TOPS="[...document.querySelectorAll('[data-block]')].map(b=>Math.round(b.getBoundingClientRect().top))"
def until(a,x):   # the page's own rules don't allow wait_for_function
    for _ in range(400):
        if a.js(x): return
        a.w(20)
    ok(False,'waited too long for '+x)
# where they belong, worked out from how rested each one is
REST="APP.tops(i=>APP.heft(i)).map(v=>Math.round(v+183+APP.top))"
# open the app again and stop everything as soon as the second day has shown up
def early(a,at=.45):
    a.p.evaluate("sessionStorage.setItem('stop','%s')"%at); a.p.reload(); until(a,'window.HOLD')
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(375,667,0),(350,640,0)):
    print(w,h)
    a=A(pw,w=w,h=h,sb=sb,init=SLOW)
    a.code('482915',1200); a.into(); a.w(1500); ok(a.js(TOPS)==a.js(REST),'signed in, the days are in place'); names=a.js("APP.DAY().map(d=>d[0])")
    # ---- on the way up
    early(a); t=a.js(TOPS); rest=a.js(REST); a.shot(); ok(all(x>y+5 for x,y in zip(t[:2],rest)),'the days start below their places: %s, then %s'%(t,rest)); ok(all(x<y for x,y in zip(t,t[1:])),'in order, none over the one above it')
    ok('Check-in' in a.text(),'the rest of the screen is there already')
    a.js('GO()'); a.w(1300); ok(a.js(TOPS)==a.js(REST),'and end up exactly where they belong'); a.shot()
    # ---- a tap on the way opens the day that was under the finger, once
    early(a); t=a.js(TOPS); y=t[1]-8; a.T('Start',60,y); a.js('GO()'); a.w(90); on=a.js(TOPS)[1]<y; a.T('End'); a.w(1700); ok(a.js('APP.state.name')==names[0] and a.js('APP.state.inWork'),'a tap on the way opens the day the finger came down on, %s: '%('though the next one has slid under it' if on else 'still under it')+a.js('APP.state.name')); a.shot()
    # ---- opening onto a lift that's going: nothing slides
    a.p.get_by_role('button',name='Log set').first.tap(); a.w(1500); a.p.reload(); a.w(1200); ok(a.js("!APP.came"),'nothing slides in when a lift is going'); a.w(1200); ok('Finish' in a.text(),'the lift is back'); a.js("Object.keys(Store.data.works).forEach(k=>Store.dropWork(k))"); a.w(1200)
    # ---- held on the way, the day under the finger grows. Cut off, it lets go
    early(a); t=a.js(TOPS); a.T('Start',60,t[0]+20); a.js('GO()'); a.w(260); hv=a.js('APP.hv'); a.T('Cancel'); a.w(1200); ok(hv is not None,'held on the way, a day answers: %s'%hv); ok(a.js(TOPS)==a.js(REST) and not a.js('APP.state.inWork'),'cut off, nothing opens and all is in place')
    # ---- leaving for another tab halfway
    early(a); a.js('GO()'); a.btn('Food',900); a.btn('Lift',900); ok(a.js(TOPS)==a.js(REST),'another tab and back')
    # ---- one day in the split, and a lot of them
    for k in ("['Legs']","DAYS.map(d=>d[0])"):
        a.js('Store.setApp({split:%s})'%k); a.w(900); a.p.reload(); a.w(1600); m=a.js(TOPS); ok(len(m)==a.js("APP.split().length") and a.js("APP.DAY().every((_,i)=>APP.coming(i)===0)"),'%d in the split, all in place within a second and a half'%len(m))
    a.js("Store.setApp({split:null})"); a.w(900)
    a.p.emulate_media(reduced_motion='reduce'); a.p.reload(); until(a,'!!window.APP'); ok(a.js('APP.coming(0)')==0 and a.js(TOPS)==a.js(REST),'with Reduce Motion on they are just there')
    a.sheet(OUT+'opening_%d.png'%w); errs(a); a.b.close()
print('bad',ok.bad)
