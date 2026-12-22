from base import *
W,H=int(sys.argv[1]) if len(sys.argv)>1 else 402,int(sys.argv[2]) if len(sys.argv)>2 else 740
works=lambda a:[v for k,v in a.server().items() if '/works/' in k]
def btn(a,n,ms=700,exact=False): a.p.get_by_role('button',name=n,exact=exact).first.tap(); a.w(ms)
def P(a): return a.js("(()=>{const g=(s)=>document.querySelector(s);return {w:g('#w')&&g('#w').value,r:g('#r')&&g('#r').value,ids:[...document.querySelectorAll('input')].map(i=>i.id+'='+i.value)}})()")
with sync_playwright() as pw:
    a=A(pw,W,H)
    y=0
    # tap Chest: first block
    a.tap(120,200); a.w(1500); print(P(a)); print(a.p.locator('[data-a=name]').inner_text())
    print('warm-up, then a set with reps left and two drops')
    btn(a,'Warm-up'); btn(a,'Log warm-up' if a.p.get_by_role('button',name='Log warm-up').count() else 'Log'); a.shot()
    btn(a,'5 pounds more'); btn(a,'2 reps left')
    a.shot(); btn(a,'Log set'); a.w(300)
    btn(a,'+ Drop'); a.shot(); print([b.inner_text().replace('\n',' ')[:20] for b in a.p.locator('[data-a=panel] button').all()])
    btn(a,'Log drop'); a.w(400); btn(a,'+ Drop') if a.p.get_by_role('button',name='+ Drop').count() else None; btn(a,'Log drop') if a.p.get_by_role('button',name='Log drop').count() else None; a.shot()
    a.w(700); w=works(a)[0]; print(json.dumps(w['ex'][0]['sets']))
    s=w['ex'][0]['sets']; ok(s[0]['warm'] and len(s)==2,'warm-up and one set saved'); ok(len(s[1]['d'])==2,'two drops on the set'); ok(s[1]['l']==2,'reps left saved')
    print('reload in the middle')
    a.p.reload(); a.w(1500); a.shot(); ok(a.p.locator('[data-a=panel]').count()==1,'back in the workout'); t=a.p.locator('[data-a=panel]').inner_text(); print(t[:60].replace('\n',' '))
    print('lose signal'); a.js('MOCK.setOff(true)'); n=len(works(a)[0]['ex'][0]['sets'])
    btn(a,'Log set'); a.w(1200); ok(len(works(a)[0]['ex'][0]['sets'])==n,'server has not seen it')
    a.p.reload(); a.w(1500); ok(a.js("JSON.parse(localStorage['scoreboard-v2']).data.works")!={},'phone kept it'); a.shot()
    a.js('MOCK.setOff(false)'); a.w(3000); ok(len(works(a)[0]['ex'][0]['sets'])==n+1,'sent once signal is back')
    print('next exercise by tapping the rail, then finish')
    a.tap(W-20,H*0.35); a.w(900); btn(a,'Log set'); a.w(700); btn(a,'Finish',2600); a.shot()
    a.tap(W/2,H-50); a.w(1300); a.shot(); w=works(a)[0]; ok(w['done'] is True and w['rest'] is None,'marked finished')
    lb=sum(q['w']*q['r'] for x in w['ex'] for s in x['sets'] if not s['warm'] for q in [s]+s['d']); print('hand total',lb)
    a.drag(80,300,330,300); a.w(700); a.shot()
    a.sheet(OUT+f'flow{W}.png'); print(a.e[:5],'bad',ok.bad)
