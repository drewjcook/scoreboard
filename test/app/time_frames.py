# how far back each graph on Trends goes, the list of lifts, and the marks that show which one you're on. Every number is worked out again here
from app import *
import random
T=TODAY(); K=lambda i:(T-datetime.timedelta(days=i)).isoformat(); mean=lambda a:sum(a)/len(a)
R=random.Random(4); N=430; LIFTS=[('Bench press','chest'),('Squat','legs'),('Lat pulldown','back'),('Overhead press','shoulders')]+[('Made up %d'%i,('arms','abs','back')[i%3]) for i in range(16)]
days={}; works={}; moves={}
for i in range(N):
    d={'bw':round(170+(N-i)*.02+R.uniform(-.8,.8),1)}
    if i%9: d['eat']=[{'n':'Meals','c':2500+i,'p':150+i%40,'k':250+i%60,'s':25,'u':50,'q':1}]
    if i%6: d['st']={'d':80+i%30,'r':90+i%25,'c':230+i%50,'u':0,'a':6}; d['bed']=1380+i%50; d['wake']=1380+i%50+460
    if i%5==2: m={'id':'m%d'%i,'k':('Run','Bike')[i%2],'min':20+i%30,'d':round(2+i%4*.5,1)}; d['cardio']=[m]; moves[i]=m
    days[K(i)]=d
slept=lambda i: (i%30+i%25+i%50-50)/6 if i%6 else 0   # longer nights, stronger days: without a real link Trends shows no dots
for i in range(1,N,2):
    ex=[LIFTS[(i//2*3+j)%len(LIFTS)] for j in range(3)]; works[K(i)+'-a']={'id':K(i)+'-a','date':K(i),'name':'Mix','start':1,'done':True,'ex':[{'n':n,'t':n,'m':m,'kind':'load','sets':[{'w':round((100+(N-i)*.1+slept(i)+R.uniform(-4,4))/2.5)*2.5,'r':8,'l':1,'d':[]}]} for n,m in ex]}
pts={}
for w in sorted(works.values(),key=lambda w:w['date']):
    for x in w['ex']: pts.setdefault(x['n'],[]).append(((T-datetime.date.fromisoformat(w['date'])).days,x['sets'][0]['w']*(1+9/30)))
rnd=lambda v:int(v+.5)
def gain(n,back): a=[p for p in pts[n] if p[0]<=back]; a=a if len(a)>1 else pts[n][-2:]; return rnd(a[-1][1])-rnd(a[0][1])
BACK={'7 days':7,'8 weeks':56,'6 months':182,'1 year':365,'all time':9999,'All time':9999}
PUT="([d,w])=>{Object.keys(d).forEach(k=>Store.setDay(k,d[k]));Object.values(w).forEach(x=>Store.setWork(x))}"
def saved(a):
    for _ in range(60):
        if a.js('Store.pending()')==0: break
        a.w(500)
    ok(a.js('Store.pending()')==0,'the made-up days are saved'); a.p.reload(); a.w(1800)
with sync_playwright() as pw:
  # ---- three months in: no "All time", because a year already covers it
  a=A(pw,w=375,h=667,sb=0); a.code('482915',1200); a.into(); a.w(500); a.p.evaluate(PUT,[{k:d for k,d in days.items() if k>K(90)},{k:x for k,x in works.items() if x['date']>K(90)}]); saved(a); a.btn('Trends',1500); L=[]
  for i in range(5): L.append(a.p.locator('[data-a=tHead] [data-drag] button').inner_text()); a.p.get_by_role('button',name='Lift time range').first.tap(); a.w(600)
  ok(L==['8 weeks','6 months','1 year','8 weeks','6 months'],'three months in: '+', '.join(L)); a.shot(); a.sheet(OUT+'g40c.png'); errs(a); a.b.close()
  for w,h,sb in ((402,874,34),(350,640,0)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb); a.code('482915',1200); a.into(); a.w(500)
    if w==402: a.p.evaluate(PUT,[days,works])
    saved(a); a.btn('Trends',2000); a.shot()
    ok('Good sleep' in a.text(),'the link in the made-up log is found'); ok(a.js("[...document.querySelectorAll('[data-dot]')].length")>90,'lots of dots'); ok(a.js("[...document.querySelectorAll('[data-dot]')].every(e=>!e.getAnimations().length)"),'and every one is in place within two seconds')
    P=lambda q: a.p.locator('[data-a=p3] '+q); txt=lambda q: P(q).first.inner_text().replace('\n',' '); see=lambda q: a.p.evaluate("q=>{const e=document.querySelector('[data-a=p3] '+q),p=document.querySelector('[data-a=p3]');p.scrollTop+=e.getBoundingClientRect().top-p.getBoundingClientRect().top-10}",q)
    head=lambda: (lambda s:(-1 if s[0]=='\u2212' else 1)*int(s[1]))(a.js("""(()=>{const h=document.querySelector('[data-a=tNum]'),s=h.children[0].innerText.trim(),v=[...h.children].slice(1).filter(e=>parseFloat(getComputedStyle(e).width)>1).map(e=>{const m=new DOMMatrix(getComputedStyle(e.firstElementChild).transform);return Math.round(-m.m42/e.offsetHeight)}).join('');return [s,v]})()"""))
    # ---- the lift, at every length
    name=a.p.locator('[data-a=tCap]').get_attribute('aria-label').split('.')[0]; seen=[]
    for i in range(4):
        t=a.p.locator('[data-a=tHead] [data-drag] button').inner_text(); seen.append(t); a.w(500); ok(head()==gain(name,BACK[t]),'%s in %s: %d'%(name,t,head()))
        a.p.get_by_role('button',name='Time range').first.tap(); a.w(700)
    ok(seen==['8 weeks','6 months','1 year','all time'],'the lengths are '+', '.join(seen))
    b=a.p.locator('[data-a=tHead] [data-drag]').bounding_box(); a.drag(b['x']+30,b['y']+20,b['x']+30,b['y']-45,n=16); a.w(1300); t=a.p.locator('[data-a=tHead] [data-drag] button').inner_text(); ok(t!='8 weeks' and head()==gain(name,BACK[t]),'and it still rolls under a finger, to '+t)
    # ---- picking one from the list
    pips=lambda: a.js("(()=>{const e=[...document.querySelectorAll('[data-a=tHead]>div:first-child>span')].map(x=>x.getBoundingClientRect());return [e.length,e[e.length-1].right,e.findIndex(r=>r.width>30)]})()")
    n,right,at=pips(); ok(n==len(LIFTS) and right<=w-19,'a mark for all %d lifts, and they fit'%n); a.p.locator('[data-a=tCap]').tap(); a.w(900); a.shot(); L=a.js("[...document.querySelectorAll('[data-a=sheet] [aria-pressed]')].map(e=>e.innerText.split('\\n'))"); ok(sorted(x[0] for x in L)==sorted(n for n,_ in LIFTS),'the list has every lift')
    sh=lambda v:int(v.replace('\u2212','-').replace('+','').split(' ')[0]); ok(all(sh(v)==gain(n,BACK[t]) for n,v in L),'each with how far it went'); ok(a.js("[...document.querySelectorAll('[data-a=sheet] [aria-pressed]')].every(e=>e.offsetHeight>=44)"),'big enough to hit')
    ok(a.js("[...document.querySelectorAll('[data-a=sheet] [aria-pressed]')].map(e=>getComputedStyle(e).backgroundColor).filter((c,i,A)=>i&&c!==A[i-1]).length")<=8,'the same muscle together'); a.p.locator('[data-a=sheet] [aria-pressed]').last.tap(); a.w(1200); a.shot()
    ok(a.p.locator('[data-a=tCap]').get_attribute('aria-label').startswith(L[-1][0]) and head()==gain(L[-1][0],BACK[t]),'tapping one shows it: '+L[-1][0]); ok(pips()[2]>=0,'its mark is lit'); c=a.js("(()=>{const e=document.querySelector('[data-a=tCap]');return e.getBoundingClientRect().left+e.scrollWidth})()"); ok(c<=w,'its name fits: %d'%c)
    was=pips()[2]; a.drag(w-60,100,w-250,100); a.w(900); ok(pips()[2]!=was,'a swipe still goes to the next')
    # ---- the rest
    def each(k,check):
        see('[data-a=fr-%s]'%k); L=[]
        for i in range(5):
            t=a.p.locator('[data-a=fr-%s]'%k).inner_text()
            if t in L: break
            L.append(t); a.w(350); check(t,BACK[t]); a.p.locator('[data-a=fr-%s]'%k).tap(); a.w(500)
        b=a.p.locator('[data-a=fr-%s]'%k).bounding_box(); ok(b['height']>=44 and b['width']>=44 and b['x']+b['width']<=w,'big enough to hit'); return L
    def cardio(t,back):
        weeks=min(back,N); bars=a.js("[...document.querySelectorAll('[data-week]')].length"); s=txt('[data-a=cardio]')
        n={'8 weeks':8,'6 months':26,'1 year':53,'All time':31}[t]; wide=14 if t=='All time' else 7; run=[m for i,m in moves.items() if i<n*wide and m['k']=='Run']
        ok(bars==n,'cardio, %s: %d bars'%(t,bars)); ok('%d times, %.1f mi'%(len(run),sum(m['d'] for m in run)) in s,'and what they add up to'); ok('last %d days'%wide in s,'one bar is %d days'%wide)
    each('move',cardio); a.shot()
    b=P('[data-a=cardio] [role=img]').bounding_box(); a.T('Start',24,b['y']+60); a.w(300); s=txt('[data-a=cardio] h2'); a.T('End'); a.w(200); ok(' to ' in s,'a finger on the first bar says when: '+s)
    def avg7(i): v=[days[K(j)]['bw'] for j in range(i,i+7) if K(j) in days]; return mean(v) if len(v)>1 else None
    def weight(t,back):
        s=txt('[data-of=wt]')
        if t=='8 weeks': ok('lb a week' in s,'weight, 8 weeks: the pace'); return
        first=min(back,N)-1; by=avg7(0)-avg7(first if avg7(first) else first-1); g=float(s.split('lb since')[0].split()[-1].replace('\u2212','-')); ok(abs(g-by)<.11,'weight, %s: %.1f'%(t,g)); ok(words(first) in s,'since '+words(first))
    words=lambda i:(T-datetime.timedelta(days=i)).strftime('%b %Y'); each('wt',weight); a.shot()
    def day(t,back):
        L=[days[K(i)]['eat'][0] for i in range(1,min(back if back>7 else 21,N-1)+1) if 'eat' in days.get(K(i),{})]; L=L[:7] if back==7 else L; s=txt('[data-of=day]')
        ok('%s cal, over %s%d full days'%(format(rnd(mean([e['c'] for e in L])),','),'your last ' if back==7 else '',len(L)) in s and '%d g'%rnd(mean([e['p'] for e in L])) in s,'food, %s: %d days'%(t,len(L)))
    ok(each('day',day)==['7 days','8 weeks','6 months','1 year'],'an average day over a week and up')
    def night(t,back):
        L=[days[K(i)]['st'] for i in range(0,min(back if back>7 else 21,N-1)+1) if 'st' in days.get(K(i),{})]; L=L[:7] if back==7 else L; s=txt('[data-of=night]'); d=rnd(mean([x['d'] for x in L])); ok('%d tracked nights'%len(L) in s and '%d:%02d'%divmod(d,60) in s,'sleep, %s: %d nights'%(t,len(L)))
    each('night',night); a.shot(); ok(a.p.locator('[data-a=nights]').count()==0,'changing it doesn\'t open the nights'); g=each('good',lambda t,b: None); ok(g[0]=='All time','a good day starts from everything'); a.shot()
    # ---- it's remembered, on this phone
    a.p.locator('[data-a=fr-day]').tap(); a.w(500); t=a.p.locator('[data-a=fr-day]').inner_text(); a.p.reload(); a.w(1500); a.btn('Trends',1200); ok(t!='7 days' and a.p.locator('[data-a=fr-day]').inner_text()==t,'opened again, it\'s still '+t)
    # ---- every night of sleep
    see('[data-of=night]'); a.btn('Your average night',1500); S=lambda: a.p.locator('[data-a=nights]').inner_text().replace('\n',' '); cols=lambda: a.js("document.querySelectorAll('[data-col]').length"); a.shot(); ok('Last 2 weeks' in S() and 14<=cols()<=19,'two weeks of nights'); big=S().split(' ')[:4]
    a.tap('[data-a=fr-strip]',900); a.shot(); ok('Last 8 weeks' in S() and 56<=cols()<=61,'eight weeks'); a.tap('[data-a=fr-strip]',900); a.shot(); ok('Last 6 months' in S() and 26<=cols()<=30,'half a year, a bar a week'); ok(S().split(' ')[:4]==big,'the same night the whole time')
    b=a.p.locator('[data-a=nStrip]').bounding_box(); a.T('Start',w/2,b['y']+50); a.w(300); a.T('End'); a.w(500); ok(S().split(' ')[:4]!=big,'a finger still picks a night'); a.tap('[data-a=fr-strip]',900); ok('2 weeks' in S() or ' to ' in S(),'and round again'); ok(a.js("document.querySelectorAll('[data-col]').length>0 && [...document.querySelectorAll('[data-col]')].some(e=>getComputedStyle(e).backgroundColor==='rgb(255, 229, 0)')"),'with that night in sight'); a.shot()
    a.sheet(OUT+'g40_%d.png'%w); errs(a); a.b.close()
  print('bad',ok.bad)
