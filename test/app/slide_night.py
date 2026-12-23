# sliding a finger through a night: the time under it, what was happening, and every time awake can be reached
from app import *
import re
NIGHT='u6c22d41c18a2r24c30a1c9d35r31a3c44d12c25a14r28c61a2r33c20a1c18'   # starts with sleep that has no stage, which counts as core
WORD={'a':'Awake','r':'REM','c':'Core','d':'Deep'}
def runs(seg):
    out=[]; at=0
    for k,m in re.findall(r'([a-z])(\d+)',seg):
        k='c' if k=='u' else k; m=int(m)
        if out and out[-1][0]==k: out[-1][2]+=m
        else: out.append([k,at,at+m])
        at+=m
    return out,at
def clock(m): m=m%1440; return '%d:%02d'%(m//60%12 or 12,m%60),'am' if m<720 else 'pm'
def span(a,b): return clock(a)[0]+' to '+' '.join(clock(b))
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(375,667,0),(350,640,0)):
    print(w,h); a=A(pw,w=w,h=h,sb=sb); a.code('482915',1200); a.into(); R,ALL=runs(NIGHT); BED=-47; T=w-108; day=str(TODAY()); ago=lambda i: str(TODAY()-datetime.timedelta(days=i))
    st={q:sum(int(m) for k,m in re.findall(r'([a-z])(\d+)',NIGHT) if k==q) for q in 'drcua'}
    a.p.evaluate("([d,x])=>{Object.keys(d).forEach(k=>Store.setDay(k,d[k]))}",[{day:dict(bed=BED,wake=BED+ALL,st=st,seg=NIGHT,src='watch',five=4),ago(1):dict(bed=-20,wake=430),ago(2):dict(bed=-90,wake=-90+300,st=dict(d=60,r=0,c=240,u=0,a=0),seg='c100d60c140',src='watch')},0]); a.w(900)
    a.btn('Check-in',900); a.p.locator('[data-a=slN]').tap(); a.w(1200); rows=a.p.locator('[data-a=nRows]'); b=rows.bounding_box(); y=b['y']+b['height']*.8; X=lambda m: 88+m/ALL*T; hit=a.p.locator('[data-a=nHit]'); big="getComputedStyle(document.querySelector('[data-a=nBig]')).opacity"; title=lambda: a.js("document.querySelector('[data-a=nights] h1').textContent"); d0=title(); before=a.js("JSON.stringify(Store.data.days)")
    def read(): s=hit.inner_text().replace('\n',''); q=re.match(r'(\d+:\d\d)(am|pm)(\w+ \d+ min)(.*)$',s); return q.groups() if q else (s,'','','')
    ok(hit.count()==0 and a.js(big)=='1','nothing extra until you touch it'); s=rows.get_attribute('aria-label'); ok(s.count('Awake')==6 and 'Awake %s for 14 min'%' '.join(clock(BED+[r for r in R if r[2]-r[1]==14][0][1])) in s,'VoiceOver reads out each time awake')
    # in the middle of every stretch, from a finger that never lifts
    a.T('Start',X(3),y); a.w(150); ok(a.js(big)=='0' and hit.count()==1,'the time takes the big number\'s place'); a.shot(); wrong=[]; far=[]
    for k,m0,m1 in R:
        a.T('Move',X((m0+m1)/2),y); a.w(60); t,ap,n,when=read()
        if n!='%s %d min'%(WORD[k],m1-m0) or when!=span(BED+m0,BED+m1): wrong.append((n,when,WORD[k],span(BED+m0,BED+m1)))
        lo,hi=[(x[0],x[1]) for x in (clock(BED+m0),clock(BED+m1))]; ok((t,ap) in [clock(BED+q) for q in range(m0,m1+1)],'') if (t,ap) not in [clock(BED+q) for q in range(m0,m1+1)] else None
        q=a.js("(()=>{const h=document.querySelector('[data-a=nHit]').getBoundingClientRect(),L=document.querySelector('[data-a=nLit]').getBoundingClientRect(),l=document.querySelector('[data-a=nLine]').getBoundingClientRect(),[p,r]=[...document.querySelector('[data-a=nHit]').lastElementChild.children].map(e=>e.getBoundingClientRect());return [r.left-p.right,r.right,L.width,l.left+2>=L.left-1&&l.left+2<=L.right+1]})()")
        if q[0]<8 or q[1]>w-19 or q[2]<12 or not q[3]: far.append((n,when,q))
    ok(not wrong,'every stretch says what it was and when: %d of them %s'%(len(R),wrong[:3])); ok(not far,'and it all fits, with the line on the lit part %s'%far[:3])
    # a slow slide from one end to the other: no time awake is skipped, and the clock only goes forward
    a.T('Move',X(0)-60,y); a.w(100); seen=[]; last=-1; back=0; x=X(0)
    while x<=X(ALL)+4:
        a.T('Move',x,y-(x%7)); a.w(12); t,ap,n,when=read(); m=(int(t.split(':')[0])%12+(12 if ap=='pm' else 0))*60+int(t.split(':')[1]); m=(m-BED)%1440; back+=m<last-8*ALL/T; last=m; seen.append((n,when)); x+=2
    ok(len({s for s in seen if s[0].startswith('Awake')})==6,'sliding across finds all six times awake'); ok(not back,'and the time never jumps back'); ok(read()[:2]==clock(BED+ALL),'the far end is when you got up'); aw=[r for r in R if r[0]=='a']; a.T('Move',X((aw[1][1]+aw[1][2])/2)-5,y); a.w(200); ok(read()[2]=='Awake 1 min','a single minute awake catches your finger: %s'%(read(),)); a.shot()
    a.T('End'); a.w(350); ok(hit.count()==0 and a.js(big)=='1' and a.js("[...document.querySelectorAll('[data-bit]')].every(e=>getComputedStyle(e).opacity==='1')"),'let go and it\'s back as it was'); ok(title()==d0,'still the same night'); ok(a.js("JSON.stringify(Store.data.days)")==before,'and nothing saved changed')
    # the rest of the page still answers
    a.drag(120,140,240,143); a.w(600); ok(title()!=d0 and rows.count()==0,'a swipe on the big number: the night before, which was typed in'); a.drag(120,h*.45,240,h*.45+3); a.w(600); ok(rows.count()==1,'a swipe there still changes the night'); a.T('Start',X(ALL*.5),y); a.w(120); ok(read()[0]!='' and 'Never awake'==rows.get_attribute('aria-label'),'a night with no time awake'); a.T('End'); a.w(300)
    a.p.evaluate("([k,s])=>{Store.setDay(k,{bed:-62,wake:-62+480,seg:s,st:{d:0,r:0,c:374,u:0,a:106}})}",[ago(2),'c60a106c314']); a.drag(240,140,120,143); a.w(600); a.drag(120,140,240,143); a.w(600); a.T('Start',X(0)+110/480*T,y); a.w(200); ok(read()[2]=='Awake 106 min','one long time awake: %s'%(read(),)); q=a.js("(()=>{const [p,r]=[...document.querySelector('[data-a=nHit]').lastElementChild.children].map(e=>e.getBoundingClientRect());return r.left-p.right})()"); ok(q>=8,'the longest words fit too: %s, %d apart'%(' '.join(read()[2:]),q)); a.shot(); a.T('End'); a.w(300)
    a.drag(X(ALL*.4),b['y']+12,X(ALL*.4)+4,b['y']+230,n=10); a.w(800); ok(not a.js("!!document.querySelector('[data-a=nights]')"),'a quick pull down on the rows still closes it')
    a.js("Object.keys(Store.data.days).forEach(k=>Store.setDay(k,{bed:undefined,wake:undefined,st:undefined,seg:undefined,src:undefined,five:undefined}))"); a.w(1200); a.sheet(OUT+'g43_%d.png'%w); errs(a); a.b.close()
  print('bad',ok.bad)
