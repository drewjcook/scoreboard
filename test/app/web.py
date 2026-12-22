# talks to the local server directly, the way a phone would
import json,ssl,urllib.request,http.client,base64,os,sys
C=ssl._create_unverified_context()
def ok(c,m):
    print(('  ok   ' if c else '  FAIL ')+m); ok.bad+=not c
ok.bad=0
class S:
    def __init__(s): s.ck=''
    def q(s,m,p,b=None,h=None,raw=False,hdr=True):
        c=http.client.HTTPSConnection('127.0.0.1',8787,context=C,timeout=60); H={'cookie':s.ck} if s.ck else {}
        if hdr: H['x-scoreboard']='1'
        if b is not None and not isinstance(b,(str,bytes)): b=json.dumps(b); H['content-type']='application/json'
        H.update(h or {}); c.request(m,p,b,H); r=c.getresponse(); t=r.read().decode(); k=r.getheader('set-cookie')
        if k: s.ck=k.split(';')[0]; s.full=k
        s.h=dict(r.getheaders())
        try: return r.status,json.loads(t)
        except Exception: return r.status,t
