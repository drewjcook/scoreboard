# the bar at the bottom: it swells while held, the slider comes to the finger, and past an end it stretches that way
from app import *
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(375,667,0),(350,640,0)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb); a.code('482915',1200); a.into(); a.w(700)
    R=lambda n: a.js("(()=>{const r=document.querySelector('[data-a=%s]').getBoundingClientRect();return [r.left,r.right,r.top,r.bottom]})()"%n)
    on=lambda: a.js("document.querySelector('nav [aria-current=true]').innerText"); size=lambda r: (r[1]-r[0],r[3]-r[2]); mid=lambda r: (r[0]+r[1])/2
    # how far each white word is from the black one under it
    off=lambda: a.js("(()=>{const m=(e)=>{const r=document.createRange();r.selectNodeContents(e);const b=r.getBoundingClientRect();return [(b.left+b.right)/2,(b.top+b.bottom)/2]},W=[...document.querySelectorAll('[data-a=pillIn] span')].map(m);return Math.max(...[...document.querySelectorAll('[data-a=tabs] button')].map((b,i)=>Math.hypot(m(b)[0]-W[i][0],m(b)[1]-W[i][1])))})()")
    bar,pill=R('tabs'),R('pill'); y=(bar[2]+bar[3])/2; tw=(bar[1]-bar[0]-10)/4; X=lambda i: bar[0]+5+tw*(i+.5); ok(on()=='Lift' and off()<.6,'at rest the words line up: %.2f'%off())
    a.T('Start',X(0),y); a.w(500); b,p=R('tabs'),R('pill'); ok(size(b)[0]>size(bar)[0]+6 and size(b)[1]>size(bar)[1] and size(p)[0]>size(pill)[0]+6,'held, the bar goes from %.0f to %.0f and the slider from %.0f to %.0f'%(size(bar)[0],size(b)[0],size(pill)[0],size(p)[0])); a.shot()
    for i in range(1,15): a.T('Move',X(0)+i*tw*.1,y); a.w(12)
    a.w(250); b,p=R('tabs'),R('pill'); ok(abs(mid(p)-(X(0)+1.4*tw))<4,'the slider is right under the finger: %.1f away'%(mid(p)-X(0)-1.4*tw)); ok(off()<.6,'and the words still line up: %.2f'%off()); a.shot()
    for side,x in (('right',w-2),('left',2)):
        for i in range(1,16): a.T('Move',X(1.4)+(x-X(1.4))*i/15,y); a.w(12)
        a.w(450); e=R('tabs'); q=R('pill'); far,near=(e[0]-b[0],e[1]-b[1]) if side=='right' else (b[1]-e[1],b[0]-e[0]); ok(near>2 and abs(far)<1.5,'past the %s end it stretches %.1f that way, held at the other end'%(side,near)); ok(e[0]>=0 and e[1]<=w and q[0]>e[0] and q[1]<e[1],'and stays on the screen, with the slider inside it'); a.shot()
    for i in range(1,16): a.T('Move',2+(X(2)-2)*i/15,y); a.w(12)
    a.w(200); a.T('End'); a.w(900); ok(on()=='Food','let go over Food and it opens: '+on()); r=R('tabs'); ok(all(abs(m-n)<.3 for m,n in zip(r,bar)),'and the bar is as it was')
    # ---- a tap, a swipe up to leave the app, and a drag that iPhone cuts off
    a.T('Start',X(3),y); a.w(50); a.T('End'); a.w(1000); ok(on()=='Trends' and all(abs(m-n)<.3 for m,n in zip(R('tabs'),bar)),'a tap still opens a tab: '+on())
    a.T('Start',X(0),y)
    for i in range(1,12): a.T('Move',X(0)+i*.6,y-i*22); a.w(12)
    a.T('End'); a.w(900); ok(on()=='Trends' and all(abs(m-n)<.3 for m,n in zip(R('tabs'),bar)),'swiping up from Lift changes nothing: '+on())
    a.T('Start',X(3),y)
    for i in range(1,15): a.T('Move',X(3)-i*tw*.18,y); a.w(12)
    a.T('Cancel'); a.w(900); ok(on()=='Trends' and abs(mid(R('pill'))-X(3))<1 and all(abs(m-n)<.3 for m,n in zip(R('tabs'),bar)),'a drag that was cut off goes back: '+on())
    a.p.emulate_media(reduced_motion='reduce'); a.T('Start',X(3),y); a.w(300); ok(abs(size(R('tabs'))[0]-size(bar)[0])<.3,'with Reduce Motion on it keeps its size'); a.T('End'); a.w(300); a.p.emulate_media(reduced_motion='no-preference')
    a.sheet(OUT+'tabbar_%d.png'%w); errs(a); a.b.close()
print('bad',ok.bad)
