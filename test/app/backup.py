# saving a copy of everything, bringing it back, and starting a new Scoreboard from one
from app import *
COUNT="(()=>[Object.keys(Store.data.days).length,Object.keys(Store.data.works).length,(Store.data.app.meals||[]).length])()"
with sync_playwright() as pw:
    a=A(pw,w=375,h=667,sb=0); a.code('482915',900); a.code('482915',1500); a.btn('Do this later',1200); a.shot(); ok('Choose the copy' in a.text() and 'Copy everything' not in a.text(),'setup offers to bring a copy, and names nothing that isn\'t there')
    a.p.locator('#gate-file').set_input_files(files=[{'name':'x.txt','mimeType':'text/plain','buffer':b'hello'}]); a.w(400); ok('isn\u2019t a Scoreboard copy' in a.text(),'the wrong file is named'); a.btn('Start fresh',1200)
    a.js("""(()=>{for(let i=1;i<=5;i++)Store.setDay('2026-11-0'+i,{bw:180+i,eat:[{n:'Eggs',c:72,p:6,q:3}],cardio:[{id:'c'+i,k:'Run',min:20,d:2}]});
      for(let i=1;i<=3;i++)Store.setWork({id:'2026-11-0'+i+'-a',date:'2026-11-0'+i,name:'Push',start:1,done:true,ex:[{n:'Bench press',t:'Bench',m:'chest',kind:'load',sets:[{w:185,r:8,l:1,d:[]}]}]});
      Store.setApp({meals:[{n:'Eggs',c:72,p:6}],custom:[{n:'Cable squeeze',t:'Cable sque',m:'chest',kind:'load',w:20,r:10}],goal:170,aim:'gain',dishes:[{n:'Blue bowl',w:6.5,v:2.5}]})})()"""); a.w(1200); n=a.js(COUNT); a.p.reload(); a.w(1500)
    a.btn('Trends',800); a.btn('Settings',900); a.shot(); a.js("void(matchMedia=((m)=>(q)=>q.includes('coarse')?{matches:false}:m.call(window,q))(matchMedia))")
    with a.p.expect_download() as d: a.dlg('Save a copy',500)
    f=OUT+'copy.txt'; d.value.save_as(f); t=json.load(open(f)); ok(d.value.suggested_filename.startswith('scoreboard-') and [len(t['days']),len(t['works']),len(t['app']['meals'])]==n==[5,3,1],'one file with everything: %s'%n); ok(not any(k in json.dumps(t) for k in ('sk-ant','/s/','/f/')),'and no key or links in it'); a.shot()
    a.p.locator('#copy-file').set_input_files(f); a.w(500); ok('already here' in a.text(),'bringing it back when nothing is missing changes nothing'); ok(a.js(COUNT)==n,'same numbers')
    # losing some of it, changing some of it, then bringing the copy back
    a.js("Store.setDay('2026-11-01',{bw:undefined,eat:undefined,cardio:undefined});Store.dropWork('2026-11-02-a');Store.setDay('2026-11-03',{bw:199})"); a.w(900); a.p.locator('#copy-file').set_input_files(f); a.w(900); a.shot(); print('      ',[x for x in a.text().split('\n') if 'came back' in x])
    ok(a.js("Store.day('2026-11-01').bw")==181 and a.js("!!Store.data.works['2026-11-02-a']"),'what was missing came back'); ok(a.js("Store.day('2026-11-03').bw")==199,'what you changed since is left alone'); a.w(900); ok(a.js('Store.pending()')==0,'and it\'s on the server')
    a.p.locator('#copy-file').set_input_files(files=[{'name':'x.csv','mimeType':'text/csv','buffer':b'a,b'}]); a.w(400); ok('isn\u2019t a Scoreboard copy' in a.text(),'a spreadsheet is refused'); a.sheet(OUT+'g30.png'); errs(a); a.b.close()
    # a brand new Scoreboard, from that file: another person's address, with nothing in it
    a=A(pw); a.code('482915',1500); a.into(); a.js("(async()=>{const r=await fetch('api/friends',{method:'POST',headers:{'x-scoreboard':'1','content-type':'application/json'},body:JSON.stringify({name:'Lee'})});window.u=(await r.json()).friends[0].url})()"); a.w(900); u=a.js('u'); u=B+'/f/'+u.split('/f/')[1]
    b=A(pw,url=u); b.code('593821',900); b.code('593821',2500); b.btn('Trends',700); b.btn('Settings',900); b.p.locator('#copy-file').set_input_files(f); b.w(900); b.shot(); ok('5 days, 3 workouts and 1 food came back.' in b.text(),'an empty one is filled from the file'); ok(b.js("[Store.data.app.goal,Store.data.app.aim,Store.data.app.custom.length,Store.data.app.dishes[0].w].join()")=='170,gain,1,6.5','goals, your own exercises and your bowls too')
    b.sheet(OUT+'g30b.png'); errs(b); print('bad',ok.bad)
