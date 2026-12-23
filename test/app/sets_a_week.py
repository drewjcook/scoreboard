# sets a week for each muscle on Trends, and what's left under Good days follow
from app import *
DAY="(n)=>Stats.key(Stats.num(new Date(Date.now()-3*36e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10))-n)"
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(350,640,0)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb); a.code('482915',1200); a.into(); a.w(500); P=a.p.locator('[data-of=sets]'); again=lambda: (a.w(900),a.p.reload(),a.w(1500),a.btn('Trends',1500))
    rows=lambda: dict(a.js("[...document.querySelectorAll('[data-of=sets] [data-bar]')].map(e=>[e.previousElementSibling.innerText,[e.nextElementSibling.innerText,Math.round(e.getBoundingClientRect().width),getComputedStyle(e).backgroundColor]])"))
    lift=lambda n,ex: a.js("(([n,ex])=>{const k=(%s)(n);Store.setWork({id:k+'-t'+n,date:k,name:'Day',start:1,done:true,ex:ex.map(([e,m,c,warm])=>({n:e,t:e,m,kind:'load',sets:Array.from({length:c+warm},(_,i)=>({w:100,r:8,l:1,d:[],...(i<warm?{warm:true}:{})}))}))})})([%d,%s])"%(DAY,n,json.dumps(ex)))
    a.btn('Trends',900); ok(P.count()==0,'nothing before the first workout')
    # four weeks: chest 12 a week, back 6, abs once
    for n in (27,20,13,6): lift(n,[['Bench press','chest',12,2],['Lat pulldown','back',6,0]])
    lift(5,[['Plank','abs',1,0]]); again(); P.scroll_into_view_if_needed(); a.w(300); a.shot(); r=rows(); print('      ',r)
    ok([(k,v[0]) for k,v in r.items()]==[('Chest','12'),('Back','6'),('Abs','<1')],'averages by week, most first, and warm-ups don\'t count'); ok(abs(r['Back'][1]/r['Chest'][1]-.5)<.02,'half the sets is half the bar'); ok(r['Chest'][2]=='rgb(255, 229, 0)','in the muscle\'s colour')
    F=a.p.locator('[data-a=fr-sets]'); b=F.bounding_box(); ok(b['height']>=44 and b['width']>=44,'the length is big enough to tap'); F.tap(); a.w(700); ok('6 months' in F.inner_text() and rows()['Chest'][0]=='12','a young log is divided by its own weeks, not six months')
    # legs 100 days ago: only in the longer ones
    lift(100,[['Squat','legs',30,0]]); again(); ok('6 months' in F.inner_text() and 'Legs' in rows(),'the length is remembered, and reaches back'); a.btn('Sets time range, 6 months',500); a.btn('Sets time range, 1 year',500); ok('8 weeks' in F.inner_text() and 'Legs' not in rows(),'8 weeks leaves it out')
    P.scroll_into_view_if_needed(); a.w(200); ok(a.js("[...document.querySelectorAll('[data-of=sets] span')].every(e=>e.scrollWidth<=e.clientWidth+1)"),'names and numbers fit')
    a.js("Object.keys(Store.data.works).forEach(k=>{if(!k.endsWith('t100'))Store.dropWork(k)})"); again(); ok('No sets in the last 8 weeks.' in P.inner_text(),'a long break says so'); P.scroll_into_view_if_needed(); a.w(200); a.shot(); F.tap(); a.w(600); ok('Legs' in rows(),'and a longer look still works')
    # Good days follow: the headline and the dots, no scores
    a.js("""(()=>{const k=%s;for(let i=0;i<40;i++){const good=i%%2;Store.setDay(k(i*3),{bed:good?-60:60,wake:good?480:360});Store.setWork({id:k(i*3)+'-g'+i,date:k(i*3),name:'Legs',start:1,done:true,ex:[{n:'Squat',t:'Squat',m:'legs',kind:'load',sets:[{w:good?205:190+i%%3,r:8,l:1,d:[]}]}]})}})()"""%DAY); again(); t=a.p.locator('[data-a=p3]').inner_text(); ok('Good days follow' in t and 'Good sleep' in t,'good days follow good sleep'); ok('perfect' not in t and '0.9' not in t,'and no scores'); ok(a.p.locator('[data-dot]').count()==40,'a dot for each workout'); a.p.locator('[data-dot]').first.scroll_into_view_if_needed(); a.w(900); a.shot()
    a.js("Object.keys(Store.data.days).forEach((d,i)=>Store.setDay(d,{bed:-60-(i*37%11)*9,wake:480}))"); again(); t=a.p.locator('[data-a=p3]').inner_text(); ok('Nothing stands out yet' in t and 'small enough to be luck' in t and a.p.locator('[data-dot]').count()==0,'nothing clear: says so, with no graph')
    a.js("Object.keys(Store.data.works).forEach(k=>Store.dropWork(k));Object.keys(Store.data.days).forEach(k=>Store.setDay(k,{bed:undefined,wake:undefined}));localStorage.removeItem('scoreboard-frames')"); a.w(1500); a.sheet(OUT+'g41_%d.png'%w); errs(a); a.b.close()
  print('bad',ok.bad)
