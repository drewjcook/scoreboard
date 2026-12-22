# today's food on top, which way you want your weight to go, and being told about a new version
from app import *
with sync_playwright() as pw:
    a=A(pw,w=375,h=667,sb=0); a.code('482915',1200); a.into(); a.w(500)
    FOODS=lambda: a.js("[...document.querySelectorAll('[data-meal]')].map(e=>e.dataset.meal)")
    # ---- food: 30 saved, some eaten lately
    a.js("""(()=>{const n=(i)=>Stats.key(Stats.num(new Date(Date.now()-3*36e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10))-i),f=(i)=>({n:'Food '+i,c:100+i,p:9});
      Store.setApp({meals:Array.from({length:30},(_,i)=>f(i))});Store.setDay(n(3),{eat:[{...f(20),q:1}]});Store.setDay(n(1),{eat:[{...f(25),q:1},{...f(7),q:2}]});Store.setDay(n(0),{eat:[{...f(12),q:1},{...f(28),q:1}]})})()"""); a.w(900); a.p.reload(); a.w(1500); a.btn('Check-in',900); a.shot()
    L=FOODS(); print('      ',L[:7]); ok(sorted(L[:2])==['Food 12','Food 28'],'what you ate today is on top'); ok(sorted(L[2:4])==['Food 25','Food 7'] and L[4]=='Food 20','then what you had yesterday, then before that'); ok(len(L)==30,'and everything else after it')
    a.p.locator('[data-meal="Food 20"] [data-drag]').tap(); a.w(700); ok(FOODS()==L,'nothing moves while you\'re tapping'); a.shot(); a.btn('Trends',800); a.btn('Check-in',800); ok('Food 20' in FOODS()[:3],'next time it\'s with today\'s'); a.shot()
    a.p.locator('[data-meal="Food 20"] [data-drag]').tap(); a.w(600); a.btn('Lift',800); a.btn('Check-in',800); ok(sorted(FOODS()[:2])==['Food 12','Food 28'],'taken off: back where it was')
    c=a.js("(()=>{const r=document.querySelector('[data-meal] [data-drag]').getBoundingClientRect();return [r.width,r.height]})()"); ok(min(c)>=44,'the + is big enough to hit: %s'%c); a.sheet(OUT+'g32.png')
    # ---- weight, gaining a pound every two weeks
    P=lambda: a.p.locator('[data-a=p2]').inner_text(); a.js("(()=>{const t=Stats.num(new Date(Date.now()-3*36e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10));for(let i=0;i<40;i++)Store.setDay(Stats.key(t-i),{bw:+(180-i*0.07).toFixed(1),eat:[{n:'Meals',c:2600,p:150,q:1}]})})()"); a.w(900); a.p.reload(); a.w(1500); a.btn('Trends',900)
    t=P(); ok('bulk' not in t and 'Where do you want it to go?' in t,'nobody is assumed to be bulking; it asks'); ok('would gain' not in t and 'would lose' not in t,'and gives no advice yet')
    a.js("[...document.querySelectorAll('[data-a=p2] h2')].find(h=>h.innerText==='Body weight').scrollIntoView()"); a.w(300); a.shot(); a.btn('Lose',500); t=P(); ok('Going up.' in t and 'Where do you want' not in t,'losing: says it\'s going up, and stops asking'); print('      ',[x for x in t.split('\n') if 'averaged' in x]); ok('would lose' in t,'and what to eat to lose'); a.shot()
    def aim(n): a.btn('Settings',900); a.p.locator('[data-a=sheet]').get_by_text('Weight goal',exact=True).tap(); a.w(700); a.shot(); a.dlg(n,900); ok(n in a.p.locator('[data-a=sheet]').inner_text(),'Settings says '+n); a.shot(); a.dlg('Close',900); return P()
    t=aim('Stay the same'); ok('Creeping up.' in t and 'keep you where you are' in t,'staying the same'); t=aim('Gain'); ok('lean bulk' in t and 'would gain 0.4 lb' in t,'gaining: as before'); a.w(600); ok(a.js('Store.pending()')==0,'saved'); a.sheet(OUT+'g32b.png')
    # ---- nobody is told to eat too little
    a.js("(()=>{const t=Stats.num(new Date(Date.now()-3*36e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10));for(let i=0;i<40;i++)Store.setDay(Stats.key(t-i),{bw:120,eat:[{n:'Meals',c:1550,p:90,q:1}]});Store.setApp({aim:'lose'})})()"); a.w(900); a.p.reload(); a.w(1500); a.btn('Trends',900); t=P(); ok('averaged' in t and 'would lose' not in t,'no number when it would be under 1,500 a day')
    # ---- a new version
    a.btn('Lift',800); H=lambda: a.p.locator('[data-day="0"]').inner_text(); ok('Get the new version' not in H(),'nothing said when there isn\'t one'); a.shot(); ok(a.js('!!navigator.serviceWorker.controller'),'opens from the phone'); a.js("navigator.serviceWorker.dispatchEvent(new Event('controllerchange'))"); a.w(500); a.shot(); ok('Get the new version' in H(),'the first screen says when there is one')
    b=a.p.get_by_role('button',name='Get the new version').bounding_box(); ok(b['height']>=44,'big enough'); a.js('window.old=1'); a.btn('Get the new version',2000); ok(a.js('window.old')!=1 and 'Get the new version' not in H(),'one tap and it\'s there'); a.sheet(OUT+'g32c.png')
    a.b.close(); a=A(pw); a.w(800); ok('Get the new' not in a.text(),'not on a brand new phone'); errs(a); print('bad',ok.bad)
