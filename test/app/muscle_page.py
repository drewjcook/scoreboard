# a tap on a muscle under Sets a week: which exercises its sets were, and when. Every number is worked out again here
from app import *
T=TODAY(); K=lambda i:(T-datetime.timedelta(days=i)).isoformat(); say=lambda i:(T-datetime.timedelta(days=i)); rnd=lambda v:'<1' if 0<v<.5 else str(int(v+.5))
S=lambda w,r,warm=False:{'w':w,'r':r,'l':1,'d':[],**({'warm':True} if warm else {})}
def work(i,ex,tag='a'): return {'id':K(i)+'-'+tag,'date':K(i),'name':'Mix','start':1,'done':True,'ex':[{'n':n,'t':n,'m':m,'kind':kind,'sets':sets} for n,m,kind,sets in ex]}
W=[]; ON={2:4,9:4,13:3,20:4,34:4,41:3,48:4,53:4}   # bench: how many days ago, and how many sets
for i,k in ON.items(): W.append(work(i,[('Bench press','chest','load',[S(45,10,True)]+[S(150+i%5*5,8-j%2) for j in range(k)])]))
for i in (9,20,37): W.append(work(i,[('Pec deck','chest','load',[S(140,12),S(145,11),S(150,10)]),('Lat pulldown','back','load',[S(120,10)]*4)],'b'))
W.append(work(9,[('Bench press','chest','load',[S(185,3),S(135,12)])],'c'))                       # a second workout that day
W.append(work(13,[('Dips','chest','body',[S(0,11),S(20,9)]),('Plank','abs','time',[S(0,65)])],'d'))   # body weight, with none ever logged
W.append(work(100,[('Incline barbell','chest','load',[S(115,8)]*6),('Squat','legs','load',[S(225,5)]*3)]))
DAYS={}   # what each exercise had on each day
for w in W:
    ago=(T-datetime.date.fromisoformat(w['date'])).days
    for x in w['ex']:
        if x['m']=='chest': DAYS.setdefault(x['n'],{}).setdefault(ago,[]).extend(s for s in x['sets'] if not s.get('warm'))
def want(back,age=101):
    weeks=max(7,min(back,age))/7; L={n:sum(len(s) for i,s in d.items() if i<back) for n,d in DAYS.items()}; L={n:k for n,k in L.items() if k}
    return rnd(sum(L.values())/weeks),[(n,rnd(k/weeks)) for n,k in sorted(L.items(),key=lambda q:(-q[1],q[0]))]
NUM="""q=>{const e=document.querySelector(q);return [...e.children].map(c=>{if(!c.firstElementChild)return c.textContent;if(parseFloat(getComputedStyle(c).width)<2)return '';return Math.round(-new DOMMatrix(getComputedStyle(c.firstElementChild).transform).m42/c.offsetHeight)}).join('')}"""   # what the rolling digits show
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(375,667,0),(350,640,0)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb); a.code('482915',1200); a.into(); a.w(500); P=a.p.locator; page=lambda: P('[data-a=muscle]').count()
    put=lambda L: a.p.evaluate("L=>L.forEach(x=>Store.setWork(x))",L)
    def fresh(): a.w(900); a.p.reload(); a.w(1500); a.btn('Trends',1500); P('[data-of=sets]').scroll_into_view_if_needed(); a.w(300)
    a.js("Object.keys(Store.data.works).forEach(k=>Store.dropWork(k));localStorage.removeItem('scoreboard-frames')"); put(W); fresh()
    row=lambda m: P('[data-of=sets] button[aria-label^="%s,"]'%m); big=lambda: a.p.evaluate(NUM,'[data-a=muBig]'); cap=lambda: P('[data-a=muCap]').inner_text().replace('\n',' ')
    rows=lambda: [tuple(x) for x in a.js("[...document.querySelectorAll('[data-ex]')].map(e=>{const [n,v]=e.children[0].children;return [n.textContent,v.lastChild.textContent,v.firstChild.textContent,+getComputedStyle(e).opacity]})")]
    # where each stack is on the screen: its left, its right, and how many blocks
    stacks=lambda n: a.p.evaluate("""n=>{const v=[...document.querySelectorAll('[data-ex]')].find(e=>e.dataset.ex===n).querySelector('svg'),b=v.getBoundingClientRect(),o={};(v.querySelector('path').getAttribute('d').match(/M[^M]+/g)||[]).forEach(q=>{const [,x,y,w,h]=q.match(/M(-?[\\d.]+) (-?[\\d.]+)h([\\d.]+)v([\\d.]+)/).map(Number);const t=o[x]=o[x]||[b.left+x,b.left+x+w,0,y,h];t[2]++;t[3]=Math.min(t[3],y)});return Object.values(o).sort((p,q)=>p[0]-q[0])}""",n)
    B=a.js("[...document.querySelectorAll('[data-of=sets] button[aria-label*=\"sets a week\"]')].map(e=>e.getBoundingClientRect().height)"); ok(min(B)>=44,'every row is tall enough to tap')
    # ---- opening: the same number as the row, and the same exercises it's made of
    n=row('Chest').inner_text().split('\n')[-1]; row('Chest').tap(); a.w(90); a.shot(); a.w(800); a.shot(); tot,L=want(56)
    ok(page()==1 and big()==tot==n,'opens on the row\'s own number: %s'%big()); ok(cap()=='sets a week over 8 weeks','and says what it is: '+cap()); ok([x[:2] for x in rows()]==L,'its exercises, most first: %s'%rows()); ok('Lat pulldown' not in P('[data-a=muscle]').inner_text() and 'Incline barbell' not in P('[data-a=muscle]').inner_text(),'nobody else\'s, and nothing older')
    s=stacks('Bench press'); ok([x[2] for x in s]==[len(DAYS['Bench press'][i]) for i in sorted(DAYS['Bench press'],reverse=True)],'a block for every set, oldest day first, no warm-ups: %s'%[x[2] for x in s])
    ok(all(x[0]>=19.5 and x[1]<=w-19.5 and x[3]>=-.01 for x in s) and all(q[0]-p[1]>1 for p,q in zip(s,s[1:])),'inside the page, and none touch'); mid=lambda i,n='Bench press': next((x[0]+x[1])/2 for x,d in zip(stacks(n),sorted((d for d in DAYS[n]),reverse=True)) if d==i)
    ok(a.js("[...document.querySelectorAll('[data-a=muscle] [data-ex]>div,[data-a=muCap]')].every(e=>{const r=e.getBoundingClientRect();return e.scrollWidth<=e.clientWidth+1&&r.right<=innerWidth-8})&&document.querySelector('[data-a=muBig]').getBoundingClientRect().right+4<=document.querySelector('[data-a=muCap]').getBoundingClientRect().left"),'every word fits'); b=P('[data-a=muFr]').bounding_box(); ok(b['height']>=44 and b['width']>=44,'the length is big enough to tap')
    Z=P('[data-a=muDays]').bounding_box(); y=Z['y']+Z['height']-20; day=lambda i: say(i).strftime('%A, %b ')+str(say(i).day) if say(i).year==T.year else say(i).strftime('%a, %b ')+str(say(i).day)+say(i).strftime(', %Y')
    # ---- a tap keeps a day: what was done, how much, and the best of it
    a.p.touchscreen.tap(mid(9),y); a.w(500); a.shot(); R={x[0]:x[1:] for x in rows()}
    ok(big()=='9' and cap()=='sets on '+day(9),'a tap says the day: %s %s'%(big(),cap())); ok(R['Bench press']==('170\u00d78','6 sets',1),'both workouts that day count: %s'%(R['Bench press'],)); ok(R['Pec deck'][:2]==('150\u00d710','3 sets'),'the best set: %s'%(R['Pec deck'],)); ok(R['Dips'][0]=='' and abs(R['Dips'][2]-.3)<.05,'what wasn\'t done that day steps back')
    a.w(2300); ok(big()=='9','it stays'); a.p.touchscreen.tap(mid(13),y); a.w(500); R={x[0]:x[1:] for x in rows()}; ok(big()=='5' and R['Dips'][:2]==('+20\u00d79','2 sets') ,'another day, with body weight never logged: %s'%(R['Dips'],)); a.p.touchscreen.tap(mid(13),y); a.w(500); ok(big()==tot,'the same day again goes back to the average')
    a.p.touchscreen.tap(mid(13),y); a.w(400); a.p.touchscreen.tap(60,90); a.w(400); ok(big()==tot and page()==1,'so does the big number')
    if w==375: a.sheet(OUT+'g60_%d.png'%w); errs(a); a.b.close(); continue   # between the other two in size, so only how it fits
    # ---- a finger slides from day to day, only ever on ones that have something, and lets go of them
    seen=[]; a.T('Start',22,y); a.w(30)
    for i in range(1,61): a.T('Move',22+(w-44)*i/60,y); a.w(14); seen.append(cap())
    a.w(300); last=cap(); a.shot(); a.T('End'); a.w(400); got=list(dict.fromkeys(x for x in seen if x.startswith('set'))); got=[x for x in got if 'week' not in x]; every=sorted({i for d in DAYS.values() for i in d if i<56},reverse=True)
    ok(got==['sets on '+day(i) for i in every],'a finger reads each of the %d days, and never an empty one'%len(every)); ok(last=='sets on '+day(2) and big()==tot,'and letting go is the average again')
    a.T('Start',mid(20),y); a.w(500); ok(cap()=='sets on '+day(20),'resting on one reads it too'); a.T('End'); a.w(300)
    # ---- the arrow keys do the same
    a.js("document.querySelector('#muscle-day').focus()"); a.p.keyboard.press('ArrowLeft'); a.w(300); ok(cap()=='sets on '+day(2),'an arrow key goes to the last day'); v=P('#muscle-day').get_attribute('aria-valuetext'); ok('Bench press, 4 sets, best' in v,'and says it: '+v); a.p.keyboard.press('ArrowRight'); a.w(300); ok(big()==tot,'and back')
    # ---- further back: weeks instead of days, and the same choice as on Trends
    a.tap('[data-a=muFr]',700); a.shot(); tot2,L2=want(182); ok(cap()=='sets a week over 6 months' and big()==tot2 and [x[:2] for x in rows()]==L2 and 'Incline barbell' in dict(L2),'six months: %s %s'%(big(),rows())); s=stacks('Bench press'); ok(all(q[0]-p[1]>.8 for p,q in zip(s,s[1:])),'none touch')
    x=(s[-1][0]+s[-1][1])/2; a.p.touchscreen.tap(x,y); a.w(400); a.shot(); wk=sum(len(v) for d in DAYS.values() for i,v in d.items() if i<7); ok(big()==str(wk) and cap().startswith('sets from ') and ' to ' in cap(),'a week at a time: %s %s'%(big(),cap())); a.tap('[data-a=muTop]',300)
    # ---- closing
    a.p.locator('[data-a=muscle]').get_by_role('button',name='Close').tap(); a.w(110); a.shot(); a.w(600); ok(page()==0 and '6 months' in P('[data-a=fr-sets]').inner_text(),'Close goes back, and Trends has the same length'); ok(row('Chest').inner_text().split('\n')[-1]==tot2,'and the same number')
    row('Chest').tap(); a.w(700); ok('6 months' in cap(),'open again'); a.drag(200,120,202,150,8,30); a.w(600); ok(page()==1 and abs(P('[data-a=muTop]').bounding_box()['y'])<1,'a small pull springs back'); a.drag(200,120,204,420); a.w(800); ok(page()==0,'a long one closes it')
    row('Chest').tap(); a.w(700); a.drag(200,y-60,204,y+20,5,8); a.w(100); a.drag(120,Z['y']+20,124,Z['y']+260); a.w(800); ok(page()==0,'pulling the lines down closes it too, when they all fit')
    a.btn('Trends',400) ; P('[data-of=sets]').scroll_into_view_if_needed(); a.w(200); row('Abs').tap(); a.w(700); ok(big()=='<1' and cap()=='sets a week over 6 months','less than one says so: '+big()); ok(rows()[0][:2]==('Plank','<1'),'and so does the exercise'); i=stacks('Plank')[0]; a.p.touchscreen.tap((i[0]+i[1])/2,Z['y']+40); a.w(400); ok(cap().startswith('set from') and rows()[0][1:3]==('1:05','1 set'),'one set, held: %s %s'%(cap(),rows()[0])); a.shot(); a.p.locator('[data-a=muscle]').get_by_role('button',name='Close').tap(); a.w(700)
    # ---- a shorter look that has nothing in it
    row('Legs').tap(); a.w(700); a.tap('[data-a=muFr]',500); a.tap('[data-a=muFr]',600); ok('No sets in the last 8 weeks.' in P('[data-a=muscle]').inner_text() and big()=='0' and '8 weeks' in cap(),'nothing in eight weeks says so'); a.shot(); a.p.locator('[data-a=muscle]').get_by_role('button',name='Close').tap(); a.w(900); ok(page()==0,'and still closes, with no bar to go back to')
    # ---- more exercises than fit: they scroll, and a finger going up and down never reads
    many=['Machine chest press','Cable fly','Incline dumbbell','Smith machine incline press with a pause','Push-ups','Decline press','Landmine press','Floor press','Svend press','Guillotine press']
    put([work(4+j%3,[(n,'chest','load',[S(1000.5 if j==3 else 60+j,12)]*(2+j%4))],'m%d'%j) for j,n in enumerate(many)]); fresh(); row('Chest').tap(); a.w(800); a.shot(); D=P('[data-a=muDays]'); f=D.evaluate("e=>[e.scrollHeight,e.clientHeight]"); ok(f[0]>f[1]+40,'they scroll: %s'%f); ok(D.evaluate("e=>[...e.querySelectorAll('[data-ex]')].some(x=>{const r=x.getBoundingClientRect(),b=e.getBoundingClientRect().bottom;return r.top<b-15&&r.bottom>b+15})"),'half of one shows there are more')
    a.T('Start',200,Z['y']+Z['height']-60); C=set()
    for i in range(1,16): a.T('Move',201,Z['y']+Z['height']-60-i*14); a.w(16); C.add(cap())
    a.T('End'); a.w(500); ok(D.evaluate("e=>e.scrollTop")>60 and C=={'sets a week over 8 weeks'},'scrolling only scrolls'); ok(page()==1,'and doesn\'t close it')
    D.evaluate("e=>e.scrollTop=9999"); a.w(200); a.p.touchscreen.tap(mid(41),Z['y']+60); a.w(400); a.shot(); ok(cap()=='sets on '+day(13) and any(x[0]=='Dips' and x[3]==1 for x in rows()),'a tap only reads a day that\'s on the screen: '+cap()); ok(a.js("[...document.querySelectorAll('[data-ex]')].every(e=>{const [n,v]=e.children[0].children,p=n.getBoundingClientRect(),q=v.getBoundingClientRect();return p.right<=q.left&&q.right<=innerWidth-19})"),'long names and heavy sets never meet')
    a.p.locator('[data-a=muscle]').get_by_role('button',name='Close').tap(); a.w(700); a.sheet(OUT+'g60_%d.png'%w); errs(a); a.b.close()
  # ---- with Reduce Motion on, nothing moves and everything still works
  a=A(pw,reduced=True); a.code('482915',1200); a.into(); a.w(500); a.btn('Trends',900); a.p.locator('[data-of=sets] button[aria-label^="Chest,"]').tap(); a.w(200); ok(a.p.locator('[data-a=muscle]').count()==1,'Reduce Motion: opens'); a.p.locator('[data-a=muscle]').get_by_role('button',name='Close').tap(); a.w(200); ok(a.p.locator('[data-a=muscle]').count()==0,'and closes'); errs(a); a.b.close()
  print('bad',ok.bad)
