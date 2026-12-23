# nothing zooms, by pinching or by tapping twice, and quick taps on buttons and numbers all still count
from app import *
SCALE='visualViewport.scale'
with sync_playwright() as pw:
    a=A(pw,perms=['camera'],init="addEventListener('touchend',e=>{(window.ends=window.ends||[]).push(e.defaultPrevented)})"); c=a.c
    def pinch(x,y):   # two fingers moving apart
        at=lambda d: [{'x':x,'y':y-d,'id':0},{'x':x,'y':y+d,'id':1}]
        c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':at(20)})
        for i in range(1,13): c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':at(20+i*12)}); a.w(12)
        c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); a.w(250); return a.js(SCALE)
    def twice(sel):   # two quick taps, about 80 ms apart
        b=a.p.locator(sel).locator('visible=true').first.bounding_box(); x,y=b['x']+b['width']/2,b['y']+b['height']/2; a.js('window.ends=[]')
        for _ in range(2): a.T('Start',x,y); a.w(25); a.T('End'); a.w(40)
        a.w(350); return a.js('window.ends')
    ok(pinch(200,300)==1,'the passcode page doesn\'t pinch'); K=lambda n: "button:text-is('%s')"%n; N=lambda: a.p.locator('[data-a=cells]').get_attribute('aria-label')
    r=twice(K(5)); ok(N().startswith('2 of') and r==[False,False],'5 twice, quickly, is two digits: %s'%N()); [a.btn(d,60) for d in '2915']; a.w(900); [a.btn(d,60) for d in '552915']; a.w(1500); a.into(); a.w(1500)
    ok(pinch(200,150)==1,'nor the first page'); a.w(400); r=twice('h1'); ok(r==[False,True],'a second quick tap on words does nothing: %s'%r); a.w(500); r=twice('h1'); ok(r==[False,True],'every time')
    a.btn('Check-in',900); ok(pinch(200,90)==1 and pinch(200,500)==1,'nor Check-in'); a.w(400); a.shot(); r=twice("h2:text-is('Rested')"); a.shot(); ok(r==[False,True],'words there too: %s'%r)
    n=a.p.locator('#bw').locator('xpath=ancestor::*[@data-drag][1]').bounding_box(); a.p.touchscreen.tap(n['x']+n['width']/2,n['y']+n['height']/2); a.w(400); a.shot(); ok(a.js("document.activeElement.id")=='bw','tapping the weight still types'); a.js('document.activeElement.blur()'); a.w(300)
    a.btn('Food',900); ok(pinch(200,90)==1 and pinch(200,500)==1,'nor Food'); a.w(400); r=twice("h2:text-is('Protein today')"); ok(r==[False,True],'words on Food: %s'%r); a.w(400)
    a.btn('Trends',900); ok(pinch(200,300)==1,'nor Trends'); top=lambda: a.js("Math.max(...[...document.querySelectorAll('[data-a=p3],[data-a=p3] *')].map(e=>e.scrollTop))"); t0=top(); a.drag(200,600,200,250); a.w(400); ok(top()>t0+100,'and it still scrolls: %d to %d'%(t0,top()))
    a.shot(); a.sheet(OUT+'g34.png'); a.btn('Settings',900); ok(pinch(200,700)==1,'nor a sheet'); ok(a.js(SCALE)==1,'all still at normal size'); errs(a); print('bad',ok.bad)
