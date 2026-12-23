# a note on an exercise: typed under its name, there every time, on every phone and in the backup
from app import *
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(375,667,0),(350,640,0)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb); a.code('482915',1200); a.into(); a.w(700); N=lambda: a.js("Object.fromEntries((Store.data.app.notes||[]).map(x=>[x.n,x.t]))"); box=a.p.locator('[data-a=cueT]'); add=a.p.get_by_role('button',name='Add a note',exact=True)
    head=lambda: a.js("document.querySelector('[data-a=name]').innerText"); on=lambda: a.js("(()=>{const l=document.querySelector('[data-a=list]').getBoundingClientRect(),b=document.querySelector('[data-a=bar]').getBoundingClientRect();return b.top>=l.top-1&&b.bottom<=l.bottom+1})()")
    b=a.p.locator('[data-block]').first.bounding_box(); a.p.touchscreen.tap(60,b['y']+20); a.w(2200); one=head(); ok(box.count()==0 and add.count()==1,'no note on %s yet: one quiet button'%one); a.shot()
    add.tap(); a.w(500); ok(a.js("document.activeElement.getAttribute('aria-label')")=='Note for '+one,'a tap is ready to type'); ok(on(),'with the set you\'re on still in view'); r=a.p.locator('[data-a=cue]').bounding_box(); ok(r['y']+r['height']<h*.4,'and clear of the keyboard: %d'%r['y'])
    a.p.keyboard.type('  Seat on 4,  wide grip '); a.w(200); a.shot(); a.p.keyboard.press('Enter'); a.w(600); ok(N()=={one:'Seat on 4, wide grip'} and box.inner_text()=='Seat on 4, wide grip','kept, tidied: %s'%N()); ok(add.count()==0,'and the button is gone'); a.shot(); r=box.bounding_box(); ok(r['height']>=44,'big enough to tap'); ok(on(),'the set is in view')
    ok(a.js("(()=>{const q=(s)=>document.querySelector(s).getBoundingClientRect();return q('[data-a=cueT]').bottom<=q('[data-a=list]').top&&q('[data-a=list]').bottom<=q('[data-a=panel]').top+1})()"),'nothing overlaps')
    # the next exercise has its own
    a.p.locator('[data-a=rail] button').nth(1).tap(); a.w(1000); two=head(); ok(two!=one and box.count()==0 and add.count()==1,two+' has none'); add.tap(); a.w(400); a.p.keyboard.type('Slow on the way down, pause at the bottom, elbows in, chin up and more'); a.p.get_by_role('button',name='Log set').first.tap(); a.w(1700)
    ok(len(N()[two])==60 and a.js("Object.values(Store.data.works)[0].ex[1].sets.length")==1,'logging a set keeps what was typed, 60 letters at most'); ok(box.evaluate('e=>e.scrollWidth<=e.clientWidth+1') and box.bounding_box()['height']<=100 and on(),'a long one wraps'); a.shot()
    # changing it, leaving without changing it, and taking it off
    box.tap(); a.w(400); ok(a.js("document.activeElement.value.length")==60,'a tap opens it to change'); a.p.keyboard.press('Enter'); a.w(400); ok(len(N()[two])==60,'nothing changed, nothing lost'); box.tap(); a.w(300); a.p.locator('[data-a=cue]').fill(''); a.p.keyboard.press('Enter'); a.w(600); ok(two not in N() and add.count()==1,'empty takes it off')
    if w!=402: a.sheet(OUT+'g42_%d.png'%w); a.js("Store.setApp({notes:undefined});Object.keys(Store.data.works).forEach(k=>Store.dropWork(k))"); a.w(1300); errs(a); a.b.close(); continue
    # next time, and on another phone
    a.btn('Finish',2800); a.btn('Back to days',1300); a.w(900); a.p.reload(); a.w(1600); ok(N()=={one:'Seat on 4, wide grip'},'there after opening again')
    b2=A(pw); b2.code('482915',1500); b2.into(); b2.w(1200); ok(b2.js("Store.data.app.notes[0].t")=='Seat on 4, wide grip','and on a second phone'); a.x.set_offline(True); b2.x.set_offline(True)
    a.js("Store.setApp({notes:Store.data.app.notes.concat({n:'Plank',t:'From a'})})"); b2.js("Store.setApp({notes:Store.data.app.notes.concat({n:'Squat x',t:'From b'})})"); a.x.set_offline(False); b2.x.set_offline(False)
    for p in (a,b2,a,b2): p.js('Store.sync()'); p.w(900)
    ok(all(set(p.js("Store.data.app.notes.map(x=>x.n)"))=={one,'Plank','Squat x'} for p in (a,b2)),'two phones with no signal keep both'); b2.b.close()
    # the backup, and renaming one of your own
    a.js("window.F=Store.copy();Store.setApp({notes:[{n:%s,t:'Newer'}]});Store.bring(F);0"%json.dumps(one)); ok(N()=={one:'Newer','Plank':'From a','Squat x':'From b'},'a copy brings back missing notes and leaves newer ones')
    a.js("Store.setApp({custom:[{n:'Cable squeeze',t:'Squeeze',m:'chest',kind:'load',w:20,r:10}],notes:Store.data.app.notes.concat({n:'Cable squeeze',t:'Low pulley'})})"); a.w(600)
    a.btn('Other',900); a.btn('Build a workout instead',600); a.dlg('Chest',500); a.dlg('Edit Cable squeeze',700); a.p.locator('#own-name').fill('Cable crossover'); a.dlg('Save',900); ok(N().get('Cable crossover')=='Low pulley' and 'Cable squeeze' not in N(),'a new name takes its note along')
    a.w(900); ok(a.js('Store.pending()')==0,'all on the server'); a.js("Store.setApp({notes:undefined,custom:undefined});Object.keys(Store.data.works).forEach(k=>Store.dropWork(k))"); a.w(1300); a.sheet(OUT+'g42_%d.png'%w); errs(a); a.b.close()
  print('bad',ok.bad)
