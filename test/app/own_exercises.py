# your own exercises: weight, body weight or time, renamed everywhere, and taken off the list without losing a set
from app import *
works="Object.values(Store.data.works)"
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(350,640,0)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb); a.code('482915',1200); a.into(); a.w(500); D=a.p.locator('[data-a=sheet]'); T=lambda: D.inner_text()
    if w==402: a.js("Store.setApp({custom:[{n:'Cable squeeze',t:'Cable sque',m:'chest',kind:'load',w:20,r:10}]});Store.setWork({id:'2026-11-02-a',date:'2026-11-02',name:'Push',start:1,done:true,ex:[{n:'Cable squeeze',t:'Cable sque',m:'chest',kind:'load',sets:[{w:40,r:12,l:1,d:[]}]},{n:'Bench press',t:'Bench',m:'chest',kind:'load',sets:[{w:185,r:8,l:1,d:[]}]}]});Store.setWork({id:'2026-11-05-a',date:'2026-11-05',name:'Push',start:1,done:true,ex:[{n:'Cable squeeze',t:'Cable sque',m:'chest',kind:'load',sets:[{w:45,r:12,l:1,d:[]}]}]})"); a.w(900); a.p.reload(); a.w(1500)
    a.btn('Other',900); a.btn('Build a workout instead',600)
    def make(n,kind): a.p.locator('#new-exercise').fill(n); a.w(200); D.get_by_role('button',name=kind,exact=True).tap(); a.w(150); a.shot() if kind!='Weight' else None; a.dlg('Add',500)
    ok(D.get_by_role('button',name='Body weight',exact=True).count()==0,'nothing extra to look at until you type'); s=str(w); make('Ring hold '+s,'Time'); make('Ring dip '+s,'Body weight'); make('Pec thing '+s,'Weight')
    ok(a.js("Store.data.app.custom.slice(-3).map(x=>x.kind+x.w).join()")=='time0,body0,load20','kept as time, body weight and weight'); ok(a.p.locator('[data-ex]').count()==3,'all three are in today\'s workout'); a.shot()
    make('Ring Dip '+s,'Weight'); ok(a.js("Store.data.app.custom.filter(x=>x.n.toLowerCase()==='ring dip %s').length"%s)==1 and a.p.locator('[data-ex]').count()==3,'typing one you have doesn\'t make a second')
    # fixing one before it's used
    D.get_by_role('button',name='Edit Pec thing '+s).tap(); a.w(500); a.shot(); ok('Take it off the list' in T() and D.get_by_role('button',name='Time',exact=True).count()==1,'edit opens'); b=D.get_by_role('button',name='Save',exact=True).bounding_box(); ok(b['y']+b['height']<=h,'and fits')
    a.p.locator('#own-name').fill(''); a.dlg('Save',300); ok('name first' in T(),'no name: says so'); a.p.locator('#own-name').fill('bench PRESS'); a.dlg('Save',300); ok('already have one called Bench press' in T(),'a name that\'s taken: says so'); a.shot()
    a.p.locator('#own-name').fill('Side plank '+s); D.get_by_role('button',name='Time',exact=True).tap(); D.get_by_role('button',name='Core',exact=True).tap() if D.get_by_role('button',name='Core',exact=True).count() else None; a.w(200); a.dlg('Save',500); ok('Side plank '+s in T() and 'Pec thing' not in T(),'renamed in the list'); x=a.js("Store.data.app.custom.find(x=>x.n==='Side plank %s')"%s); ok(x and x['kind']=='time' and x['r']==45,'and timed now: %s'%x)
    a.dlg('Start with 3 exercises',2300); a.shot(); t=a.p.locator('[data-a=work]').inner_text(); ok('0:45' in t,'a timed one counts seconds'); a.p.get_by_role('button',name='Log set').first.tap(); a.w(1200)
    # while a workout is open, with a set in it
    a.p.get_by_role('button',name='Add, remove or reorder').tap(); a.w(800); D.get_by_role('button',name='Edit Ring hold '+s).tap(); a.w(500); ok(D.get_by_role('button',name='Time',exact=True).count()==0,'how it\'s counted can\'t change once there\'s a set'); a.p.locator('#own-name').fill('Long hold '+s); a.dlg('Save',500); a.dlg('Done',1300); a.shot()
    ok('Long hold '+s in a.p.locator('[data-a=work]').inner_text(),'the open workout has the new name'); a.w(700); ok(a.js(works+".some(w=>w.ex.some(x=>x.n==='Long hold %s'&&x.sets.length===1))"%s) and not a.js(works+".some(w=>w.ex.some(x=>x.n==='Ring hold %s'))"%s),'and so does what\'s saved, with its set')
    a.btn('Finish',2300); a.tap('[data-a=sum]',1400) if a.p.locator('[data-a=sum]').count() else None; a.p.reload(); a.w(1500)
    if w==402:
        a.btn('Other',900) if a.p.get_by_role('button',name='Other',exact=True).count() else None; a.btn('Build a workout instead',600); D.get_by_role('button',name='Edit Cable squeeze').tap(); a.w(500); a.p.locator('#own-name').fill('Cable fly low'); a.dlg('Save',600)
        ok(a.js(works+".filter(w=>w.ex.some(x=>x.n==='Cable fly low')).length")==2 and not a.js(works+".some(w=>w.ex.some(x=>x.n==='Cable squeeze'))"),'renamed in both old workouts'); ok(a.js(works+".find(w=>w.id==='2026-11-02-a').ex.map(x=>x.n+x.sets.length).join()")=='Cable fly low1,Bench press1','and nothing else in them changed')
        D.get_by_role('button',name='Edit Cable fly low').tap(); a.w(500); a.dlg('Take it off the list',600); ok('Cable fly low' not in T(),'off the list'); ok(a.js(works+".filter(w=>w.ex.some(x=>x.n==='Cable fly low'&&x.sets.length)).length")==2,'every set of it is kept'); a.dlg('Close',900); a.btn('Trends',900); ok('cable fly low' in a.p.locator('[data-a=p3]').inner_text().lower(),'and it\'s still on Trends'); a.shot()
    a.w(600); ok(a.js('Store.pending()')==0,'all on the server'); a.js("Object.keys(Store.data.works).forEach(k=>Store.dropWork(k))"); a.w(1200); a.sheet(OUT+'g31_%d.png'%w); errs(a); a.b.close()
  print('bad',ok.bad)
