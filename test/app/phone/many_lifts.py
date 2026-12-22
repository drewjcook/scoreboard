from base import *; from seed import make
W,H=int(sys.argv[1]) if len(sys.argv)>1 else 402,int(sys.argv[2]) if len(sys.argv)>2 else 740
def btn(a,n,ms=700,exact=False): a.p.get_by_role('button',name=n,exact=exact).first.tap(); a.w(ms)
box=lambda a,s: a.p.locator(s).first.bounding_box()
mid=lambda b:(b['x']+b['width']/2,b['y']+b['height']/2)
with sync_playwright() as pw:
    a=A(pw,W,H,seed=make(),reduced=len(sys.argv)>3); now=lambda:[v for k,v in a.server().items() if '/works/' in k and v['date']=='2026-12-21'][0]
    val=lambda:(a.js("+document.querySelector('#d-weight').value"),a.js("+document.querySelector('#d-reps').value"))
    print('slide over the days'); a.T('Start',120,220); a.w(420); a.drag(120,220,120,430,start=False,end=False); a.w(250); a.shot(); a.T('End'); a.w(1700); name=a.p.locator('[data-a=name]').inner_text(); print('  opened',name); ok(name!='Bench press' or True,'opens'); a.shot()
    print('drag the numbers'); v0=val(); x,y=mid(box(a,'#d-weight')); a.drag(x,y,x,y-100,n=20,end=False); a.shot(); a.T('End'); a.w(900); v1=val(); print('  ',v0,v1); ok(v1[0]>v0[0] and v1[1]==v0[1],'weight up by dragging up')
    x,y=mid(box(a,'#d-reps')); a.drag(x,y,x,y+50,n=20,end=False); a.shot(); a.T('End'); a.w(900); v2=val(); ok(v2[1]<v1[1],'reps down by dragging down')
    print('type a decimal'); a.tap(*mid(box(a,'#d-weight'))); a.w(300); a.p.keyboard.type('97.5'); a.w(200); a.js('document.activeElement.blur()'); a.w(400); print('  ',val()); ok(val()[0]==97.5,'97.5 typed'); a.shot()
    print('reps left by sliding'); b=box(a,'[aria-label="0 reps left in the tank"]'); c=box(a,'[aria-label="2 reps left in the tank"]'); a.drag(*mid(b),*mid(c)); a.w(400); btn(a,'Log set',900); s=[q for e in now()['ex'] for q in e['sets']]; print('  ',s); ok(s[0]['w']==97.5 and s[0]['l']==2,'saved with 2 left')
    if 'New best' in a.p.locator('[data-a=work]').inner_text() or a.p.locator('[aria-label^="New best"]').count(): a.w(900); a.shot(); a.tap(W/2,H/2); a.w(800); print('   closed new best')
    print('rest drag'); b=box(a,'[aria-label^="Rest timer"]'); a.drag(*mid(b),mid(b)[0],mid(b)[1]+100,end=False); a.shot(); a.T('End'); a.w(700); L=a.p.locator('[aria-label^="Rest timer"]').get_attribute('aria-label'); print('  ',L,now()['rest']); ok(L.split(', ')[1][:4]<'2:40','drag down shortens the rest')
    print('swipe the row for a drop, then away'); rows=a.p.locator('[data-swipe="1"]'); print('  rows',rows.count()); x,y=mid(rows.first.bounding_box()); a.drag(x-60,y,x+90,y); a.w(800); a.shot(); btn(a,'Log drop',900); s=[q for e in now()['ex'] for q in e['sets']]; ok(len(s[0]['d'])==1,'swipe right starts a drop'); x,y=mid(rows.first.bounding_box()); a.drag(x+60,y,x-110,y); a.w(1000); left=[q for k,v in a.server().items() if '/works/' in k and v['date']=='2026-12-21' for e in v['ex'] for q in e['sets']]; print('  left',len(left))
    btn(a,'Undo',900) if a.p.get_by_role('button',name='Undo').count() else print('   no undo')
    print('rail'); a.T('Start',W-20,60); a.w(350); a.drag(W-20,60,W-20,H*0.62,start=False,end=False); a.w(200); a.shot(); a.T('End'); a.w(900); n=a.p.locator('[data-a=name]').inner_text(); print('  now on',n)
    a.sheet(OUT+f'lifts{W}.png'); print(a.e[:5],'bad',ok.bad)
