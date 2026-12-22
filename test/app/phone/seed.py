import random,datetime,math
def make(today=datetime.date(2026,12,21),n=70,seed=4,full=True):
    R=random.Random(seed); o={}; U='data/users/u1'
    split=[('Chest and tri',[('Bench press','chest',135),('Incline dumbbell press','chest',50),('Tricep pushdown','tri',50)]),('Back and bi',[('Lat pulldown','back',120),('T-bar row','back',90),('Barbell curl','bi',60)]),('Legs',[('Squat','legs',185),('Leg curl','legs',90)]),('Shoulders and abs',[('Shoulder press','sh',45),('Lateral raise','sh',15),('Plank','abs',0)])]
    sleeps={}; k=0
    for i in range(n,-1,-1):
        d=today-datetime.timedelta(days=i); key=d.isoformat(); t=n-i
        sl=R.uniform(5.2,8.8); sleeps[i]=sl; wake=R.randrange(400,480,5); bed=round((wake-sl*60)/5)*5
        day={'bed':bed,'wake':wake,'five':R.randint(2,5)}
        if R.random()<.8: day['bw']=round(178+t*.05+R.uniform(-1,1),1)
        day['eat']=[{'n':'Oats and whey','c':520,'p':38,'k':62,'s':3,'u':9,'q':1},{'n':'Chicken and rice','c':780,'p':55,'k':88,'s':5,'u':14,'q':R.choice([1,1.5,2])},{'n':'Pasta','c':900,'p':30,'k':120,'s':11,'u':20,'q':R.choice([.5,1])}]
        if i==0: day={}
        if day: o[f'{U}/lists/days/{key}']=day
        if i and t%7 in(0,1,3,4):
            nm,ex=split[k%4]; k+=1; g=1+t*.0016; f=1+(sl-7)*.012+R.uniform(-.008,.008); X=[]
            for (e,m,w) in ex:
                if e=='Plank': S=[{'w':0,'r':round(60*g*f)+j*0,'l':1,'warm':False,'d':[],'t':0} for j in range(3)]
                else:
                    W=round(w*g/2.5)*2.5; tgt=w*g*f*(1+10/30); S=[]
                    for j in range(3): S.append({'w':W,'r':max(3,round((tgt/W-1)*30-1)),'l':1,'warm':False,'d':[],'t':0})
                X.append({'n':e,'t':e[:8],'m':m,'kind':'time' if e=='Plank' else 'load','sets':S})
            o[f'{U}/lists/works/{key}-s{k}']={'id':f'{key}-s{k}','date':key,'name':nm,'start':1,'end':2,'done':True,'upd':1,'cur':0,'rest':None,'ex':X}
    o[f'{U}/app']={'goal':170,'meals':[{'n':'Oats and whey','c':520,'p':38,'k':62,'s':3,'u':9},{'n':'Chicken and rice','c':780,'p':55,'k':88,'s':5,'u':14},{'n':'Pasta','c':900,'p':30,'k':120,'s':11,'u':20}]}
    return o
