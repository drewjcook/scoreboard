# a workout logged on a past day
from app import *
K="Stats.key(Stats.num(new Date(Date.now()-3*36e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10))-%d)"
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(350,640,0)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb); a.code('482915',1200); a.into(); a.w(700); S=lambda: a.p.locator('[data-a=sheet]').inner_text()
    n0=a.js("Object.keys(Store.data.works).length"); back=2 if w==402 else 4; key=a.js(K%back)
    if w==402: # an older and a newer leg day, to check what "last time" means on a past date
        a.js("""[[6,150],[1,200]].forEach(([d,lb])=>{const k=Stats.key(Stats.num(%s)-d);Store.setWork({id:k+'-s'+d,date:k,name:'Legs',start:1,done:true,ex:[{n:'Squat',t:'Squat',m:'legs',kind:'load',sets:[{w:lb,r:8,l:1,d:[]}]}]})})"""%(K%0)); a.w(900); a.p.reload(); a.w(1500); n0=2
    for i in range(back): a.p.locator('[data-day="%d"]'%i).get_by_role('button',name='Day before').tap(); a.w(700)
    P=a.p.locator('[data-day="%d"]'%back); a.shot(); P.get_by_role('button',name='Log workout').tap(); a.w(900); a.shot(); ok(a.js("(()=>{const e=document.querySelector('[data-a=sheet]').getBoundingClientRect();return e.top>=0&&e.bottom<=innerHeight+1})()"),'the list fits: '+S().split('\n')[0])
    a.p.locator('[data-past="Legs"]').tap(); a.w(2200); a.shot(); t=a.text(); mon=a.js("words('%s',{month:'short',day:'numeric'})"%key)
    ok(mon in t and 'Today' not in t,'the column says '+mon); ok('Delete workout' not in t and 'Done' in t,'nothing to delete yet')
    if w==402: ok(a.js("document.querySelectorAll('[data-row]')[0].innerText").split('\n')[1].startswith('150'),'last time is the one before that date, not the newer one')
    a.p.get_by_role('button',name='Log set').first.tap(); a.w(1500); a.p.get_by_role('button',name='Log set').first.tap(); a.w(1500); a.shot(); ok(a.js("Object.values(Store.data.works).filter(w=>w.date==='%s'&&w.done&&w.ex.reduce((n,x)=>n+x.sets.length,0)===2).length"%key)==1,'saved on that date, finished'); ok('Delete workout' in a.text(),'now it can be deleted'); ok(a.p.get_by_role('button',name='Rest timer, 3:00',exact=False).count()==1,'rest timer stays still')
    a.btn('Done',1500); a.shot(); ok('Legs' in P.inner_text() and '2 sets' in P.inner_text() and 'Edit workout' in P.inner_text() and 'Log workout' not in P.inner_text(),'that day shows it')
    P.get_by_role('button',name='Log cardio').count() and ok(False,'no log cardio on a lifting day') ; P.get_by_role('button',name='Edit workout').tap(); a.w(2000); a.btn('Delete workout',400); a.btn('Tap again to delete it',1400); ok('Log workout' in P.inner_text(),'deleted again')
    # picking the exercises, and backing out of an empty one
    P.get_by_role('button',name='Log workout').tap(); a.w(800); a.btn('Pick the exercises',500); a.dlg('Bench press',400); a.shot(); a.dlg('Start with 1 exercise',2200); ok(mon in a.text(),'built from scratch for that date'); a.btn('Done',1400); ok(a.js("Object.keys(Store.data.works).length")==n0,'empty one leaves nothing')
    P.get_by_role('button',name='Log workout').tap(); a.w(800); a.p.locator('[data-past="Push"]').tap(); a.w(2000); a.p.get_by_role('button',name='Log set').first.tap(); a.w(1400); a.p.reload(); a.w(1600); ok('Finish' not in a.text() and a.js("Object.values(Store.data.works).some(w=>w.date==='%s'&&w.name==='Push')"%key),'closing the app halfway keeps it')
    # today still behaves as before
    a.btn('Other',900); a.btn('Build a workout instead',500); a.dlg('Bench press',400); a.dlg('Start with 1 exercise',2200); t=a.text(); ok('Finish' in t and 'Today' in t,'a workout today is still a live one'); a.btn('Finish',1400); a.w(500); ok(a.js('Store.pending()')==0,'all on the server')
    a.js("Object.keys(Store.data.works).forEach(k=>Store.dropWork(k))"); a.w(1500); a.sheet(OUT+'g20_%d.png'%w); errs(a); a.b.close()
  print('bad',ok.bad)
