# the foods someone usually has around now come first, under what they've had today. The time is kept when a food is logged, and older days only have an order
from app import *
T=TODAY(); K=lambda i:(T-datetime.timedelta(days=i)).isoformat()
F={n:dict(n=n,c=c,p=p,k=30,s=3,u=6) for n,c,p in (('Eggs and toast',306,16),('Rice bowl',740,62),('Salmon and potatoes',620,45),('Popcorn',150,3),('Birthday cake',420,5),('Iced coffee',90,2))}
CLOCK="(()=>{const D=Date;window.SHIFT=+(localStorage.getItem('shift')||0);window.Date=class extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+window.SHIFT)}static now(){return D.now()+window.SHIFT}}})()"
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(350,640,0)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb,init=CLOCK); a.code('482915',1200); a.into(); a.w(500)
    L=lambda: a.js("[...document.querySelectorAll('[data-meal]')].map(e=>e.dataset.meal)"); eat=lambda i=0: a.js("Store.day('%s').eat||[]"%K(i)); row=lambda n: a.p.locator('[data-meal="%s"]'%n)
    def shift(hh,mm): return a.js("(()=>{const t=new Date('%sT%02d:%02d');return t.getTime()-(Date.now()-window.SHIFT)})()"%(T.isoformat(),hh,mm))
    def at(hh,mm=0):   # the app, opened at that time of day
        a.js("localStorage.setItem('shift',%d)"%shift(hh,mm)); a.p.reload(); a.w(1500); a.btn('Food',1000)
    def put(days):
        a.p.evaluate("([m,d])=>{Object.keys(Store.data.days).forEach(k=>Store.setDay(k,{eat:undefined}));Store.setApp({meals:m});Object.keys(d).forEach(k=>Store.setDay(k,{eat:d[k]}))}",[list(F.values()),days]); a.w(1200)
    day=lambda *e: [{**F[n],'q':1,**({} if t is None else {'at':t})} for n,t in e]
    # ---- a week with times. The cake was once, last night, so by date alone it would be first
    put({K(i):day(('Eggs and toast',470+i*5),('Iced coffee',480),('Rice bowl',750-i*4),('Iced coffee' if i==9 else 'Salmon and potatoes',1140+i*3),*([('Birthday cake',1200)] if i==1 else [])) for i in range(1,8)})
    at(8); g=L(); a.shot(); ok(set(g[:2])=={'Eggs and toast','Iced coffee'} and len(g)==6,'at 8 in the morning: %s'%g[:3])
    at(12,30); g=L(); a.shot(); ok(g[0]=='Rice bowl','at half past 12: %s'%g[:3])
    at(19); g=L(); a.shot(); ok(g[:2]==['Salmon and potatoes','Birthday cake'],'at 7, the usual before what was had once: %s'%g[:3]); ok(g[-1]=='Popcorn','never eaten is last')
    at(15,45); g=L(); ok(g[-1]=='Popcorn' and sorted(g)==sorted(F),'in between, every food is there, by when it was last had: %s'%g)
    # ---- logging one keeps the time, and changing how much doesn't change it
    at(8,10); row('Eggs and toast').get_by_role('button',name='Add one portion').tap(); a.w(900); e=eat(); ok(len(e)==1 and 490<=e[0]['at']<=492,'the time is kept: %s'%e)
    at(12,30); g=L(); a.shot(); ok(g[:2]==['Eggs and toast','Rice bowl'],'what you had today stays on top, then the usual: %s'%g[:3]); row('Eggs and toast').get_by_role('button').first.tap(); a.w(900); a.p.locator('[data-a=sheet]').get_by_role('button',name='0.5 servings more').tap(); a.w(300); a.dlg('Save',1200); e=eat(); ok(e[0]['q']==1.5 and 490<=e[0]['at']<=492,'more of it keeps the first time: %s'%e)
    row('Eggs and toast').get_by_role('button').first.tap(); a.w(900); a.dlg('Edit this food',800); a.p.locator('#meal-c, #meal-cal, [id^=meal-c]').first.fill('320'); a.dlg('Save',1200); e=eat(); ok(e[0]['c']==320 and 490<=e[0].get('at',0)<=492,'so do new numbers: %s'%e)
    # ---- another day has no time, and is in the order it always was
    a.eatback(); g=L(); ok(g[0] in [x['n'] for x in eat(1)],'yesterday starts with what was eaten then: %s'%g[:3]); row('Popcorn').get_by_role('button',name='Add one portion').tap(); a.w(900); e=[x for x in eat(1) if x['n']=='Popcorn']; ok(len(e)==1 and 'at' not in e[0],'a day filled in later has no made-up time: %s'%e); a.btn('Food',900)
    # ---- left open since the morning
    put({K(i):day(('Eggs and toast',480),('Rice bowl',750),('Salmon and potatoes',1140)) for i in range(1,8)}); at(8); g=L(); a.js("(()=>{window.SHIFT+=11*36e5;document.dispatchEvent(new Event('visibilitychange'))})()"); a.w(700); n=L(); ok(g[0]=='Eggs and toast' and n[0]=='Salmon and potatoes','coming back 11 hours later: %s, then %s'%(g[0],n[0]))
    # ---- a log from before the time was kept
    put({K(i):day(('Eggs and toast',None),('Rice bowl',None),('Salmon and potatoes',None)) for i in range(1,5)}); first=[]
    for hh in (8,14,20): at(hh); first.append(L()[0])
    ok(first==['Eggs and toast','Rice bowl','Salmon and potatoes'],'older days go by their order: %s'%first)
    put({}); ok(a.js('Store.pending()')==0,'all on the server'); a.js("localStorage.removeItem('shift')"); a.sheet(OUT+'time_of_day_%d.png'%w); errs(a); a.b.close()
  print('bad',ok.bad)
