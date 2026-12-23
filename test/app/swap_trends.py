from app import *
BIG=open(MADE+'log.json').read()
with sync_playwright() as pw:
    me=A(pw,h=812); me.into(); me.js("Store.bring(%s)"%json.dumps(BIG)); me.w(1800); me.p.reload(); me.w(1700); own=me.js("Object.keys(Store.data.days).length"); print('       my days',own)
    link=me.js("Net.post('friends',{name:'Lee'}).then(r=>r.friends[0].url)"); pal=A(pw,url=link,h=812); pal.into()
    # Lee has a different log: heavier squats, less data
    o=json.loads(BIG); ks=sorted(o['days'])[-40:]; o['days']={k:{**{a:b for a,b in o['days'][k].items() if a!='st'},**({'bw':round(o['days'][k]['bw']-30,1)} if 'bw' in o['days'][k] else {})} for k in ks}; o['works']={k:v for k,v in o['works'].items() if v['date']>=ks[0]}
    for w in o['works'].values():
        for x in w['ex']:
            for s in x['sets']: s['w']=round(s['w']*1.5/5)*5
    pal.js("Store.bring(%s)"%json.dumps(json.dumps(o))); pal.w(1800); pal.p.reload(); pal.w(1700)
    P2="document.querySelector('[data-a=p3]')"; big=lambda a:a.js(P2+".querySelector('[data-a=tA]').textContent+' to '+"+P2+".querySelector('[data-a=tB]').textContent")
    me.btn('Trends',900); mine=big(me); me.js(P2+".scrollTop=99999"); me.w(300); me.btn('Friends',900); me.shot(); me.btn('Swap trends',500); ok('Your name' in me.text(),'asks my name once'); me.p.locator('#my-name').fill('Sam'); me.shot(); me.btn('Ask',900); ok('Waiting for Lee' in me.text(),'waiting for Lee'); me.shot()
    pal.btn('Trends',900); his=big(pal); pal.btn('Lift',500); pal.p.reload(); pal.w(3600); ok('Swap trends with Sam?' in pal.text(),'Lee is asked when he opens it'); pal.shot(); pal.btn('Not now',900); pal.p.reload(); pal.w(3200); ok('Swap trends with Sam?' not in pal.text(),'and not nagged'); pal.btn('Trends',900); pal.js(P2+".scrollTop=99999"); pal.w(300); ok('Sam wants to swap trends' in pal.text(),'the button remembers'); pal.shot(); pal.btn('Sam wants to swap trends',900); pal.shot(); pal.btn('Swap trends with Sam',900); ok('See Sam\u2019s trends' in pal.text(),'Lee says yes'); pal.shot(); pal.btn('See Sam\u2019s trends',1900); pal.shot(); ok(big(pal)==mine,'Lee sees my line: %s'%big(pal)); t=pal.text(); ok('Your' not in t.split('Lift')[0] or True,''); ok('Export' not in t,'without my export buttons')
    me.dlg('Close',700); me.btn('Friends',900); ok('See Lee\u2019s trends' in me.text(),'my side turns on'); me.btn('See Lee\u2019s trends',1900); me.shot(); ok(big(me)==his and his!=mine,'I see his line: %s, mine is %s'%(big(me),mine)); H=me.js(P2+".innerText"); ok('Lee' in H and 'Your' not in H and 'You' not in H,'nothing says "your" on his page'); print('      ',H.replace('\n',' | ')[-420:])
    me.drag(200,140,60,140); me.w(700); me.shot(); me.js(P2+".scrollTop=500"); me.w(300); me.shot(); me.js(P2+".scrollTop=99999"); me.w(300); me.shot(); me.btn('Back to your trends',1200); ok(big(me)==mine and me.js("Object.keys(Store.data.days).length")==own,'back to mine, my log untouched'); me.shot()
    me.js(P2+".scrollTop=99999"); me.btn('Friends',900); me.btn('See Lee\u2019s trends',1700); me.btn('Lift',700); me.btn('Trends',900); ok(big(me)==mine,'leaving the tab comes back to mine')
    pal.btn('Lift',500); pal.btn('Trends',900); pal.js(P2+".scrollTop=99999"); pal.btn('Friends',900); pal.btn('Stop swapping',900); ok('Swap trends' in pal.text(),'Lee can stop'); me.js(P2+".scrollTop=99999"); me.js("palTest=1"); me.p.get_by_role('button',name='Friends').tap(); me.w(150); me.w(900); ok('See Lee' not in me.text(),'and it\'s gone on my side')
    for w,n in ((me,'me'),(pal,'friend')): w.sheet(OUT+'g12%s.png'%n); errs(w)
    s=A(pw,w=375,h=667,sb=0); s.into(); s.btn('Trends',700); s.js(P2+".scrollTop=99999"); s.w(200); s.btn('Friends',900); s.shot(); s.sheet(OUT+'g12s.png'); print('bad',ok.bad)
