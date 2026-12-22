from app import *
c=lambda b:(b['x']+b['width']/2,b['y']+b['height']/2)
with sync_playwright() as pw:
  for w,h,sb in ((402,812,34),(375,667,0)):
    a=A(pw,w=w,h=h,sb=sb); a.into()
    if w==375: ok(sorted(a.js("Store.data.app.split"))==['Legs','Pull','Push'],'the split followed to a second phone'); a.js("Store.setApp({split:undefined})"); a.w(900); a.p.reload(); a.w(1500)
    B=lambda n:a.p.locator('[data-hold="%s"]'%n).bounding_box(); names=lambda:[t.split('\n')[0] for t in a.p.locator('[data-block]').all_inner_texts()]; split=lambda:a.js("Store.data.app.split")
    a.shot(); x,y=c(B('Push')); a.T('Start',x,y); a.w(480); a.shot(); a.T('End'); a.w(300); ok(a.p.locator('[data-a=pop]').count()==1 and not a.js("!!document.querySelector('[data-a=work]')"),'holding Push pops up Edit days, starts nothing'); p=a.p.locator('[data-a=pop]').bounding_box(); ok(p['y']+p['height']<B('Push')['y'] and p['x']>=0,'right above it')
    a.p.touchscreen.tap(200,300); a.w(400); ok(a.p.locator('[data-a=pop]').count()==0 and not a.js("!!document.querySelector('[data-a=work]')"),'tap elsewhere closes it, starts nothing')
    x,y=c(B('Pull')); a.T('Start',x,y); a.w(480); p=a.p.locator('[data-a=pop]').bounding_box(); q=c(p); [a.T('Move',x+(q[0]-x)*i/8,y+(q[1]-y)*i/8) or a.w(20) for i in range(1,9)]; a.w(150); a.shot(); a.T('End'); a.w(800); ok('Your days' in a.text(),'slide up onto it and let go opens the days'); a.shot()
    T=lambda n:(a.p.locator('[data-splitrow="%s"]'%n).tap(),a.w(500)); 
    T('Push'); a.shot(); ok(split()==['Chest and tri','Back and bi','Legs','Shoulders and abs','Push'],'Push added to the four'); T('Pull'); [T(n) for n in('Chest and tri','Back and bi','Shoulders and abs')]
    ok(split()==['Legs','Push','Pull'],'now push, pull, legs'); a.shot(); a.dlg('Done',900); a.shot(); ok(len(names())==3 and 'Push' in names()[0]+names()[1]+names()[2],'the front page shows the split: %s'%names()); ok(a.p.locator('[data-hold="Push"]').count()==0 and a.p.locator('[data-hold="Other"]').count()==1,'Push and Pull left the bottom row')
    i=[k for k,n in enumerate(names()) if 'Push' in n][0]; b=a.p.locator('[data-block]').nth(i).bounding_box(); a.p.touchscreen.tap(60,b['y']+30); a.w(1900); ok('Log set 1' in a.text(),'Push starts from its block'); a.p.get_by_role('button',name='Log set').first.tap(); a.w(1100); a.btn('Finish',2600); a.btn('Back to days',1300); a.shot(); ok(sum('Done' in t for t in a.p.locator('[data-block]').all_inner_texts())==1,'and says Done')
    a.p.reload(); a.w(1700); ok(len(names())==3,'still there after reopening'); a.shot(); x,y=60,a.p.locator('[data-block]').nth(0).bounding_box()['y']+30; a.T('Start',x,y); a.w(300); a.T('Move',x,y+30); a.w(120); a.T('Move',x,y+h*.14); a.w(300); a.T('End'); a.w(1900); ok('Log set 1' in a.text(),'sliding over the blocks still picks one'); a.btn('Finish',1000)
    x,y=c(B('Other')); a.T('Start',x,y); a.w(480); a.T('End'); a.w(200); a.shot(); a.p.locator('[data-a=pop]').tap(); a.w(700); ok('Your days' in a.text(),'hold Other works too'); 
    for n in ('Push','Pull','Legs'): T(n)
    ok(split()==['Legs'],'one day always stays'); a.dlg('Done',700); a.p.reload(); a.w(1500); ok(names()==['Legs'],'opens fine with a single day'); a.shot(); a.btn('Other',600); a.btn('Edit days',600); T('Chest and tri'); T('Back and bi'); T('Shoulders and abs'); T('Push'); T('Pull'); ok(len(split())==6,'all six'); a.dlg('Done',900); a.shot(); bb=[a.p.locator('[data-block]').nth(k).bounding_box()['y'] for k in range(6)]; ok(all(q-p>=50 for p,q in zip(bb,bb[1:])),'six still readable, %d apart at least'%min(q-p for p,q in zip(bb,bb[1:])))
    a.btn('Other',700); a.shot(); a.btn('Edit days',600); ok('Your days' in a.text(),'and from inside Other'); 
    for n in ('Chest and tri','Back and bi','Shoulders and abs'): T(n)
    a.dlg('Done',800); a.w(800); a.js("Object.keys(Store.data.works).forEach(k=>Store.dropWork(k))"); a.w(1200); a.sheet(OUT+'g11%d.png'%w); errs(a); a.b.close()
  print('bad',ok.bad)
