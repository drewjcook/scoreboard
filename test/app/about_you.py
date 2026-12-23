# three questions, asked once, what they set up, and the gray line about food on Check-in
from app import *
FIT="""(()=>{const q=document.querySelector('[data-a=quiz]').getBoundingClientRect(),h=document.querySelector('[data-a=quizIn] h1').getBoundingClientRect(),b=[...document.querySelectorAll('[data-a=quizIn] button,[data-a=quizIn] label')].map(e=>e.getBoundingClientRect()).filter(r=>r.height);
  const t=document.querySelector('[data-a=quizIn] h1');return h.bottom<=Math.min(...b.map(r=>r.top))&&b.every(r=>r.bottom<=q.bottom&&r.left>=q.left&&r.right<=q.right&&r.height>=44&&r.width>=44)&&t.scrollWidth<=t.clientWidth+1})()"""
with sync_playwright() as pw:
    quiz=lambda a: a.p.locator('[data-a=quiz]').count()==1; Q=lambda a: a.p.locator('[data-a=quiz]').inner_text(); P1=lambda a: a.p.locator('[data-a=p1]').inner_text(); you=lambda a: a.js('Store.data.app.you'); D='2026-12-22'
    a=A(pw,ask=True); a.code('482915',900); a.code('482915',1500); a.btn('Do this later',900); a.btn('Start fresh',1600); a.shot(); ok(quiz(a) and 'you after?' in Q(a),'a new phone is asked'); ok(a.js(FIT),'it fits')
    a.btn('Build muscle',900); a.shot(); ok('lift?' in Q(a) and a.js(FIT),'then how many days'); a.btn('Back',600); ok(a.p.get_by_role('button',name='Build muscle').get_attribute('aria-pressed')=='true','back shows what you picked'); a.btn('Build muscle',800); a.btn('3',900); a.shot(); ok('day like?' in Q(a) and a.js(FIT),'then your day'); a.btn('Mostly sitting',1200)
    ok(not quiz(a) and you(a)=={'want':'muscle','days':3,'work':'sit'},'done: %s'%you(a)); a.shot(); ok(a.js('Store.data.app.aim')=='gain','weight goal is Gain'); t=a.p.locator('[data-day="0"]').inner_text(); ok(all(x in t for x in ('Push','Pull','Legs')) and 'Chest and tri' not in t,'three days: Push, Pull, Legs')
    a.w(900); a.p.reload(); a.w(2200); ok(not quiz(a),'not asked again'); b=A(pw,ask=True); b.code('482915',1500); b.into(); b.w(1500); ok(not quiz(b) and you(b)==you(a),'or on a second phone'); b.b.close()
    a.btn('Check-in',900); t=P1(a); ok('In bed by' not in t,'no bedtime'); ok('About 160 g of protein today.' in t,'no weight yet: no guess at calories')
    a.js("Store.setDay('%s',{bw:180})"%D); a.p.reload(); a.w(1500); a.btn('Check-in',900); t=P1(a); a.shot(); ok('of 145 g' in t and 'About 2,650 calories and 145 g of protein today.' in t,'with a weight: %s'%[x for x in t.split('\n') if x.startswith('About')])
    def eat(c,p): a.js("Store.setDay('%s',{eat:[{n:'Meals',c:%d,p:%d,q:1}]})"%(D,c,p)); a.p.reload(); a.w(1500); a.btn('Check-in',900); return [x for x in P1(a).split('\n') if x.startswith('About') or x.startswith('All set')]
    r=eat(1000,75); ok(r==['About 1,650 calories and 70 g of protein to go.'],'after eating: %s'%r); a.shot(); r=eat(3500,75); ok(r==['About 70 g of protein to go.'],'over on calories: not a word about it'); r=eat(3500,150); ok(r==['All set for today.'],'both there: %s'%r)
    a.p.get_by_role('button',name='Day before').locator('visible=true').first.tap(); a.w(900); t=P1(a); ok('About' not in t and 'All set' not in t,'nothing said about yesterday'); a.shot(); a.sheet(OUT+'g33.png')
    a.p.reload(); a.w(1500)
    # changing them in Settings, one at a time
    S=a.p.locator('[data-a=sheet]'); a.btn('Trends',900); a.btn('Settings',900); a.shot(); ok('Build muscle' in S.inner_text(),'Settings has it'); S.get_by_text('About you',exact=True).tap(); a.w(800); a.shot(); ok(all(x in S.inner_text() for x in ('Build muscle','Mostly sitting')) and 'Up at' not in S.inner_text(),'all three answers')
    S.get_by_text('Goal',exact=True).tap(); a.w(700); a.shot(); a.btn('Lose fat',1000); ok(not quiz(a) and 'Lose fat' in S.inner_text() and a.js('Store.data.app.aim')=='lose','changed, and straight back'); S.get_by_text('Your day',exact=True).tap(); a.w(700); a.btn('Clear',900); ok('work' not in you(a) and 'Not set' in S.inner_text(),'an answer can be taken back'); S.get_by_text('Your day',exact=True).tap(); a.w(700); a.btn('Mostly sitting',900)
    S.get_by_text('Goal',exact=True).tap(); a.w(700); a.btn('All of it',1000); ok('All of it' in S.inner_text() and a.js('Store.data.app.aim')=='hold','all of it: weight stays put'); a.dlg('Close',800); r=eat(1000,75); ok(r==['About 1,450 calories and 70 g of protein to go.'],'all of it: %s'%r)
    a.js("Store.setApp({you:{...Store.data.app.you,up:390}})"); a.p.reload(); a.w(1500); a.btn('Check-in',900); ok('In bed by' not in P1(a),'an old answer about getting up says nothing'); a.btn('Trends',900); a.btn('Settings',900); S.get_by_text('About you',exact=True).tap(); a.w(700); ok('6:30' not in S.inner_text(),'or shows'); S.get_by_text('Goal',exact=True).tap(); a.w(700); a.btn('Lose fat',1000)
    a.dlg('Close',800); r=eat(1000,75); ok(r==['About 1,000 calories and 85 g of protein left.'] and 'of 160 g' in P1(a),'losing: %s'%r)
    a.js("Store.setDay('%s',{bw:105})"%D); r=eat(400,20); ok(len(r)==1 and 'calories' not in r[0],'no calories when it would be under 1,500: %s'%r); a.js("Store.setApp({goal:120})"); r=eat(400,20); ok('of 120 g' in P1(a) and r==['About 100 g of protein left.'],'a protein goal of your own is kept')
    a.js("Store.setApp({aim:'hold',split:['Chest and tri','Legs']});Store.setWork({id:'2026-12-20-a',date:'2026-12-20',name:'Legs',start:1,done:true,ex:[{n:'Squat',t:'Squat',m:'legs',kind:'load',sets:[{w:185,r:8,l:1,d:[]}]}]})"); a.w(800); a.p.reload(); a.w(1500); a.btn('Trends',900); a.btn('Settings',900); S.get_by_text('About you',exact=True).tap(); a.w(700)
    S.get_by_text('Days you lift',exact=True).tap(); a.w(700); a.btn('6',1000); S.get_by_text('Goal',exact=True).tap(); a.w(700); a.btn('Feel healthy',1000); ok(a.js("Store.data.app.split.join()")=='Chest and tri,Legs' and a.js('Store.data.app.aim')=='hold','days you chose yourself stay as they are'); a.w(900); ok(a.js('Store.pending()')==0,'all on the server'); a.sheet(OUT+'g33b.png'); errs(a)
    a.js("Net.post('friends',{name:'Lee'}).then(r=>{window.u=r.friends[0].slug})"); a.w(900); u=B+'/f/'+a.js('u'); a.b.close()
    # a friend on a small phone, who closes it
    for w,h in ((350,640),(375,667)):
        c=A(pw,w=w,h=h,sb=0,url=u,ask=True); c.code('593821',900); c.code('593821',2600) if 'Once' in c.text() else c.w(1500)
        if w==350: ok(quiz(c),'a friend is asked too')
        else: ok(not quiz(c),'closed once: not asked again'); c.js("Store.setApp({you:undefined})"); c.w(900); c.p.reload(); c.w(2300)
        for n in ('All of it','4','On my feet'): c.shot(); ok(c.js(FIT),'%d wide: fits, %s'%(w,Q(c).split('\n')[0])); c.btn(n,900) if n!='On my feet' or w!=350 else None
        if w==350: c.js("Store.setApp({you:undefined})"); c.p.reload(); c.w(1500)
        c.btn('Close',900) if quiz(c) else None; ok(not quiz(c),'closed'); c.w(900); c.btn('Check-in',900); c.shot(); c.sheet(OUT+'g33_%d.png'%w); errs(c); c.b.close()
    print('bad',ok.bad)
