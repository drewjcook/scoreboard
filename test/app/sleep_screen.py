from sleep_arrives import post,P
from app import *
import datetime
with sync_playwright() as pw:
    ok.bad=0; a=A(pw,h=815,sb=34); a.into(); a.btn('Trends',800); a.js("document.querySelector('[data-a=p2]').scrollTop=99999"); a.pref('Automatic sleep',900); a.btn('Copy just the link',300); u=a.js('navigator.clipboard.readText()'); a.js("document.querySelector('[data-a=sheet]').lastElementChild.scrollTop=0")
    for b in ({'sleep':'\n\n'},{'sleep':''},{},''): print('  ',post(u,b)); a.w(4700); ok(a.js(P).startswith('Connected.'),'no sleep yet, still says connected')
    print('      ',a.js(P)); a.shot(); a.btn('Back to Settings',500); ok('Connected' in a.text(),'and in Settings'); a.shot(); a.p.locator('[data-a=sheet]').get_by_text('Automatic sleep').tap(); a.w(800)
    T=datetime.date.today(); y=T-datetime.timedelta(days=1); print('  ',post(u,{'sleep':'Asleep\n%s at 11:00 PM\n%s at 7:00 AM'%(y.strftime('%b %-d, %Y'),T.strftime('%b %-d, %Y'))})); a.w(4700); ok(a.js(P).startswith('Working.'),'a night typed into Health arrives'); d=a.js("Store.data.days")[str(T)]; ok(d['bed']==-60 and d['wake']==420,'with the right times: %s'%d); a.dlg('Close',700); a.btn('Check-in',900); a.p.locator('[data-a=slN]').tap(); a.w(900); a.shot(); a.btn('Close',700); a.btn('Clear the sleep',500); post(u,{'sleep':'Asleep\n%s at 11:00 PM\n%s at 7:00 AM'%(y.strftime('%b %-d, %Y'),T.strftime('%b %-d, %Y'))}); a.js('Store.sync()'); a.w(1500); ok('Slept?' in a.text(),'and Clear takes the test night off for good'); a.sheet(OUT+'g18.png'); errs(a); print('bad',ok.bad)
