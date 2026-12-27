# the microphone on Lift, on three sizes of iPhone with the keyboard up
from app import *
MIC='Say what you did'; BTN='[data-a=talkBtn]'
# a made-up iPhone keyboard: KB is how tall it is
KEYS="window.KB=0;Object.defineProperty(VisualViewport.prototype,'height',{get(){return innerHeight-window.KB}});window.keys=(n)=>{window.KB=n;visualViewport.dispatchEvent(new Event('resize'))}"
bar=lambda a:a.p.locator(BTN).inner_text()
box=lambda a,q:a.js("(()=>{const r=document.querySelector(%s).getBoundingClientRect();return {x:r.x,y:r.y,b:r.bottom,r:r.right,w:r.width,h:r.height}})()"%json.dumps(q))
def done(a,ms=1700): a.p.locator(BTN).tap(); a.w(ms)
def say(a,t,day=0): a.p.locator('[data-day="%d"]'%day).get_by_role('button',name=MIC).tap(); a.w(500); a.p.keyboard.type(t); done(a)
def undo(a): a.p.get_by_role('button',name='Undo').locator('visible=true').first.tap(); a.w(700)
ALL="I played pickleball for 30 minutes and then lifted. Bench 155 for 6, 5 and 5, pushdowns 50 for 12 twice, incline dumbbell with 60s. Then I had chicken and rice and a protein shake"
with sync_playwright() as pw:
    for w,h,st,sb,kb in ((402,874,59,34,336),(375,667,20,0,304),(350,640,20,0,304)):
        print(w,h); a=A(pw,w=w,h=h,st=st,sb=sb,init=KEYS); a.into(); a.js("Net.post('key',{key:'sk-ant-api03-GOOD'+'x'.repeat(30)+'9Zq4'})"); a.w(700); a.shot(); m=a.js("(()=>{const p=document.querySelector('[data-day=\"0\"]'),h=p.querySelector('h1').getBoundingClientRect(),b=[...p.querySelectorAll('button')].slice(0,3).map(e=>e.getBoundingClientRect());return {r:h.right,b:b.map(x=>[x.x,x.width,x.height]),e:b[2].right}})()"); ok(m['r']<=m['b'][0][0]+6 and all(x[1]>=44 and x[2]>=44 for x in m['b']) and m['e']<=w,'the date, the microphone and the arrows fit')
        a.btn(MIC,100); a.js('keys(%d)'%kb); a.w(700); q=box(a,BTN); z=box(a,'[data-a=talkSay]'); ok(abs(q['y']+66-(h-kb))<2 and z['y']>=st+60 and z['b']<=q['y']+1 and z['h']>120,'Done sits on the keyboard, the words above it'); a.p.keyboard.type(ALL+'. '+ALL); a.w(300); a.shot(); ok(a.js("(()=>{const t=document.querySelector('#talk');return t.scrollHeight-t.scrollTop-t.clientHeight<30})()"),'long ones scroll'); a.js('keys(0)'); a.p.locator('#talk').fill(ALL); done(a); a.shot(); ok(a.js("[...document.querySelectorAll('[data-said]')].every(e=>e.scrollWidth<=e.clientWidth+1&&[...e.querySelectorAll('input,span')].every(x=>x.getBoundingClientRect().right<=innerWidth-19))"),'every line fits')
        l=a.p.locator('[data-hole]').first; l.tap(); a.js('keys(%d)'%kb); a.w(800); r=box(a,'[data-hole]'); q=box(a,BTN); a.shot(); ok(r['y']>=st+60 and r['b']<q['y'],'the box being typed in is above the button, and both above the keyboard'); a.p.keyboard.type('8'); a.js('keys(0)'); done(a,1200); ok(a.js("Object.values(Store.data.works).some(w=>w.ex.some(x=>x.n==='Incline dumbbell'&&x.sets.some(s=>s.r===8)))"),'and logs from there'); a.shot(); b=a.js("(()=>{const e=document.querySelector('[data-hold=Other]').getBoundingClientRect(),c=document.querySelector('[data-hold=Other]').nextElementSibling;return {r:c.getBoundingClientRect().right,w:c.getBoundingClientRect().width,s:c.scrollWidth}})()"); ok(b['r']<=w+1 and b['s']<=b['w']+1,'the buttons under the days still fit'); undo(a); a.sheet(OUT+'say_%d.png'%w); errs(a); a.b.close()
print('bad',ok.bad)
