from app import *
# an iPhone that says it is 8 points taller than what shows: the page can be dragged by 8, and the home bar isn't reported
QUIRK="html{overflow:auto!important;height:calc(100% + 8px)!important}[data-a=p1],[data-a=p2]{overscroll-behavior:auto!important}"
STAND="Object.defineProperty(navigator,'standalone',{value:true});Object.defineProperty(screen,'height',{value:874});Object.defineProperty(screen,'width',{value:402})"
with sync_playwright() as pw:
    a=A(pw,w=402,h=812,sb=0,css=QUIRK,init=STAND); a.w(1200); a.shot()
    a.js("window.moved=0; addEventListener('scroll',()=>{moved=Math.max(moved,scrollY)},{capture:true})")
    a.drag(200,250,200,60); a.w(300); ok(a.js('scrollY')==0 and a.js('moved')==0,'passcode page doesn\'t move'); a.code('482915',1200); a.code('482915',1500) if 'Once' in a.text() else 0; a.btn('Do this later',1300) if 'Connect' in a.text() else 0; a.btn('Start fresh',1000) if 'Bring' in a.text() else 0
    a.btn('Check-in',900); a.js('moved=0')
    for y in (200,480,640): a.drag(200,y,200,y-150); a.w(150); a.drag(200,y,200,y+90); a.w(150)
    ok(a.js('moved')==0 and a.js('scrollY')==0,'check-in stays put however you drag'); H=a.js("document.querySelector('[data-a=tabs]').getBoundingClientRect().bottom"); print('       tabs end at',H,'of 812'); ok(760<H<=772,'tabs sit clear of the home bar'); a.shot()
    a.js("for(let i=0;i<14;i++)Store.setApp({meals:[{n:'Food '+i,c:100+i,p:9,k:3,s:1,u:1}].concat(Store.data.app.meals||[])});"); a.js("Store.setDay('2026-12-21',{five:5})"); a.p.reload(); a.w(1800); a.btn('Check-in',900); a.js("window.moved=0; addEventListener('scroll',()=>{moved=Math.max(moved,scrollY)})")
    a.drag(200,700,200,300,n=20); a.w(700); y=a.js("document.querySelector('[data-a=p1]').scrollTop"); ok(y>150 and a.js('moved')==0,'a long food list still scrolls (%d), and only the list'%y); a.shot(); a.drag(200,300,200,800,n=20); a.w(700); a.drag(200,300,200,800,n=20); a.w(700)
    # rested
    ok(a.js("Store.day('2026-12-21').five")==5,'rested 5'); a.js("document.querySelector('[data-a=p1]').scrollTop=0"); a.w(200); a.shot(); a.btn('Clear rested',600); ok(a.js("'five' in Store.day('2026-12-21')")==False,'cleared'); a.shot(); R=lambda n:(lambda f:(a.p.touchscreen.tap(f['x']+50*n-25,f['y']+25),a.w(600)))(a.p.locator('[data-a=five]').bounding_box()); R(4); ok(a.js("Store.day('2026-12-21').five")==4,'picks 4'); R(4); ok(a.js("'five' in Store.day('2026-12-21')")==False,'same number again clears too')
    b=a.p.locator('[data-a=p2]'); a.btn('Trends',900); a.drag(200,600,200,200); a.w(600); ok(a.js("document.querySelector('[data-a=p2]').scrollTop")>50,'trends scrolls'); a.js("document.querySelector('[data-a=p2]').scrollTop=9999"); a.w(300); a.shot()
    # typing: the page comes back after the keyboard
    a.btn('Check-in',700); a.p.locator('#food').focus(); a.js('scrollTo(0,8)'); a.w(200); a.p.locator('#food').blur(); a.w(400); ok(a.js('scrollY')==0,'settles after the keyboard closes')
    # friends
    a.btn('Trends',600); a.btn('Friends',900); a.shot(); a.p.locator('#friend-name').fill('Sam'); a.btn('Invite',1000); a.shot(); ok('Send the link' in a.text(),'Sam added'); a.js("navigator.share=undefined"); a.btn('Send the link',500); t=a.js('navigator.clipboard.readText()'); ok('/f/' in t,'link: '+t); a.btn('Share your key',700); ok('Using your key' in a.text(),'key shared'); a.shot(); a.btn('Remove',400); ok('Delete their log?' in a.text(),'remove asks first'); a.w(4300); ok('Delete their log?' not in a.text(),'and forgets'); a.sheet(OUT+'g10.png'); errs(a)
    url=[x for x in t.split() if x.startswith('http')][0]
    b=A(pw,url=url); b.shot(); ok('Pick a' in b.text(),'Sam picks a passcode'); b.code('593821'); b.code('593821',2500); b.shot(); ok('Lift' in b.text() and 'Connect' not in b.text(),'and goes straight in'); b.btn('Check-in',800); ok('Food 1' not in b.text(),'with an empty log'); b.p.locator('#food').fill('3 eggs'); b.btn('Add',1500); b.shot(); ok('Add your' in b.text() or 'share theirs' in b.text() or '216' in b.text(),'food: '+b.text().split('\n')[-8][:60]); b.dlg('Close',700) ; b.btn('Trends',700); b.js("document.querySelector('[data-a=p2]').scrollTop=9999"); b.w(300); ok('Friends' in b.text(),'a Friends button for Sam too'); b.shot(); b.pref('Claude',900); b.shot()
    m=b.js("fetch('app.webmanifest').then(r=>r.json())"); print('      ',m['start_url'],b.js("new URL('app.webmanifest',location).href")); b.w(1500); print('       copies kept:',b.js('caches.keys()')); b.x.set_offline(True); b.p.reload(); b.w(1500); ok('Lift' in b.text(),'Sam\'s opens with no signal'); b.x.set_offline(False); b.p.goto(B); b.w(1500); ok('Passcode' in b.text(),'the main address still asks Sam for your passcode'); b.sheet(OUT+'g10b.png'); errs(b)
    a.btn('Remove',300); a.btn('Delete their log?',900); ok('Send the link' not in a.text(),'removed'); b.p.goto(url); b.w(1800); print('      ',b.text()[:120].replace('\n',' | '))
    print('bad',ok.bad)
