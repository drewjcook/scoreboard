# the box on Food: long words wrap so all of them show, and past foods come up while you type, so Claude is only asked about new ones
from app import *
M=[('Chicken, rice, broccoli',{'g':410,'un':['plate','plates'],'sv':'the whole plate'}),('Eggs',{'g':50,'un':['egg','eggs']}),('Rice',{'g':158}),('Chicken nuggets',{'g':16,'un':['nugget','nuggets']}),('Toast with butter',{'g':40,'un':['slice','slices']}),('Onion rings',{'g':90}),('Hamburger',{'g':220}),('Turkey sandwich',{'g':250}),('Oat milk latte',{'g':350,'ml':1}),('Peanut butter',{'g':32}),('2 waffles and syrup',{})]+[('Food %d'%i,{}) for i in range(30)]
LONG='grilled chicken with rice, some broccoli and a little teriyaki sauce on top from the place by work'
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(375,667,0),(350,760,34)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb,scale=2 if w==402 else 1); a.code('482915',1200); a.into(); a.js("Net.post('key',{key:'sk-ant-api03-GOOD'+'x'.repeat(30)+'9Zq4'})"); a.w(900); asked=[]; a.p.on('request',lambda r: asked.append(json.loads(r.post_data)['text']) if r.url.endswith('/api/food') else None)
    a.p.evaluate("(m)=>{Store.setApp({meals:m})}",[{'n':n,'c':100,'p':10,'k':5,'s':1,'u':2,'sv':'1 serving',**x} for n,x in M]); a.w(900); a.p.reload(); a.w(1500); a.btn('Food',900)
    L=lambda: a.js("[...document.querySelectorAll('[data-meal]')].map(e=>e.dataset.meal)"); eat=lambda: {e['n']:e['q'] for e in a.js("Store.day('%s').eat||[]"%TODAY())}; I=a.p.locator('#food')
    box=lambda n: a.p.locator('[data-a=%s]'%n).bounding_box(); short=lambda: a.js("(()=>{const e=document.querySelector('#food');return e.scrollHeight-e.clientHeight})()"); sheet=lambda: a.p.locator('[data-a=sheet]').inner_text().replace('\n',' ')
    def typed(t): I.fill(t); a.w(120); return L()
    full=L(); one=I.bounding_box(); I.tap(); a.w(400); y=I.bounding_box()['y']; a.shot()
    # ---- it grows with what's in it
    I.type(LONG); a.w(200); b=I.bounding_box(); ok(I.input_value()==LONG,'typing goes on past the end of the line'); ok(b['height']>one['height']*1.4 and short()<=0,'and every word shows: %d high, %d hidden'%(b['height'],short())); ok(abs(b['y']-y)<2,'the box stays where it was'); a.shot()
    ok(box('meals')['y']>=b['y']+b['height'],'the list moves down with it'); ok(a.js("document.documentElement.scrollWidth<=innerWidth"),'nothing hangs off the side')
    typed(''); ok(I.bounding_box()['height']==one['height'],'empty, it\'s one line again')
    # ---- what you've had before, while you type
    g=typed(LONG); ok(g[0]=='Chicken, rice, broccoli' and set(g)=={'Chicken, rice, broccoli','Rice','Chicken nuggets'},'a long description finds the closest first: %s'%g)
    for t,n in (('chicken and rice with brocc',['Chicken, rice, broccoli']),('2 eggs and toast with butter',['Toast with butter','Eggs','Peanut butter']),('ham and cheese on rye',[]),('iced oat milk latte from the cafe',['Oat milk latte']),('big turkey sandwich with mayo',['Turkey sandwich'])): g=typed(t); ok(g==n,'"%s" finds %s'%(t,g))
    ok(typed('rice for')==['Rice','Chicken, rice, broccoli'] and typed('onion r')==['Onion rings'],'a filler word finds nothing by itself'); a.shot()
    # ---- a number in front goes with what's picked
    g=typed('3 eggs'); row=a.p.locator('[data-meal="Eggs"]'); ok(g==['Eggs'] and '3 eggs, 300 cal' in row.inner_text(),'"3 eggs" shows what 3 would be: %s'%row.inner_text().replace('\n',' ')); a.shot()
    a.p.get_by_role('button',name='Add this much').first.tap(); a.w(1200); ok(eat()=={'Eggs':3} and I.input_value()=='' and I.bounding_box()['height']==one['height'],'and one tap adds 3')
    typed('2 waffles'); ok(a.p.locator('[data-meal="2 waffles and syrup"]').inner_text().replace('\n',' ')=='2 waffles and syrup 100 cal, 10 g protein +','a number in the name isn\'t how many')
    typed('200 g ric'); a.p.get_by_role('button',name='How much Rice',exact=True).tap(); a.w(1000); ok('200 grams' in sheet().replace('  ',' ') or a.p.locator('#amount').input_value()=='200','opening it starts there too'); a.shot(); a.dlg('Close',900)
    typed('2 eggs'); a.p.get_by_role('button',name='How much Eggs',exact=True).tap(); a.w(1000); ok(a.p.locator('#amount').input_value()=='2' and 'Save' not in sheet(),'what\'s typed is more of it, not a change to what\'s logged'); a.dlg('Close',900)
    ok(not asked,'none of that asks Claude')
    # ---- the same words again are the same food
    def add(t,key=False):
        I.fill(t); a.w(80)
        if key: I.press('Enter'); a.w(1300)
        else: a.btn('Add',1300)
        return a.p.locator('#amount').input_value()
    a.js("Store.setApp({meals:Store.data.app.meals.filter(m=>m.n!=='Eggs')});Object.keys(Store.data.days).forEach(k=>Store.setDay(k,{eat:undefined}))"); a.w(900)
    n=add('3 fried  eggs\nin butter',key=True); ok(asked==['3 fried eggs in butter'] and n=='3','a new one goes to Claude, on one line: %s'%asked); a.dlg('Add',1200); ok(eat()=={'Eggs':3},'and is logged')
    ok(typed('fried eg')==['Eggs'],'it can be found by the words that were typed'); n=add('3 Fried eggs in butter'); ok(len(asked)==1 and n=='3' and 'Eggs' in sheet(),'the same words again are free'); a.dlg('Close',900)
    n=add('2 fried eggs in butter'); ok(len(asked)==1 and n=='2','and so is another number of them'); a.dlg('Close',900); add('200 g fried eggs in butter'); ok(len(asked)==2,'a weight of something counted is asked about'); a.dlg('Close',900); add('fried eggs in butter with cheese'); ok(len(asked)==3,'and so is anything more in it'); a.dlg('Close',900)
    a.js("Store.setApp({meals:[]});Object.keys(Store.data.days).forEach(k=>Store.setDay(k,{eat:undefined}))"); a.w(1200)
    a.sheet(OUT+'food_box_%d.png'%w); errs(a); a.b.close()
  print('bad',ok.bad)
