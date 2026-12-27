# going by 2.5 lb: a switch between -5 and +5, remembered for each exercise, on every phone and in the backup
from app import *
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(375,667,0),(350,640,0)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb); a.code('482915',1200); a.into(); a.w(500); fine=lambda p=a: p.js("(Store.data.app.fine||[]).map(x=>x.n)"); sw=a.p.get_by_role('button',name='Go by 2.5 pounds',exact=True)
    val=lambda: a.js("+document.querySelector('#d-weight').value"); keys=lambda: a.js("[...document.querySelectorAll('[data-a=nums] button')].map(b=>b.innerText.trim())"); on=lambda: sw.get_attribute('aria-pressed')=='true'; head=lambda: a.js("document.querySelector('[data-a=name]').innerText")
    def put(v): q=a.p.locator('#d-weight'); a.p.evaluate("()=>document.querySelector('#d-weight').focus()"); q.fill(str(v)); a.js("document.activeElement.blur()"); a.w(450)
    def shown(): return a.js("""(()=>{const b=document.querySelector('[data-a=numW]'),B=b.getBoundingClientRect();if(getComputedStyle(b).opacity!=='1')return 'text';let t='';for(const c of b.firstElementChild.children){const r=c.getBoundingClientRect(),pad=parseFloat(getComputedStyle(c).paddingLeft)*r.width/c.offsetWidth;if(r.width<4)continue;if(r.left+pad<B.left-1||r.right-pad>B.right+1)return 'cut off';const m=c.firstElementChild&&new DOMMatrix(getComputedStyle(c.firstElementChild).transform).m42,z=c.firstElementChild&&c.firstElementChild.offsetHeight;t+=c.firstElementChild?Math.round(-m/z*10):'.'}return t})()""")
    fits=lambda: a.js("(()=>{const g=[...document.querySelectorAll('[data-a=nums] button')],m=innerWidth>=375?44:36;return g.every(b=>b.offsetWidth>=m&&b.offsetHeight>=44&&b.scrollWidth<=b.clientWidth)&&g.slice(0,3).every(b=>b.offsetWidth>=44)})()")
    # how tall the main digits are for the weight and for the reps, and the ones after the point
    tall=lambda: a.js("""(()=>{const h=(n,z)=>{const e=document.querySelector('[data-a='+n+']').firstElementChild,k=new DOMMatrix(getComputedStyle(e).transform).a;return [...e.children].filter(c=>c.offsetWidth>3).map(c=>Math.round(parseFloat(getComputedStyle(c).fontSize)*k))};return [h('numW')[0],h('numR')[0],h('numW').pop()]})()""")
    a.js("[...document.querySelectorAll('[data-a=p0] button')].find(b=>/Chest/.test(b.innerText)).click()"); a.w(2300); one=head(); put(45)
    ok(keys()[:3]==['\u22125','2.5','+5'] and not on(),'off to start with: %s'%keys()); ok(fits(),'every button is big enough and nothing is cut off'); a.btn('5 pounds more',500); ok(val()==50 and shown()=='50','by 5: %s'%shown()); a.btn('5 pounds less',500); full=tall(); a.shot()
    # ---- on: the buttons, and what's logged. While it changes size the digits stay side by side, and none is cut off
    WATCH="window.GAP=[];(function f(){const d=[...document.querySelector('[data-a=numW]').firstElementChild.children].map(c=>c.getBoundingClientRect()).filter(r=>r.width>1),k=d[0].height;for(let i=1;i<d.length;i++)GAP.push((d[i].left+d[i].width/2-d[i-1].left-d[i-1].width/2)/k);if(GAP.length<40)requestAnimationFrame(f)})()"
    a.js(WATCH); sw.tap(); a.w(900); g=a.js('GAP'); ok(len(g)>=20 and max(g)-min(g)<.01,'the digits move as one: %.3f to %.3f'%(min(g),max(g))); ok(on() and keys()[:3]==['\u22122.5','2.5','+2.5'] and fine()==[one],'on, for %s: %s'%(fine(),keys())); ok(val()==45,'the weight stays where it was'); ok(fits(),'still fits'); ok(tall()==full,'and as big as it was: %s'%tall())
    a.btn('2.5 pounds less',700); ok(val()==42.5 and shown()=='42.5','down to %s'%shown()); h=tall(); ok(h[:2]==full[:2] and h[0]==h[1] and h[2]<h[0]*.6,'42 is as big as before and as big as the reps, and only the .5 is smaller: %s'%h); a.shot(); Z="new DOMMatrix(getComputedStyle(document.querySelector('[data-a=numW]').firstElementChild).transform).a"; size=a.js(Z); a.btn('2.5 pounds more',700); ok(val()==45 and shown()=='45','and back to %s'%shown()); ok(a.js(Z)==size,'at the same size, so it doesn\'t jump')
    a.btn('2.5 pounds less',500); a.btn('Log set 1',1500); ok(a.js("Object.values(Store.data.works).find(x=>!x.done).ex[0].sets.map(s=>s.w)")==[42.5] and val()==42.5,'42.5 is logged, and the next set starts there'); a.shot()
    put(142.5); h=tall(); ok(shown()=='142.5' and h[0]==h[1] and h[0]>full[0]*.75,'a heavier one fits, at the same size as the reps: %s, %s'%(shown(),h)); put(447.5); ok(shown()=='447.5','the widest one going by 2.5 fits: %s'%shown()); put(41.25); ok(val()==41.25 and shown()=='41.25','anything else can still be typed: %s'%shown()); put(42.5)
    # ---- scrolling stops at every 2.5
    q=a.p.locator('#d-weight').bounding_box(); x,y=q['x']+q['width']/2,q['y']+q['height']/2; seen=set(); a.T('Start',x,y)
    for i in range(1,40): a.T('Move',x,y-i*4); a.w(16); seen.add(val())
    a.w(300); a.shot(); a.T('End'); a.w(1300); seen=sorted(seen); ok(len(seen)>=4 and all(b-c==2.5 for b,c in zip(seen[1:],seen)),'by finger: %s'%seen); ok(val()%2.5==0 and shown()==('%g'%val()),'and it settles on one: %s'%shown())
    # ---- the other exercises aren't touched, and it's there next time
    a.p.locator('[data-a=rail] button').nth(1).tap(); a.w(1100); ok(head()!=one and not on() and keys()[0]=='\u22125',head()+' still goes by 5'); a.p.locator('[data-a=rail] button').nth(0).tap(); a.w(1100); ok(on(),one+' still goes by 2.5')
    a.p.reload(); a.w(1700); ok(on() and head()==one,'and after opening the app again'); a.btn('+ Drop',900); ok(val()==32.5,'a drop is worked out by 2.5 too: %s'%val()); a.btn('Cancel',700)
    sw.tap(); a.w(600); ok(not on() and fine()==[] and a.js("Store.data.app.fine===undefined"),'off again, and nothing is left behind'); put(100); a.shot(); a.sheet(OUT+'halves_%d.png'%w)
    # while typing, each part shows as it's typed
    a.p.evaluate("()=>document.querySelector('#d-weight').focus()"); a.p.keyboard.type('27'); a.w(350); s1=shown(); a.p.keyboard.type('.'); a.w(350); s2=shown(); a.p.keyboard.type('5'); a.w(350); s3=shown(); ok((s1,s2,s3,val())==('27','27.','27.5',27.5),'typed: %s, %s, %s'%(s1,s2,s3)); h=tall(); ok(h[0]==full[0],'at full size: %s'%h); a.js("document.activeElement.blur()"); a.w(300)
    if w!=402: a.js("Object.keys(Store.data.works).forEach(k=>Store.dropWork(k))"); a.w(1300); errs(a); a.b.close(); continue
    # ---- a second phone, both with no signal, the backup, and a new name for one of your own
    sw.tap(); a.w(1200); b=A(pw); b.code('482915',1500); b.into(); b.w(1200); ok(fine(b)==[one],'on a second phone too'); a.x.set_offline(True); b.x.set_offline(True)
    a.js("Store.setApp({fine:Store.data.app.fine.concat({n:'From a'})})"); b.js("Store.setApp({fine:Store.data.app.fine.concat({n:'From b'})})"); a.x.set_offline(False); b.x.set_offline(False)
    for p in (a,b,a,b): p.js('Store.sync()'); p.w(900)
    ok(all(set(fine(p))=={one,'From a','From b'} for p in (a,b)),'two phones with no signal keep both'); b.b.close()
    a.js("window.F=Store.copy();Store.setApp({fine:[{n:'Newer'}]});Store.bring(F);0"); ok(set(fine())=={'Newer',one,'From a','From b'},'the backup brings back what\'s missing: %s'%fine()); a.btn('Finish',2800); a.btn('Back to days',1300)
    a.js("Store.setApp({custom:[{n:'Cable squeeze',t:'Squeeze',m:'chest',kind:'load',w:20,r:10}],fine:[{n:'Cable squeeze'}]})"); a.w(600)
    a.btn('Other',900); a.btn('Build a workout instead',600); a.dlg('Chest',500); a.dlg('Edit Cable squeeze',700); a.p.locator('#own-name').fill('Cable crossover'); a.dlg('Save',900); ok(fine()==['Cable crossover'],'a new name takes it along: %s'%fine())
    a.js("Store.setApp({fine:undefined,custom:undefined});Object.keys(Store.data.works).forEach(k=>Store.dropWork(k))"); a.w(1300); ok(a.js('Store.pending()')==0,'all on the server'); errs(a); a.b.close()
print('bad',ok.bad)
