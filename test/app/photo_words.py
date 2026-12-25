# words that go with a photo of food: with it, without it, taking it again, and changing them from the answer
from app import *
cam=lambda f:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+MADE+f]
OPEN='Scan a barcode or photograph food'; SNAP='Photograph the food'
live="(()=>{const v=document.querySelector('[data-a=video]');return !!(v&&v.srcObject&&v.srcObject.active&&!v.paused)})()"
still="document.querySelector('[data-a=still]').childElementCount"
asked=lambda: json.loads(urllib.request.urlopen('http://127.0.0.1:8899').read())   # everything Claude has been asked so far
desc=lambda a:a.js("document.querySelector('#desc').value")
on=lambda a:a.js("document.activeElement.id")
sheet=lambda a:a.js("!!document.querySelector('[data-a=sheet]')")
box=lambda a,q:a.js("(()=>{const e=document.querySelector(%s),r=e.getBoundingClientRect();return {x:r.x,y:r.y,b:r.bottom,r:r.right,h:r.height,see:getComputedStyle(e).visibility}})()"%json.dumps(q))
BAR='[data-a=descBar]'
# a made-up iPhone keyboard: KB is how tall it is
KEYS="window.KB=0;Object.defineProperty(VisualViewport.prototype,'height',{get(){return innerHeight-window.KB}});window.keys=(n)=>{window.KB=n;visualViewport.dispatchEvent(new Event('resize'))}"
def snap(a): a.btn(OPEN,1500); a.btn(SNAP,1100)
def add_key(a): a.js("Net.post('key',{key:'sk-ant-api03-GOOD'+'x'.repeat(30)+'9Zq4'})"); a.w(900)
with sync_playwright() as pw:
    a=A(pw,args=cam('plate.mjpeg'),init=KEYS); a.into(); add_key(a); a.btn('Food',800); n=len(asked())
    # only a photo
    snap(a); a.shot(); q=box(a,BAR); ok(q['see']=='visible' and q['b']<874 and desc(a)=='' and a.js(still)==1 and not sheet(a),'the photo waits, with a box for words'); ok(len(asked())==n,'and nothing has been sent')
    ok(on(a)!='desc','no keyboard unless you want it'); a.btn('Estimate',1500); a.shot(); L=asked(); ok(len(L)==n+1 and L[-1]['img'] and L[-1]['said'] is None and not L[-1]['again'],'a photo by itself is sent by itself'); ok('Claude\u2019s estimate' in a.text() and '560' in a.text(),'and estimated')
    ok('Retake photo' in a.text() and 'Add description' in a.text() and 'Edit description' not in a.text(),'both ways to correct it are there'); ok(box(a,BAR)['see']=='hidden','the box is out of the way')
    # words after all, on the same photo
    a.p.locator('#scan-name').fill('Lunch box'); a.btn('Add description',60); ok(on(a)=='desc','the keyboard opens in the same tap'); a.w(900); ok(not sheet(a) and a.js(still)==1 and box(a,BAR)['see']=='visible','the photo is still there'); a.p.keyboard.type('Chicken thigh cooked in 1 tbsp sesame oil, 1 cup rice'); a.shot()
    a.btn('Estimate',1500); a.shot(); L=asked(); ok(L[-1]['img'] and L[-1]['said']=='Chicken thigh cooked in 1 tbsp sesame oil, 1 cup rice' and L[-1]['again'],'photo and words go together: %s'%L[-1]['said']); ok('700' in a.text(),'new numbers'); ok(a.js("document.querySelector('#scan-name').value")=='Lunch box','a name you typed stays')
    # change the words, then change nothing
    a.btn('Edit description',900); ok(desc(a).endswith('1 cup rice') and on(a)=='desc','the words are there to change'); a.p.locator('#desc').fill('Chicken thigh, 2 cups rice'); a.btn('Estimate',1500); ok('905' in a.text() and asked()[-1]['said']=='Chicken thigh, 2 cups rice','changed'); n=len(asked())
    a.btn('Edit description',900); a.btn('Estimate',900); ok(len(asked())==n and '905' in a.text() and sheet(a),'nothing changed: the same answer, without asking again')
    # another photo, the same words
    a.btn('Retake photo',60); a.w(1700); a.shot(); ok(a.js(live) and a.js(still)==0 and not sheet(a) and box(a,BAR)['see']=='hidden','the camera is live again'); a.btn(SNAP,1100); ok(desc(a)=='Chicken thigh, 2 cups rice','the words stayed'); a.btn('Retake',1600); ok(a.js(live) and len(asked())==n,'again, before Claude has seen it'); a.btn(SNAP,1100); ok(desc(a)=='Chicken thigh, 2 cups rice','and still'); a.btn('Estimate',1500); L=asked(); ok(len(L)==n+1 and not L[-1]['again'],'a new photo is a new estimate')
    a.dlg('Add',1300); e=a.day()['eat'][-1]; ok(e['n']=='Chicken, rice and veg' and e['c']==905 and e['q']==1,'added: %s %s'%(e['n'],e['c'])); ok(not a.js("!!document.querySelector('[data-a=cam]')"),'the camera has closed')
    # closing it forgets the words
    snap(a); ok(desc(a)=='','no words left over from last time'); a.p.locator('#desc').fill('something'); a.btn('Close the camera',900); ok(not a.js("!!document.querySelector('[data-a=cam]')") and len(asked())==n+1,'closed, nothing sent'); snap(a); ok(desc(a)=='','and gone'); a.shot()
    # when it can't tell, and when Claude is busy
    a.p.locator('#desc').fill('blurry'); a.btn('Estimate',1500); a.shot(); t=a.text(); ok('Couldn\u2019t read that' in t and all(x in t for x in ('Retake photo','Edit description','Enter the numbers')),'it can\u2019t tell: another photo, other words, or by hand'); a.btn('Edit description',900); a.p.locator('#desc').fill('turkey'); a.btn('Estimate',1500); ok('520' in a.text(),'the words were enough')
    a.btn('Edit description',900); a.p.locator('#desc').fill('overload'); a.btn('Estimate',4800); ok('busy right now' in a.text() and 'Try again' in a.text(),'busy: try again'); n=len(asked()); a.btn('Try again',4800); L=asked(); ok(len(L)>n and L[-1]['said']=='overload' and L[-1]['img'],'with the same photo and words'); a.dlg('Close',900)
    # a restaurant's own numbers, and a label with how many
    snap(a); a.p.locator('#desc').fill('Chipotle chicken bowl'); a.btn('Estimate',1500); ok('From chipotle.com' in a.text() and '755' in a.text() and asked()[-1]['tools'],'a restaurant in the words is looked up'); a.btn('Edit description',900); a.p.locator('#desc').fill('2 servings of this'); a.btn('Estimate',1500); a.shot(); ok('From the label' in a.text() and '440' in a.text() and a.js("document.querySelector('#amount').value")=='2','a label, twice'); ok('Retake photo' in a.text() and 'Photograph the label' not in a.text(),'and the same two ways to correct it'); a.btn('Enter the numbers myself',700); ok(a.js("document.querySelector('#meal-calories').value")=='220','or by hand'); a.dlg('Close',900)
    # typed, without a photo
    a.p.locator('#food').fill('3 fried eggs'); a.btn('Add',1400); ok('Edit description' in a.text() and 'Retake' not in a.text(),'typed food can be changed too'); n=len(asked()); a.btn('Edit description',60); ok(on(a)=='food' and a.js("document.activeElement.value")=='3 fried eggs','back in the box it was typed in'); a.w(700); a.shot(); a.btn('Add',900); ok(len(asked())==n and sheet(a),'nothing changed, nothing asked')
    a.btn('Edit description',700); a.p.locator('#food').fill('3 fried eggs in butter'); a.btn('Add',1400); L=asked(); ok(L[-1]['typed']=='3 fried eggs in butter' and L[-1]['again'],'Claude knows what it said before'); a.btn('Edit description',700); a.p.locator('#food').fill('Greek yogurt'); a.btn('Add',1400); L=asked(); ok(L[-1]['typed']=='Greek yogurt' and not L[-1]['again'],'but not once it\u2019s another food'); a.dlg('Close',900); a.p.locator('#food').fill(''); a.p.keyboard.press('Enter'); a.w(600)
    # an edit that was closed is forgotten
    snap(a); a.p.locator('#desc').fill('turkey'); a.btn('Estimate',1500); a.btn('Edit description',900); a.btn('Close the camera',900); a.p.locator('#food').fill('turkey sandwich'); a.btn('Add',1400); L=asked(); ok(L[-1]['typed']=='turkey sandwich' and not L[-1]['again'],'an edit you closed isn\u2019t brought up again'); a.dlg('Close',900); a.p.locator('#food').fill(''); a.w(600)
    # from the library
    a.btn(OPEN,1200); Image.new('RGB',(900,1200),'#8a5').save(OUT+'green.jpg'); a.p.locator('#pick-photo').set_input_files(OUT+'green.jpg'); a.w(1800); a.shot(); ok(a.js(still)==1 and box(a,BAR)['see']=='visible' and not sheet(a),'a chosen photo waits too'); a.btn('Retake',1500); ok(a.js(live),'and can be taken instead')
    a.p.locator('#pick-photo').set_input_files(MADE+'0.jpg'); a.w(2600); a.shot(); ok('peanut butter miniature' in a.text() and box(a,BAR)['see']=='hidden','a barcode in it is looked up by itself'); a.dlg('Close',900)
    ok(a.js('Store.pending()')==0,'everything is on the server'); a.x.storage_state(path=OUT+'words.json'); a.sheet(OUT+'words1.png'); errs(a); a.b.close()
    # above the keyboard, on three sizes of iPhone
    LONG='Two chicken thighs with the skin on, cooked in one tablespoon of sesame oil, a cup and a half of white rice, broccoli, carrots and a spoon of the sauce. I left some of the rice'
    for w,h,st,sb,kb in ((402,874,59,34,336),(375,667,20,0,304),(350,640,20,0,304)):
        a=A(pw,w,h,st=st,sb=sb,args=cam('plate.mjpeg'),state=OUT+'words.json',init=KEYS); a.into(); a.btn('Food',800); snap(a); a.shot(); q=box(a,BAR); low=q['b']; ok(q['x']==20 and q['r']==w-20 and q['b']<=h-12,'%d: in place'%w)
        for t in ('Retake','Estimate'): z=a.p.get_by_role('button',name=t,exact=True).bounding_box(); ok(z['height']>=44 and z['width']>=100,'%d: %s is easy to hit'%(w,t))
        z=box(a,BAR); a.p.touchscreen.tap(z['x']+60,z['y']+(4 if w==375 else 28)); a.w(450); q=box(a,BAR); ok(on(a)=='desc' and q['b']<h-kb,'%d: out of the keyboard\u2019s way before it\u2019s open (%d < %d)'%(w,q['b'],h-kb)); a.js('keys(%d)'%kb); a.w(700); q=box(a,BAR); ok(abs(q['b']-(h-kb-12))<2,'%d: then right above it'%w)
        a.p.keyboard.type(LONG); a.w(300); a.shot(); q=box(a,BAR); x=box(a,'[aria-label="Close the camera"]'); ok(abs(q['b']-(h-kb-12))<2 and q['y']>x['b'],'%d: a long description fits under the \u00d7'%w); ok(box(a,'#desc')['h']==4*32,'%d: four lines at most'%w)
        a.p.keyboard.press('Enter'); a.js('keys(0)'); a.w(700); ok(on(a)!='desc' and abs(box(a,BAR)['b']-low)<1 and desc(a)==LONG,'%d: done, and back down'%w); a.shot(); a.btn('Estimate',1700); a.shot()
        z=a.js("(()=>{const s=document.querySelector('[data-a=sheet]').getBoundingClientRect();return [...document.querySelectorAll('[data-a=sheet] button')].filter(b=>/photo|description/.test(b.innerText)).map(b=>{const r=b.getBoundingClientRect();return [b.scrollWidth<=b.clientWidth,r.height,r.right<=s.right&&r.bottom<=innerHeight]})})()"); ok(len(z)==2 and all(c and y>=44 and i for c,y,i in z),'%d: both buttons fit, without scrolling'%w)
        a.sheet(OUT+'words_%d.png'%w); errs(a); a.b.close()
    a=A(pw,reduced=True,args=cam('plate.mjpeg'),state=OUT+'words.json'); a.into(); a.btn('Food',800); snap(a); a.p.locator('#desc').fill('2 cups rice'); a.btn('Estimate',1500); ok(sheet(a) and 'Rice 2 cups' in a.text() or 'rice 2 cups' in a.text(),'with movement turned off'); a.btn('Edit description',500); ok(on(a)=='desc' and not sheet(a),'back to the words'); a.btn('Retake',1500); ok(a.js(live) and not sheet(a),'and the camera'); errs(a); a.b.close()
    print('bad',ok.bad)
