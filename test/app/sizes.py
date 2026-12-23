from app import *
with sync_playwright() as pw:
    for w,h,st,sb,n in ((375,667,0,0,'small'),(393,852,59,34,'notch'),(440,956,0,34,'max')):
        a=A(pw,w=w,h=h,st=st,sb=sb); a.shot(); a.code('482915',900); a.into(); a.w(700)
        a.shot(); q=a.p.locator('[data-block]').first.bounding_box(); a.p.touchscreen.tap(60,q['y']+20); a.w(1900); a.shot(); ((a.p.get_by_role('button',name='Log set').first.tap(),a.w(1500)) if a.p.get_by_role('button',name='Log set').count() else print(n,'no Log set:',a.text()[-300:])); a.shot(); a.btn('Finish',2800); a.shot(); a.btn('Back to days',1300); a.btn('Check-in',900); a.shot(); a.btn('Food',900); a.shot(); a.btn('Scan a barcode or photograph food',1200); a.shot(); a.sheet(OUT+f'g5{n}.png'); errs(a); a.b.close()
    print('bad',ok.bad)
