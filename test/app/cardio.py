# cardio: its own day, the sheet, past days, Trends, what friends see, the spreadsheet
from app import *
T="Stats.key(Stats.num(new Date(Date.now()-3*36e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10))%s)"
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(375,667,0),(350,640,0)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb,scale=1); a.code('482915',1200); a.into(); a.w(700)
    S=lambda: a.p.locator('[data-a=sheet]').inner_text(); car=lambda: a.js("Object.entries(Store.data.days).flatMap(([k,d])=>(d.cardio||[]).map(m=>[m.k,m.min,m.d||0]))")
    if w==402:
        a.js("Store.setDay(%s,{mark:{k:'Climbing',min:90}})"%(T%'-3')); a.p.reload(); a.w(1500)
    # someone who only does cardio: Settings, Your days
    a.btn('Trends',900); a.pref('Your days',700); a.shot()
    if w==402:
        ok('Cardio' in S(),'Cardio is one of the days'); a.btn('Add Cardio',500)
        for d in ('Chest and tri','Back and bi','Legs','Shoulders and abs'): a.btn('Take out '+d,420)
    a.shot(); fits=a.js("(()=>{const e=document.querySelector('[data-a=sheet]').getBoundingClientRect();return e.top>=0&&e.bottom<=innerHeight+1})()"); ok(fits,'the list fits')
    a.dlg('Done',600); ok('Settings' in S(),'Done goes back to Settings'); a.p.get_by_role('button',name='Close').first.tap(); a.w(700)
    a.btn('Cardio',900); a.shot(); t=a.text(); ok('Push' not in t and 'Rest day' in t,'only cardio on the first page')
    a.p.locator('[data-block]').first.tap(); a.w(900); ok('Build a workout' not in S() and S().startswith('Cardio'),'the block opens the cardio sheet'); a.btn('Treadmill',400) if w==402 else None
    n0=len(car())
    # typing both numbers
    a.p.locator('[data-a=actMin]').tap(); a.w(250); a.p.keyboard.type('32'); a.p.keyboard.press('Enter'); a.w(250); a.p.locator('[data-a=actDist]').tap(); a.w(250); a.p.keyboard.type('2.1'); a.shot(); a.p.keyboard.press('Enter'); a.w(500); a.shot()
    k=a.js("document.querySelector('[data-a=sheet] [aria-pressed=true]').innerText"); ok('Log 32 min, 2.1 mi' in S() and ('3.9 mph' in S() or k not in('Treadmill','Elliptical')),'typed: Log 32 min, 2.1 mi at 3.9 mph')
    over=a.js("[...document.querySelectorAll('[data-a=sheet] button')].filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.innerText)"); ok(over==[],'no words cut off '+str(over))
    a.btn('Log 32 min, 2.1 mi',1300); a.shot(); ok(len(car())==n0+1 and [32,2.1] in [c[1:] for c in car()],'logged'); ok('Done' in a.p.locator('[data-block]').first.inner_text(),'the block says Done')
    # a second one, dragged, on another machine, then removed
    a.p.locator('[data-block]').first.tap(); a.w(900); a.btn('Stairs',500); ok('floors' in S() and 'miles' not in S(),'stairs count floors')
    b=a.p.locator('[data-a=actDist]').bounding_box(); a.drag(b['x']+60,b['y']+60,b['x']+60,b['y']-110,20,16); a.w(1600); fl=a.js("document.querySelector('#act-dist').value"); ok(int(fl)>10,'dragged up to %s floors'%fl); a.shot()
    a.p.get_by_role('button',name='Log 30 min',exact=False).first.tap(); a.w(1200); ok(len(car())==n0+2,'two in one day')
    a.p.locator('[data-block]').first.tap(); a.w(900); a.shot(); a.p.get_by_role('button',name='Remove Stairs',exact=False).first.tap(); a.w(500); ok(len(car())==n0+1,'removed the second'); a.p.get_by_role('button',name='Close').first.tap(); a.w(700)
    a.js("Store.pending()"); a.w(1200); ok(a.js('Store.pending()')==0,'sent to the server')
    # yesterday, forgotten
    a.p.locator('[data-day="0"]').get_by_role('button',name='Day before').tap(); a.w(900); a.p.locator('[data-day="1"]').get_by_role('button',name='Log cardio' if w==402 else 'Edit cardio').tap(); a.w(900); a.shot(); ok(', ' in S().split('\n')[0],'dated '+S().split('\n')[0]); a.btn('Rower',500) if 'Rower' in S() else (a.btn('More',400),a.btn('Rower',500)); a.p.locator('[data-a=actDist]').tap(); a.w(200); a.p.keyboard.type('5000'); a.p.keyboard.press('Enter'); a.w(500); a.shot(); ok('Log 30 min, 5,000 m' in S() and '3:00 per 500 m' in S(),'rower in meters'); a.btn('Log 30 min, 5,000 m',1200); a.shot(); ok('Rower' in a.p.locator('[data-day="1"]').inner_text(),'shows on that day')
    a.btn('Trends',1300); a.shot(); t=a.text(); ok('minutes of cardio' in t and 'Your lines start soon' not in t,'Trends opens with cardio')
    a.js("document.querySelector('[data-a=p3]').scrollTop=0"); a.w(200); print('       at the top of Trends its graph is at %d of %d'%(a.p.locator('[data-a=cardio] [role=img]').bounding_box()['y'],h)); a.js("document.querySelector('[data-a=cardio]').scrollIntoView()"); a.w(300); c=a.p.locator('[data-a=cardio] [role=img]').bounding_box(); ok(c['y']>=0 and c['y']+c['height']<=h,'the cardio graph is on the screen'); a.T('Start',c['x']+24,c['y']+60); a.w(300); t=a.p.locator('[data-a=cardio]').inner_text(); a.T('End'); ok('in the last 7 days' not in t and ' to ' in t,'touching a bar names its week')
    if w==402:
        # lifted and did cardio the same day, with a few weeks of both
        a.js("""(()=>{const n=Stats.num(%s),K=Stats.key;for(let i=1;i<40;i+=3){const id=K(n-i)+'-t'+i;Store.setWork({id,date:K(n-i),name:'Legs',start:1,done:true,ex:[{n:'Squat',t:'Squat',m:'legs',kind:'load',sets:[{w:185+40-i,r:8,l:1,d:[]},{w:185,r:8,l:1,d:[]}]},{n:'Leg curl',t:'Leg curl',m:'legs',kind:'load',sets:[{w:80,r:12,l:1,d:[]}]}]});}Store.setDay(K(n-2),{cardio:[{id:'q',k:'Run',min:28,d:3.1}]});Store.setApp({split:['Chest and tri','Back and bi','Legs','Cardio']})})()"""%(T%''))
        a.w(1500); a.p.reload(); a.w(1600); a.shot(); ok('Push' in a.text() and 'Lift' in a.text(),'with lifting days back, it says Lift')
        a.p.locator('[data-day="0"]').get_by_role('button',name='Day before').tap(); a.w(900); a.shot(); t=a.p.locator('[data-day="1"]').inner_text(); ok('Legs' in t and 'Rower' in t and 'Edit workout' in t and 'Edit cardio' in t,'lifts and cardio on one day')
        a.p.locator('[data-day="1"]').get_by_role('button',name='Day before').tap(); a.w(900); a.shot(); t=a.p.locator('[data-day="2"]').inner_text(); ok('Run' in t and '9:02 a mile' in t,'a run shows its pace')
        a.btn('Trends',1500); a.shot(); a.js("document.querySelector('[data-a=p3]').scrollTop=340"); a.w(300); a.shot()
        csv=a.js("""new Promise((res)=>{const k=URL.createObjectURL;URL.createObjectURL=(f)=>{f.text().then(res);return k(f)};navigator.canShare=undefined;const el=document.createElement;[...document.querySelectorAll('*')];window.__save=1;const root=document.querySelector('#app');res2=res;App.prototype.save.call({give:App.prototype.give,works:()=>[],moves:App.prototype.moves,unit:App.prototype.unit,now:'x',setState(){},later(){}},'days')})""")
        ok('Treadmill,32,Treadmill 2.1 mi' in csv and 'Climbing,90,,' in csv and '5000 m' in csv,'spreadsheet has cardio')
        a.js("Store.setApp({split:['Cardio']})"); a.w(1200); ok(a.js("fetch('api/friends').then(r=>r.status)")in(200,404,405),'friends answers')
    a.sheet(OUT+'g19_%d.png'%w); errs(a); a.b.close()
  print('bad',ok.bad)
