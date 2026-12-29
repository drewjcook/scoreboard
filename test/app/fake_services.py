# a stand-in for the Claude API: checks each request is shaped the way the docs say, then gives a fixed answer
import http.server,json,threading,re,sys
LOG=[]
class H(http.server.BaseHTTPRequestHandler):
    def log_message(s,*a): pass
    def out(s,c,o):
        b=json.dumps(o).encode(); s.send_response(c); s.send_header('content-type','application/json'); s.send_header('content-length',str(len(b))); s.end_headers(); s.wfile.write(b)
    def do_GET(s):
        if s.path.startswith('/api/v2/product/'):   # stands in for Open Food Facts
            code=s.path.split('/')[4].split('?')[0]
            if code=='0099999000016': return s.out(200,{'status':1,'product':{'brands':'Hy-Vee','product_name':'Oat clusters','serving_size':'55 g','serving_quantity':55,'serving_quantity_unit':'g','nutriments':{'energy-kcal_100g':400,'proteins_100g':10,'carbohydrates_100g':70,'fat_100g':9,'saturated-fat_100g':2,'fiber_100g':8,'sugars_100g':20,'sodium_100g':0.4}}})
            return s.out(404,{'status':0})
        s.out(200,LOG)
    def do_POST(s):
        q=json.loads(s.rfile.read(int(s.headers['content-length']))); key=s.headers.get('x-api-key','')
        c=q['messages'][0]['content']; txt=c if isinstance(c,str) else ' '.join(b.get('text','') for b in c); img=not isinstance(c,str) and any(b['type']=='image' for b in c)
        said=re.search(r'They wrote this about it: ("(?:[^"\\]|\\.)*")',txt); said=json.loads(said[1]) if said else None; again='changed what they wrote' in txt   # the words that came with a photo, and whether they replace earlier ones
        typed=re.search(r'They wrote: ("(?:[^"\\]|\\.)*")',txt); LOG.append(dict(said=said,typed=typed and json.loads(typed[1]),again=again,key=key,version=s.headers.get('anthropic-version'),model=q['model'],keys=sorted(q),img=img,parts='"parts"' in txt,tools=q.get('tools'),text=txt[-900:],turns=len(q['messages'])))
        err=lambda c,t,m: s.out(c,{'type':'error','error':{'type':t,'message':m}})
        if s.headers.get('anthropic-version')!='2026-10-21' : return err(400,'invalid_request_error','version')
        if any(k in q for k in('temperature','top_p')): return err(400,'invalid_request_error','temperature')
        if 'BAD' in key: return err(401,'authentication_error','invalid x-api-key')
        if 'POOR' in key: return err(400,'invalid_request_error','Your credit balance is too low to access the Anthropic API.')
        if 'spent up' in txt: return err(400,'invalid_request_error','Your credit balance is too low to access the Anthropic API.')
        ans=lambda t,**k: s.out(200,{'type':'message','role':'assistant','model':q['model'],'stop_reason':k.get('stop','end_turn'),'content':k.get('content') or [{'type':'thinking','thinking':'','signature':'x'},{'type':'text','text':t}],'usage':{'input_tokens':1000,'output_tokens':300,'server_tool_use':{'web_search_requests':k.get('w',0)}}})
        if 'word ok' in txt: return ans('ok')
        F=dict(name='Eggs',serving='1 large egg',unit='egg',units='eggs',grams=50,drink=False,count=3,measure='',calories=72,protein=6.3,carbs=0.4,saturated=1.6,unsaturated=2.7,fiber=0,sugar=0.2,sodium=71,source='')
        # what's in a bowl: name, how much, unit, grams, grams in a cup, then its own numbers. They come to 720 calories and 49 g of protein, like the bowl, but not to its carbs and fat
        P=lambda n,a,u,g,cup,c,p,k,s,o,fi,su,na,us=None: dict(name=n,amount=a,unit=u,units=us or u,grams=g,cup=cup,calories=c,protein=p,carbs=k,saturated=s,unsaturated=o,fiber=fi,sugar=su,sodium=na)
        BOWL=[P('Chicken',5,'oz',142,140,198,28,0,2,5,0,0,600),P('White rice',1,'cup',158,158,205,4,45,0.1,0.3,0.6,0.1,2),P('Black beans',0.5,'cup',86,172,114,7.6,20,0.1,0.4,7.5,0.3,200),P('Cheese',1,'oz',28,113,113,7,0.4,6,3.4,0,0.1,180),P('Tortilla',1,'tortilla',30,0,90,2.4,15,0.6,1.6,1,0.5,220,'tortillas')]
        bowl=lambda **k: dict(dict(F,name='Chicken burrito bowl',serving='1 bowl',unit='bowl',units='bowls',grams=444,count=1,calories=720,protein=49,carbs=72,saturated=7,unsaturated=17,fiber=12,sugar=6,sodium=1650),**k)
        if 'adding an ingredient' in txt:
            LOG[-1]['full']=txt; LOG[-1]['part']=w=json.loads(re.search(r'They wrote: ("(?:[^"\\]|\\.)*")',txt)[1]).lower()
            if 'overload' in w: return err(529,'overloaded_error','Overloaded')
            if 'brick' in w: return ans('{"name": ""}')
            if 'oil' in w: return ans(json.dumps(P('Olive oil',2,'tsp',9,216,80,0,0,1.2,7.8,0,0,0)))
            return ans(json.dumps(P('Sour cream',2,'tbsp',30,240,60,0.7,1.4,3,2,0,1,15)))
        dish=re.search(r'dish of theirs that they call ("(?:[^"\\]|\\.)*")\. They measured it: it is (.*?)\. Take that',txt); LOG[-1]['dish']=[json.loads(dish[1]),dish[2]] if dish else None
        if 'how much of each there is this time' in txt:   # a food they have often: how much there is today, in the unit it was asked in
            usual=json.loads(re.search(r'weighs in grams: (\[.*?\])\.\n',txt)[1]); LOG[-1].update(usual=usual,full=txt); w=(said or '').lower()
            if 'overload' in w: return err(529,'overloaded_error','Overloaded')
            if 'blurry' in w: return ans('{"parts": []}')
            if 'odd' in w: return ans(json.dumps(dict(parts=[dict(i=0,amount=-3),dict(i=1,amount='lots'),dict(i=2,amount=9999),'what',dict(i=40,amount=1),dict(amount=2)])))
            now={'Greek yogurt':0.77,'Granola':0.44,'Blueberries':0 if 'no blueberries' in w else 0.24,'Peanut butter':2.2 if '2 tbsp' in w else None}
            return ans('The bowl is wide.\n'+json.dumps(dict(parts=[dict(i=u['i'],amount=now[u['name']]*245 if u['unit']=='g' else now[u['name']]) for u in usual])))
        old=re.search(r'a food they have logged before: (\{.*?\})\. Answer',txt); LOG[-1]['known']=old=json.loads(old[1]) if old else None
        if img and old:
            if old['name']=='Eggs': return ans(json.dumps(dict(F,kind='food',grams=102,calories=147,count=1)))
            if old['name']=='Chicken breast': return ans(json.dumps(dict(F,kind='food',name='Chicken breast',serving='7.4 oz',unit='piece',units='pieces',grams=211,count=1,calories=345,protein=65,carbs=0)))
            if old['name']=='Chili': return ans(json.dumps(dict(F,kind='food',name='Beef chili',serving='1 bowl',unit='bowl',units='bowls',grams=500,count=1,calories=585,protein=40,carbs=50)))
            return ans(json.dumps(bowl(kind='food',parts=BOWL)))
        if img:
            plate=lambda **k: ans(json.dumps(dict(dict(F,kind='food',name='Chicken, rice and veg',seen='chicken thigh 5 oz, rice 1 cup, broccoli',serving='the whole plate',unit='plate',units='plates',grams=465,count=1,calories=700,protein=45,carbs=61,saturated=6,unsaturated=23),**k)))
            if said:
                if 'blurry' in said: return ans('{"kind": "none"}')
                if 'overload' in said: return err(529,'overloaded_error','Overloaded')
                if 'servings of' in said: return ans(json.dumps(dict(F,kind='label',name='Oat clusters',serving='2/3 cup (55 g)',grams=55,count=2,calories=220,protein=6,carbs=38)))
                if 'hipotle' in said: return plate(name='Chipotle chicken bowl',seen='',serving='1 bowl',unit='bowl',units='bowls',calories=755,source='chipotle.com')
                if 'turkey' in said: return plate(name='Turkey, rice, broccoli',seen='turkey 6 oz, rice 1 cup, broccoli',calories=520,protein=52)
                return plate(calories=905,seen='chicken thigh 5 oz, rice 2 cups, broccoli') if '2 cups' in said else plate()
            if 'corrected' in txt: return ans(json.dumps(dict(F,kind='food',name='Turkey, rice, broccoli',seen='turkey 6 oz, rice 1 cup, broccoli',serving='the whole plate',unit='plate',units='plates',grams=430,count=1,calories=520,protein=52,carbs=55,saturated=2,unsaturated=6)))
            return ans('Looking at the plate.\n'+json.dumps(dict(F,kind='food',name='Chicken, rice, broccoli',seen='chicken 5 oz, rice 1 cup, broccoli',serving='the whole plate',unit='plate',units='plates',grams=410,count=1,calories=560,protein=48,carbs=56,saturated=3,unsaturated=11)))
        if 'They said this out loud' in txt:   # the microphone on Lift
            spoke=json.loads(re.search(r'heard wrong: ("(?:[^"\\]|\\.)*")',txt)[1]); LOG[-1].update(spoke=spoke,full=txt)
            was=re.search(r'fixed by hand since, was: (\[.*?\])\. They have added',txt); was=json.loads(was[1]) if was else []; same={w.get('name'):{'id':w['id']} for w in was}; saved=json.loads(re.search(r'what one serving is: (\[.*?\])\. If not',txt)[1]); had={f[0]:f[1] for f in saved}
            sets=lambda lb,*r,**k: [dict(lb=lb,reps=q,seconds=None,**dict({'as':''},**k)) for q in r]
            lift=lambda n,m,s,kind='load': dict(do='lift',name=n,muscle=m,kind=kind,sets=s)
            new=lambda **k: dict(do='food',**dict(F,**k))
            w=spoke.lower(); L=[]; more={}
            if w=='i did legs': return ans('{"items": [], "workout": "Legs", "left": ""}')
            if 'nothing' in w: return ans('{"items": [], "workout": "", "left": ""}')
            if 'overload' in w: return err(529,'overloaded_error','Overloaded')
            if 'pickleball' in w: L.append(dict(do='cardio',name='Pickleball',minutes=45 if '45' in w else 30,distance=None))
            if 'ran ' in w: L.append(dict(do='cardio',name='run',minutes=None if 'no idea' in w else 32,distance=3.14))
            if 'bench' in w: L.append(lift('Bench press','chest',sets(155,6,5,5)))
            if 'pushdowns' in w: L.append(lift('Cable pushdown','tri',sets(50,12,12)))
            if 'sled' in w: L.append(lift('Sled push','legs',sets(None,20,20)))
            if 'squats' in w: L.append(lift('Squat','legs',sets(95,10,**{'as':'warm'})+sets(185,5,5)+sets(135,8,**{'as':'drop'}))); more['workout']='Legs'
            if 'incline' in w: L.append(lift('Incline dumbbell','chest',sets(60,*([None]*(3 if 'three sets of incline' in w else 1)))))
            if 'pull-ups' in w: L.append(lift('Pull-ups','back',[dict(lb=None,reps=8,seconds=None),dict(lb=25,reps=5,seconds=None)],'body'))
            if 'plank' in w: L.append(lift('Plank','abs',[dict(lb=None,reps=None,seconds=q) for q in (60,45)],'time'))
            if 'chicken' in w: L.append(dict(do='food',saved='Chicken and rice',count=1) if 'Chicken and rice' in had else new(name='Chicken and rice',serving='1 plate',unit='plate',units='plates',grams=450,count=1,calories=640,protein=52,carbs=70,saturated=3,unsaturated=9))
            if 'shake' in w: L.append(new(name='Protein shake',serving='1 shake',unit='shake',units='shakes',grams=350,count=1,calories=160,protein=25,carbs=5,saturated=1,unsaturated=1.5))
            if 'eggs' in w: L.append(new(count=3))
            if 'burrito' in w: L.append(dict(do='food',**bowl(**({'parts':BOWL} if '"parts"' in txt else {}))))
            if 'odd' in w: L+=[dict(do='lift',name='Mystery',muscle='wing',sets=[]),dict(do='food',name='Air'),dict(do='dance'),'what',dict(do='lift',name='Lateral raise',sets=[dict(lb=-5,reps=900)])]
            if 'slept' in w: more['left']='slept 7 hours'
            if 'yesterday' in w:
                import datetime; d=re.search(r'Today is \w+ (\d{4}-\d\d-\d\d)',txt)[1]; d=str(datetime.date.fromisoformat(d)-datetime.timedelta(days=1)); [x.update(day=d) for x in L if isinstance(x,dict)]
            off=re.search(r'for them again: (\[.*?\])',txt); off=json.loads(off[1]) if off else []; L=[x for x in L if not isinstance(x,dict) or x.get('name') not in off]
            keep=lambda x: same.get(x.get('name') or x.get('saved'),x) if isinstance(x,dict) and not (x.get('name')=='Pickleball' and '45' in w) else x
            L=[keep(x) for x in L]; [x.update(id=same['Pickleball']['id']) for x in L if isinstance(x,dict) and x.get('name')=='Pickleball' and 'Pickleball' in same]
            return ans(json.dumps(dict(items=L,**dict(dict(workout='',left=''),**more))))
        if 'missing for one serving' in txt: return ans(json.dumps([dict(i=i,carbs=110,saturated=14,unsaturated=30,fiber=6,sugar=9,sodium=1250) for i in range(max(1,txt.count('"food"')))]))
        if 'urrito bowl' in txt: return ans(json.dumps(bowl(**({'parts':BOWL} if '"parts"' in txt else {}))))
        if 'odd parts' in txt: return ans(json.dumps(bowl(name='Odd bowl',parts=BOWL[:2]+[dict(name='Air')])))
        if 'hipotle' in txt:
            if len(q['messages'])==1: return ans('',stop='pause_turn',content=[{'type':'server_tool_use','id':'s1','name':'web_search','input':{'query':'chipotle'}}],w=1)
            if q['messages'][1]['content'][0]['type']!='server_tool_use': return err(400,'invalid_request_error','paused')
            return ans('',content=[{'type':'text','text':'From the site. '},{'type':'text','text':json.dumps(dict(F,name='Chipotle chicken bowl',serving='1 bowl',unit='bowl',units='bowls',grams=560,count=1,calories=755,protein=52,carbs=70,saturated=9,unsaturated=20,source='chipotle.com'))}])
        if '6 oz' in txt.split('Choose')[0]: return ans(json.dumps(dict(F,name='Chicken breast',serving='6 oz',unit='serving',units='servings',grams=170,count=1,measure='oz',calories=280,protein=53,carbs=0,saturated=1.7,unsaturated=4.3)))
        if 'brick' in txt: return ans('{"name": ""}')
        if 'nonsense' in txt: return ans('I cannot say.')
        if 'overload' in txt: return err(529,'overloaded_error','Overloaded')
        return ans(json.dumps(F))
if __name__=='__main__': http.server.ThreadingHTTPServer(('127.0.0.1',8899),H).serve_forever()
