# the next set starts with the numbers of the one just logged, and the circles for reps left
from app import *
LAST="""(()=>{const s=(w,r)=>({w,r,l:null,warm:false,d:[],t:1}),d=new Date(Date.now()-5*864e5).toISOString().slice(0,10);
  Object.keys(Store.data.works).forEach(Store.dropWork);
  Store.setWork({id:d+'-t',date:d,name:'Chest and tri',start:Date.now()-5*864e5,done:true,ex:[{n:'Bench press',m:'chest',sets:[s(150,8),s(150,9),s(145,10)]}]})})()"""
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(350,640,0)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb); a.code('482915',1200); a.into(); a.w(400); a.js(LAST); a.w(900); a.p.reload(); a.w(1700)
    val=lambda: (a.js("+document.querySelector('#d-weight').value"),a.js("+document.querySelector('#d-reps').value"))
    sets=lambda: a.js("Object.values(Store.data.works).find(x=>!x.done).ex[0].sets.map(s=>[s.w,s.r,s.l])")
    def step(name,n): [a.btn(name,140) for _ in range(n)]; a.w(500)
    left=lambda: a.p.locator('[data-a=seg] [aria-pressed=true]').count()
    a.js("[...document.querySelectorAll('[data-a=p0] button')].find(b=>/Chest/.test(b.innerText)).click()"); a.w(2300); ok(val()==(150,8),'the first set starts where last time did: %s'%(val(),)); a.shot()
    # ---- the example: 155 for 6, and again
    step('5 pounds more',1); step('1 rep less',2); a.btn('1 reps left in the tank',500); ok(left()==1,'one rep left is picked'); a.btn('Log set 1',1500); ok(val()==(155,6),'logged 155 for 6, and the next set says so too: %s'%(val(),)); ok(left()==0,'but how many reps were left is asked again'); a.shot()
    a.btn('Log set 2',1500); ok(sets()==[[155,6,1],[155,6,None]] and val()==(155,6),'straight to the next one: %s'%sets())
    step('1 rep less',1); a.btn('Log set 3',1500); ok(val()==(155,5),'it follows the last set, not the first: %s'%(val(),))
    # ---- closed in the middle
    a.p.reload(); a.w(1800); ok(val()==(155,5),'the same after opening the app again'); a.shot()
    # ---- a drop belongs to its set
    a.btn('+ Drop',800); ok(val()[0]<155,'a drop is lighter'); a.btn('Log drop',1500); ok(val()==(155,5),'after a drop, the next set is the full weight again: %s'%(val(),))
    # ---- changing the first set leaves the next one alone, and deleting the last goes back one
    a.p.locator('[data-row]').first.tap(); a.w(700); step('1 rep more',1); a.btn('Save change',1500); ok(sets()[0][:2]==[155,7] and val()==(155,5),'changing set 1 leaves the next set alone')
    a.p.get_by_role('button',name='Edit set 3').first.tap(); a.w(700); a.btn('Delete',1500); ok(len(sets())==2 and val()==(155,6),'without set 3, it goes by set 2: %s'%(val(),)); a.shot()
    a.sheet(OUT+'next_%d.png'%w)
    # ---- a warm-up isn't a set to copy
    a.js("Store.dropWork(Object.values(Store.data.works).find(x=>!x.done).id)"); a.p.reload(); a.w(1700); a.js("[...document.querySelectorAll('[data-a=p0] button')].find(b=>/Chest/.test(b.innerText)).click()"); a.w(2300)
    a.btn('Warm-up',400); step('5 pounds less',4); a.btn('Log warm-up',1500); ok(val()==(150,8),'after a warm-up, set 1 starts where last time did: %s'%(val(),))
    # ---- reps left: picked, and picked again to clear it
    two=a.p.locator('[aria-label="2 reps left in the tank"]'); two.tap(); a.w(700); ok(left()==1,'picked'); two.tap(); a.w(900); ok(left()==0 and a.js("new DOMMatrix(getComputedStyle(document.querySelector('[data-a=disc]')).transform).a")==0,'and cleared, with nothing left of the disc')
    # iPhone rubs out part of a rounded border when something small moves inside it (Chrome doesn't), so the rings can't be borders
    ok(a.js("[...document.querySelectorAll('[data-a=seg] button')].every(b=>{const c=getComputedStyle(b);return c.borderTopWidth==='0px'&&/inset/.test(c.boxShadow)&&b.offsetWidth>=44})"),'the rings aren\'t borders')
    errs(a); a.b.close()
print('bad',ok.bad)
