# a lift can be put down without finishing: a bar above the tabs, the rest of the app as usual, and everything as it was on the way back
from app import *
INIT="""(()=>{const n=Date.now.bind(Date);window.later=(s)=>sessionStorage.setItem('late',(+sessionStorage.getItem('late')||0)+s*1000);Date.now=()=>n()+(+sessionStorage.getItem('late')||0);
  let v='visible';Object.defineProperty(document,'visibilityState',{get:()=>v});window.see=(x)=>{v=x;document.dispatchEvent(new Event('visibilitychange'))};
  addEventListener('DOMContentLoaded',()=>{const r=App.prototype.renderVals;App.prototype.renderVals=function(){window.ME=this;return r.call(this)}})})()"""
SEEN="(n)=>{const e=document.querySelector('[data-a='+n+']');if(!e||e.closest('[aria-hidden=true]')||getComputedStyle(e).visibility==='hidden')return false;const r=e.getBoundingClientRect();return r.top<innerHeight-20&&r.bottom>20&&+getComputedStyle(e).opacity>.5}"
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(375,667,0),(350,640,0)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb,init=INIT); a.code('482915',1200); a.into(); a.w(500)
    def clean(): a.js("Object.keys(Store.data.works).forEach(Store.dropWork);Store.setApp({dur:undefined,ownDays:undefined,custom:undefined,split:undefined,meals:undefined});Object.keys(Store.data.days).forEach(k=>Store.setDay(k,{eat:undefined}))"); a.w(900); a.js("sessionStorage.removeItem('late')"); a.p.reload(); a.w(1700)
    clean()
    up=lambda: a.p.evaluate(SEEN,'page'); down=lambda: a.p.evaluate(SEEN,'miniGo') and not up()
    say=lambda: a.p.locator('[data-a=miniGo]').get_attribute('aria-label') if a.p.locator('[data-a=miniGo]').count() else ''
    row=lambda: a.js("(()=>{const s=ME.state;return [ME.EX[s.ex].n,s.w,s.r,s.l,s.warm,s.drop,JSON.stringify(s.edit),(s.log[s.ex]||[]).length].join(' ')})()")
    block=lambda n: a.js("[...document.querySelectorAll('[data-a=p0] [data-block]')].find(b=>/%s/.test(b.innerText)).click()"%n)
    mid=lambda n: (lambda q:(q['x']+q['width']/2,q['y']+q['height']/2))(a.p.locator('[data-a=%s]'%n).bounding_box())
    log=lambda: (a.p.locator('[data-a=log]').tap(),a.w(1300))
    def goto(i): a.p.locator('[data-a=tabs] button').nth(i).tap(); a.w(900)
    def drop(): a.tap('[data-a=tuck]',900)
    def pick(): a.tap('[data-a=miniGo]',900)
    # ---- nothing logged yet: the numbers that were dialed in are still there
    block('Chest'); a.w(2200); ok(up() and not a.p.locator('[data-a=mini]').count(),'a lift, no bar')
    q=a.p.locator('[data-a=tuck]').bounding_box(); ok(q['width']>=44 and q['height']>=44,'the arrow is big enough to tap: %dx%d'%(q['width'],q['height'])); f=a.p.locator('[data-a=finish]').bounding_box(); ok(f['x']-(q['x']+q['width'])>=24,'and well away from Finish: %d'%(f['x']-q['x']-q['width'])); a.shot()
    a.btn('5 pounds more',300); a.btn('1 rep more',300); a.btn('2 reps left in the tank',400); was=row(); drop()
    ok(down(),'down to the bar'); ok(a.js("document.querySelector('[data-a=work]').ariaHidden==='true'&&getComputedStyle(document.querySelector('[data-a=work]')).opacity")=='0','the lift itself is out of the way'); ok(say().endswith('Set 1') and 'rest' not in say(),'it says what you\'re on: '+say()); a.shot()
    b=a.p.locator('[data-a=miniGo]').bounding_box(); t=a.p.locator('[data-a=tabs]').bounding_box(); ok(b['height']>=44 and b['y']+b['height']<t['y'] and t['y']+t['height']<h,'it sits right above the tabs')
    pick(); ok(up() and row()==was,'and back, exactly as it was: '+row()); ok(a.js("Object.keys(Store.data.works).length")==0,'nothing was saved that wasn\'t logged')
    # ---- resting: the time goes on, on every page
    log(); a.js('later(60)'); a.w(400); a.btn('5 pounds more',300); a.btn('Warm-up',300); was=row(); drop()
    ok('Warm-up, 1:5' in say(),'the time left: '+say()); a.shot(); full=lambda: a.js("(()=>{const e=document.querySelector('[data-a=miniGo] span');return e.getBoundingClientRect().width/e.offsetWidth})()"); ok(0.55<full()<0.72,'two thirds of the color is left: %.2f'%full())
    goto(2); ok(down(),'still there on Food'); a.shot()
    a.js("Store.setApp({meals:[{n:'Test oats',c:300,p:10}].concat(Array.from({length:30},(_,i)=>({n:'Test food '+i,c:100+i,p:5})))});ME.changed();ME.menuAt=null;ME.setState({})"); a.w(500)
    def low(p,sel): return a.js("(()=>{const s=document.querySelector('[data-a=%s]');s.scrollTop=1e6;const e=[...s.querySelectorAll('%s')].filter(e=>e.getBoundingClientRect().height>0).pop();return Math.round(document.querySelector('[data-a=miniGo]').getBoundingClientRect().top-e.getBoundingClientRect().bottom)})()"%(p,sel))
    n=low('p2','button'); ok(n>=0,'the last food can be scrolled clear of the bar: %d'%n); a.w(200); a.shot(); a.js("document.querySelector('[data-a=p2]').scrollTop=0")
    a.p.locator('[data-a=p2]').get_by_text('Test oats',exact=False).first.tap(); a.w(800); a.dlg('Add',1100); ok(down() and a.js("(Store.day(ME.now).eat||[]).length")==1,'food is logged as usual'); a.shot()
    goto(1); ok(down() and 'Chest and tri' in a.p.locator('[data-a=p1]').inner_text() and 'No workout yet' not in a.p.locator('[data-a=p1]').inner_text(),'Check-in knows there\'s one going'); n=low('p1','button'); ok(n>=0,'its end is clear too: %d'%n); a.w(200); a.shot()
    a.p.locator('[data-a=p1]').get_by_role('button',name='Chest and tri',exact=False).first.tap(); a.w(900); ok(up() and row()==was,'and takes you back to it'); drop()
    goto(3); n=low('p3','button'); ok(down() and n>=0,'and Trends: %d'%n); a.w(200); a.shot(); goto(0)
    # ---- rest ends while it's down
    a.js('later(119)'); a.w(1700); ok('rest is over' in say() and a.p.locator('[data-a=miniO]').inner_text()=='Go','it says Go'); a.w(900); a.shot(); pick(); ok(up() and row()==was and 'Rest is over' in a.p.locator('[data-clock]').get_attribute('aria-label'),'and so does the lift'); a.btn('Warm-up',300)
    # ---- by finger, both ways
    x,y=mid('head'); y=max(30,y); x=60
    a.drag(x,y,x,y+30,wait=20); a.w(900); ok(up() and not a.p.locator('[data-a=mini]').count(),'a small pull down springs back')
    a.T('Start',x,y); [(a.T('Move',x,y+i*14),a.w(16)) for i in range(1,21)]; a.w(60); top=a.js("document.querySelector('[data-a=work]').getBoundingClientRect().top"); ok(abs(top-280)<4,'it follows the finger: %d of 280'%top); a.shot(); a.js("see('hidden')"); a.w(100); a.js("see('visible')"); a.w(800); ok(up(),'cut off halfway, nothing changes'); a.T('Cancel')
    log(); n0=row(); a.drag(x,y,x,y+h*0.45); a.w(900); ok(down(),'pulled down, it goes'); a.shot()
    bx,by=mid('miniGo'); a.drag(bx,by,bx,by-20,wait=20); a.w(900); ok(down(),'a small lift falls back'); a.T('Start',bx,by); [(a.T('Move',bx,by-i*14),a.w(16)) for i in range(1,16)]; a.w(60); a.shot(); a.T('Cancel'); a.w(900); ok(down(),'cut off on the way up, it stays down')
    a.drag(bx,by,bx,by-h*0.4); a.w(900); ok(up() and row()==n0,'pulled up, it\'s back'); a.shot(); a.drag(x,y,x+90,y+4); a.w(700); ok(up() and row()!=n0,'sideways up there still changes exercise'); a.drag(x+90,y,x,y+4); a.w(700)
    a.tap('[data-a=tuck]',90); a.p.evaluate("ME.tuck(false)"); a.w(1000); ok(up() and a.p.locator('[data-a=log]').is_visible(),'turned round halfway'); drop()
    # ---- quick fingers: Finish while it's still settling
    keep=a.js("JSON.stringify(ME.work)"); pick(); drop(); a.tap('[data-a=miniGo]',330); a.p.locator('[data-a=finish]').tap(); a.w(2600); a.btn('Back to days',1400); t=a.p.locator('[data-a=tabs]').bounding_box(); ok(t['y']+t['height']<h and not a.p.locator('[data-a=mini]').count() and a.js("Object.values(Store.data.works).length===1&&Object.values(Store.data.works)[0].done"),'Finish right after the tap: finished, and the tabs are there')
    a.p.evaluate("(k)=>{const w=JSON.parse(k);w.upd=Date.now();Store.setWork(w);ME.changed();ME.resume()}",keep); a.w(1200); ok(up(),'(opened again for the rest of this)'); n0=row(); drop()
    # ---- one lift at a time
    block('Back'); a.w(1000); ok(up() and row()==n0,'another day takes you back to the one that\'s going'); drop()
    # ---- a workout from another day can still be put right, and the lift waits
    a.js("""(()=>{const k=Stats.key(Stats.num(ME.now)-1);Store.setWork({id:k+'-old',date:k,name:'Legs',start:1,done:true,ex:[{n:'Squat',t:'Squat',m:'legs',kind:'load',sets:[{w:200,r:8,l:1,d:[]}]}]});ME.changed();ME.setState({})})()"""); a.w(600); left=say()
    a.p.locator('[data-day="0"]').get_by_role('button',name='Day before').tap(); a.w(900); P=a.p.locator('[data-day="1"]'); e=P.get_by_role('button',name='Edit workout'); ok(e.bounding_box()['y']+48<=a.p.locator('[data-a=miniGo]').bounding_box()['y'],'its buttons are above the bar'); a.shot(); e.tap(); a.w(1300)
    ok('Squat' in a.text() and not a.p.locator('[data-a=tuck]').count(),'yesterday\'s opens, with no arrow'); ok(not down(),'and no bar on top of it'); a.shot(); a.js('later(30)'); log(); a.btn('Done',1300); ok(down() and a.js("ME.work.name")=='Chest and tri','then the lift is still there: '+say()); a.shot()
    P.get_by_role('button',name='Day after').tap(); a.w(700); pick(); ok(up() and row()==n0 and a.js("ME.t0")>0,'as it was: '+row()); T=a.p.locator('[data-clock]').get_attribute('aria-label'); ok('Rest timer, 2:' in T or 'Rest timer, 1:' in T,'with the same rest: '+T); a.shot()
    ok(a.js("Object.values(Store.data.works).find(w=>w.name==='Legs').ex[0].sets.length")==2,'yesterday kept its change'); drop()
    a.p.locator('[data-day="0"]').get_by_role('button',name='Day before').tap(); a.w(800); a.p.locator('[data-day="1"]').get_by_role('button',name='Day before').tap(); a.w(800); a.p.locator('[data-day="2"]').get_by_role('button',name='Log workout').tap(); a.w(900); a.p.locator('[data-past="Push"]').tap(); a.w(2300); ok('Push' in a.js("ME.work.name") and up(),'a forgotten day can be filled in'); a.btn('Done',1300); ok(down() and a.js("ME.work.name")=='Chest and tri','and the lift is still there'); goto(1); goto(0)
    if w==402:
      # ---- renaming one of your own exercises, and the app being closed
      a.js("Store.setApp({custom:[{n:'Test press machine',t:'Test press',m:'chest',kind:'load',w:50,r:10}]});ME.changed();ME.setState({})"); pick(); a.btn('Add, remove or reorder exercises',900); a.dlg('Test press machine',500); a.p.locator('[data-a=sheet]').get_by_role('button',name='Done',exact=True).first.tap(); a.w(1300); log(); ok('Test press machine' in row(),'one of your own'); drop(); ok('Test press machine, Set 2' in say(),say()); a.shot()
      a.js("ME.editOwn('Test press machine')"); a.w(300); a.js("ME.setState({own:{...ME.state.own,n:'Test chest thing'}})"); a.w(200); a.js("ME.saveOwn()"); a.w(500); a.js("ME.closeSheet()"); a.w(700); ok('Test chest thing' in say() and a.js("ME.work.ex.some(x=>x.n==='Test chest thing')&&!ME.work.ex.some(x=>x.n==='Test press machine')"),'a new name reaches it: '+say())
      a.js("ME.setState({newer:true})"); a.w(300); ok('Get the new version' not in a.text(),'no new version in the middle of a lift'); a.js("ME.setState({newer:false})")
      n=a.js("ME.work.ex.reduce((k,x)=>k+x.sets.length,0)"); a.p.reload(); a.w(1800); ok(up() and a.js("ME.work.ex.reduce((k,x)=>k+x.sets.length,0)")==n,'iPhone closed the app: the lift comes back with all %d sets'%n)
    else: pick()
    # ---- finishing
    drop(); pick(); a.btn('Finish',2800); ok('moved in' in a.text() and not a.p.locator('[data-a=mini]').count(),'finished as always'); a.shot(); a.btn('Back to days',1300); ok(a.js("Object.values(Store.data.works).every(w=>w.done)") and a.p.locator('[data-a=tabs]').bounding_box()['y']<h and not a.p.locator('[data-a=mini]').count(),'and nothing is left over'); a.shot()
    if w==402:
      # ---- forgotten: over after twelve hours, and still logged
      block('Legs'); a.w(2300); log(); drop(); a.js('later(12*3600+60)'); a.w(900); ok(not a.p.locator('[data-a=mini]').count() and a.js("Object.values(Store.data.works).filter(w=>w.name==='Legs'&&w.done).length")==2,'left all night, it\'s finished by itself')
      a.js("sessionStorage.removeItem('late')"); clean(); block('Chest'); a.w(2300); drop(); a.js('later(12*3600+60)'); a.w(900); ok(not a.p.locator('[data-a=mini]').count() and a.js("Object.keys(Store.data.works).length")==0,'and with nothing in it, it just goes')
    clean(); a.w(500); ok(a.js('Store.pending()')==0,'all on the server'); a.sheet(OUT+'minimize_%d.png'%w); errs(a); a.b.close()
  # ---- for someone who has turned movement off
  a=A(pw,init=INIT,reduced=True); a.code('482915',1200); a.into(); a.w(500); a.js("Object.keys(Store.data.works).forEach(Store.dropWork)"); a.w(700); a.js("[...document.querySelectorAll('[data-a=p0] [data-block]')][0].click()"); a.w(900); a.tap('[data-a=tuck]',400); ok(a.p.evaluate(SEEN,'miniGo') and not a.p.evaluate(SEEN,'page'),'no movement: down'); a.tap('[data-a=miniGo]',400); ok(a.p.evaluate(SEEN,'page'),'and back'); a.btn('Finish',600); errs(a); a.b.close()
  print('bad',ok.bad)
