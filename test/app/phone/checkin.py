from base import *; from seed import make
W,H=int(sys.argv[1]) if len(sys.argv)>1 else 402,int(sys.argv[2]) if len(sys.argv)>2 else 740
T='data/users/u1/lists/days/2026-12-21'
def dlg(a,n,ms=700): a.p.locator('[data-a=sheet]').get_by_role('button',name=n,exact=True).first.tap(); a.w(ms)
def btn(a,n,ms=700,exact=False): a.p.get_by_role('button',name=n,exact=exact).first.tap(); a.w(ms)
box=lambda a,s: a.p.locator(s).first.bounding_box()
with sync_playwright() as pw:
    a=A(pw,W,H,seed=make()); d=lambda: a.server().get(T,{}); app=lambda: a.server()['data/users/u1/app']
    a.tapt('nav button:nth-child(2)',1000)
    print('check-in'); ok(d()=={},'nothing saved by just looking')
    b=box(a,'#bw'); a.drag(W/2,b['y']+80,W/2,b['y']+8,n=20,end=False); a.shot(); a.T('End'); a.w(1500); print('  weight',d()); ok('bw' in d() and d()['bw']>181.7 and list(d())==['bw'],'weight dragged up and saved alone')
    b=box(a,'[data-a=sleep]'); y=b['y']+27; a.drag(20+(465+360)/1080*(W-40)-8,y,20+(465+360)/1080*(W-40)+22,y); a.w(900); print('  sleep',d()); ok(d()['wake']>500 and d()['bed']==-10,'dragged the wake end later')
    b=box(a,'[data-a=five]'); a.drag(b['x']+20,b['y']+25,b['x']+170,b['y']+25); a.w(900); ok(d().get('five')==4,'rested 4: %s'%d().get('five'))
    a.js("document.querySelector('[data-a=p1]').scrollTop=%d"%(200 if H>650 else 330)); a.w(200)
    b=box(a,'[data-meal]'); a.drag(60,b['y']+25,200,b['y']+25,end=False); a.shot(); a.T('End'); a.w(900); print('  eat',d().get('eat')); ok(len(d().get('eat',[]))==1,'swipe right adds a meal')
    b=box(a,'[data-meal] [data-drag]'); a.drag(b['x']+28,b['y']+30,b['x']+28,b['y']-24,n=16); a.w(1300); print('  portion',d()['eat']); ok(d()['eat'][0]['q']>1,'drag the chip for portions')
    a.p.locator('#food').fill('chicken burrito bowl'); btn(a,'Add',900,True); dlg(a,'Add',1700); a.shot(); print('  ',d()['eat'][-1],app()['meals'][0]); ok(d()['eat'][-1]=={'n':'Chicken burrito bowl','c':850,'p':48,'k':92,'s':9,'u':21,'g':500,'q':1},'typed food estimated and added'); ok(app()['goal']==170 and len(app()['meals'])==4,'kept as a meal, goal untouched')
    a.js('MOCK.fail=true'); a.p.locator('#food').fill('protein bar'); btn(a,'Add',900,True); a.shot(); dlg(a,'Enter the numbers')
    a.p.locator('#meal-calories').fill('210'); a.p.locator('#meal-protein').fill('20'); dlg(a,'Next'); dlg(a,'Add',1700); ok(any(e['n']=='protein bar' and e['c']==210 for e in d()['eat']),'falls back to typing it in')
    a.p.locator('[data-meal="protein bar"] button').first.tap(); a.w(700); dlg(a,'Edit this food'); a.p.locator('#meal-calories').fill('250'); dlg(a,'Save',1200); ok([e['c'] for e in d()['eat'] if e['n']=='protein bar']==[250],'edit a meal')
    b=box(a,'[data-meal="protein bar"]'); y=b['y']+25; a.drag(300,y,120,y); a.w(1000); ok(not any(e['n']=='protein bar' for e in d()['eat']),'swipe left removes'); y=box(a,'[data-meal="protein bar"]')['y']+25; a.drag(300,y,120,y); a.w(1000); ok(not any(m['n']=='protein bar' for m in app()['meals']),'again forgets it')
    a.js("document.querySelector('[data-a=p1]').scrollTop=0"); a.w(200); a.shot()
    b=a.p.get_by_role('button',name='Day before').last; a.p.locator('[data-a=p1]').get_by_role('button',name='Day before').tap(); a.w(900); a.shot(); ok('Dec 20' in a.p.locator('[data-a=p1]').inner_text(),'previous day opens')
    a.sheet(OUT+f'check{W}.png'); print(a.e[:5],'bad',ok.bad)
