# two phones with one log: every line either of them added stays. And a friend who's removed can come back with their log
from web import *
me=S(); me.q('POST','/api/enter',{'pass':'482915'}); D='days/2026-12-21'
def push(*docs): return me.q('POST','/api/push',{'docs':list(docs)})
def doc(p=D): return dict(me.q('GET','/api/pull')[1]['docs']).get(p)
names=lambda f='eat',p=D: [x['n'] for x in (doc(p) or {}).get(f,[])]
e=lambda n,q=1: {'n':n,'c':100,'q':q}
push({'p':D,'set':{'bw':180,'eat':[e('Oats')]},'keys':{'eat':['Oats']}}); ok(names()==['Oats'],'one food')
push({'p':D,'set':{'eat':[e('Oats'),e('Lunch')]},'cut':[],'keys':{'eat':['Lunch']}}); push({'p':D,'set':{'eat':[e('Oats'),e('Dinner')]},'keys':{'eat':['Dinner']}}); ok(sorted(names())==['Dinner','Lunch','Oats'],'lunch from one phone and dinner from the other both stay: %s'%names())
push({'p':D,'set':{'eat':[e('Oats',9),e('Dinner',3)]},'keys':{'eat':['Dinner']}}); q={x['n']:x['q'] for x in doc()['eat']}; ok(q=={'Oats':1,'Lunch':1,'Dinner':3},'only the line that changed is taken: %s'%q)
push({'p':D,'set':{'eat':[e('Oats'),e('Dinner',3)]},'keys':{'eat':['Lunch']}}); ok(sorted(names())==['Dinner','Oats'],'taking one off takes off that one')
push({'p':D,'set':{},'cut':['eat'],'keys':{'eat':['Dinner','Oats']}}); ok('eat' not in doc() and doc()['bw']==180,'taking the last one off leaves no list, and the weight stays')
push({'p':D,'set':{'eat':[e('Oats')]}}); push({'p':D,'set':{'eat':[e('Toast')]}}); ok(names()==['Toast'],'a phone that hasn\'t updated yet still works the old way')
push({'p':D,'set':{'cardio':[{'id':'a','k':'Run','min':20}]},'keys':{'cardio':['a']}}); push({'p':D,'set':{'cardio':[{'id':'b','k':'Bike','min':30}]},'keys':{'cardio':['b']}}); ok([x['id'] for x in doc()['cardio']]==['b','a'],'two activities')
push({'p':'app/main','set':{'meals':[e('Eggs')],'custom':[{'n':'Cable squeeze'}]},'keys':{'meals':['Eggs'],'custom':['Cable squeeze']}}); push({'p':'app/main','set':{'meals':[e('Rice')]},'keys':{'meals':['Rice']}}); ok(names('meals','app/main')==['Rice','Eggs'] and names('custom','app/main')==['Cable squeeze'],'saved foods too')
r=push({'p':D,'set':{'eat':'x'},'keys':{'eat':['x']}},{'p':D,'set':{'eat':[e('A'),e('A')]},'keys':{'eat':7}}); ok(r[0]==200 and me.q('GET','/api/pull')[0]==200,'nonsense doesn\'t break it')
# a friend who's removed
f=me.q('POST','/api/friends',{'name':'Lee'})[1]; slug=f['friends'][0]['slug']; G='/f/'+slug; pal=S(); pal.q('POST',G+'/api/enter',{'pass':'593821'}); pal.q('POST',G+'/api/push',{'docs':[{'p':D,'set':{'bw':160}}]}); ok(f['left']==[],'nobody has been removed')
me.q('POST','/api/friends',{'slug':slug,'share':True}); me.q('POST','/api/friends',{'slug':slug,'swap':True,'me':'Sam'}); pal.q('POST',G+'/api/friends',{'swap':True}); ok(me.q('GET','/api/trends?of='+slug)[0]==200,'you were swapping trends')
r=me.q('POST','/api/friends',{'slug':slug,'gone':True})[1]; ok(r['friends']==[] and r['left']==[{'slug':slug,'name':'Lee','days':30}],'removed, and kept for 30 days: %s'%r['left'])
ok(all(x==(404,'gone') for x in [(a[0],a[1].get('error')) for a in (pal.q('GET',G+'/api/pull'),pal.q('GET',G+'/api/hello'),pal.q('POST',G+'/api/enter',{'pass':'593821'}),pal.q('POST',G+'/api/push',{'docs':[{'p':D,'set':{'bw':1}}]}))]),'the friend is locked out at once'); ok(me.q('GET','/api/trends?of='+slug)[0]==403,'and swapping has ended')
ok(pal.q('POST',G+'/api/friends',{'slug':slug,'back':True})[0]==404,'they can\'t let themselves back in')
r=me.q('POST','/api/friends',{'slug':slug,'back':True})[1]; x=r['friends'][0]; ok(r['left']==[] and x['name']=='Lee' and not x['share'] and not x['mine'] and not x['theirs'],'back, without your key or your trends: %s'%x)
ok(dict(pal.q('GET',G+'/api/pull')[1]['docs'])[D]=={'bw':160},'with the same passcode and the whole log'); ok(me.q('GET','/api/trends?of='+slug)[0]==403 and pal.q('GET',G+'/api/trends')[0]==403,'neither sees the other until both ask again'); ok(me.q('POST','/api/friends',{'slug':'nope','back':True})[0]>=400,'a made-up friend can\'t be brought back')
for i in range(9): me.q('POST','/api/friends',{'name':'F%d'%i})
me.q('POST','/api/friends',{'slug':slug,'gone':True}); me.q('POST','/api/friends',{'name':'F9'}); ok(me.q('POST','/api/friends',{'slug':slug,'back':True})[1]['error']=='many','not when there are ten already')
print('failed:',ok.bad)
