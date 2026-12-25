from app import *
cam=lambda f:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+MADE+f]
eat=lambda a:[(e['n'],e['q']) for e in a.day().get('eat',[])]
with sync_playwright() as pw:
    # a barcode, live
    a=A(pw,args=cam('cam2.mjpeg'),state=OUT+'state.json'); a.btn('Food',700); n0=len(eat(a))
    a.btn('Scan a barcode or photograph food',350); a.shot(); a.w(900); a.shot(); a.w(1400); a.shot(); t=a.text(); ok('Rockstar' in t,'live barcode found'); ok('Grams' not in t and 'Fl oz' in t,'a drink is measured in ml and fl oz')
    a.btn('ml'); ok(a.js("document.querySelector('#amount').value")=='473','one serving is 473 ml'); a.btn('10 ml less'); ok(a.js("document.querySelector('#amount').value")=='470','minus goes to round numbers')
    a.p.locator('#amount').evaluate('e=>e.focus()'); a.p.keyboard.type('250'); a.w(200); a.shot(); ok('133' in a.text(),'typed 250 ml gives 133 calories'); a.p.keyboard.press('Enter'); a.w(200); a.dlg('Add',1100); a.shot()
    e=eat(a); ok(e[-1]==('Rockstar fruit punch energy drink, fruit punch',0.529),'added as eaten: %s'%(e[-1],)); ok('250 ml, 133 cal' in a.text(),'the list shows 250 ml'); ok(not a.js("!!document.querySelector('[data-a=cam]')"),'camera is gone')
    # scan again: straight to the saved one
    a.btn('Scan a barcode or photograph food',2600); ok(a.js("app0=document.querySelector('#amount').value")=='250','scanned again: opens with what you had last') ; ok('Save' not in a.js("document.querySelector('[data-a=sheet]').innerText"),'and adds another'); a.dlg('Close',900); a.sheet(OUT+'g2a.png'); errs(a); a.b.close()
    # food photo
    a=A(pw,args=cam('plate.mjpeg'),state=OUT+'state.json'); a.btn('Food',700); a.btn('Scan a barcode or photograph food',1500); a.shot(); a.btn('Photograph the food',900); a.shot(); a.btn('Estimate',1600); a.shot(); t=a.text()
    ok('Claude\u2019s estimate' in t and 'Chicken 5 oz, rice 1 cup' in t and '560' in t,'food photo estimated'); a.btn('1 plate less' if 0 else '0.5 plates less',300); ok('280' in a.text(),'half the plate is 280')
    a.p.locator('#scan-name').fill('Sunday dinner'); a.w(200); ok('Estimate again' not in a.text(),'a new name is only a name'); a.p.locator('#scan-name').fill('Chicken, rice, broccoli'); a.btn('Add description',900); a.p.locator('#desc').fill('turkey, 6 oz of it'); a.shot(); a.btn('Estimate',1600); a.shot(); ok('Turkey 6 oz' in a.text() and '520' in a.text(),'corrected with the same photo'); a.dlg('Add',1100); ok(eat(a)[-1]==('Turkey, rice, broccoli',1),'added: %s'%(eat(a)[-1],)); a.sheet(OUT+'g2b.png'); errs(a); a.b.close()
    # typed
    a=A(pw,state=OUT+'state.json',args=['--deny-permission-prompts'],perms=['clipboard-read','clipboard-write']); a.btn('Food',700)
    def typed(t,ms=1500): a.p.locator('#food').fill(t); a.btn('Add',ms)
    typed('3 eggs'); a.shot(); ok(a.js("document.querySelector('#amount').value")=='3' and '216' in a.text() and 'eggs' in a.text(),'3 eggs: starts at 3, 216 calories'); a.dlg('Add',1000); ok(eat(a)[-1]==('Eggs',3),'3 eggs added')
    typed('6 oz chicken breast'); a.shot(); ok(a.js("document.querySelector('#amount').value")=='6' and '280' in a.text(),'6 oz chicken: starts at 6 ounces'); a.btn('Grams',300); ok(a.js("document.querySelector('#amount').value")=='170','is 170 g'); a.dlg('Add',1000); ok(eat(a)[-1]==('Chicken breast',1),'added')
    typed('Chipotle chicken bowl w guac',1800); a.shot(); ok('From chipotle.com' in a.text() and '755' in a.text(),'restaurant numbers name the site'); a.dlg('Add',1000); print('      ',eat(a)[-1])
    typed('a brick'); ok('didn\u2019t look like food' in a.text() and 'Edit description' in a.text(),'not food'); a.shot(); a.dlg('Close',700); typed('eggs',700); ok(a.js("document.querySelector('#amount').value")=='3','typing a saved food opens it, no wait'); a.p.locator('#amount').evaluate('e=>e.focus()'); a.p.keyboard.type('2'); a.p.keyboard.press('Enter'); a.dlg('Add',900); ok(dict(eat(a))['Eggs']==5,'2 more eggs')
    a.p.locator('[data-meal="Eggs"] button').first.tap(); a.w(600); ok(a.js("document.querySelector('#amount').value")=='5','tapping it in the list opens what is logged'); a.p.locator('#amount').evaluate('e=>e.focus()'); a.p.keyboard.type('2'); a.p.keyboard.press('Enter'); a.dlg('Save',900); ok(dict(eat(a))['Eggs']==2,'and changes it to 2'); a.p.locator('[data-meal="Eggs"] [data-drag]').tap(); a.w(500); ok('Eggs' not in dict(eat(a)),'the chip takes off'); a.p.locator('[data-meal="Eggs"] [data-drag]').tap(); a.w(700); ok(dict(eat(a))['Eggs']==2,'and puts back the usual 2')
    typed('three fried eggs'); a.dlg('Add',900); ok(dict(eat(a))['Eggs']==5 and len([x for x in eat(a) if 'Eggs' in x[0]])==1,'same food again joins the first one')
    typed('overload',4500); a.shot(); ok('busy right now' in a.text() and 'Try again' in a.text(),'Claude busy: says so'); a.btn('Enter the numbers',500); a.shot(); a.p.locator('#meal-calories').fill('300'); a.p.locator('#meal-protein').fill('20'); a.btn('Next',500); a.shot(); a.dlg('Add',900); ok(eat(a)[-1]==('overload',1),'entered by hand, then how much')
    a.btn('Scan a barcode or photograph food',1500); a.shot(); ok('The camera is off' in a.text(),'camera refused: offers the iPhone camera'); a.p.locator('#cam-photo').set_input_files(MADE+'0.jpg'); a.w(2500); a.shot(); ok('peanut butter miniature' in a.text(),'a barcode in that photo still works'); a.dlg('Close',900)
    ok(a.js('Store.pending()')==0,'everything is on the server'); a.sheet(OUT+'g2c.png'); errs(a); a.x.storage_state(path=OUT+'state.json'); print('bad',ok.bad)
