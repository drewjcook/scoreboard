from app import *
import http.client,ssl,time,datetime
C=ssl._create_unverified_context()
def post(u,b,m='POST',t='application/json'):
    c=http.client.HTTPSConnection('127.0.0.1',8787,context=C); c.request(m,'/'+u.split('/',3)[3],None if m=='GET' else (b if isinstance(b,str) else json.dumps(b)).encode(),{'content-type':t}); r=c.getresponse(); return r.status,r.read().decode().strip()
N=[('Core',-10,12),('Deep',12,53),('Core',53,110),('REM',110,131),('Awake',131,136),('Core',136,260),('Deep',260,281),('REM',281,330),('Core',330,420),('REM',420,458)]
T=datetime.date.today()
f=lambda day,m:(datetime.datetime.combine(day,datetime.time())+datetime.timedelta(minutes=m)).strftime('%b %-d, %Y at %-I:%M %p')
rows=lambda day,sh=0,N=N:[(s,f(day,a+sh),f(day,b+sh)) for s,a,b in N]
lists=lambda R:{'sleep':'\n'.join('\n'.join(r[i] for r in R) for i in range(3))}
P="document.querySelector('[data-a=sheet] [role=status]').innerText"
def main(pw):
    a=A(pw,h=815,sb=34); a.into(); a.btn('Trends',800); a.js("document.querySelector('[data-a=p2]').scrollTop=99999"); a.pref('Automatic sleep',900); ok('Nothing has arrived' in a.js(P),'nothing yet'); a.shot(); a.btn('Copy just the link',300); u=a.js('navigator.clipboard.readText()'); a.btn('Copy the setup text',300); r=a.js('navigator.clipboard.readText()'); ok(u in r and 'three actions' in r,'setup text has the link'); print('      ',r)
    def says(w,m): a.w(4700); t=a.js(P); ok(w in t,m+': '+t[:200])
    print('  ',post(u,'','GET')); says('Method to POST','sent with GET'); a.shot()
    print('  ',post(u,{'sleep':'\n\n'})); says('turn on Sleep','nothing in it'); a.shot()
    print('  ',post(u,{'sleep':'Core\nREM\nCore'})); says('left out the times','only the stages')
    print('  ',post(u,{'sleep':'\n'.join(r[1] for r in rows(T))})); says('left out whether','only the times')
    print('  ',post(u,{'sleep':'You slept 7.4 hours'})); says('You slept 7.4 hours','something else: shows it'); a.shot()
    # one message for each stretch, as a loop would
    y=T-datetime.timedelta(days=1); st=[post(u,{'sleep':', '.join(r)})[0] for r in rows(y)+rows(T)]; print('  ',st[:4],st[-3:]); says('Working','one stretch at a time'); d=a.js("Store.data.days"); ok(d[str(T)]['wake']==458 and d[str(T)]['st']['d']==62 and d[str(y)]['seg']==d[str(T)]['seg'],'both nights are whole: %s'%d[str(T)]['st']); a.shot()
    # someone else's longer nights got in; sending mine again puts mine back
    time.sleep(1); three=[T-datetime.timedelta(days=i) for i in (2,1,0)]; big=[(s,x-60,z+90 if i==9 else z) for i,(s,x,z) in enumerate(N)]; big[0]=('Core',-130,12); big[9]=('REM',420,560)
    print('   waiting for the 90 seconds between two messages'); time.sleep(92); print('  ',post(u,lists([(s,f(t,x),f(t,z)) for t in three for s,x,z in big]))); a.w(4700); d=a.js("Store.data.days"); ok(d[str(T)]['wake']==560,'theirs is in'); time.sleep(92); print('  ',post(u,lists([r for t in three for r in rows(t)]))); a.w(4700); d=a.js("Store.data.days"); ok(d[str(T)]['wake']==458 and d[str(y)]['wake']==458,'running mine again puts mine back')
    a.dlg('Close',700); a.sheet(OUT+'g17.png'); errs(a); print('bad',ok.bad)

if __name__=='__main__':
    with sync_playwright() as pw: main(pw)
