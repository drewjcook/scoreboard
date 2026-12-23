from app import *
import time
D="document.querySelector('[data-a=nights] h1').textContent"; UP="!!document.querySelector('[data-a=nights]')"
def fresh(pw,f,**k):
    a=A(pw,**k); a.into(); a.js("Store.bring(%s)"%json.dumps(open(MADE+'%s.json'%f).read())); a.w(1500); a.p.reload(); a.w(2000); return a
def main(pw):
    n=A(pw,h=815,sb=34); n.into(); n.btn('Check-in',900); ok(n.p.locator('[data-a=slN]').is_disabled(),'nothing to open before the first night'); n.p.locator('[data-a=sleep]').tap(); n.w(500); ok(not n.js(UP) and n.day().get('wake') is not None,'one tap on the bar logs the same as last time'); n.p.locator('[data-a=sleep]').tap(); n.w(900); ok(n.js(UP),'the next tap opens the history'); n.shot(); n.p.get_by_role('button',name='Close').first.tap(); n.w(600); n.btn('Trends',900); n.js("document.querySelector('[data-a=p3]').scrollTop=99999"); n.w(300); n.shot(); n.sheet(OUT+'g15new.png'); errs(n); n.b.close()
    a=fresh(pw,'watch',h=815,sb=34); a.btn('Check-in',1200)
    a.c.send('Animation.enable'); a.c.send('Animation.setPlaybackRate',{'playbackRate':.1}); a.p.locator('[data-a=slN]').tap(); t0=time.time()
    for t in (60,140,230,360,520): a.w(max(1,t/.1-(time.time()-t0)*1000)); a.shot()
    a.c.send('Animation.setPlaybackRate',{'playbackRate':1}); a.w(900); a.shot(); ok('Dec 22' in a.js(D),'opens on the night you were looking at')
    a.c.send('Animation.setPlaybackRate',{'playbackRate':.1}); a.btn('Close',900); a.shot(); a.c.send('Animation.setPlaybackRate',{'playbackRate':1}); a.w(1800); a.sheet(OUT+'g15fly.png'); ok(not a.js(UP),'X closes'); ok(a.js("getComputedStyle(document.querySelector('[data-a=slN]')).visibility")=='visible','')
    a.p.locator('[data-a=slN]').tap(); a.w(900); a.drag(120,200,240,203); a.w(600); ok('Dec 21' in a.js(D),'swipe right: the night before'); a.drag(240,200,120,203); a.w(600); ok('Dec 22' in a.js(D),'swipe left: back'); a.drag(240,200,120,203); a.w(500); ok('Dec 22' in a.js(D),'nothing after today')
    N=a.js("Object.keys(Store.data.days).length"); a.drag(372,650,150,655,n=30); a.w(500); d=a.js(D); ok('Dec 12' in d or 'Dec 13' in d,'drag along the bars: '+d)
    a.drag(200,650,48,650,n=10) if 0 else None; a.T('Start',200,650); a.T('Move',48,650); a.w(1400); a.shot(); a.T('End'); a.w(500); ok('Nov' in a.js(D) or 'Oct' in a.js(D),'hold at the left keeps going: '+a.js(D)); a.shot()
    a.T('Start',200,650); a.T('Move',30,650); a.w(4500); a.T('End'); a.w(500); ok('Oct 12' in a.js(D),'all the way to the first night: '+a.js(D)); a.shot()
    a.T('Start',200,650); a.T('Move',392,650); a.w(5500); a.T('End'); a.w(600); ok('Dec 22' in a.js(D),'and back to today'); 
    a.p.touchscreen.tap(382-22.2*5-8,650); a.w(500); ok('Dec 17' in a.js(D) and 'Log this night' in a.text(),'a missing night offers to log it'); a.btn('Log this night',1100); ok(not a.js(UP) and a.js("document.querySelector('[data-a=p1]').innerText").find('Dec 17')>=0,'and takes you to that day'); a.shot(); a.p.locator('[data-a=sleep]').tap(); a.w(500); a.p.locator('[data-a=slN]').tap(); a.w(900); ok('Dec 17' in a.js(D) and 'Log this night' not in a.text(),'logged, and it opens on that night'); a.shot()
    a.drag(200,150,204,420,n=12); a.w(700); ok(not a.js(UP),'pull down closes'); a.p.locator('[data-a=slN]').tap(); a.w(900); a.drag(200,150,204,195,n=12,wait=40); a.w(600); ok(a.js(UP),'a small pull springs back'); a.p.locator('#night').focus(); a.p.keyboard.press('ArrowRight'); a.w(400); ok('Dec 18' in a.js(D),'arrow keys: '+a.js(D)); a.btn('Close',800); ok(not a.js(UP),'closes from another night')
    a.btn('Trends',1100); a.btn('Your average night',900); ok(a.js(UP) and 'Dec 22' in a.js(D),'opens from Trends too'); a.shot(); a.btn('Close',800); a.js("document.querySelector('[data-a=p3]').scrollTop=99999"); a.w(300); t=a.js("document.querySelector('[data-a=p3]').innerText"); ok('Settings' in t and 'Friends' in t and 'Export' not in t and 'Apple Watch' not in t,'two buttons at the bottom of Trends')
    a.btn('Settings',900); a.shot(); a.p.locator('[data-a=sheet]').get_by_text('Automatic sleep').tap(); a.w(700); ok('Copy the setup text' in a.text(),'Automatic sleep is in there'); a.btn('Copy just the link',300); ok('/s/' in a.js('navigator.clipboard.readText()'),'copies the link'); a.shot(); a.btn('Back to Settings',400); ok('Sign out' in a.text(),'back goes to Settings'); a.p.locator('[data-a=sheet]').get_by_text('Claude').tap(); a.w(700); ok('Sonnet' in a.text() and 'Sign out' not in a.text(),'Claude is in there'); a.shot(); a.btn('Back to Settings',400)
    with a.p.expect_download() as dl: a.dlg('Check-ins',500)
    ok(dl.value.suggested_filename.endswith('.csv'),'exports'); a.dlg('Close',800); a.sheet(OUT+'g15.png'); errs(a)
    a.dlg if 0 else None; a.btn('Settings',800); a.btn('Sign out on this device',2500); ok('passcode' in a.text().lower(),'signs out'); a.b.close(); print('bad',ok.bad)

if __name__=='__main__':
    with sync_playwright() as pw: main(pw)
