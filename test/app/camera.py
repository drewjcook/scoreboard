from app import *
import time
cam=lambda f:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+MADE+f]
OPEN='Scan a barcode or photograph food'
live="(()=>{const v=document.querySelector('[data-a=video]');return !!(v&&v.srcObject&&v.srcObject.active&&!v.paused)})()"
still="document.querySelector('[data-a=still]').childElementCount"
with sync_playwright() as pw:
    a=A(pw); a.into(); print('key',a.js("Net.post('key',{key:'sk-ant-api03-GOOD'+'x'.repeat(30)+'9Zq4'}).then(r=>r.key,e=>JSON.stringify(e))")); a.x.storage_state(path=OUT+'state.json'); a.b.close()
    # only on Open Food Facts
    a=A(pw,args=cam('camOff.mjpeg'),state=OUT+'state.json'); a.into(); a.btn('Food',800); a.btn(OPEN,100); saw=False
    for _ in range(60):
        a.w(60)
        if a.js("!!document.querySelector('[data-a=still]')&&"+still): saw=True
        if 'Hy-Vee' in a.text(): break
    a.shot(); a.w(900); a.shot(); t=a.text(); ok('Hy-Vee Oat clusters' in t and 'Open Food Facts' in t and '220' in t,'found on the second list'); ok(not saw,'and nothing was ever photographed'); ok(not a.js("!!document.querySelector('[data-a=cam]')"),'the camera has closed'); a.dlg('Add',1200); ok(a.day()['eat'][-1]['n']=='Hy-Vee Oat clusters','added'); errs(a); a.b.close()
    # in neither list
    a=A(pw,args=cam('camNone.mjpeg'),state=OUT+'state.json'); a.into(); a.btn('Food',800); a.btn(OPEN,1200); a.shot(); a.w(2200); a.shot(); t=a.text(); ok('Not in the food lists' in t,'says so on the camera itself'); ok(a.js(live) and not a.js(still),'and the camera is still live'); a.w(2500); ok('Not in the food lists' in a.text() and a.js(live),'it waits for you'); a.btn('Photograph the label',1500); a.shot(); ok('Claude' in a.text() or 'label' in a.text(),'the button takes the photo'); a.dlg('Close',900)
    a.btn(OPEN,2600); a.btn('Enter the numbers',900); a.shot(); ok(a.js("!!document.querySelector('#meal-calories')"),'or type it in'); a.p.locator('#meal-name').fill('Store bread'); a.p.locator('#meal-calories').fill('120'); a.p.locator('#meal-protein').fill('4'); a.dlg('Next',600); a.dlg('Add',1100); ok(a.js("Store.data.app.meals.find(m=>m.n=='Store bread').code")=='79999000025','and it remembers the barcode'); a.btn(OPEN,2600); ok('Store bread' in a.text(),'so next time the barcode is enough'); a.dlg('Close',900); errs(a); a.b.close()
    # a barcode at the edge, while aiming at something else
    a=A(pw,args=cam('camEdge.mjpeg'),state=OUT+'state.json'); a.into(); a.btn('Food',800); a.btn(OPEN,4500); a.shot(); ok(a.js(live) and not a.js("!!document.querySelector('[data-a=sheet]')") and 'Not in' not in a.text(),'a barcode off to the side is left alone'); a.btn('Photograph the food',1000); a.btn('Estimate',1600); a.shot(); ok('Claude\u2019s estimate' in a.text(),'the photo is taken when you tap'); a.dlg('Close',900); errs(a); a.b.close()
    # the frozen camera: a failed photo, then another go
    a=A(pw,args=cam('camShake.mjpeg'),state=OUT+'state.json'); a.into(); a.btn('Food',800); a.btn(OPEN,1500); a.js("window.C=[];const o=Scan.jpeg;0")
    print('       sharpness now and then',a.js("""(async()=>{const v=document.querySelector('[data-a=video]');const lap=(c)=>{const x=c.getContext('2d'),n=360,d=x.getImageData((c.width-n)/2,(c.height-n)/2,n,n).data;let s=0;for(let i=0;i<d.length-n*4-8;i+=4){const a=d[i+1]-d[i+5];s+=a*a}return Math.round(s/1e4)};const grab=()=>{const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);return c};const r=[];for(let i=0;i<8;i++){r.push(lap(grab()));await new Promise(r=>setTimeout(r,97))}const t=performance.now(),b=[];for(let i=0;i<4;i++){b.push(lap(await Scan.sharp(v,()=>true)))}return {random:r,chosen:b,each:Math.round((performance.now()-t)/4)+' ms'}})()"""))
    a.btn('Photograph the food',1500); a.shot(); a.btn('Close the camera',900)
    a.js("Net.post=(p=>async(u,b)=>{if(u==='photo')return {got:{kind:'none'}};return p(u,b)})(Net.post);0"); a.btn(OPEN,1400); a.btn('Photograph the food',1500); a.btn('Estimate',900); a.shot(); ok('Retake photo' in a.text() and 'Add description' in a.text(),'an unreadable photo offers another go'); a.btn('Retake photo',1500); a.shot(); ok(a.js(live) and not a.js(still),'and the camera is live again, not the old photo'); a.btn('Close the camera',900); ok(not a.js("!!document.querySelector('[data-a=cam]')"),'closes'); errs(a); a.b.close()
    a.sheet(OUT+'g13.png'); print('bad',ok.bad)
