# the four tabs, the Food page, and the calendar on Check-in
from app import *
K="Stats.key(Stats.num(new Date(Date.now()-3*36e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10))-%d)"
ago=lambda n: TODAY()-datetime.timedelta(days=n)
back=lambda d: (TODAY().year-d.year)*12+TODAY().month-d.month   # how many months ago
name=lambda d: d.strftime('%A, %B ')+str(d.day)
short=lambda d: d.strftime('%a, %b ')+str(d.day)+('' if d.year==TODAY().year else ', '+str(d.year))
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(375,667,0),(350,640,0)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb); a.code('482915',1200); a.into(); a.w(500)
    # today has food and a weight. 3 days ago: chest and cardio. 40: legs. 5: food only. 70: the oldest, a rest day
    a.js("""(()=>{const k=(n)=>%s,lift=(n,name,ex)=>Store.setWork({id:k(n)+'-a',date:k(n),name,start:1,done:true,ex:ex.map(([n,m])=>({n,t:n,m,kind:'load',sets:[{w:100,r:8,l:1,d:[]}]}))}),eat=(q)=>[{n:'Oats',c:300,p:30,k:40,s:1,u:4,sv:'1 bowl',q}];
      Store.setApp({goal:150,meals:[{n:'Oats',c:300,p:30,k:40,s:1,u:4,sv:'1 bowl'}].concat(Array.from({length:20},(_,i)=>({n:'Food '+i,c:100,p:10})))});
      Store.setDay(k(0),{bw:180.4,eat:eat(2)}); Store.setDay(k(3),{bw:181,cardio:[{id:'c1',k:'Run',min:20,d:2}],eat:eat(4)}); lift(3,'Chest and tri',[['Bench press','chest'],['Cable pushdown','tri']]); Store.setDay(k(5),{eat:eat(1)}); lift(40,'Legs',[['Squat','legs']]); Store.setDay(k(70),{mark:{k:'rest'}})})()"""%(K.replace('%d','n').replace('-n)','-n)'))); a.w(900); a.p.reload(); a.w(1600)
    P=lambda n: a.p.locator('[data-a=p%d]'%n); T=lambda n: P(n).inner_text(); on=lambda: a.js("[...document.querySelectorAll('[data-a=tabs] [aria-current=true]')].map(e=>e.innerText).join()"); day=lambda d: P(1).locator('[data-mon="%d"]'%back(d)).locator('button[aria-label^="%s"]'%name(d)).first
    top=lambda n: a.js("document.querySelector('[data-a=p%d]').scrollTop"%n)
    def months(n,which='Month before'):
        for _ in range(n): a.p.get_by_role('button',name=which).tap(); a.w(450)
    # ---- tabs
    N=[b.bounding_box() for b in a.p.locator('[data-a=tabs] button').all()]; ok(len(N)==4 and min(b['width'] for b in N)>=44 and N[0]['x']>=8 and N[3]['x']+N[3]['width']<=w-8,'four tabs fit: %d each'%N[0]['width'])
    ok(a.js("[...document.querySelectorAll('[data-a=tabs] button')].every(e=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect().width<=e.clientWidth-8})"),'and so do their words'); a.shot()
    ok(a.js("(()=>{const e=[...document.querySelectorAll('[data-block]')].find(e=>e.innerText.includes('40')).lastElementChild,r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect().right<=e.getBoundingClientRect().right-14})()"),'40 days since legs fits its block')
    F=lambda s: a.p.locator('button[aria-label^="%s"]'%s).locator('visible=true').first; F('Protein, 60 g').tap(); a.w(900); ok(on()=='Food','the protein figure opens Food'); a.btn('Lift',900); F('Weight, 180.4 lb').tap(); a.w(900); ok(on()=='Check-in','the weight opens Check-in')
    # ---- food
    a.btn('Food',1300); a.shot(); t=T(2); ok('Protein today' in t and 'of 150 g' in t and '600' in a.js("document.querySelector('[data-a=p2]').textContent").replace('\n','') or 'calories' in t,'Food has today'); ok('#food' and P(2).locator('#food').count()==1 and P(1).locator('#food').count()==0,'and Check-in has no food box')
    a.p.locator('[data-meal="Food 3"] [data-drag]').tap(); a.w(1300); ok(a.js("Store.day(%s).eat.length"%(K%0))==2,'a tap adds food'); a.p.locator('[data-meal="Food 3"] [data-drag]').tap(); a.w(700); ok(a.js("Store.day(%s).eat.length"%(K%0))==1,'and another takes it off')
    P(2).locator('[data-eb="1"]').locator('xpath=..').tap(); a.w(700); ok('Protein, '+short(ago(1)) in T(2),'a day back: '+T(2).split('\n')[0]); a.p.locator('[data-meal="Oats"] [data-drag]').tap(); a.w(700); ok(a.js("Store.day(%s).eat.length"%(K%1))==1 and a.js("Store.day(%s).eat[0].q"%(K%0))==2,'food for yesterday goes on yesterday'); a.shot(); a.p.locator('[data-meal="Oats"] [data-drag]').tap(); a.w(700)
    a.btn('Food',900); ok('Protein today' in T(2),'tapping Food again is today')
    # ---- the calendar
    a.btn('Check-in',1300); a.shot(); a.js("document.querySelector('[data-a=p1]').scrollTop=9999"); a.w(300); a.shot(); ok(P(1).locator('[data-mon="0"] h2').inner_text()==TODAY().strftime('%B'),'this month')
    ok(a.js("(()=>{const n=document.querySelector('[data-a=tabs]').getBoundingClientRect().top;return [...document.querySelectorAll('[data-mon=\"0\"] button')].every(e=>e.getBoundingClientRect().bottom<=n)})()"),'every day can be scrolled clear of the tabs')
    s=a.js("[...document.querySelectorAll('[data-mon=\"0\"] button')].map(e=>e.getBoundingClientRect()).reduce((m,r)=>Math.min(m,r.width,r.height),99)"); ok(s>=44,'each day is %.1f or more'%s); ok(P(1).locator('[data-mon="0"] button[aria-label^="%s"]'%name(TODAY())).is_enabled(),'today can be tapped')
    f=TODAY()+datetime.timedelta(days=1); ok(f.month!=TODAY().month or f.weekday()==6 or day(f).is_disabled(),'tomorrow can\'t')
    d=ago(3); months(back(d)); c=day(d); ok(c.get_attribute('aria-label')==name(d)+', Chest and tri','says what was done: '+c.get_attribute('aria-label')); g=c.locator('span').evaluate('e=>getComputedStyle(e).backgroundImage'); ok(all(x in g for x in ('255, 229, 0','199, 155, 255','255, 74, 74')),'in its colours'); c.tap(); a.w(1300)
    ok('Weight, '+short(d) in T(1) and top(1)==0,'a tap opens that day, at the top'); a.shot(); x=P(1).locator('[data-a=monOn]').bounding_box(); y=day(d).bounding_box(); ok(abs(x['x']+3-y['x'])<1.5 and abs(x['y']+3-y['y'])<1.5,'the outline is on that day'); ok('Chest and tri' in P(1).locator('[data-a=didBtn]').inner_text() and '1,200 cal' in P(1).locator('[data-a=ateBtn]').inner_text(),'with what it held')
    P(1).locator('[data-a=ateBtn]').tap(); a.w(1300); ok(on()=='Food' and 'Protein, '+short(d) in T(2),'the calories open that day on Food'); a.btn('Check-in',1300); ok('Weight today' in T(1),'the tab is always today'); months(back(d)); day(d).tap(); a.w(1200); P(1).locator('[data-a=didBtn]').tap(); a.w(1400); q=a.p.locator('[data-day="3"]'); ok(on()=='Lift' and 'Bench press' in q.inner_text() and abs(q.bounding_box()['x'])<1,'the workout opens that day on Lift'); a.shot()
    a.btn('Food',1300); a.btn('Lift',1300); q=a.p.locator('[data-day="0"]'); ok(abs(q.bounding_box()['x'])<1,'and Lift is back on today')
    # ---- a forgotten day, months, dragging
    a.btn('Check-in',1300); d=ago(40); months(back(d)); a.js("document.querySelector('[data-a=p1]').scrollTop=9999"); a.w(300); a.shot(); day(d).tap(); a.w(1300); R=P(1).locator('[data-a=five]'); R.scroll_into_view_if_needed(); b=R.bounding_box(); a.p.touchscreen.tap(b['x']+b['width']*.5,b['y']+25); a.w(800); ok(a.js("Store.day(%s).five"%(K%40))==3 and a.js("Store.day(%s).five"%(K%0)) is None,'rested 3 goes on that day')
    ok(b['x']+b['width']<=w-19,'all five numbers fit'); a.btn('Clear rested',500); ok(a.js("Store.day(%s).five"%(K%40)) is None,'and can be cleared')
    d=ago(70); months(back(d)-back(ago(40))); ok(a.p.get_by_role('button',name='Month before').is_disabled(),'stops at the oldest month'); ok(day(d).get_attribute('aria-label')==name(d)+', Rest day','a rest day says so'); e=ago(71); ok(e.month!=d.month or day(e).is_disabled(),'nothing before the first day')
    a.js("document.querySelector('[data-a=p1]').scrollTop=9999"); a.w(200); y=P(1).locator('[data-a=months]').bounding_box()['y']+120; n0=back(d); vis=lambda: a.js("[...document.querySelectorAll('[data-mon]')].filter(e=>getComputedStyle(e).visibility!='hidden').map(e=>+e.dataset.mon)")
    was=T(1).split('\n')[0]; a.drag(w-60,y,60,y); a.w(900); ok(vis()==[n0-1],'dragged a month on: %s'%vis()); a.drag(60,y,w-60,y); a.w(900); ok(vis()==[n0],'and back'); a.drag(60,y,w-60,y); a.w(900); ok(vis()==[n0],'and no further'); ok(T(1).split('\n')[0]==was,'dragging opens no day')
    a.btn('Trends',900); a.btn('Check-in',1300); ok(vis()==[0] and 'Weight today' in T(1),'next time it\'s this month again'); P(1).get_by_role('button',name='Day before').tap(); a.w(700); ok('Weight, '+short(ago(1)) in T(1),'the arrows still go a day at a time'); ok(vis()==[back(ago(1))],'and the calendar follows')
    ok(a.js("document.documentElement.scrollWidth<=innerWidth"),'nothing sticks out sideways'); a.sheet(OUT+'g40_%d.png'%w); ok(a.js('Store.pending()')==0,'all on the server')
    a.js("Object.keys(Store.data.works).forEach(k=>Store.dropWork(k));Object.keys(Store.data.days).forEach(k=>Store.setDay(k,Object.fromEntries(Object.keys(Store.data.days[k]).map(f=>[f,undefined]))))"); a.w(1500); errs(a); a.b.close()
  print('bad',ok.bad)
