from app import *
import subprocess
T='\n'.join('%s, Dec %s at %s, Dec %s at %s'%x for x in [('Core','20, 2026','11:10 PM','21, 2026','2:00 AM'),('REM','21, 2026','2:00 AM','21, 2026','6:44 AM')])
with sync_playwright() as pw:
  for w,h,sb in ((375,667,0),(402,874,34)):
    a=A(pw,w=w,h=h,sb=sb); a.code('482915',1200)
    if 'Once' in a.text(): a.code('482915',1500)
    if 'Connect' in a.text(): a.btn('Do this later',1300)
    if 'Bring' in a.text(): a.btn('Start fresh',1000)
    d=lambda: a.js("Store.day('2026-12-21')"); a.btn('Check-in',900); ok('Clear' not in a.text(),'nothing to clear yet'); a.shot()
    b=a.p.locator('#bw').bounding_box(); a.drag(w/2,b['y']+80,w/2,b['y']+20); a.w(1500); q=a.p.locator('[data-a=sleep]').bounding_box(); a.p.touchscreen.tap(200,q['y']+27); a.w(500); R=lambda n,ms=500:(lambda f:(a.p.touchscreen.tap(f['x']+50*n-25,f['y']+25),a.w(ms)))(a.p.locator('[data-a=five]').bounding_box()); R(3,600); a.shot(); x=d(); ok('bw' in x and 'wake' in x and x.get('five')==3,'logged %s'%x); a.sheet(OUT+'g9x.png')
    a.btn('Clear the weight',500); ok('bw' not in d() and 'wake' in d(),'weight cleared alone'); a.btn('Clear the sleep',500); ok('wake' not in d() and 'bed' not in d(),'sleep cleared'); R(3,700); ok('five' not in d(),'rested turned off by tapping it again'); a.shot(); ok('Clear' not in a.text() and 'Slept?' in a.text(),'back to greyed guesses')
    R(2); R(4); ok(d().get('five')==4,'another number still just changes it'); R(4)
    a.w(1200); ok(a.js('Store.pending()')==0,'server has it'); a.p.reload(); a.w(1500); ok(not d().get('bw') and 'wake' not in d(),'still clear after reopening'); a.shot()
    if w==402:
      u=a.js("Net.post('sleep-link').then(r=>r.url)"); subprocess.run(['curl','-sk','-X','POST','--data-binary',T,u],capture_output=True); a.js('Store.sync()'); a.w(900); a.btn('Check-in',700); ok(d().get('src')=='watch','watch night arrives'); a.shot(); a.btn('Clear the sleep',500); a.w(900); a.p.reload(); a.w(1700); ok('wake' not in d(),'a cleared watch night stays cleared'); a.js("Store.setDay('2026-12-21',{src:undefined})")
    a.sheet(OUT+'g9%d.png'%w); errs(a); a.w(700); a.b.close()
  print('bad',ok.bad)
