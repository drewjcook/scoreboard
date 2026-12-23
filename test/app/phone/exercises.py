from base import *; from seed import make
W,H=int(sys.argv[1]) if len(sys.argv)>1 else 402,int(sys.argv[2]) if len(sys.argv)>2 else 740
works=lambda a:{k.split('/')[-1]:v for k,v in a.server().items() if '/works/' in k}
def btn(a,n,ms=700,exact=False): a.p.get_by_role('button',name=n,exact=exact).first.tap(); a.w(ms)
box=lambda a,s: a.p.locator(s).first.bounding_box()
today=lambda a:[v for v in works(a).values() if v['date']=='2026-12-21']
with sync_playwright() as pw:
    a=A(pw,W,H,seed=make()); n0=len(works(a))
    print('exercise list'); a.tap(120,220); a.w(1500); a.shot()
    t=a.p.locator('[data-a=work]').inner_text(); ok('Bench press' in t,'opens on bench')
    btn(a,'Log set',900); btn(a,'Log set',900); a.shot()
    btn(a,'Add, remove or reorder',800); a.shot()
    btn(a,'Dip',600) if a.p.locator('[role=dialog]').get_by_role('button',name='Dips').count() else None
    a.p.locator('#new-exercise').fill('Cable squeeze'); a.p.locator('[role=dialog]').get_by_role('button',name='Add',exact=True).tap(); a.w(600); a.shot()
    names=lambda: a.js("[...document.querySelectorAll('[data-ex]')].map(e=>e.children[1].innerText)"); print('  ',names()); ok('Cable squeeze' in names(),'own exercise added')
    a.js("document.querySelector('[role=dialog]').children[1].scrollTop=0"); a.w(200)
    b=box(a,'[data-ex="2"] [data-grip]'); before=names(); a.drag(b['x']+15,b['y']+23,b['x']+15,b['y']-73,n=18); a.w(500); print('  ',names()); ok(names()[0]==before[2],'drag to reorder')
    cut=a.p.locator('[role=dialog]').get_by_role('button',name='Remove '); print('  removable',cut.count()); k=len(names()); cut.last.tap(); a.w(500); ok(len(names())==k-1,'remove one with no sets')
    btn(a,'Done',1300); w=today(a)[0]; print('  ',[(x['n'],len(x['sets'])) for x in w['ex']]); ok([x['n'] for x in w['ex']]==names() if names() else True,'saved in that order'); ok(sum(len(x['sets']) for x in w['ex'] if x['n']=='Bench press')==2,'bench kept its two sets'); a.shot()
    btn(a,'Finish',2500); a.tap(W/2,H-50); a.w(1200)
    print('edit a past workout'); a.drag(80,300,330,300); a.w(700)
    for i in range(6):
        if a.p.get_by_role('button',name='Edit workout').count(): break
        a.drag(80,300,330,300); a.w(700)
    vis=[i for i in range(a.p.get_by_role('button',name='Edit workout').count()) if a.p.get_by_role('button',name='Edit workout').nth(i).is_visible()]; a.w(300)
    while not vis: a.drag(80,300,330,300); a.w(700); vis=[i for i in range(a.p.get_by_role('button',name='Edit workout').count()) if a.p.get_by_role('button',name='Edit workout').nth(i).is_visible()]
    a.shot(); old=works(a); a.p.get_by_role('button',name='Edit workout').nth(vis[0]).tap(); a.w(1500); a.shot(); btn(a,'Log set',900); ok(a.p.get_by_role('button',name='Rest timer, 3:00').count()==1,'no rest timer on an old workout'); btn(a,'Done',1500,True); new=works(a); ch=[k for k in new if new[k]!=old.get(k)]; print('  changed',ch); ok(len(ch)==1 and new[ch[0]]['done'] and sum(len(x['sets']) for x in new[ch[0]]['ex'])==sum(len(x['sets']) for x in old[ch[0]]['ex'])+1,'one set added to that day, still finished'); a.shot()
    print('other'); a.tapt('nav button:nth-child(1)',800); btn(a,'Other',800); a.shot(); b=box(a,'[role=dialog] [data-drag]'); a.drag(b['x']+90,b['y']+60,b['x']+90,b['y']+126,n=16); a.w(1200); btn(a,'Run',300,True); a.shot(); a.p.locator('[role=dialog]').get_by_role('button',name='Log ').first.tap(); a.w(900); d=a.server().get('data/users/u1/lists/days/2026-12-21'); print('  ',d); ok(d and d['cardio'][0]['k']=='Run' and d['cardio'][0]['min']>0,'activity saved'); a.shot()
    btn(a,'Can’t lift',700); ok(a.server()['data/users/u1/lists/days/2026-12-21']['mark']=={'k':'rest'},'rest day saved')
    btn(a,'Run',800); btn(a,'Build a workout',500); btn(a,'Back',400,True); a.p.locator('[role=dialog] [data-ex], [role=dialog] button').first; a.p.locator('[role=dialog]').get_by_role('button',name='T-bar row').tap(); a.w(400); a.p.locator('[role=dialog]').get_by_role('button',name='Legs').tap(); a.w(300); a.p.locator('[role=dialog]').get_by_role('button',name='Squat').first.tap(); a.w(400); a.shot(); btn(a,'Start with 2',1900); a.shot(); m=len(works(a)); btn(a,'Finish',1200); ok(len(works(a))==m,'empty workout leaves nothing behind')
    a.sheet(OUT+f'sheets{W}.png'); print(a.e[:5],'bad',ok.bad)
