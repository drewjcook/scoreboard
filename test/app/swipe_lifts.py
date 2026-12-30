# swiping between lifts on Trends with a real finger: anywhere on the block, any thumb's way of doing it, and reading the graph only when it's meant
from app import *
import math,re
T=TODAY(); K=lambda i:(T-datetime.timedelta(days=i)).isoformat(); LIFTS=[('Bench press','chest'),('Squat','legs'),('Barbell row','back'),('Overhead press','shoulders'),('Barbell curl','arms')]   # the most logged comes first
works={}; days={}
for i in range(1,50,2): works[K(i)+'-a']={'id':K(i)+'-a','date':K(i),'name':'Mix','start':1,'done':True,'ex':[{'n':n,'t':n,'m':m,'kind':'load','sets':[{'w':100+20*j+(50-i)//4*2.5+(i*7+j*3)%4*5,'r':8,'l':1,'d':[]}]} for j,(n,m) in enumerate(LIFTS) if i<50-6*j]}
for i in range(60): days[K(i)]={'bw':round(170+(60-i)*.03+i%3*.3,1),**({'cardio':[{'id':'m%d'%i,'k':'Run','min':20+i%30,'d':2}]} if i%3==0 else {})}
PUT="([d,w])=>{Object.keys(d).forEach(k=>Store.setDay(k,d[k]));Object.values(w).forEach(x=>Store.setWork(x))}"
# every picture the phone shows: is the block always covered from side to side, and was a point ever up?
WATCH="""()=>{const f=()=>{const b=document.querySelector('[data-a=lifts]');if(b&&window.on){const r=[...b.querySelectorAll('[data-lift]')].map(e=>e.getBoundingClientRect()).sort((a,c)=>a.left-c.left),B=b.getBoundingClientRect();let x=B.left;r.forEach(q=>{if(q.left<=x+3.5)x=Math.max(x,q.right)});hole=Math.max(hole,B.right-x-3.5);const d=b.querySelector('[data-a=tDot]');if(d&&+getComputedStyle(d).opacity>.2)dot++;}requestAnimationFrame(f)};window.hole=0;window.dot=0;window.on=1;requestAnimationFrame(f)}"""
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(375,667,0),(350,640,0)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb); a.code('482915',1200); a.into(); a.w(500); a.p.evaluate(PUT,[days,works])
    for _ in range(60):
        if a.js('Store.pending()')==0: break
        a.w(500)
    a.p.reload(); a.w(1700); a.btn('Trends',1500); a.js(WATCH); P=a.p.locator
    lift=lambda: P('[data-a=tCap]').get_attribute('aria-label').split('.')[0]; words=lambda: P('[data-a=tCap]').inner_text().replace('\n',' '); at=lambda: [n for n,_ in LIFTS].index(lift()); top=lambda: a.js("document.querySelector('[data-a=p3]').scrollTop")
    Y=P('[data-a=lifts]').bounding_box()['y']; where={'number':(200,90),'words':(270,75),'range':(230,135),'graph':(220,240),'dates':(220,336)}; steps=lambda d,n=10,arc=0,rise=0:[(d*i/n,-arc*math.sin(math.pi*i/n)+rise*i/n) for i in range(1,n+1)]
    def go(x,y,path,ms=180,wait=700):
        a.T('Start',x,Y+y)
        for dx,dy in path: a.w(ms/len(path)); a.T('Move',x+dx,Y+y+dy)
        a.T('End'); a.w(wait)
    ok(lift()=='Bench press','starts on the one done most'); a.shot()
    # ---- the block goes with the finger, and the next lift is right beside it
    a.T('Start',300,Y+240); [(a.w(12),a.T('Move',300-10*i,Y+240)) for i in range(1,13)]; a.w(60); a.shot(); X=a.js("[...document.querySelectorAll('[data-lift]')].map(e=>Math.round(e.getBoundingClientRect().left)).sort((a,b)=>a-b)")
    ok(-122<=X[1]<=-90 and X[2]-X[1]==w+3,'it goes as far as the finger, with the next lift beside it: %s'%X); a.T('End'); a.w(700); ok(lift()=='Squat','letting go past a quarter turns it'); a.shot(); ok(a.js("document.querySelectorAll('[data-lift]:not([aria-hidden])').length")==1,'VoiceOver only has the one on the page')
    go(200,240,steps(130)); ok(lift()=='Bench press','and back')
    # ---- from anywhere on it, however the thumb goes
    for name,(x,y) in where.items():
        if w<402 and name not in ('range','graph'): continue   # the two that ever went wrong
        n=at(); go(x+40,y,steps(-150)); one=at()==(n+1)%5; go(x-60,y,steps(150)); two=at()==n; go(x+20,y,steps(-50,5),70); three=at()==(n+1)%5
        go(x+40,y,[(0,-4),(-3,-9)]+[(-15*i,-10-i) for i in range(1,11)]); four=at()==(n+2)%5; go(x+40,y,steps(-150,10,30)); five=at()==(n+3)%5; go(x+40,y,steps(-140,10,0,-60)); six=at()==(n+4)%5
        ok(all((one,two,three,four,five,six)),'from the %s: a swipe, back, a flick, setting off upward, a curve, a slant %s'%(name,(one,two,three,four,five,six)))
    ok(a.js('dot')==0 and top()==0,'no point came up and the page stayed put'); ok(P('[data-a=tHead] [data-drag] button').inner_text()=='8 weeks','the 8 weeks never changed')
    # ---- not far enough, changed their mind, or cut off
    n=at(); go(250,240,steps(-60)+[(-60,0)]*8,500); A1=at()==n; go(250,240,steps(-130)+[(-130+12*i,0) for i in range(1,7)],260); B1=at()==n; a.T('Start',300,Y+240); [(a.w(12),a.T('Move',300-18*i,Y+240)) for i in range(1,12)]; a.T('Cancel'); a.w(700); C1=at()==n
    ok(A1 and B1 and C1,'a short slow pull, flicking it back, and being cut off all leave it %s'%((A1,B1,C1),)); ok(a.js("Math.round(document.querySelector('[data-a=chart]').getBoundingClientRect().left)")==0,'and it settles exactly in place')
    # ---- quick ones after each other all count, and nothing is ever missing on the way
    n=at(); [go(300,200,steps(-140,5),50,70) for _ in range(3)]; a.w(800); ok(at()==(n+3)%5,'three quick flicks go three along'); [go(100,200,steps(140,5),50,70) for _ in range(4)]; a.w(800); ok(at()==(n-1)%5,'and four back, past the end and round'); ok(a.js('hole')<=0.5,'never a gap: %.1f'%a.js('hole'))
    # ---- picked from the list
    P('[data-a=tCap]').tap(); a.w(900); was=lift(); to='Barbell row' if was!='Barbell row' else 'Squat'; a.p.locator('[data-a=sheet]').get_by_text(to,exact=True).tap(); a.w(160); a.shot(); a.w(1200); ok(lift()==to,'picking one from the list goes to it'); n=at(); go(300,240,steps(-150)); ok(at()==(n+1)%5,'and the next one is the next in the row'); go(100,240,steps(150)); ok(at()==n,'and back'); ok(a.js('hole')<=0.5,'still never a gap')
    # ---- the graph: resting reads it, a tap shows one point, scrolling leaves it alone
    day=lambda s: bool(re.search(r'^best on [A-Z][a-z][a-z] \d+$',s)); t=words(); a.T('Start',90,Y+240); a.w(420); one=words(); a.shot(); a.T('Move',240,Y+246); a.w(150); two=words(); a.T('Move',300,Y+150); a.w(150); ok(day(one) and day(two) and one!=two,'resting on it reads it: %s, then %s'%(one,two)); ok(top()==0 and day(words()),'and the page stays still while it does'); a.T('End'); a.w(400); ok(words()==t and at()==n,'letting go puts it back, on the same lift')
    a.p.touchscreen.tap(200,Y+240); a.w(350); ok(day(words()),'a tap shows a point'); a.w(2100); ok(words()==t,'and it goes away'); a.p.touchscreen.tap(200,Y+240); a.w(300); go(300,240,steps(-150)); ok(at()==(n+1)%5 and not day(words()),'swiping straight after a tap turns it')
    a.js('dot=0'); go(200,300,steps(6,12,0,-190),190,900); y=top(); ok(y>80 and a.js('dot')==0,'scrolling from the graph scrolls (%d), and no point flashes up'%y)
    # ---- the other two graphs
    for sel,big in () if w<402 else (('[data-a=cardio] [role=img]','[data-a=cardio] h2'),('svg[aria-label^="7-day"]','[data-of=wt]')):
        a.js("(()=>{const p=document.querySelector('[data-a=p3]'),e=p.querySelector(%s);p.scrollTop+=e.getBoundingClientRect().top-innerHeight*.45})()"%json.dumps(sel)); a.w(300)
        b=P(sel).bounding_box(); y=b['y']+b['height']/2; t=P(big).inner_text(); s0=top(); seen=[]; a.T('Start',200,y); a.w(60); seen.append(P(big).inner_text()); [(a.w(14),a.T('Move',201,y-12*i)) for i in range(1,11)]; seen.append(P(big).inner_text()); a.T('End'); a.w(700); ok(set(seen)=={t} and abs(top()-s0)>50,'scrolling past %s leaves it alone'%big)
        a.js("(()=>{const p=document.querySelector('[data-a=p3]'),e=p.querySelector(%s);p.scrollTop+=e.getBoundingClientRect().top-innerHeight*.45})()"%json.dumps(sel)); a.w(300); b=P(sel).bounding_box(); y=b['y']+b['height']/2; a.T('Start',60,y); [(a.w(14),a.T('Move',60+12*i,y)) for i in range(1,8)]; a.w(100); one=P(big).inner_text(); a.T('End'); a.w(300); two=P(big).inner_text(); a.p.touchscreen.tap(100,y); a.w(250); three=P(big).inner_text(); a.w(2200); ok(one!=t and two==t and three!=t and P(big).inner_text()==t,'sliding along it and tapping it both read it')
    if w==402: # ---- two lifts, one lift, and a phone that asks for less movement
        a.js("document.querySelector('[data-a=p3]').scrollTop=0")
        for left in (2,1):
            a.js("(n=>{Object.values(Store.data.works).forEach(w=>Store.setWork({...w,ex:w.ex.slice(0,n)}));app0=1})(%d)"%left); a.w(1500); a.p.reload(); a.w(1700); a.btn('Trends',1300); a.js(WATCH); L=[lift()]; go(300,240,steps(-150)); L.append(lift()); go(300,240,steps(-150)); L.append(lift()); go(100,240,steps(150)); L.append(lift()); ok(L==(['Bench press','Squat','Bench press','Squat'] if left==2 else ['Bench press']*4),'with %d: %s'%(left,L)); ok(left==1 or a.js('hole')<=0.5,'and no gap')
        r=A(pw,w=w,h=h,sb=sb,reduced=True,state=a.x.storage_state()); r.w(600); r.into(); r.p.evaluate(PUT,[days,works]); r.w(1500); r.btn('Trends',900); n=r.p.locator('[data-a=tCap]').get_attribute('aria-label'); r.drag(300,Y+240,120,Y+240); r.w(200); ok(r.p.locator('[data-a=tCap]').get_attribute('aria-label')!=n and r.js("Math.round(document.querySelector('[data-a=chart]').getBoundingClientRect().left)")==0,'with Reduce Motion on it turns at once'); errs(r)
    a.sheet(OUT+'swipe_%d.png'%w); errs(a)
print('bad',ok.bad)
