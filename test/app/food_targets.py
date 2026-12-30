# your own calories, protein, carbs and fat: set, cleared, what Food says with them, and nothing about it for anyone who hasn't
from app import *
D=TODAY().isoformat(); Y=(TODAY()-datetime.timedelta(days=1)).isoformat()
EAT="[{n:'Rice bowl',c:740,p:62,k:72,s:5,u:15,q:1}]"
FIT="""(()=>{const w=innerWidth,row=[...document.querySelector('[data-a=fuel]').firstElementChild.children].map(e=>{const l=[...e.children].find(x=>x.style.fontSize==='16px'),r=document.createRange();r.selectNodeContents(l);return r.getBoundingClientRect()});
  return row.length===4&&row.every((r,i)=>r.left>=19&&r.right<=w-19&&(!i||r.left>=row[i-1].right+6))})()"""
with sync_playwright() as pw:
  for i,(w,h,sb) in enumerate(((402,874,34),(375,667,0),(350,640,0))):
    print(w,h); a=A(pw,w=w,h=h,sb=sb); a.code('482915',1200); a.into(); a.w(500)
    a.js("Store.setApp({goal:undefined,target:undefined,macros:undefined,you:undefined,aim:undefined,meals:[{n:'Rice bowl',c:740,p:62,k:72,s:5,u:15}]});Store.setDay('%s',{bw:180,eat:%s});Store.setDay('%s',{eat:%s})"%(D,EAT,Y,EAT)); a.w(900); a.p.reload(); a.w(1600)
    P=a.p.locator('[data-a=p2]'); S=a.p.locator('[data-a=sheet]'); box=lambda k: a.p.locator('#fuel-'+k); own=lambda: a.js("[Store.data.app.goal||0,Store.data.app.target||null]")
    line=lambda: [x for x in P.inner_text().split('\n') if x.startswith('About') or x.startswith('All set')]; bars=lambda: a.js("[...document.querySelectorAll('[data-a=fuel] [style*=scaleX]')].map(e=>+e.style.transform.slice(7,-1))"); say=lambda: a.p.locator('[data-a=fuel]').get_attribute('aria-label')
    def put(k,v,ms=300):
        box(k).tap(); a.w(250); a.p.keyboard.press('Backspace') if v=='' else a.p.keyboard.type(v); a.p.keyboard.press('Enter'); a.w(ms)
    def tick(n): S.get_by_role('checkbox',name=n,exact=True).tap(); a.w(300)
    # ---- nobody's asked anything, nothing's set
    a.btn('Food',1300); t=P.inner_text(); ok(all(x in t for x in ('calories','carbs','unsat fat','sat fat')) and bars()==[] and line()==[],'with nothing set, Food is as it was'); a.shot(); ok(a.p.locator('[data-a=fuel]').bounding_box()['height']>=44 and a.js(FIT),'the numbers are one big thing to tap')
    a.p.locator('[data-a=fuel]').tap(); a.w(1000); a.shot(); t=S.inner_text(); ok('Your macros' in t and 'Worked out' not in t and all(box(k).input_value()=='' for k in 'cpkus') and box('c').get_attribute('placeholder')=='None' and box('f').count()==0,'a tap opens the targets, all empty'); ok(all(box(k).bounding_box()['height']>=44 and box(k).bounding_box()['x']+box(k).bounding_box()['width']<=w-19 for k in 'cpkus'),'the boxes fit')
    # ---- set them
    tick('Unsat fat'); tick('Fat'); put('c','2700'); ok(own()==[0,{'c':2700}] and box('c').input_value()=='2,700','calories: %s'%own()); put('p','180'); box('k').tap(); a.w(250); a.p.keyboard.type('300'); box('f').tap(); a.w(250); a.p.keyboard.type('85'); a.w(150); a.shot(); ok(a.js("document.activeElement.id")=='fuel-f','from one box to the next')
    a.dlg('Close',1200); ok(own()==[180,{'c':2700,'k':300,'f':85}],'closing keeps the one being typed: %s'%own()); t=P.inner_text(); a.shot()
    ok(all(x in t for x in ('of 180 g','of 2,700 cal','of 300 g carbs','of 85 g fat','sat fat')) and 'unsat' not in t and a.js(FIT),'Food says so, and it fits'); ok('20 of 85 g of fat, 5 g of saturated' in say(),'fat is both kinds: %s'%say()); b=bars(); ok(len(b)==3 and abs(b[0]-740/2700)<.001 and abs(b[1]-.24)<.001 and abs(b[2]-20/85)<.001,'bars: %s'%b)
    ok(line()==['About 1,950 calories and 120 g of protein to go.'],'the gray line uses them: %s'%line())
    # ---- past all of them: full bars and nothing else
    a.js("Store.setDay('%s',{eat:[{n:'Rice bowl',c:740,p:62,k:72,s:5,u:15,q:6}]})"%D); a.p.reload(); a.w(1500); a.btn('Food',1200); a.shot(); t=P.inner_text(); ok(bars()==[1,1,1] and line()==['All set for today.'] and not any(x in t.lower() for x in ('over','too much','past')),'past all of them: full, and not a word'); ok(a.js("[...document.querySelectorAll('[data-a=fuel] *')].every(e=>!/255, 74, 74|255, 0, 0/.test(getComputedStyle(e).color+getComputedStyle(e).backgroundColor))"),'and no red')
    P.locator('[data-eb="1"]').locator('xpath=..').tap(); a.w(900); ok(line()==[] and 'of 2,700 cal' in P.inner_text(),'nothing said about yesterday'); a.btn('Food',900); a.js("Store.setDay('%s',{eat:%s})"%(D,EAT))
    # ---- the protein number: a tap opens the same place, a slide still changes it
    a.p.reload(); a.w(1500); a.btn('Food',1200); g=P.get_by_text('of 180 g',exact=True); q=g.bounding_box(); g.tap(); a.w(900); ok('Your macros' in S.inner_text(),'tapping "of 180 g" opens it'); a.dlg('Close',900); x,y=q['x']+q['width']/2,q['y']+q['height']/2; a.drag(x,y,x,y-60,wait=24); a.w(1800); n=own()[0]; ok(n>180 and a.p.locator('[data-a=sheet]').count()==0,'sliding it still works: %d'%n)
    # ---- limits, and going back to the app's own
    a.p.locator('[data-a=fuel]').tap(); a.w(900); put('p','180'); put('c','900'); a.shot(); ok(own()[1]['c']==1500 and 'Can\u2019t go below 1,500' in S.inner_text(),'never under 1,500'); put('f','9999'); ok(own()[1]['f']==400 and 'Can\u2019t go above 400 g' in S.inner_text(),'or more fat than anyone eats'); put('f','85'); ok('Macros add up to 2,690' in S.inner_text() and 'Can\u2019t' not in S.inner_text(),'and what the three come to')
    put('c',''); a.shot(); ok(own()[1]=={'k':300,'f':85} and box('c').input_value()=='' and box('c').get_attribute('placeholder')=='2,690' and 'From the other three' in S.inner_text(),'calories left alone come from the other three'); put('k','abc'); ok(own()[1]=={'k':300,'f':85},'letters do nothing')
    put('k',''); put('f',''); put('p',''); a.w(600); ok(own()==[0,None],'all cleared: %s'%own()); a.dlg('Close',1000); ok(bars()==[] and line()==[],'and Food has no targets')
    # ---- someone who set a fat target before there was anything to choose
    a.js("Store.setApp({macros:undefined,target:{k:300,f:85},goal:180})"); a.w(500); a.p.reload(); a.w(1500); a.btn('Food',1200); t=P.inner_text(); ok('of 85 g fat' in t and 'unsat' not in t and 'of 2,690 cal' in t and 'sat fat' in t,'an earlier fat target still shows'); a.p.locator('[data-a=fuel]').tap(); a.w(900); put('f',''); ok(S.get_by_role('checkbox',name='Fat',exact=True).get_attribute('aria-checked')=='true' and own()[1]=={'k':300},'clearing it leaves Fat checked'); a.dlg('Close',900)
    # ---- someone who answered the questions: gray until it's theirs, from Settings
    a.js("Store.setApp({you:{want:'muscle',days:4,work:'sit'},aim:'gain',goal:undefined,target:undefined,macros:undefined})"); a.w(600); a.p.reload(); a.w(1500); a.btn('Trends',900); a.btn('Settings',900); a.shot(); S.get_by_text('Your macros',exact=True).tap(); a.w(900); t=S.inner_text(); a.shot(); ok(t.count('Worked out for you')==2 and box('p').get_attribute('placeholder')=='145' and box('c').input_value()=='' and box('c').get_attribute('placeholder')!='None','worked out: %s cal'%box('c').get_attribute('placeholder'))
    box('k').tap(); a.w(250); a.p.keyboard.type('250'); a.btn('Back to Settings',900); ok(own()==[0,{'k':250}] and '5 shown' in S.inner_text(),'back to Settings keeps it too'); a.dlg('Close',900); a.btn('Food',1200); t=P.inner_text(); ok('of 250 g carbs' in t and 'calories' in t and 'unsat fat' in t and len(bars())==1 and a.js(FIT),'only carbs has a bar'); a.shot()
    # ---- a second phone, and the backup file
    a.js("Store.setApp({goal:175,target:{c:2600,f:80},macros:{on:['c','p','f'],top:'f'}})"); a.w(1500); ok(a.js('Store.pending()')==0,'all on the server')
    if i==0:
        b2=A(pw); b2.code('482915',1500); b2.into(); b2.w(1500); ok(b2.js("[Store.data.app.goal,Store.data.app.target,Store.data.app.macros]")==[175,{'c':2600,'f':80},{'on':['c','p','f'],'top':'f'}],'a second phone has them'); b2.btn('Food',1200); ok('Fat today' in b2.p.locator('[data-a=p2]').inner_text(),'and the same big number'); b2.p.locator('[data-a=fuel]').tap(); b2.w(900); b2.p.locator('#fuel-f').tap(); b2.w(250); b2.p.keyboard.press('Backspace'); b2.p.keyboard.press('Enter'); b2.w(1500); a.js('Store.sync()'); a.w(1500); ok(a.js("Store.data.app.target")=={'c':2600},'cleared there, cleared here'); errs(b2); b2.b.close()
        a.js("(()=>{window.F=Store.copy();Store.setApp({goal:undefined,target:undefined,macros:undefined});Store.bring(window.F)})()"); a.w(900); ok(own()==[175,{'c':2600}] and a.js("Store.data.app.macros.top")=='f','they come back from a backup: %s'%own())
    a.sheet(OUT+'targets_%d.png'%w); errs(a); a.b.close()
  print('bad',ok.bad)
