# makes everything the tests need that isn't worth keeping in the repo: camera pictures, and logs of someone who doesn't exist
import json,random,datetime,os,sys
from PIL import Image,ImageDraw,ImageFilter,ImageFont
HERE=os.path.dirname(os.path.abspath(__file__)); MADE=HERE+'/.made/'; os.makedirs(MADE,exist_ok=True)
sys.path.insert(0,HERE+'/phone'); from seed import make
save=lambda n,o: json.dump(o,open(MADE+n+'.json','w'))

# ---- 70 days of lifting, food and typed sleep, up to 21 December 2026 (the tests that use it set the page's clock to match)
o=make(); U='data/users/u1/'; part=lambda k:{p.split('/')[-1]:v for p,v in o.items() if '/lists/%s/'%k in p}
log=dict(scoreboard=1,days=part('days'),works=part('works'),app=o[U+'app']); save('log',log)

# ---- the same log where a watch started partway, a few nights are typed, and two are missing. And one that's all typed
random.seed(4); T=datetime.date(2026,12,22)
def night(late):
    bed=int((55 if late else -5)+(random.random()-.5)*95); seg=[]; at=0; k=0; goal=340+random.random()*130+(30 if late else 0)
    def put(q,m):
        nonlocal at
        m=round(m)
        if m>0: seg.append((q,m)); at+=m
    while at<goal:
        put('c',14+random.random()*16); put('d',max(0,40-k*13+random.random()*14))
        if random.random()<.6: put('a',1+random.random()*6)
        put('c',26+random.random()*24); put('r',9+k*7+random.random()*12); k+=1
    return dict(bed=bed,wake=bed+at,st={q:sum(m for a,m in seg if a==q) for q in 'drcua'},seg=''.join(q+str(m) for q,m in seg),src='watch')
def nights(watch):
    d=json.loads(json.dumps(log))
    for i in range(70):
        x=d['days'].setdefault(str(T-datetime.timedelta(days=i)),{}); [x.pop(f,None) for f in ('st','seg','src','bed','wake')]
        if i in (5,24): continue
        n=night((T-datetime.timedelta(days=i)).weekday()>=5)
        if not watch or i in (9,17) or i>40: n=dict(bed=round(n['bed']/5)*5,wake=round(n['wake']/5)*5)
        x.update(n); x.setdefault('five',random.randint(2,5))
    return d
save('watch',nights(True)); save('hand',nights(False))

# ---- what the camera sees: a carton with a real barcode somewhere on it. The browser plays a .mjpeg as its camera, and that's just JPEGs end to end
L='0001101 0011001 0010011 0111101 0100011 0110001 0101111 0111011 0110111 0001011'.split()
def upca(d,k=5,h=190):
    b='101'+''.join(L[int(c)] for c in d[:6])+'01010'+''.join(''.join('10'[int(x)] for x in L[int(c)]) for c in d[6:])+'101'
    im=Image.new('RGB',((95+24)*k,h+50),'white'); q=ImageDraw.Draw(im)
    for i,c in enumerate(b):
        if c=='1': q.rectangle((12*k+i*k,20,12*k+i*k+k-1,h),fill='black')
    return im
def chk(d): return d+str((10-sum(int(c)*(3 if i%2==0 else 1) for i,c in enumerate(d))%10)%10)
def carton(seed):
    random.seed(seed); im=Image.new('RGB',(1080,1920),(196,150,96)); q=ImageDraw.Draw(im)
    for _ in range(160): x,y=random.randint(0,1080),random.randint(0,1920); q.ellipse((x,y,x+random.randint(8,60),y+random.randint(8,60)),fill=tuple(random.randint(90,230) for _ in range(3)))
    return im
def video(name,frames):
    with open(MADE+name+'.mjpeg','wb') as f: [x.save(f,'JPEG',quality=90) for x in frames]
def aimed(seed,code,y=800,**k): im=carton(seed); b=upca(code,**k); im.paste(b,(540-b.width//2,y-b.height//2)); return im
video('cam2',[aimed(5,'818094003025')]*10)                       # an energy drink that's in public/food
video('camOff',[aimed(1,chk('09999900001'))]*10)                 # only on Open Food Facts (fake_services.py answers for it)
video('camNone',[aimed(2,chk('07999900002'))]*10)                # nowhere
video('camEdge',[aimed(3,chk('09999900001'),1690,k=3,h=120)]*10) # near the bottom edge, while aiming at something else
s=carton(4); q=ImageDraw.Draw(s); [q.text((200,420+i*85),'Nutrition line %d  12g'%i,fill='black',font=ImageFont.load_default(60)) for i in range(12)]
video('camShake',[s if r==0 else s.filter(ImageFilter.GaussianBlur(r)) for r in (14,14,12,10,8,6,9,12,14,14,10,6,0,6,12)])   # shaky hands, one sharp frame
p=Image.new('RGB',(1080,1920),(90,70,60)); q=ImageDraw.Draw(p); q.ellipse((120,540,960,1380),fill='white'); q.ellipse((260,680,600,1020),fill=(214,160,90)); q.ellipse((560,760,840,1040),fill=(245,240,225)); q.ellipse((420,1000,700,1240),fill=(70,140,60))
video('plate',[p]*10)
aimed(6,'034000417544').save(MADE+'0.jpg',quality=88)            # a photo of candy that's in public/food
