# what makes a good day: how far along it is, from the first workout on, and what it's waiting for
from app import *
T=TODAY(); K=lambda i:(T-datetime.timedelta(days=i)).isoformat(); LIFTS=(('Bench press','chest'),('Lat pulldown','back'),('Squat','legs'),('Overhead press','shoulders'))
PUT="([d,w])=>{Object.keys(Store.data.works).forEach(k=>Store.dropWork(k));Object.keys(Store.data.days).forEach(k=>Store.setDay(k,{eat:undefined,bed:undefined,wake:undefined}));Object.keys(d).forEach(k=>Store.setDay(k,d[k]));w.forEach(x=>Store.setWork(x))}"
work=lambda i,n,m: {'id':K(i)+'-g','date':K(i),'name':'Mix','start':1,'done':True,'ex':[{'n':n,'t':n,'m':m,'kind':'load','sets':[{'w':100+(i*7)%15,'r':8,'l':1,'d':[]}]}]}
food=lambda i: {'eat':[{'n':'Meals','c':2300+i*37%400,'p':150+i*13%40,'k':250,'s':25,'u':50,'q':1}]}; slept=lambda i: {'bed':1380,'wake':1380+430+i*17%60}
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(350,640,0)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb); a.code('482915',1200); a.into(); a.w(500); P=a.p.locator('[data-a=p3]')
    def see(days,works):
        a.p.evaluate(PUT,[days,works]); a.w(1500); a.p.reload(); a.w(1500); a.btn('Trends',1500); t=P.inner_text().split('\n'); a.js("(()=>{const p=document.querySelector('[data-a=p3]');p.scrollTop=p.scrollHeight})()"); a.w(500); a.shot(); i=[x.startswith(('What makes','Good days')) for x in t].index(True); return ' '.join(t[i:i+4])
    # ---- lifting every day for 9 days on a 4-day split. No lift has been done 4 times, and it used to say 0 of 20
    t=see({K(i):food(i) for i in range(0,9)},[work(i,*LIFTS[i%4]) for i in range(0,9)]); ok('8 of 20 workouts with food logged the day before.' in t,'9 days in: %s'%t)
    b=P.locator('h2',has_text='What makes a good day').locator('xpath=following-sibling::div[1]/div'); r=b.bounding_box(); full=b.locator('xpath=..').bounding_box(); ok(abs(r['width']/full['width']-.4)<.01,'and the bar is as long')
    t=see({K(i):slept(i) for i in range(0,9)},[work(i,*LIFTS[i%4]) for i in range(0,9)]); ok('9 of 20 workouts with sleep logged the night before.' in t,'sleep counts too: %s'%t)
    t=see({},[work(i,*LIFTS[i%4]) for i in range(0,9)]); ok('It needs 20 workouts, with sleep logged the night before or food the day before.' in t,'nothing to compare with: %s'%t)
    # ---- plenty of workouts, but never the same lift 4 times
    t=see({K(i):food(i) for i in range(0,25)},[work(i,'Made up %d'%(i%9),'arms') for i in range(0,24)]); ok('Enough workouts. Now it needs the same lifts on 4 different days.' in t,'what it waits for then: %s'%t)
    t=see({K(i):food(i) for i in range(0,31)},[work(i,*LIFTS[i%4]) for i in range(0,30)]); ok('of 20' not in t and 'Enough' not in t and ('Nothing stands out' in t or 'Good days follow' in t),'and then it\'s there: %s'%t)
    a.p.evaluate(PUT,[{},[]]); a.w(1500); ok(a.js('Store.pending()')==0,'all on the server'); a.sheet(OUT+'good_days_%d.png'%w); errs(a); a.b.close()
  print('bad',ok.bad)
