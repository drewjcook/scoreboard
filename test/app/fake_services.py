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
        typed=re.search(r'They wrote: ("(?:[^"\\]|\\.)*")',txt); LOG.append(dict(said=said,typed=typed and json.loads(typed[1]),again=again,key=key,version=s.headers.get('anthropic-version'),model=q['model'],keys=sorted(q),img=img,tools=q.get('tools'),text=txt[-900:],turns=len(q['messages'])))
        err=lambda c,t,m: s.out(c,{'type':'error','error':{'type':t,'message':m}})
        if s.headers.get('anthropic-version')!='2026-10-21' : return err(400,'invalid_request_error','version')
        if any(k in q for k in('temperature','top_p')): return err(400,'invalid_request_error','temperature')
        if 'BAD' in key: return err(401,'authentication_error','invalid x-api-key')
        if 'POOR' in key: return err(400,'invalid_request_error','Your credit balance is too low to access the Anthropic API.')
        if 'spent up' in txt: return err(400,'invalid_request_error','Your credit balance is too low to access the Anthropic API.')
        ans=lambda t,**k: s.out(200,{'type':'message','role':'assistant','model':q['model'],'stop_reason':k.get('stop','end_turn'),'content':k.get('content') or [{'type':'thinking','thinking':'','signature':'x'},{'type':'text','text':t}],'usage':{'input_tokens':1000,'output_tokens':300,'server_tool_use':{'web_search_requests':k.get('w',0)}}})
        if 'word ok' in txt: return ans('ok')
        F=dict(name='Eggs',serving='1 large egg',unit='egg',units='eggs',grams=50,drink=False,count=3,measure='',calories=72,protein=6.3,carbs=0.4,saturated=1.6,unsaturated=2.7,fiber=0,sugar=0.2,sodium=71,source='')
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
        if 'missing for one serving' in txt: return ans(json.dumps([dict(i=i,carbs=110,saturated=14,unsaturated=30,fiber=6,sugar=9,sodium=1250) for i in range(max(1,txt.count('"food"')))]))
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
