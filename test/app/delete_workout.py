from app import *
def lift(a,i=0):
    q=a.p.locator('[data-block]').nth(i).bounding_box(); a.p.touchscreen.tap(60,q['y']+20); a.w(1900)
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(375,667,0)):
    a=A(pw,w=w,h=h,sb=sb,args=[]); a.code('482915',1200)
    if 'Once' in a.text(): a.code('482915',1500)
    if 'Connect' in a.text(): a.btn('Do this later',1300)
    if 'Bring' in a.text(): a.btn('Start fresh',1000)
    works=lambda: a.js("Object.values(Store.data.works).map(w=>[w.name,w.done,w.ex.reduce((n,x)=>n+x.sets.length,0)])")
    lift(a); ok('Delete workout' not in a.text(),'not offered during a live workout'); name=a.js("document.querySelector('[data-a=name]').innerText"); a.p.get_by_role('button',name='Log set').first.tap(); a.w(1200); a.btn('Finish',2600); a.btn('Back to days',1400); a.shot(); print('      ',works())
    D=[i for i in range(4) if 'Done' in a.p.locator('[data-block]').nth(i).inner_text()]; ok(len(D)==1,'one block says Done'); lift(a,D[0]); a.shot(); ok(len(works())==1 and 'Delete workout' in a.text(),'tapping Done opens that workout, no new one'); ok(a.js("document.querySelector('[data-a=name]').innerText")==name,'at '+name)
    a.p.get_by_role('button',name='Log set').first.tap(); a.w(1200); ok(works()[0][2]==2,'can add a set you forgot'); a.shot(); a.sheet(OUT+'g8x.png')
    a.btn('Delete workout',400); a.shot(); ok('Tap again' in a.text() and len(works())==1,'first tap only asks'); a.w(3700); ok('Delete workout' in a.text(),'and forgets if you wait'); a.btn('Delete workout',300); a.btn('Tap again to delete it',1300); a.shot(); ok(works()==[] and 'Done' not in a.text(),'deleted, nothing says Done'); a.w(900); ok(a.js('Store.pending()')==0,'gone from the server too')
    a.p.reload(); a.w(1500); ok(works()==[],'still gone after reopening'); lift(a); ok('Set 1' in a.text() or 'Log set 1' in a.text(),'a new one starts fresh'); a.btn('Finish',1200); a.sheet(OUT+'g8%d.png'%w); errs(a); a.b.close()
  print('bad',ok.bad)
