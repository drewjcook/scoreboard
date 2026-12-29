# one person, two phones, one of them with no signal: nothing either of them logged goes missing
from app import *
OLDER="""(()=>{const k=Object.keys(localStorage).find(k=>localStorage.getItem(k).includes('"dirty"')),s=JSON.parse(localStorage.getItem(k));let n=0;
  for(const d of Object.values(s.dirty)){n+=!!d.k;delete d.k}const t=JSON.stringify(s);addEventListener('pagehide',()=>localStorage.setItem(k,t));return n})()"""
with sync_playwright() as pw:
    a=A(pw); a.code('482915',1200); a.into(); b=A(pw); b.code('482915',1800); b.into(); T=a.js("app0.now") if a.js("typeof app0!=='undefined'") else a.js("new Date(Date.now()-3*36e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10)")
    eat=lambda x: sorted(e['n'] for e in x.js("Store.day('%s').eat||[]"%T))
    add=lambda x,n: x.p.evaluate("([d,m])=>{Store.setDay(d,{eat:(Store.day(d).eat||[]).concat({...m,q:1})});Store.setApp({meals:[m].concat(Store.data.app.meals||[])})}",[T,{'n':n,'c':300,'p':20}])
    def seen(x): x.js("document.dispatchEvent(new Event('visibilitychange'))"); x.w(1500)
    add(a,'Oats'); a.w(1200); seen(b); ok(eat(b)==['Oats'],'breakfast is on both')
    b.x.set_offline(True); add(b,'Lunch'); b.w(300); add(a,'Dinner'); a.w(1200); b.p.reload(); b.w(1500); ok(eat(b)==['Lunch','Oats'],'no signal, closed and opened: lunch is still there')
    b.x.set_offline(False); b.w(500); seen(b); b.w(1500); seen(a); ok(eat(a)==['Dinner','Lunch','Oats']==eat(b),'both phones have all three: %s and %s'%(eat(a),eat(b)))
    ok(all(sorted(x['n'] for x in y.js('Store.data.app.meals'))==['Dinner','Lunch','Oats'] for y in (a,b)),'and so do the saved foods')
    # a bowl measured on each
    b.x.set_offline(True); b.js("Store.setApp({dishes:[{n:'Plate',w:10}]})"); a.js("Store.setApp({dishes:[{n:'Blue bowl',w:6.5,v:2.5}]})"); a.w(1200); b.x.set_offline(False); b.w(500); seen(b); b.w(1500); seen(a); ok(all(sorted(d['n'] for d in x.js('Store.data.app.dishes'))==['Blue bowl','Plate'] for x in (a,b)),'both phones have both bowls')
    # taking one off on one phone while the other changes another
    b.x.set_offline(True); b.js("Store.setDay('%s',{eat:Store.day('%s').eat.filter(e=>e.n!=='Oats')})"%(T,T)); a.js("Store.setDay('%s',{eat:Store.day('%s').eat.map(e=>e.n==='Dinner'?{...e,q:2}:e)})"%(T,T)); a.w(1200); b.x.set_offline(False); b.w(500); seen(b); b.w(1500); seen(a)
    ok(eat(a)==['Dinner','Lunch']==eat(b),'taken off on one: gone on both'); ok(all(x.js("Store.day('%s').eat.find(e=>e.n==='Dinner').q"%T)==2 for x in (a,b)),'changed on the other: changed on both')
    # food waiting to be sent when a phone updates from the version before this one, which didn't note which lines changed
    ok(a.js('Store.pending()')==0==b.js('Store.pending()'),'nothing waiting'); b.x.set_offline(True); add(b,'Snack'); b.w(500); ok(b.js(OLDER)>0,'something is waiting, the way it used to be kept'); b.p.reload(); b.w(1500); ok('Snack' in eat(b),'still there after the update')
    b.x.set_offline(False); b.w(500); seen(b); b.w(1500); seen(a); ok(eat(a)==['Dinner','Lunch','Snack'],'and it\'s sent: %s'%eat(a))
    errs(a); errs(b); print('bad',ok.bad)
