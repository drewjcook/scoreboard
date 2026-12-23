from app import *
OLD=json.dumps({'scoreboard':1,'app':{'meals':[{"c":650,"k":78,"n":"Spaghetti and meatballs","p":32,"s":6,"u":16},{"c":10,"code":"85239120200","k":2,"n":"Good & Gather medium chunky salsa, medium","p":0,"s":0,"sv":"2 tbsp (30 g)","u":0},{"c":1200,"n":"Chipotle chicken bowl","p":61}]},'days':{'2026-12-21':{"bed":-190,"bw":184.4,"eat":[{"c":10,"k":2,"n":"Good & Gather medium chunky salsa, medium","p":0,"q":1,"s":0,"u":0},{"c":1200,"n":"Chipotle chicken bowl","p":61,"q":1},{"c":650,"k":78,"n":"Spaghetti and meatballs","p":32,"q":1,"s":6,"u":16}],"five":4,"wake":355}},
 'works':{'2026-12-21-mxxw9ub8':{"cur":0,"date":"2026-12-21","done":True,"end":1797896487655,"ex":[{"kind":"load","m":"chest","n":"Bench press","sets":[{"d":[],"l":None,"r":6,"t":1797895039312,"w":185,"warm":False}],"t":"Bench"}],"id":"2026-12-21-mxxw9ub8","name":"Chest and tri","rest":None,"start":1797895017908,"upd":1797895039318}}})
with sync_playwright() as pw:
    a=A(pw); a.shot(); ok('Pick a' in a.text(),'first visit asks for a new passcode')
    a.code('123456'); ok('Too easy' in a.text(),'easy one refused'); a.code('482915'); a.shot(); ok('Once' in a.text(),'asks once more'); a.code('482911'); ok('match' in a.text(),'mismatch starts over')
    a.code('482915'); a.code('482915',1600); a.shot(); ok('Connect' in a.text(),'then the Claude key')
    a.js("navigator.clipboard.writeText('hello')"); a.btn('Paste',700); ok('isn\u2019t a Claude key' in a.text(),'wrong thing on the clipboard is named')
    a.js("navigator.clipboard.writeText('sk-ant-api03-POOR%s')"%('x'*30)); a.btn('Paste',900); a.shot(); ok('no credit' in a.text(),'no credit is named')
    a.js("navigator.clipboard.writeText('sk-ant-api03-GOOD%s9Zq4\\n')"%('x'*30)); a.btn('Paste',1500); a.shot(); ok('Bring your' in a.text(),'key accepted, then bring the log')
    a.js("navigator.clipboard.writeText('nope')"); a.btn('Paste',500); ok('isn\u2019t a Scoreboard copy' in a.text(),'wrong paste is named')
    a.js("navigator.clipboard.writeText(%s)"%json.dumps(OLD)); a.btn('Paste',700); a.shot(); ok('1 day, 1 workout and 3 foods' in a.text(),'counts what came over: '+a.text().split('\n')[2])
    a.btn('Open Scoreboard',1500); a.shot(); ok('184.4' in a.text(),'app opens with the data')
    a.btn('Check-in',900); a.shot(); a.btn('Food',900); a.shot(); a.btn('Trends',900); a.shot()
    a.x.storage_state(path=OUT+'state.json')
    a.p.reload(); a.w(1500); ok('184.4' in a.text(),'opens straight to the app next time'); ok(a.js("Store.pending()")==0,'nothing waiting'); 
    a.sheet(OUT+'g1.png'); errs(a); print('bad',ok.bad)
