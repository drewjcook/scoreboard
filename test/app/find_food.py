# typing a food narrows the list, and one you've had before never goes to Claude again
from app import *
M=[('Eggs',{'g':50,'un':['egg','eggs']}),('Chicken burrito bowl',{'g':500}),('Chicken nuggets',{'g':16,'un':['nugget','nuggets']}),('Roast chicken and vegetables',{'g':400}),('Protein shake',{'un':['shake','shakes']}),('Berries',{'g':150}),('Cheeseburger',{'g':220}),('Jalape\u00f1o poppers',{}),('2% milk',{'g':240,'ml':1}),('Potatoes',{'g':170})]+[('Food %d'%i,{}) for i in range(30)]
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(350,640,0)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb); a.code('482915',1200); a.into(); a.w(500); asked=[]; a.p.on('request',lambda r: asked.append(r.url) if r.url.endswith('/api/food') else None)
    a.p.evaluate("(m)=>{Store.setApp({meals:m});Store.setDay(Object.keys(Store.data.days).sort().pop()||'2000-01-01',{})}",[{'n':n,'c':100,'p':10,'k':5,'s':1,'u':2,'sv':'1 serving',**x} for n,x in M]); a.w(900); a.p.reload(); a.w(1500); a.btn('Check-in',900)
    L=lambda: a.js("[...document.querySelectorAll('[data-meal]')].map(e=>e.dataset.meal)"); eat=lambda: {e['n']:e['q'] for e in a.js("(Object.keys(Store.data.days).sort().map(k=>Store.data.days[k].eat).filter(Boolean).pop())||[]")}; I=a.p.locator('#food')
    def typed(t): I.fill(t); a.w(120); return L()
    full=L(); I.tap(); a.w(400); y=I.bounding_box()['y']; ok(0<=y<30,'the box goes to the top, above the keyboard: %d'%y); a.shot()
    ok(sorted(typed('chick'))==['Chicken burrito bowl','Chicken nuggets','Roast chicken and vegetables'],'"chick" leaves the chicken'); ok(abs(I.bounding_box()['y']-y)<2,'and the box stays put'); a.shot(); ok(typed('chicken ro')==['Roast chicken and vegetables'],'every word counts, in any order')
    for t,n in (('2 egg','Eggs'),('egg','Eggs'),('berry','Berries'),('burger','Cheeseburger'),('jalapeno','Jalape\u00f1o poppers'),('200 g potato','Potatoes'),('2% m','2% milk')): g=typed(t); ok(g==[n],'"%s" finds %s'%(t,g))
    ok(typed('qqq')==[] and abs(I.bounding_box()['y']-y)<2,'nothing like it: an empty list, and nothing jumps'); a.shot(); ok(typed('2')==full and typed('')==full,'a number alone, or nothing, is the whole list')
    # ---- adding from what's left
    typed('nugg'); a.p.get_by_role('button',name='Add one portion').first.tap(); a.w(900); ok(eat().get('Chicken nuggets')==1 and I.input_value()=='' and L()[0]=='Chicken nuggets' and len(L())==len(full),'one tap adds it, and the whole list is back with it on top'); a.shot()
    typed('potat'); b=a.p.locator('[data-meal="Potatoes"] [data-drag]').bounding_box(); a.drag(b['x']+28,b['y']+22,b['x']+28,b['y']-60); a.w(1500); q=eat().get('Potatoes',0); ok(q>=1 and I.input_value()=='' and L()[0]=='Potatoes','so does rolling the number: %s'%q)
    # ---- Add, for something you've had before
    def add(t): I.fill(t); a.w(80); a.btn('Add',1200); return a.p.locator('[data-a=sheet]').inner_text().replace('\n',' ')
    t=add('3 eggs'); a.shot(); ok(t.startswith('Eggs') and '3 eggs' in t,'"3 eggs" opens Eggs at 3'); a.dlg('Add',1200); ok(eat().get('Eggs')==3,'and logs 3')
    t=add('100 g cheeseburger'); ok('Cheeseburger' in t and '100' in t and 'grams' in t,'"100 g cheeseburger" opens it at 100 grams'); a.shot(); a.dlg('Close',900)
    t=add('potato'); ok(t.startswith('Potatoes'),'one or many, the same food'); a.dlg('Close',900); t=add('half a protein shake'); ok('Protein shake' in t and '\u00bd' in t,'half of one'); a.dlg('Close',900); t=add('2% milk'); ok(t.startswith('2% milk') and '2% shakes' not in t,'a number that\'s part of the name'); a.dlg('Close',900)
    ok(not asked,'Claude was never asked'); t=add('chicken'); a.w(800); ok(len(asked)==1,'something new still goes to Claude'); a.dlg('Close',900); add('100 g protein shake'); a.w(600); ok(len(asked)==2,'and so does a weight for a food with none saved'); a.dlg('Close',900)
    a.js("Store.setApp({meals:[]});Object.keys(Store.data.days).forEach(k=>Store.setDay(k,{eat:undefined}))"); a.w(1200); a.sheet(OUT+'g41_%d.png'%w); errs(a); a.b.close()
  print('bad',ok.bad)
