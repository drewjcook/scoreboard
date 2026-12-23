# the rest timer goes on when the app is left: swiping up to leave starts right on the timer, and must never change or freeze it
from app import *
INIT="""(()=>{const n=Date.now.bind(Date);window.later=(s)=>sessionStorage.setItem('late',(+sessionStorage.getItem('late')||0)+s*1000);Date.now=()=>n()+(+sessionStorage.getItem('late')||0);
  let v='visible';Object.defineProperty(document,'visibilityState',{get:()=>v});window.see=(x)=>{v=x;document.dispatchEvent(new Event('visibilitychange'))}})()"""
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(375,667,0),(350,640,0)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb,init=INIT); a.code('482915',1200); a.into(); a.w(500)
    a.js("Object.keys(Store.data.works).forEach(Store.dropWork);Store.setApp({dur:undefined})"); a.w(900); a.p.reload(); a.w(1700)
    clock=lambda: a.p.locator('[data-clock]').get_attribute('aria-label')
    def left(): t=clock().split(', ')[-1].split('.')[0]; m,s=t.split(':') if ':' in t else (0,0); return int(m)*60+int(s)
    def away(s,how='',y=h-6,x=w/2):   # how iPhone does it: the swipe is cut off or just stops being reported, and the app is hidden
        if how:
            a.T('Start',x,y)
            for i in range(1,9): a.T('Move',x,y-i*12); a.w(12)
            if how=='cut off': a.T('Cancel')
        a.w(60); a.js("see('hidden')"); a.js('later(%d)'%s); a.w(200); a.js("see('visible')"); a.w(450)
    def near(want,m): n=left(); ok(want-10<=n<=want,'%s: %d of %d'%(m,n,want)); return n   # never more than it should be. A slow computer takes a few seconds longer to look
    def fresh(): a.p.get_by_role('button',name='Log set').first.tap(); a.w(1300)
    a.js("[...document.querySelectorAll('[data-a=p0] button')].find(b=>/Legs/.test(b.innerText)).click()"); a.w(2300); fresh(); near(180,'it starts at 3:00'); a.shot()
    away(60); near(120,'a minute in another app is a minute off the clock')
    q=a.p.locator('[data-clock]').bounding_box(); mid=(q['y']+q['height']/2,q['x']+q['width']/2)
    for how,at in (('cut off',()),('lost',()),('cut off',mid),('lost',mid)):
        fresh(); away(60,how,*at); n=near(120,'the same after swiping up to leave, %s%s'%(how,', on the timer' if at else '')); a.w(2100); m=left(); ok(n-10<=m<=n-2,'and it keeps going: %d to %d'%(n,m)); ok(a.js("Store.data.app.dur||180")==180,'still a 3 minute rest'); a.shot(); a.T('Cancel') if how=='lost' else None
    # ---- over while away: it says so
    fresh(); away(400,'cut off'); ok('Rest is over' in clock(),'over while away: %s'%clock()); a.shot(); away(5,'cut off',*mid); ok('Rest is over' in clock(),'and leaving again keeps it')
    # ---- iPhone closed the app to make room
    fresh(); a.js('later(60)'); a.p.reload(); a.w(2000); near(120,'opened again from nothing, it\'s still right'); a.js('later(400)'); a.p.reload(); a.w(2000); ok('Rest is over' in clock(),'or over: %s'%clock()); a.shot()
    a.p.locator('[data-clock]').tap(); a.w(400); a.btn('Done',500); ok('Rest timer, 3:00' in clock(),'put away'); a.p.reload(); a.w(2000); ok('Rest timer, 3:00' in clock(),'and it stays away')
    # ---- a real drag still changes it, from the timer itself
    fresh(); q=a.p.locator('[data-clock]').bounding_box(); x,y=q['x']+q['width']/2,q['y']+q['height']/2; n=left(); a.drag(x,y,x,y+40,wait=20); a.w(500); m=left(); ok(m<n-15,'dragging down takes time off: %d to %d'%(n,m)); a.drag(x,y,x,y-60,wait=20); a.w(500); ok(left()>m+15,'and up adds it: %d'%left())
    a.w(900); ok(a.js('Store.pending()')==0,'all on the server'); a.sheet(OUT+'rest_%d.png'%w); errs(a); a.b.close()
  print('bad',ok.bad)
