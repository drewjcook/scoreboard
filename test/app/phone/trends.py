from base import *; from seed import make
W,H=int(sys.argv[1]) if len(sys.argv)>1 else 402,int(sys.argv[2]) if len(sys.argv)>2 else 740
def btn(a,n,ms=700,exact=False): a.p.get_by_role('button',name=n,exact=exact).first.tap(); a.w(ms)
box=lambda a,s: a.p.locator(s).first.bounding_box()
with sync_playwright() as pw:
    a=A(pw,W,H,seed=make())
    print('trends'); a.tapt('nav button:nth-child(4)',1300); txt=lambda:a.p.locator('[data-a=tCap]').inner_text().replace('\n',' ')
    t0=txt(); a.shot(); b=box(a,'[data-a=chart]'); a.T('Start',60,b['y']+80); a.w(400); a.drag(60,b['y']+80,250,b['y']+80,start=False,end=False); a.shot(); print('  scrub',txt()); ok(__import__('re').search(r'^best on [A-Z][a-z][a-z] \d+$',txt()),'scrub shows a date'); a.T('End'); a.w(400); ok(txt()==t0,'back after letting go')
    a.drag(300,100,120,100); a.w(900); t1=txt(); print('  ',t0,'->',t1); ok(t1!=t0,'swipe to the next exercise'); a.shot()
    b=box(a,'[data-a=tHead] [data-drag]'); a.drag(b['x']+40,b['y']+22,b['x']+40,b['y']-40,n=16); a.w(1200); r=a.p.locator('[data-a=tHead] [data-drag]').get_by_role('button',name='Lift time range').get_attribute('aria-label'); print('  ',r); ok('6 months' in r or '1 year' in r,'drag the range'); a.shot()
    b=box(a,'[data-a=p3] svg[aria-label^="7-day"]'); a.js("document.querySelector('[data-a=p3]').scrollTop+=%f"%(b['y']-300)); a.w(200); b=box(a,'[data-a=p3] svg[aria-label^="7-day"]'); a.drag(80,b['y']+50,200,b['y']+50,end=False); a.w(100); t=a.p.locator('[data-of=wt]').inner_text(); ok('7-day average, ' in t,'a finger on body weight reads a day'); a.shot(); a.T('End')
    print('exports'); a.js("document.querySelector('[data-a=p3]').scrollTop=9999"); a.w(200); btn(a,'Settings',900); btn(a,'Lifts',500); btn(a,'Check-ins',500); S=a.js('MOCK.saves'); 
    for x in S: x['data']=a.js("fetch(%r).then(r=>r.text())"%x['href']); print('  ',x['filename'],len(x['data'].split('\n'))); print('    '+'\n    '.join(x['data'].split('\n')[:3]))
    sets=sum(len(x['sets']) for k,v in a.server().items() if '/works/' in k for x in v['ex']); ok(len(S[0]['data'].split('\n'))==sets+1,'every set is in the file (%d)'%sets); a.shot()
    btn(a,'Close',900); print('the page scrolls'); a.js("document.querySelector('[data-a=p3]').scrollTop=0"); a.drag(200,500,200,200); a.w(900); y=a.js("document.querySelector('[data-a=p3]').scrollTop"); print('  ',y); ok(y>150,'finger scroll works over the page')
    a.js("document.querySelector('[data-a=p3]').scrollTop=0"); b=box(a,'[data-a=chart]'); a.drag(200,b['y']+100,200,b['y']-90); a.w(900); y=a.js("document.querySelector('[data-a=p3]').scrollTop"); print('   from the chart',y)
    a.sheet(OUT+f'trend{W}.png'); print(a.e[:5],'bad',ok.bad)
