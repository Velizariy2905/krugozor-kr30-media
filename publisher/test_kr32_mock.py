import sys,os,json,threading,tempfile,shutil,importlib.util
from http.server import BaseHTTPRequestHandler,HTTPServer
from datetime import datetime,timezone,timedelta
from urllib.parse import urlparse,parse_qs
W=sys.argv[1]
S=dict(media=[],containers={},mode='ok',n=0,user='17841400000001234',username='krugozor.eu')
class H(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def j(self,o,code=200):
        b=json.dumps(o).encode(); self.send_response(code); self.send_header('Content-Type','application/json'); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        u=urlparse(self.path); p=u.path.split('/v23.0')[-1]; q={k:v[0] for k,v in parse_qs(u.query).items()}
        assert self.headers['Authorization']=='Bearer PROXY_INJECTED'
        if p=='/me': return self.j(dict(user_id=S['user'],username=S['username'],account_type='BUSINESS',website='https://krugozor.eu/?utm_source=instagram&utm_medium=organic_social&utm_campaign=kr30&utm_content=bio'))
        if p in('/me/media','/me/stories'): return self.j(dict(data=[m for m in S['media'] if (m['media_product_type']=='STORY')==(p=='/me/stories')]))
        if p.endswith('/insights'): return self.j(dict(data=[dict(values=[dict(value=42)])]))
        cid=p.strip('/')
        if cid in S['containers']: return self.j(dict(status_code=S['containers'][cid]['status']))
        for m in S['media']:
            if m['id']==cid: return self.j(m)
        self.j({},404)
    def do_POST(self):
        u=urlparse(self.path); p=u.path.split('/v23.0')[-1]; n=int(self.headers.get('Content-Length',0)); q={k:v[0] for k,v in parse_qs(self.rfile.read(n).decode()).items()}
        if p=='/me/media':
            S['n']+=1; cid=f"c{S['n']}"; S['containers'][cid]=dict(status='FINISHED',q=q); return self.j(dict(id=cid))
        if p=='/me/media_publish':
            c=S['containers'][q['creation_id']]; S['n']+=1; mid=f"m{S['n']}"
            t={'REELS':'REELS','STORIES':'STORY'}.get(c['q'].get('media_type'),'FEED')
            S['media'].append(dict(id=mid,caption=c['q'].get('caption'),media_product_type=t,timestamp=CLOCK[0].strftime('%Y-%m-%dT%H:%M:%S+0000'),permalink='https://instagram.com/p/'+mid))
            c['status']='PUBLISHED'
            if S['mode']=='ambiguous': S['mode']='ok'; return self.j({'error':'boom'},500)
            return self.j(dict(id=mid))
srv=HTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
gst=tempfile.mkdtemp(); st=os.path.join(gst,'kr32'); os.makedirs(st)
os.environ.update(KR_API_BASE=f'http://127.0.0.1:{srv.server_port}/v23.0',KR_MEDIA_BASE_URL='https://media.example/kr30',KR_STATE_DIR=st,KR_GLOBAL_STATE_DIR=gst,KR_MANIFEST=W+'/manifest_kr32.json')
os.environ.pop('HTTPS_PROXY',None);os.environ.pop('HTTP_PROXY',None);os.environ.pop('https_proxy',None);os.environ.pop('http_proxy',None)
spec=importlib.util.spec_from_file_location('p',W+'/kr_publisher.py'); P=importlib.util.module_from_spec(spec); spec.loader.exec_module(P)
CLOCK=[None]
def sleep(s): CLOCK[0]+=timedelta(seconds=s)
P.SLEEP=sleep
M=json.load(open(W+'/manifest_kr32.json'))
for i in M['items']: i['approval']='APPROVED'  # test-only approval
class A: pass
def run(now):
    CLOCK[0]=datetime.fromisoformat(now).astimezone(timezone.utc)
    P.now_utc=lambda o=None: CLOCK[0]
    a=A(); a.now=None; P.cmd_run_slot(a,M)
def state(): return json.load(open(st+'/publish_state.json'))
res=[]
def check(name,cond): res.append((name,bool(cond))); print(('PASS ' if cond else 'FAIL ')+name)

a=A();a.bind=True; P.cmd_verify(a,M)
check('allowlist in global state', os.path.exists(gst+'/allowlist.json'))
run('2026-12-01T14:45:00+01:00'); s=state()
check('KX01 carousel verified', s['KR32/KX01']['status']=='VERIFIED')
qs=[c['q'] for c in S['containers'].values()]
kids=[q for q in qs if q.get('is_carousel_item')=='true']; parent=[q for q in qs if q.get('media_type')=='CAROUSEL']
check('4 ordered children', [k['image_url'].rsplit('/',2)[-1] for k in kids]==['cover.jpg','slide_02.jpg','slide_03.jpg','slide_04.jpg'])
check('parent has 4 children + caption', len(parent)==1 and len(parent[0]['children'].split(','))==4 and parent[0]['caption'].startswith('3 илюзии'))
check('published once, not early', len(S['media'])==1 and S['media'][0]['timestamp']>='2026-12-01T14:00:00')
run('2026-12-01T15:05:00+01:00'); check('no duplicate on rerun', len(S['media'])==1)
open(st+'/STOP','w').write('x'); run('2026-12-02T14:45:00+01:00'); check('KR32 STOP blocks', 'KR32/KX02' not in state()); os.remove(st+'/STOP')
open(gst+'/STOP','w').write('x'); run('2026-12-02T14:45:00+01:00'); check('global KR30 STOP blocks KR32', 'KR32/KX02' not in state()); os.remove(gst+'/STOP')
run('2026-12-03T15:30:00+01:00'); s=state(); check('late >20 min -> MISSED, KX02 not caught up', s['KR32/KX02']['status']=='MISSED' and s['KR32/KX03']['status']=='MISSED' and len(S['media'])==1)
run('2026-12-28T14:45:00+01:00'); check('after Dec 27 nothing', len(S['media'])==1)
print('SUMMARY',sum(r[1] for r in res),'/',len(res))
