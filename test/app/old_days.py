# a past day shows everything that was done, on any phone, with its buttons where they can be tapped. And a new best on a lift that counts body weight
from app import *
NAMES=[('Pull-ups','back','body'),('Lat pulldown','back','load'),('T-bar row','back','load'),('Chest-supported row','back','load'),('Hammer curl','biceps','load'),('Barbell curl','biceps','load'),('Plank','abs','time')]
T=TODAY(); K=lambda i:(T-datetime.timedelta(days=i)).isoformat()
def work(i,name,n): return {'id':K(i)+'-a','date':K(i),'name':name,'start':1,'done':True,'ex':[{'n':x,'t':x,'m':m,'kind':k,'sets':[{'w':10 if k=='body' else 0 if k=='time' else 100,'r':8 if k!='time' else 60,'l':1,'d':[]}]*3} for x,m,k in NAMES[:n]]}
W=[(1,'Back and bi',6,None),(2,'Shoulders and abs',7,'Stairs'),(3,'Back',2,None),(4,'Pull',7,'Run'),(5,'Back and bi',1,None)]; H={6:'Hike'}
with sync_playwright() as pw:
  for w,h,st,sb in ((402,874,59,34),(375,667,20,0),(350,560,0,0)):
    print(w,h); a=A(pw,w=w,h=h,st=st,sb=sb); a.code('482915',1200); a.into(); a.w(400)
    if w==402:
        a.p.evaluate("([w,d])=>{w.forEach(x=>Store.setWork(x));Object.keys(d).forEach(k=>Store.setDay(k,d[k]))}",[[work(i,n,k) for i,n,k,_ in W],{**{K(i):{'bw':180,**({'cardio':[{'id':'c','k':c,'min':16,'d':74 if c=='Stairs' else 2}]} if c else {})} for i,_,_,c in W},K(6):{'cardio':[{'id':'h','k':'Hike','min':80,'d':3.9}]}}]); a.w(1200)
    a.p.reload(); a.w(1500)
    for i in range(1,7):
        a.p.locator('[data-day="%d"]'%(i-1)).get_by_role('button',name='Day before').tap(); a.w(650); a.shot(); P=a.p.locator('[data-day="%d"]'%i); t=P.inner_text()
        q=a.js("""(i)=>{const d=document.querySelector('[data-day="'+i+'"]'),p=d.children[1].getBoundingClientRect(),b=[...d.children[1].querySelectorAll('button')].map(e=>e.getBoundingClientRect());return {b:b.map(r=>r.bottom<=p.bottom&&r.right<=p.right&&r.height>=44),row:new Set(b.map(r=>Math.round(r.top))).size,wide:d.children[1].firstElementChild.scrollWidth<=d.children[1].firstElementChild.clientWidth}}""" .replace('(i)=>','(()=>').replace("'+i+'",str(i))+')()')
        ok(all(q['b']) and len(q['b'])>=1 and q['row']==1 and q['wide'],'day %d: every button is on the screen, in one row %s'%(i,q))
        if i<6:
            n=W[i-1][2]; c=W[i-1][3]; L=[x for x,_,_ in NAMES[:n]]+([c] if c else []); seen=[x for x in L if x+'\n' in t]; more=len(L)-len(seen)
            ok(('%d more'%more in t) if more else ' more' not in t,'day %d: %d of %d shown, and it says how many aren\'t'%(i,len(seen),len(L))); ok(c in seen,'cardio is always one of them') if c and w>350 else None
            if w==402: ok(not more,'on a big phone nothing is left out')
    if w==402:
        a.p.reload(); a.w(1500); a.btn('Other',900); a.btn('Build a workout instead',500); a.p.locator('[data-a=sheet]').get_by_role('button',name='Back',exact=True).last.tap(); a.w(400); a.dlg('Pull-ups',400); a.dlg('Start with 1 exercise',2200)
        a.p.get_by_role('button',name='Log set').first.tap(); a.w(1900); ok(a.p.locator('[data-a=pr]').count()==0,'the same pull-ups again: no fuss'); a.p.get_by_role('button',name='5 pounds more').tap(); a.w(300); a.p.get_by_role('button',name='5 pounds more').tap(); a.w(300); a.p.get_by_role('button',name='Log set').first.tap(); a.w(1500); a.shot()
        ok(a.p.locator('[data-a=pr]').count()==1 and 'best set yet on pull-ups' in a.p.locator('[data-a=pr]').inner_text() and 'New best, +20×' in a.p.locator('[data-a=pr]').get_attribute('aria-label'),'ten more on pull-ups is a new best'); a.w(2500); a.btn('2 reps left in the tank',500); a.p.get_by_role('button',name='Log set').first.tap(); a.w(1500); t=a.p.locator('[data-a=pr]'); ok(t.count()==1 and 'best yet on pull-ups, with 2 left in the tank' in t.inner_text(),'the same again with two left says why it counts'); a.shot(); a.w(2500); a.btn('Finish',1500)
    a.sheet(OUT+'g42_%d.png'%w); errs(a); a.b.close()
  print('bad',ok.bad)
