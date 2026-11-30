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
st=tempfile.mkdtemp()
os.environ.update(KR_API_BASE=f'http://127.0.0.1:{srv.server_port}/v23.0',KR_MEDIA_BASE_URL='https://media.example/kr30',KR_STATE_DIR=st,KR_MANIFEST=W+'/manifest_kr31.json')
os.environ.pop('HTTPS_PROXY',None);os.environ.pop('HTTP_PROXY',None);os.environ.pop('https_proxy',None);os.environ.pop('http_proxy',None)
spec=importlib.util.spec_from_file_location('p',W+'/kr_publisher.py'); P=importlib.util.module_from_spec(spec); spec.loader.exec_module(P)
CLOCK=[None]
def sleep(s): CLOCK[0]+=timedelta(seconds=s)
P.SLEEP=sleep
M=json.load(open(W+'/manifest_kr31.json'))
class A: pass
def run(now):
    CLOCK[0]=datetime.fromisoformat(now).astimezone(timezone.utc)
    P.now_utc=lambda o=None: CLOCK[0]
    a=A(); a.now=None; P.cmd_run_slot(a,M)
def state(): return json.load(open(st+'/publish_state.json'))
res=[]
def check(name,cond): res.append((name,bool(cond))); print(('PASS ' if cond else 'FAIL ')+name)
# 1 unbound allowlist -> refuses
try: run('2026-12-01T12:20:00+01:00'); check('unbound allowlist refuses',False)
except SystemExit: check('unbound allowlist refuses', not os.path.exists(st+'/publish_state.json'))
a=A();a.bind=True; P.cmd_verify(a,M)
# 2 early start: prepare at 12:15, publish exactly at/after 12:30
run('2026-12-01T12:15:00+01:00'); s=state()
check('D02 post published', s['D02_IG_POST']['status']=='VERIFIED')
check('not published early', S['media'][-1]['timestamp']>='2026-12-01T11:30:00')
check('only 1 item due at noon', list(s)==['D02_IG_POST'])
# 3 rerun same slot -> no duplicate
run('2026-12-01T12:35:00+01:00'); check('no duplicate on rerun', len(S['media'])==1)
# 4 ambiguous publish at 17:30 story
S['mode']='ambiguous'; run('2026-12-01T17:30:00+01:00'); s=state()
check('ambiguous recorded', s['D02_IG_STORY']['status']=='AMBIGUOUS')
run('2026-12-01T17:31:00+01:00'); check('no blind retry', len([m for m in S['media'] if m['media_product_type']=='STORY'])==1)
P.cmd_reconcile(A(),M); check('reconcile finds it', state()['D02_IG_STORY']['status']=='VERIFIED')
# 5 missed: wake at 20:45 for 20:00 reel
run('2026-12-01T20:45:00+01:00'); check('late -> MISSED, not published', state()['D02_IG_REEL']['status']=='MISSED' and len(S['media'])==2)
# 6 D18 pending approval
run('2026-12-17T20:00:00+01:00'); s=state(); check('D18 reel (owner-approved original) published at its own slot', s['D18_IG_REEL']['status']=='VERIFIED' and s['D18_IG_REEL']['media_id'])
check('no catch-up of D03..D17', all(s.get(f'D{d:02d}_IG_POST',{}).get('status') in (None,'MISSED') for d in range(3,18)) and len(S['media'])==3)
# 7 STOP
open(st+'/STOP','w').write('x'); run('2026-12-18T12:30:00+01:00'); check('STOP blocks', 'D19_IG_POST' not in state()); os.remove(st+'/STOP')
# 8 account mismatch
S['username']='someone_else'; 
try: run('2026-12-19T12:30:00+01:00'); check('mismatch aborts',False)
except SystemExit: check('mismatch aborts + auto STOP', os.path.exists(st+'/STOP'))
os.remove(st+'/STOP'); S['username']='krugozor.eu'
# 9 container payloads
qs=[c['q'] for c in S['containers'].values()]
check('post uses image_url+caption', 'image_url' in qs[0] and qs[0]['image_url'].endswith('posts/D02.jpg') and qs[0]['caption'].startswith(M['items'][0]['caption'][:20]))
check('story media_type STORIES', qs[1].get('media_type')=='STORIES')
# 10 end of campaign
run('2026-12-30T12:30:00+01:00'); check('after end nothing', len(S['media'])==3)
# 11 insights
a=A();a.date='2026-12-01'; P.cmd_insights(a,M); check('insights file', os.path.exists(st+'/insights_2026-12-01.json'))
print('SUMMARY',sum(r[1] for r in res),'/',len(res))
