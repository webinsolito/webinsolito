import concurrent.futures, json, urllib.request, urllib.parse, urllib.error, socket, ipaddress
from pathlib import Path
src=json.loads(Path('guide-editorial-report.json').read_text())
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
opener=urllib.request.build_opener(NoRedirect())
def safe(url):
    u=urllib.parse.urlsplit(url)
    if u.scheme!='https' or not u.hostname or u.username or u.password or u.port not in (None,443): return False
    return all(ipaddress.ip_address(a[4][0]).is_global for a in socket.getaddrinfo(u.hostname,443,type=socket.SOCK_STREAM))
def check(start):
    url=start
    try:
        for i in range(5):
            if not safe(url): return {'url':start,'state':'not_checked','reason':'not public HTTPS'}
            for method in ('HEAD','GET'):
                try:
                    req=urllib.request.Request(url,method=method,headers={'User-Agent':'Mozilla/5.0 (compatible; WebInsolito editorial audit/2.0)','Accept':'text/html,application/xhtml+xml,application/pdf,*/*;q=0.8','Accept-Language':'it,en;q=0.8'})
                    with opener.open(req,timeout=6) as res: code=res.status;loc=res.headers.get('Location')
                except urllib.error.HTTPError as e: code=e.code;loc=e.headers.get('Location')
                if method=='HEAD' and code in (400,403,404,405,410,429,501): continue
                break
            if 300<=code<400 and loc:
                url=urllib.parse.urljoin(url,loc);continue
            state='ok' if 200<=code<300 else 'review_404' if code in (404,410) else 'uncertain'
            return {'url':start,'final':url,'status':code,'state':state}
        return {'url':start,'state':'uncertain','reason':'redirect limit'}
    except Exception as e: return {'url':start,'state':'uncertain','reason':str(e)}
with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
    results=list(pool.map(check,src['externalLinks']))
counts={s:sum(r['state']==s for r in results) for s in ('ok','review_404','uncertain','not_checked')}
Path('guide-link-report.json').write_text(json.dumps({'counts':counts,'links':results},indent=2))
print('EXTERNAL LINK REPORT',counts)
for r in results:
    if r['state']=='review_404': print('REVIEW_HTTP',r['url'],r.get('status'))
