# the bars on Food, and the week behind them: sliding between days, what each day's stack holds, both ways of sorting it, and closing it again
from app import *
ago=lambda i: str(TODAY()-datetime.timedelta(days=i))
F=dict(Eggs=dict(c=72,p=6,k=0,s=2,u=3),Bagel=dict(c=390,p=13,k=60,s=6,u=4),Rice=dict(c=205,p=4,k=45,s=0,u=0),Chicken=dict(c=640,p=52,k=60,s=5,u=12),Trail=dict(c=260,p=7,k=20,s=4,u=14),Beer=dict(c=150,p=2,k=13,s=0,u=0),Cola=dict(c=0,p=0,k=0,s=0,u=0),Old=dict(c=300,p=5))
NAME=dict(Trail='Trail mix',Chicken='Chicken burrito bowl with extra guacamole',Cola='Diet cola',Old='Leftovers')
eat=lambda *L: [dict(F[n],n=NAME.get(n,n),q=q) for n,q in L]
DAYS={0:eat(('Eggs',2),('Bagel',1)),1:eat(('Eggs',3),('Bagel',1),('Chicken',1),('Rice',.5),('Trail',1),('Cola',2),('Old',1)),2:eat(('Chicken',2),('Beer',2),('Rice',2)),3:eat(('Bagel',2),('Chicken',1)),5:eat(('Chicken',3)),8:eat(('Eggs',4),('Rice',3)),14:eat(('Bagel',1)),40:eat(('Chicken',2),('Rice',1))}
cal=lambda i: int(sum(e['c']*e['q'] for e in DAYS.get(i,[]))+.5); pro=lambda i: sum(e['p']*e['q'] for e in DAYS.get(i,[]))
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(375,667,0),(350,640,0)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb,init="document.addEventListener('DOMContentLoaded',()=>{const d=App.prototype.draw;App.prototype.draw=function(){window.APP=this;d.call(this)}})"); a.code('482915',1200); a.into()
    a.p.evaluate("d=>Object.keys(d).forEach(k=>Store.setDay(k,{eat:d[k]}))",{ago(i):e for i,e in DAYS.items()}); a.w(700); a.btn('Food',1200); before=a.js("JSON.stringify(Store.data.days)")
    P=a.p.locator('[data-a=p2]'); T=lambda: P.locator('h2').first.inner_text(); on=lambda: a.js('APP.state.cback'); short=lambda i: a.js("words('%s',{weekday:'short',month:'short',day:'numeric'})"%ago(i))
    bar=lambda i: a.js("(()=>{const e=document.querySelector('[data-eb=\"%d\"]');if(!e)return null;const b=e.getBoundingClientRect();return [b.left+b.width/2,b.height,b.right,getComputedStyle(e).backgroundColor,b.bottom]})()"%i)
    # ---- the bars
    a.shot(); ok(T()=='Protein today' and P.get_by_role('button',name='Day before').count()==0,'today, and no arrows'); n=a.js('APP.eatRoom().n'); top=max(pro(i) for i in range(n)); far=[(i,bar(i)[1],pro(i)/top*128) for i in range(1,n) if abs(bar(i)[1]-pro(i)/top*128)>1.5]; ok(7<=n<=10 and not far,'%d bars, each as tall as its protein %s'%(n,far)); ok(bar(0)[3]=='rgb(0, 0, 0)' and bar(1)[3]!='rgb(0, 0, 0)','today is the black one')
    num=a.js("(()=>{const b=document.querySelector('[data-a=prot]').getBoundingClientRect(),e=document.querySelector('[data-a=eatBars]').getBoundingClientRect(),g=document.querySelector('[data-a=rollP]');return [b.left,b.right,e.left+14,e.height,e.right]})()"); ok(num[1]<=num[2]+1 and num[3]>=44 and num[4]==w,'the number and the bars don\'t touch: %s'%num)
    y=bar(0)[4]-40; slide=lambda x,dx,yy=y,n=14: (a.drag(x,yy,x+dx,yy+2,n=n),a.w(700)); slide(200,-35); ok(on()==1 and T()=='Protein, '+short(1),'a slide of a finger\'s width goes a day back: '+T()); ok(a.js('!APP.state.wk'),'and nothing opens'); a.shot()
    slide(w-60,-120); ok(on()==5,'four more, from over the bars: %d'%on()); ok('Chicken' in P.locator('[data-meal]').first.inner_text(),'with what was eaten that day on top'); a.p.evaluate("document.querySelector('[data-a=p2]').scrollTop=0")
    for x,yy,what in ((70,100,'the big number'),(60,190,'the target under it'),(200,25,'the top line')): slide(x,62,yy); d1=on(); slide(x+62,-62,yy); ok(d1==3 and on()==5 and not a.js('!!APP.state.roll'),'the same from %s: %d, %d'%(what,d1,on()))
    a.p.evaluate("document.querySelector('[data-a=p2]').scrollTop=0"); a.drag(bar(3)[0],y+20,bar(3)[0]+3,y-140); a.w(700); ok(on()==5,'scrolling past the bars leaves the day alone'); a.p.evaluate("document.querySelector('[data-a=p2]').scrollTop=0"); a.w(300)
    # held past the left end it keeps going back
    a.T('Start',120,y); [(a.T('Move',120-k*11,y),a.w(16)) for k in range(1,11)]; e=on(); a.w(1300); a.shot(); a.T('End'); a.w(700); far=on(); ok(e in (8,9) and far>e+4 and bar(far) and w*.3<bar(far)[0]<w,'held at the edge of the screen it keeps going: %d, %d days back'%(e,far)); o=a.js('APP.oldest()'); ok(far<=o,'never past the first day')
    a.T('Start',150,y); a.w(40); a.T('Move',190,y); a.w(30); a.T('Move',240,y); a.w(60); mid=on(); a.T('Cancel'); a.w(700); ok(mid==far-3 and on()==far,'cut off, it goes back to the day it was on: %d, %d, %d'%(far,mid,on()))
    a.js('APP.pickEat(1)'); a.w(600); a.T('Start',60,y); [(a.T('Move',60+k*20,y),a.w(16)) for k in range(1,11)]; e=on(); a.T('Move',226,y); a.w(60); ok(e==0 and on()==1,'past today nothing builds up: turned back, it answers at once'); a.T('End'); a.w(600)
    a.btn('Food',1100); ok(on()==0 and T()=='Protein today' and bar(0)[2]<=w-18,'tapping Food again is today, with its bar in sight')
    a.js("Store.setApp({macros:{on:['c','p','k'],top:'c'}});APP.changed();APP.setState({})"); a.w(900); num=a.js("(()=>{const b=document.querySelector('[data-a=prot]').getBoundingClientRect(),e=document.querySelector('[data-a=eatBars]').getBoundingClientRect();return [b.right,e.left+14]})()"); a.p.locator('[data-a=eatBars]'); a.js("APP.pickEat(1)"); a.w(900); a.shot(); num=a.js("(()=>{const b=document.querySelector('[data-a=prot]').getBoundingClientRect(),e=document.querySelector('[data-a=eatBars]').getBoundingClientRect();return [b.right,e.left+14]})()"); ok(num[0]<=num[1]+1,'calories fit beside their bars too: %s'%num); a.js("Store.setApp({macros:undefined});APP.changed();APP.setState({})"); a.w(600)
    # ---- the week
    a.T('Start',bar(4)[0],y); a.w(60); a.T('End'); a.w(1300); W=a.p.locator('[data-a=week]'); ok(W.count()==1 and on()==1 and a.js("(APP.state.fr.meals||'order')")=='order','a tap anywhere on the bars opens the week, in order'); a.shot()
    full=lambda i: a.js("words('%s',{weekday:'long',month:'short',day:'numeric'})"%ago(i)); head=lambda: W.locator('h1').inner_text(); ok(head().startswith(full(1)[:12]),'on the same day: '+head())
    fat=int(sum((e.get('s',0)+e.get('u',0))*e['q'] for e in DAYS[1])+.5); carb=int(sum(e.get('k',0)*e['q'] for e in DAYS[1])+.5)
    tot=lambda k: a.js("(()=>{const d=document.querySelector('[data-tot=\"%s\"]'),y=d.getBoundingClientRect().top;return +[...d.children].filter(e=>e.firstElementChild&&e.getBoundingClientRect().width>2).map(e=>Math.round((y-e.firstElementChild.getBoundingClientRect().top)/d.getBoundingClientRect().height)).join('')})()"%k); seen=[tot(k) for k in 'cpkf']; ok(seen==[cal(1),int(pro(1)+.5),carb,fat],'its numbers: %s'%seen)
    blocks=lambda i: a.js("[...document.querySelectorAll('[data-wday=\"%d\"] [data-block-of]')].map(e=>{const b=e.getBoundingClientRect();return [e.dataset.blockOf,b.top,b.height,getComputedStyle(e).backgroundColor,b.width]}).sort((x,y)=>y[1]-x[1])"%i)
    names=[NAME.get(q,q) for q in ('Eggs','Bagel','Chicken','Rice','Trail','Cola','Old')]; B=blocks(1); ok([b[0] for b in B]==names,'first logged at the bottom: %s'%[b[0] for b in B]); col={b[0]:b[3] for b in B}
    YE,BL,OR,GR='rgb(255, 229, 0)','rgb(76, 147, 255)','rgb(255, 138, 92)','rgb(154, 154, 154)'; ok(col['Eggs']==YE and col['Bagel']==BL and col[NAME['Trail']]==OR and col['Rice']==BL and col[NAME['Chicken']]==YE and col['Diet cola']==GR and col['Leftovers']==GR,'coloured by what each is mostly, gray when it can\'t be told')
    ok(all(b[2]>=(20 if h<800 else 24) for b in B),'every block is tall enough to read'); ok(all(x[1]>=y_[1]+y_[2]-1 for x,y_ in zip(B,B[1:])),'none over another')
    bad=a.js("[...document.querySelectorAll('[data-wday=\"1\"] [data-name]')].filter(e=>{const b=e.getBoundingClientRect(),n=e.closest('[data-wday]').children[2].children[[...e.parentElement.parentElement.children].indexOf(e.parentElement)].getBoundingClientRect();return b.right>n.left-4||n.right>innerWidth||parseFloat(getComputedStyle(e).fontSize)<14}).map(e=>e.innerText)"); ok(not bad,'every name fits beside its calories, in letters you can read %s'%bad)
    t={i:sum(b[2] for b in blocks(i)) for i in (2,3,5)}; ok(abs(t[2]/t[3]-cal(2)/cal(3))<.05 and t[5]>t[2]*.9,'the closed days are as tall as their calories'); ok(all(20<b[4]<24 for b in blocks(3)),'and thin'); ok(blocks(4)==[],'a day with nothing has nothing')
    dim=lambda i: float(a.js("document.querySelector('[data-wday=\"%d\"]').children[0].style.opacity"%i)); ok(dim(1)==1 and dim(2)<.5,'the day that\'s open is the bright one')
    # sorted
    a.btn('By macro',900); a.shot(); B=blocks(1); ok([b[3] for b in B]==[YE]*2+[BL]*2+[OR]+[GR]*2,'by macro: protein, carbs, fat, then what can\'t be told'); ok(B[0][0]==NAME['Chicken'] and B[2][0]=='Bagel' and B[5][0]=='Leftovers','the biggest lowest in each'); ok([b[3] for b in blocks(2)]==[YE,BL,BL],'the other days too')
    # a tap on a food in the open day shows it, as it was that day
    SH=a.p.locator('[data-a=sheet]'); put=lambda n: a.js("(()=>{const r=document.querySelector('[data-a=weekDays]').getBoundingClientRect(),x=APP.stack.find(x=>x.e.n===%s),s=APP.spotOf(APP.state.cback);return [20+s.x+s.w/2,r.top+x.y+x.h/2]})()"%json.dumps(n))
    def food(n): a.p.touchscreen.tap(*put(n)); a.w(800)
    for n,want in (('Eggs',('216','18 g')),(NAME['Chicken'],('640','52 g')),('Rice',('103','2 g'))): food(n); t=SH.inner_text() if SH.count() else ''; ok(n in t and all(x in t for x in want) and a.js('!!APP.state.wk'),'a tap on %s shows it: %s'%(n,t.replace('\n',' ')[:90])); a.shot(); a.js('APP.closeSheet()'); a.w(700); ok(SH.count()==0 or a.js('!APP.state.sheet'),'and it closes'); ok(on()==1 and W.count()==1,'back on the same day')
    ok(a.js("JSON.stringify(Store.data.days)")==before,'looking changes nothing')
    # changed since, it still shows that day's numbers, and a new amount keeps them
    a.js("Store.setApp({meals:[{n:'Bagel',c:300,p:10,k:50,s:1,u:1,mix:[{n:'Dough',c:300,p:10,k:50,s:1,u:1,q:1}]}]});APP.changed();APP.setState({})"); a.w(300); food('Bagel'); t=SH.inner_text(); ok('390' in t and '300' not in t and 'Dough' not in t,'as it was that day, not as it is now')
    SH.get_by_role('button',name='0.5 servings more').tap(); a.w(200); SH.get_by_role('button',name='Save',exact=True).tap(); a.w(1200); e=a.js("Store.day('%s').eat.find(e=>e.n==='Bagel')"%ago(1)); ok(e['q']==1.5 and e['c']==390 and on()==1 and W.count()==1,'a new amount is saved on that day, with its own numbers: %s'%e)
    a.p.evaluate("([k,e])=>{Store.setDay(k,{eat:e});Store.setApp({meals:undefined});APP.changed();APP.setState({})}",[ago(1),DAYS[1]]); a.w(700); ok(a.js("JSON.stringify(Store.data.days)")==before,'and back')
    # sliding along the days
    G=a.js("(()=>{const r=document.querySelector('[data-a=weekDays]').getBoundingClientRect();return [r.top,r.height]})()"); yw=G[0]+G[1]*.6
    wide=lambda: [i for i in range(0,12) if a.js("(()=>{const e=document.querySelector('[data-wday=\"%d\"] [data-wgrow]');return !!e&&e.getBoundingClientRect().width>100})()"%i)]
    X=lambda i: a.js("20+APP.spotOf(%d).x+APP.spotOf(%d).w/2"%(i,i)); poke=lambda x: (a.T('Start',x,yw),a.w(50),a.T('End'),a.w(900)); poke(X(4)); ok(on()==2 and wide()==[2],'a tap left of the open day goes one day back, however far left: %d %s'%(on(),wide())); poke(X(3)); poke(X(4)); a.shot(); poke(X(0)); ok(on()==3,'and right of it one day on: %d'%on()); poke(X(5))
    a.T('Start',60,yw); seen=[]
    for k in range(1,41): a.T('Move',60+(w-110)*k/40,yw); a.w(14); seen.append(on())
    a.w(500); a.shot(); a.T('End'); a.w(700); ok(seen[0]==4 and seen==sorted(seen,reverse=True) and set(seen)=={0,1,2,3,4},'a slide starts from the day it\'s on and reaches today, one at a time: %s'%sorted(set(seen))); ok(wide()==[0],'today is open')
    s=w-120; a.T('Start',s,yw); [(a.T('Move',s-180*k/20,yw),a.w(16)) for k in range(1,21)]; e=on(); a.T('Move',6,yw); a.w(1500); a.T('End'); a.w(800); ok(e==6 and on()>7,'back the other way, and held at the edge it keeps going: %d, %d'%(e,on())); ok(a.js("(()=>{const o=APP.sp('wkOff').x,c=APP.state.cback;return Number.isInteger(o)&&c>=o&&c<o+7})()"),'and ends with the day in sight')
    # the top: sideways is the next day, down closes it
    c=on(); a.drag(120,90,260,93); a.w(600); ok(on()==c+1,'a swipe on the numbers: the day before'); a.drag(260,90,120,93); a.w(600); ok(on()==c,'and back')
    a.drag(200,90,206,130); a.w(600); ok(W.count()==1,'a little way down springs back'); a.drag(w/2,yw,w/2+4,min(h-10,yw+190)); a.w(900); ok(W.count()==0 and on()==c and T()=='Protein, '+short(c),'pulled down it closes, on the day you were looking at'); ok(bar(c) and w*.3<bar(c)[0]<w-18,'with its bar in sight'); a.shot()
    # opened again it's still by macro, also after the app is closed
    a.p.reload(); a.w(1600); a.btn('Food',1000); a.T('Start',bar(0)[0],y); a.w(60); a.T('End'); a.w(1200); ok(W.count()==1 and a.js("APP.state.fr.meals")=='macro','it remembers the order'); a.btn('In order',700); ok([b[0] for b in blocks(0)]==['Eggs','Bagel'],'and goes back'); a.btn('Close',900); ok(W.count()==0,'closed')
    # keys, and Reduce Motion
    a.p.locator('#food-day').focus(); a.p.keyboard.press('ArrowLeft'); a.w(400); ok(on()==1 and 'protein' in a.p.locator('#food-day').get_attribute('aria-valuetext'),'the arrow keys work: '+a.p.locator('#food-day').get_attribute('aria-valuetext'))
    ok(a.js("JSON.stringify(Store.data.days)")==before,'none of it changed anything logged')
    # a long day still fits
    a.p.evaluate("k=>Store.setDay(k,{eat:Array.from({length:24},(_,i)=>({n:'Snack number '+i,c:20+i*9,p:2,k:3,s:0,u:1,q:1}))})",ago(1)); a.w(600); a.js('APP.changed();APP.openWeek()'); a.w(1200); a.shot(); B=blocks(1); ok(len(B)==24 and min(b[1] for b in B)>=G[0]-1,'24 foods in one day still fit'); a.btn('Close',900)
    a.p.emulate_media(reduced_motion='reduce'); a.p.reload(); a.w(1500); a.btn('Food',600); a.js('APP.openWeek()'); a.w(300); a.js('APP.pickEat(3)'); a.w(200); ok(wide()==[3],'with Reduce Motion on it just changes'); a.js('APP.closeWeek()'); a.w(200); ok(W.count()==0,'and closes')
    a.sheet(OUT+'food_days_%d.png'%w); errs(a); a.p.evaluate("d=>d.forEach(k=>Store.setDay(k,{eat:undefined}))",[ago(i) for i in DAYS]); a.js("localStorage.clear()"); a.w(1200); a.b.close()
print('bad',ok.bad)
