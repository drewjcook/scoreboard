# passcode, saving, the sleep link, and what a stranger can reach
from web import *
me=S(); you=S()
ok(me.q('GET','/api/hello')[1]=={'set':False,'in':False,'guest':False},'fresh server says no passcode yet')
for p in ('/api/pull','/api/model','/api/key'): ok(you.q('GET' if 'pull' in p else 'POST',p,None if 'pull' in p else {})[0]==401,'locked before any passcode: '+p)
ok(me.q('POST','/api/enter',{'pass':'12345'})[1]['error']=='digits','five digits refused'); ok(me.q('POST','/api/enter',{'pass':'123456'})[1]['error']=='easy','123456 refused')
ok(me.q('POST','/api/enter',{'pass':'482915'},hdr=False)[0]==403,'request without the app header refused')
ok(me.q('POST','/api/enter',{'pass':'482915'})[0]==200,'passcode set'); ok(all(x in me.full for x in('HttpOnly','Secure','SameSite=Strict','__Host-')),'cookie is locked down: '+me.full[-90:])
r=me.q('GET','/api/hello')[1]; ok(r['in'] and r['key']=='' and r['model']=='claude-sonnet-5-6','signed in, no key yet, Sonnet by default')
ok(me.q('POST','/api/food',{'text':'3 eggs'})[1]['error']=='nokey','food without a key says so')
for k,e in (('hello','shape'),('sk-ant-api03-BAD'+'x'*30,'key'),('sk-ant-api03-POOR'+'x'*30,'credit')): ok(me.q('POST','/api/key',{'key':k})[1]['error']==e,'key problem named: '+e)
K='sk-ant-api03-GOOD'+'x'*30+'9Zq4'; r=me.q('POST','/api/key',{'key':K}); ok(r[0]==200 and r[1]['key']=='9Zq4','key saved, only its last 4 shown')
ok(K not in json.dumps([me.q('GET','/api/hello')[1],me.q('GET','/api/pull')[1]]),'the key never comes back')
# saving
r=me.q('POST','/api/push',{'docs':[{'p':'days/2026-12-21','set':{'bw':184.4,'eat':[{'n':'a','q':1}]}},{'p':'app/main','set':{'goal':160}},{'p':'works/2026-12-21-ab','all':{'id':'2026-12-21-ab','ex':[]}}]}); ok(r[1]=={'from':0,'v':3},'three saves')
r=me.q('POST','/api/push',{'docs':[{'p':'days/2026-12-21','set':{'five':4},'cut':['eat']}]}); d=dict(me.q('GET','/api/pull')[1]['docs']); ok(d['days/2026-12-21']=={'bw':184.4,'five':4},'fields merge and clear')
ok([x[0] for x in me.q('GET','/api/pull?since=3')[1]['docs']]==['days/2026-12-21'],'only what changed since'); me.q('POST','/api/push',{'docs':[{'p':'works/2026-12-21-ab','gone':True}]}); ok(me.q('GET','/api/pull?since=4')[1]['docs']==[['works/2026-12-21-ab',None]],'deletions travel')
for p in ('days/x','works/../x','meta/key','app/other'): ok(me.q('POST','/api/push',{'docs':[{'p':p,'set':{}}]})[0]==400,'bad path refused: '+p)
ok(me.q('POST','/api/push',{'docs':[{'p':'app/main','set':{'x':1}},{'p':'nope','set':{}}]})[0]==400 and 'x' not in dict(me.q('GET','/api/pull')[1]['docs'])['app/main'],'one bad item saves none of them')
# claude
r=me.q('POST','/api/food',{'text':'3 eggs'})[1]['got']; ok(r['count']==3 and r['unit']=='egg','typed food'); r=me.q('POST','/api/food',{'text':'Chipotle chicken bowl'})[1]['got']; ok(r['source']=='chipotle.com','restaurant looked up, pause carried on')
ok(me.q('POST','/api/food',{'text':'nonsense'})[1]['error']=='odd','an answer that makes no sense is an error'); ok(me.q('POST','/api/food',{'text':'overload'})[1]['error']=='busy','busy after three tries')
img=base64.b64encode(os.urandom(3000)).decode(); ok(me.q('POST','/api/photo',{'image':img})[1]['got']['seen'].startswith('chicken'),'food photo'); ok(me.q('POST','/api/photo',{'image':img,'note':'turkey','was':{'c':1}})[1]['got']['name'].startswith('Turkey'),'correction with the photo, the way older phones send it'); r=me.q('POST','/api/photo',{'image':img,'text':'  cooked in "oil", 2 cups rice  '+'x'*400,'was':{'calories':700}})[1]['got']; ok(r['calories']==905,'words with a photo'); ok(me.q('POST','/api/photo',{'image':'<x>'})[1]['error']=='photo','bad photo refused')
ok(me.q('POST','/api/gaps',{'foods':[{'i':0}]})[1]['got'][0]['carbs']==110,'gaps')
L=json.loads(urllib.request.urlopen('http://127.0.0.1:8899').read()); ok(all(x['model']=='claude-sonnet-5-6' for x in L),'every request used Sonnet'); print('       request fields',L[-1]['keys'])
r=me.q('POST','/api/model',{'model':'claude-haiku-5-5'})[1]; ok(r['model']=='claude-haiku-5-5' and 0.02<r['cost']<0.2,'model switched, cost so far $%.3f'%r['cost']); ok(me.q('POST','/api/model',{'model':'gpt'})[0]==400,'unknown model refused'); me.q('POST','/api/model',{'model':'claude-sonnet-5-6'})
# sleep
u=me.q('POST','/api/sleep-link',{})[1]['url']; p='/'+u.split('/',3)[3]; ok(me.q('POST','/api/sleep-link',{})[1]['url']==u,'sleep link stays the same'); print('      ',u)
T='\n'.join('%s, Dec %s at %s, Dec %s at %s'%x for x in [('Core','20, 2026','11:50\u202fPM','21, 2026','12:12\u202fAM'),('Deep','21, 2026','12:12 AM','21, 2026','12:53 AM'),('REM','21, 2026','12:53 AM','21, 2026','7:38 AM')])
B='XyZ'; form='--%s\r\nContent-Disposition: form-data; name="sleep"\r\n\r\n%s\r\n--%s--\r\n'%(B,T,B)
for n,b,h in (('plain text',T.encode(),{'content-type':'text/plain'}),('no type',T.encode(),{}),('JSON',json.dumps({'sleep':T}),{'content-type':'application/json'}),('form',form.encode(),{'content-type':'multipart/form-data; boundary='+B})):
    r=S().q('POST',p,b,h,hdr=False); ok(r[0]==200 and '7 h 48 min' in r[1],'sleep as '+n+': '+str(r[1]).strip())
ok(me.q('GET','/api/pull')[1]['sleep']['nights']['2026-12-21']['bed']==-10,'the night is waiting for the app'); ok(S().q('POST',p[:-1]+'0' if p[-1]!='0' else p[:-1]+'1',T.encode(),hdr=False)[0]==404,'wrong link refused'); ok(S().q('POST',p,b'hello',hdr=False)[0]==422,'no sleep in it: says so'); ok('2026-12-21' in me.q('GET','/api/pull')[1]['sleep']['nights'],'and keeps the last good one'); ok(S().q('GET',p,hdr=False)[0]==405,'opening the link does nothing')
u2=me.q('POST','/api/sleep-link',{'fresh':1})[1]['url']; ok(u2!=u and S().q('POST',p,T.encode(),hdr=False)[0]==404,'a new link turns the old one off')
# strangers
ok(you.q('GET','/api/hello')[1]=={'set':True,'in':False,'guest':False},'a stranger learns only that a passcode exists'); you.ck='__Host-scoreboard='+'0'*64; ok(you.q('GET','/api/pull')[0]==401,'a made-up cookie is refused'); you.ck=''
r=[you.q('POST','/api/enter',{'pass':'%06d'%(700000+i)}) for i in range(7)]; print('      ',[(a,b.get('error'),b.get('left',b.get('wait'))) for a,b in r]); ok(r[4][1]['error']=='wrong' and r[5][1]['error']=='wait','five tries, then a wait')
ok(you.q('POST','/api/enter',{'pass':'482915'})[1]['error']=='wait','even the right one waits'); ok(me.q('GET','/api/pull')[0]==200,'the signed-in phone is not affected')
from concurrent.futures import ThreadPoolExecutor
r=me.q('POST','/api/leave',{}); old=me.ck; ok(r[0]==200 and me.q('GET','/api/pull')[0]==401,'signing out works')
ok(S().q('GET','/nothing')[0]==404 and S().q('GET','/src/index.js')[0]==404,'server code is not served')
print('failed:',ok.bad)
