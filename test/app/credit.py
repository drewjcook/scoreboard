# credit left on the Claude account, and what each friend has used. The stand-in Claude makes every estimate cost half a cent, or a twentieth of that for a friend, who gets the cheap model
from app import *
import web
K='sk-ant-api03-GOOD'+'x'*30+'9Zq4'; near=lambda a,b: a is not None and abs(a-b)<1e-9
me=web.S(); me.q('POST','/api/enter',{'pass':'482915'}); H=lambda: me.q('GET','/api/hello')[1]; EAT=lambda who,t='3 eggs',at='': who.q('POST',at+'/api/food',{'text':t}); SET=lambda v: me.q('POST','/api/credit',{'left':v})
ok(SET(5)[1]['error']=='nokey','no key, no credit to count'); me.q('POST','/api/key',{'key':K}); h=H(); ok(h['left'] is None and h['split'] is None,'nothing shown until it\'s known')
ok(all(SET(v)[0]==400 for v in (-1,'5',1e9,True)) and me.q('POST','/api/credit',{})[0]==400,'only an amount will do'); ok(web.S().q('POST','/api/credit',{'left':5})[0]==401,'strangers can\'t set it')
ok(near(SET(5)[1]['left'],5),'5.00 kept'); EAT(me); ok(near(H()['left'],4.995),'an estimate comes off it'); EAT(me,'Chipotle bowl'); ok(near(H()['left'],4.975),'a search too')
# friends
def add(n,code):
    r=me.q('POST','/api/friends',{'name':n})[1]['friends'][-1]; g='/f/'+r['slug']; s=web.S(); s.q('POST',g+'/api/enter',{'pass':code}); return r['slug'],g,s
ls,lg,lee=add('Lee','593821'); as_,ag,al=add('Alexandria Montgomery-S','771204'); ok(H()['split'] is None,'friends who don\'t use your key aren\'t listed')
me.q('POST','/api/friends',{'slug':ls,'share':True}); me.q('POST','/api/friends',{'slug':as_,'share':True}); [EAT(lee,at=lg) for _ in range(3)]; s=H()['split']
ok([f['name'] for f in s['friends']]==['Lee','Alexandria Montgomery-S'] and near(s['friends'][0]['cost'],.00075) and s['friends'][1]['cost']==0,'Lee\'s three are Lee\'s: %s'%s); ok(near(H()['left'],4.97425),'and come off your credit'); ok(near(s['me']+.00075,H()['cost']) and s['before']<1e-9,'it all adds up')
g=lee.q('GET',lg+'/api/hello')[1]; ok(g['left'] is None and g['split'] is None and '4.97' not in json.dumps(g),'Lee sees none of it'); ok(lee.q('POST',lg+'/api/credit',{'left':1})[1]['error']=='nokey' and near(H()['left'],4.97425),'and can\'t change it')
lee.q('POST',lg+'/api/key',{'key':K[:-4]+'LEE1'}); EAT(lee,at=lg); s=H()['split']; ok(near(s['friends'][0]['cost'],.00075),'what Lee spends on his own key isn\'t yours to see'); ok(lee.q('POST',lg+'/api/credit',{'left':2})[1]['left']==2 and near(H()['left'],4.97425),'Lee can count his own')
me.q('POST','/api/friends',{'slug':ls,'gone':True}); s=H()['split']; ok(near(s['gone'],.00075) and len(s['friends'])==1,'removed, but what he used still counts')
# running out
EAT(al,'spent up',ag); ok(H()['left']==0,'Claude says it\'s gone, whoever was asking'); EAT(me); ok(H()['left'] is None,'it works again, so credit was added: ask'); SET(.004); EAT(me); ok(H()['left']==0,'never below nothing'); SET(None); ok(H()['left'] is None,'can be turned off')
[EAT(al,'Chipotle bowl',ag) for _ in range(4)]
with sync_playwright() as pw:
  for w,h,sb in ((402,874,34),(375,667,0),(350,640,0)):
    print(w,h); SET(None); a=A(pw,w=w,h=h,sb=sb,scale=2 if w==402 else 1); a.code('482915',1200); a.into(); a.w(600); a.btn('Trends',700); T=lambda: a.p.locator('[data-a=sheet]').inner_text(); a.pref('Claude',900); a.shot(); t=T()
    ok('Credit left on your account' in t and 'About what’s left' not in t,'asks for it'); ok('You' in t and 'Alexandria' in t and '$0.08' in t and 'Friends you removed' in t,'each friend is there'); ok(a.p.get_by_role('button',name='Save',exact=True).is_disabled(),'nothing to save yet')
    I=a.p.locator('#credit'); I.fill('abc'); a.w(150); ok(a.p.get_by_role('button',name='Save',exact=True).is_disabled(),'letters aren\'t money')
    for v,b in (('$1,250','Save $1250.00'),('4,5','Save $4.50'),('.5','Save $0.50'),('4.12','Save $4.12')): I.fill(v); a.w(150); ok(b in T(),v+' reads as '+b)
    a.shot(); a.dlg('Save $4.12',900); t=T(); ok('$4.12' in t and 'About what’s left' in t and 'Credit left on' not in t,'saved, and big'); a.shot()
    ok(a.js("(()=>{const e=document.querySelector('[data-a=sheet]');return [...e.querySelectorAll('button,a,input')].filter(x=>x.getBoundingClientRect().height<43.5).map(x=>x.innerText||x.id)})()")==[],'everything is big enough to tap'); ok(a.js("[...document.querySelectorAll('[data-a=sheet] *')].every(x=>x.getBoundingClientRect().right<=innerWidth+.5)"),'nothing sticks out')
    a.btn('Back to Settings',500); ok('About $4.12 left' in T(),'and on the Settings list'); a.shot(); a.p.locator('[data-a=sheet]').get_by_text('Claude',exact=True).tap(); a.w(700)
    a.dlg('Change',400); a.shot(); ok('Stop showing it' in T(),'can be stopped'); a.dlg('Cancel',300); ok('Stop showing it' not in T() and '$4.12' in T(),'or left alone'); a.dlg('Change',300); a.x.set_offline(True); a.p.locator('#credit').fill('9'); a.w(100); a.dlg('Save $9.00',600); ok('No signal' in T() and '$4.12' in T(),'no signal says so, and keeps what was there'); a.x.set_offline(False)
    a.p.locator('#credit').press('Enter'); a.w(900); ok('$9.00' in T(),'Enter saves too'); a.dlg('Change',300); a.dlg('Stop showing it',800); ok('About what’s left' not in T() and H()['left'] is None,'stopped'); a.sheet(OUT+'g21_%d.png'%w); errs(a); a.b.close()
  ok.bad+=web.ok.bad; print('bad',ok.bad)
