# Lock Screen widgets: a link that can read today's food totals and nothing else, the script that's pasted into Scriptable, and its place in Settings. scriptable.js stands in for the iPhone app
from app import *
import web
SRC=open(HERE+'/../../public/widget.js').read(); T=TODAY(); K=lambda i=0:(T-datetime.timedelta(days=i)).isoformat()
EAT=[dict(n='Oats',c=300,p=11,k=54,s=1,u=4,fi=8,su=1,na=5,q=1.5),dict(n='Chicken and rice',c=560,p=48,k=62,s=2.2,u=6,q=2)]   # the second has no fiber, sugar or sodium
WALL="background:linear-gradient(180deg,#28424f,#3f5f5e 60%,#5f6f5f)"
with sync_playwright() as pw:
  # ---- setting it up in the app
  a=A(pw); a.code('482915',1200); a.into(); a.w(500)
  a.p.evaluate("([d,y,e])=>{Store.setApp({goal:160,target:{c:2400}});Store.setDay(d,{eat:e,bw:181.2});Store.setDay(y,{eat:[{n:'Yesterday',c:999,p:99,q:1}]})}",[K(),K(1),EAT]); a.w(1200)
  me=web.S(); me.q('POST','/api/enter',{'pass':'482915'}); lock=lambda: me.q('GET','/api/pull')[1]['lock']; ok(lock() is None,'no link until someone opens it')
  a.js("window.COPIED='';navigator.clipboard.writeText=async t=>{window.COPIED=t}")
  a.btn('Trends',700); a.btn('Settings',900); t=a.p.locator('[data-a=sheet]').inner_text(); ok('Lock Screen widgets\nOff' in t,'in Settings, and off'); a.shot(); a.p.locator('[data-a=sheet]').get_by_text('Lock Screen widgets',exact=True).tap(); a.w(1300); a.shot()
  t=a.p.locator('[data-a=sheet]').inner_text(); ok('Turn off' not in t and 'Last updated' not in t,'nothing to turn off yet')
  t=a.p.locator('[data-a=locks]').inner_text(); ok(all(x in t for x in ('1,570','of 2,400 cal','113','of 160 g protein','1,570 cal','205')),'drawn with today\'s own numbers: '+t.replace('\n',' '))
  a.p.locator('[data-a=locks]').scroll_into_view_if_needed(); a.js("document.querySelector('[data-a=locks]').scrollIntoView({block:'end'})"); a.w(300); a.shot()
  a.dlg('Copy the widget',400); ok(a.p.get_by_role('button',name='Copied',exact=True).count()==1,'says it copied'); got=a.js('window.COPIED'); m=got.split("const LINK = '")[1].split("'")[0]; ok('/w/' in m and got==SRC.replace("const LINK = ''","const LINK = '%s'"%m),'the script, with the link in it and nothing else changed')
  # ---- the link
  p='/'+m.split('/',3)[3]; out=web.S(); r=out.q('GET',p,hdr=False); ok(r[0]==200 and set(r[1])=={'on','top','all'} and set(r[1]['all'])==set('c p k net f u s fi su na'.split()) and all(set(x)=={'n','of','t','u'} for x in r[1]['all'].values()),'the link gives totals and nothing else: %s'%r[1]['all']['c'])
  N=lambda z=0: {k:v['n'] for k,v in out.q('GET',p+'?z=%d'%z,hdr=False)[1]['all'].items()}; n=N(); ok(n==dict(c=1570,p=113,k=205,net=193,f=24,u=18,s=6,fi=12,su=2,na=8),'added up: %s'%n)
  ok(n=={k:v for k,v in a.js("Object.fromEntries(Object.keys(MACRO).map(k=>[k,Math.round(sumOf(Store.day(App.prototype.dayKey()).eat,k))]))").items()},'the same as the app')
  ok('Oats' not in json.dumps(r[1]) and '181' not in json.dumps(r[1]),'no food names and no weight')
  for q in ('?day='+K(1),'?z=99999','?z=-99999','?z=x','/../../api/pull','?since=0'):
    s,b=out.q('GET',p+q,hdr=False); ok(s!=200 or set(b)=={'on','top','all'},'nothing more comes out of '+q)
  ok(out.q('POST',p,{'eat':[]},hdr=False)[0]==405 and out.q('POST',p,{'eat':[]})[0]==405 and N()==n,'it can\'t change anything'); w=p[:-1]+('0' if p[-1]!='0' else '1'); ok(out.q('GET',w,hdr=False)[0]==404 and out.q('GET','/w/',hdr=False)[0]==404 and out.q('GET','/w/undefined',hdr=False)[0]==404,'a wrong link gets nothing')
  ok(out.q('POST','/api/lock',{'make':True})[0]==401,'only someone signed in can make one'); ok(p.split('/w/')[1] not in json.dumps(me.q('GET','/api/pull')[1]),'the link isn\'t handed out with the log')
  for b in ({},{'on':['x'],'aims':{}},{'on':['c']},{'on':'c','aims':[]}): ok(me.q('POST','/api/lock',{**b,'make':True})[0]==400,'refused: %s'%b)
  # ---- it says so in Settings, once a widget has read it
  a.w(4500); t=a.p.locator('[data-a=sheet]').inner_text(); ok('On. Last updated at ' in t and 'Turn off' in t,'the sheet sees it arrive'); a.js("document.querySelector('[data-a=sheet]').querySelector('[role=status]').scrollIntoView({block:'end'})"); a.w(300); a.shot()
  # ---- targets and macros follow what's set in the app
  of=lambda: {k:v['of'] for k,v in out.q('GET',p,hdr=False)[1]['all'].items()}; ok(of()['c']==2400 and of()['p']==160,'targets are there: %s'%of())
  a.js("Store.setApp({target:{c:2800},goal:180})"); a.w(1800); ok(of()['c']==2800 and of()['p']==180,'a new target gets there by itself'); a.js("Store.setApp({macros:{on:['p','fi','na'],top:'fi'}})"); a.w(1800); r=out.q('GET',p,hdr=False)[1]; ok(r['on']==['p','fi','na'] and r['top']=='fi','and so do other macros')
  posts=[]; a.p.on('request',lambda q: posts.append(q.url) if q.url.endswith('/api/lock') else None); [a.js('Store.sync()') or a.w(400) for _ in range(4)]; ok(not posts,'nothing is sent when nothing changed'); a.js("Store.setApp({macros:undefined,target:{c:2400},goal:160})"); a.w(1800); ok(of()['c']==2400,'and back again')
  # ---- the script, run the way a widget runs it
  g=a.x.new_page(); g.set_viewport_size(dict(width=1080,height=560)); g.goto(B+'/widget.js'); g.evaluate("()=>new Promise(r=>{document.body.innerHTML='';const l=document.createElement('link');l.rel='stylesheet';l.href='/fonts/fonts.css';l.onload=r;document.head.append(l)})"); g.evaluate("document.body.style.cssText='margin:0;height:100vh;position:relative;%s'"%WALL); g.evaluate(open(HERE+'/scriptable.js').read())
  R=lambda fam,word='',w=160,h=72,x=0,y=0,src=got,**k: g.evaluate("([s,o])=>window.widget(s,o)",[src,dict(family=fam,word=word,w=w,h=h,x=x,y=y,**k)])
  q=R('accessoryRectangular',x=20,y=20); ok(q['words']==['1,570','of 2,400 cal','113','of 160 g protein'],'two bars: %s'%q['words']); ok(q['done'] and 2e5<q['again']<4e5,'asks to be run again in five minutes')
  q=R('accessoryRectangular','big',x=200,y=20); ok(q['words']==['113','of 160 g','protein','1,570 cal'],'one big number: %s'%q['words'])
  q=R('accessoryRectangular',' All ',x=380,y=20); ok(q['words']==['1,570','cal','18','unsat fat','113','protein','6','sat fat','205','carbs'],'everything: %s'%q['words'])
  q=R('accessoryRectangular','Carbs',x=560,y=20); ok(q['words'][:3]==['205','of 255 g','carbs'] or q['words'][0]=='205','any one of them, wide: %s'%q['words'])
  for i,(word,want) in enumerate((('',['113','protein']),('carbs',['205','carbs']),('fat',['24','fat']),('Calories',['1,570','cal']),('net carbs',['193','net carbs']),('sodium',['8','sodium']),('nonsense',['113','protein']))): q=R('accessoryCircular',word,w=72,x=20+90*i,y=120); ok(q['words']==want and q['fits'] and q['inRing'],'ring, %s: %s'%(word or 'nothing typed',q['words']))
  q=R('accessoryInline',w=240,h=26,x=20,y=220); ok(q['words']==['1,570 cal, 113 g protein'],'the line above the time: %s'%q['words'])
  # the widths of real phones, and the longest numbers
  for j,(w,h) in enumerate(((172,76),(160,72),(157,72),(153,68))):
    for i,word in enumerate(('','big','all')): q=R('accessoryRectangular',word,w=w,h=h,x=20+190*i,y=260+j*72) if j<4 else None; ok(q['fits'] and q['high']<=h and q['small']>=9.5,'%dx%d %s fits: %.0f high, letters %.1f or more'%(w,h,word or 'bars',q['high'],q['small']))
  g.screenshot(path=OUT+'lock_widgets.png')
  g.evaluate("document.body.innerHTML=''"); a.js("Store.setApp({macros:{on:['c','k','net','f','na','su'],top:'na'}})"); a.p.evaluate("([d,e])=>Store.setDay(d,{eat:e})",[K(),[dict(n='Feast',c=12480,p=310,k=1450,s=90,u=160,fi=90,su=610,na=14900,q=1)]]); a.w(1900)
  for i,word in enumerate(('','big','all','sodium')): q=R('accessoryRectangular',word,w=153,h=68,x=20+170*i,y=20); ok(q['fits'] and q['high']<=68,'long numbers fit, %s: %s'%(word or 'bars',q['words']))
  for i,word in enumerate(('sodium','calories','net carbs')): q=R('accessoryCircular',word,w=72,x=20+90*i,y=120); ok(q['inRing'] and q['fits'],'and inside a ring: %s'%q['words'])
  # ---- no signal, a new day, nothing eaten, not known
  q=R('accessoryRectangular',dead=True,x=20,y=220); ok(q['words'][0]=='12,480','no signal: today\'s last numbers: %s'%q['words'])
  g.evaluate("(k=>{const f=Object.keys(window.kept)[0],q=JSON.parse(window.kept[f]);q.today=k;window.kept[f]=JSON.stringify(q)})('%s')"%K(1)); q=R('accessoryRectangular',dead=True,x=200,y=220); ok(q['words'][0]=='--' and '--' in q['words'][2],'yesterday\'s are never shown as today\'s: %s'%q['words']); q=R('accessoryCircular','calories',w=72,dead=True,x=380,y=220); ok(q['words'][0]=='--','nor in a ring')
  g.evaluate("window.kept={}"); q=R('accessoryRectangular',dead=True,x=470,y=220); ok(q['words']==['No signal'],'no signal the first time: says so'); ok(R('accessoryCircular',w=72,dead=True,x=640,y=220)['words']==['--'] and R('accessoryInline',w=240,h=26,dead=True,x=720,y=220)['words']==['No signal'],'on all three')
  a.js("Store.setApp({macros:undefined});Store.setDay('%s',{eat:undefined})"%K()); a.w(1900); q=R('accessoryRectangular',x=20,y=310); ok(q['words'][0]=='0' and q['words'][2]=='0','nothing eaten yet is 0, not yesterday: %s'%q['words']); ok(R('accessoryCircular',w=72,x=200,y=310)['words'][0]=='0','the same in a ring')
  a.p.evaluate("([d,e])=>Store.setDay(d,{eat:e})",[K(),[dict(n='Old food',c=500,p=40,q=1)]]); a.w(1500); q=R('accessoryRectangular','all',x=300,y=310); ok(q['words'][q['words'].index('carbs')-1]=='--','a number no food has is --, not 0: %s'%q['words']); ok(R('accessoryCircular','fiber',w=72,x=480,y=310)['words'][0]=='--','in a ring too')
  # ---- a day ends at 3 am where the phone is
  now=datetime.datetime.now(datetime.timezone.utc); days={}
  for z in (-720,-360,0,330,840): d=(now+datetime.timedelta(minutes=z)-datetime.timedelta(hours=3)).date().isoformat(); days[z]=d
  for i,d in enumerate(sorted(set(days.values()))): me.q('POST','/api/push',{'docs':[{'p':'days/'+d,'set':{'eat':[{'n':'x','c':100+i,'p':1,'q':1}]}}]})
  ok(all(N(z)['c']==100+sorted(set(days.values())).index(d) for z,d in days.items()),'today is the phone\'s own: %s'%days)
  # ---- a friend has their own
  u=me.q('POST','/api/friends',{'name':'Sam'})[1]['friends'][0]['url']; G='/'+u.split('/',3)[3].rstrip('/'); sam=web.S(); sam.q('POST',G+'/api/enter',{'pass':'739164'}); L=sam.q('POST',G+'/api/lock',{'make':True,'on':['c','p'],'top':'p','aims':{'c':2000,'p':120}})[1]; fp='/'+L['url'].split('/',3)[3]; ok(fp.startswith(G+'/w/') and out.q('GET',fp,hdr=False)[1]['all']['c']=={'n':0,'of':2000,'t':'cal','u':''},'a friend has their own link and their own numbers')
  ok(out.q('GET',G+'/w/'+p.split('/w/')[1],hdr=False)[0]==404 and out.q('GET','/w/'+fp.split('/w/')[1],hdr=False)[0]==404,'one link never opens the other\'s'); ok(sam.q('POST',G+'/api/lock',{'make':True,'on':['c'],'top':'c','aims':{}})[1]['url']==L['url'],'opening the sheet again keeps the link')
  # ---- turning it off
  a.dlg('Turn off',400); ok(out.q('GET',p,hdr=False)[0]==200,'one tap only asks'); a.shot(); a.dlg('Tap again to turn them off',1200); t=a.p.locator('[data-a=sheet]').inner_text(); ok('Lock Screen widgets\nOff' in t,'back in Settings, and off'); ok(out.q('GET',p,hdr=False)[0]==404 and lock() is None,'the link is dead'); q=R('accessoryRectangular',x=20,y=400); ok(q['words']==['Copy the widget again'] and q['fits'],'the widget says what to do'); ok(R('accessoryCircular',w=72,x=200,y=400)['words']==['--'],'and has no old numbers')
  a.js("Store.setApp({goal:150})"); a.w(1800); ok(lock() is None,'a new target doesn\'t turn it back on'); ok(me.q('POST','/api/lock',{'on':['c'],'aims':{'c':2000}})[0]==409,'nor does another phone'); g.screenshot(path=OUT+'lock_widgets_2.png')
  a.p.locator('[data-a=sheet]').get_by_text('Lock Screen widgets',exact=True).tap(); a.w(1300); a.dlg('Copy the widget',400); ok(a.js('window.COPIED').split("const LINK = '")[1].split("'")[0]!=m,'on again is a new link'); a.x.set_offline(True); a.btn('Back to Settings',700); a.p.locator('[data-a=sheet]').get_by_text('Lock Screen widgets',exact=True).tap(); a.w(900); t=a.p.locator('[data-a=sheet]').inner_text(); ok('No signal' in t and a.p.get_by_role('button',name='Copy the widget',exact=True).is_disabled(),'with no signal it says so'); a.x.set_offline(False)
  a.sheet(OUT+'lock_screen.png'); errs(a); a.b.close()
  # ---- small phones, and one that isn't an iPhone
  for w,h in ((375,667),(350,640)):
    a=A(pw,w=w,h=h,sb=0); a.code('482915',1200); a.into(); a.p.evaluate("([d,e])=>Store.setDay(d,{eat:e})",[K(),EAT]); a.btn('Trends',700); a.btn('Settings',900); a.shot(); a.p.locator('[data-a=sheet]').get_by_text('Lock Screen widgets',exact=True).tap(); a.w(1300); a.shot(); a.js("document.querySelector('[data-a=locks]').scrollIntoView({block:'end'})"); a.w(300); a.shot()
    bad=a.js("[...document.querySelectorAll('[data-a=locks] div, [data-a=locks] svg')].filter(e=>e.scrollWidth>e.clientWidth+1||e.getBoundingClientRect().right>innerWidth).map(e=>e.textContent)"); ok(not bad,'%d wide: every picture fits %s'%(w,bad[:2])); a.sheet(OUT+'lock_screen_%d.png'%w); errs(a); a.b.close()
  a=A(pw,init="Object.defineProperty(navigator,'userAgent',{get:()=>'Mozilla/5.0 (Linux; Android 16) Chrome/143.0'})"); a.code('482915',1200); a.into(); a.btn('Trends',700); a.btn('Settings',900); ok('Lock Screen' not in a.p.locator('[data-a=sheet]').inner_text(),'not offered on Android, which Scriptable isn\'t on'); a.b.close()
  print('bad',ok.bad)
