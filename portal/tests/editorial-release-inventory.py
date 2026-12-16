import csv,hashlib,json,pathlib,re,xml.etree.ElementTree as ET
from html.parser import HTMLParser
root=pathlib.Path('portal/current/public')
rows=list(csv.reader(open('docs/webinsolito-registro-revisione.tsv',encoding='utf8'),delimiter='\t'))[1:]
assert len(rows)==122
active=[r for r in rows if not r[3].startswith('ritirata')]
retired={u for r in rows if r[3].startswith('ritirata') for u in (r[0],r[2]) if u}
assert len(active)==106 and len(retired)==32
assert all(r[2] and (r[3].startswith('pubblicata') or r[3].startswith('candidata')) for r in active)
paths={u for r in active for u in (r[0],r[2])}
assert len(paths)==212
search={r['href'] for r in json.loads((root/'search-index.json').read_text())}
sitemap={e.text.removeprefix('https://webinsolito.vercel.app') for e in ET.parse(root/'sitemap.xml').iter() if e.tag.endswith('}loc')}
offline={r['url']:r for r in json.loads((root/'offline-manifest.json').read_text())['files']}
assert paths<=search,paths-search
assert paths<=sitemap,paths-sitemap
assert paths<=offline.keys(),paths-offline.keys()
assert not retired&(search|sitemap|offline.keys())
class Page(HTMLParser):
 def __init__(self):super().__init__();self.ids=set();self.anchors=set();self.lang=None;self.canonical=None;self.h1=0
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='html': self.lang=a.get('lang')
  if tag=='h1': self.h1+=1
  if tag=='link' and a.get('rel')=='canonical':self.canonical=a.get('href')
  if 'id' in a:self.ids.add(a['id'])
  if tag=='a' and a.get('href','').startswith('#') and len(a['href'])>1:self.anchors.add(a['href'][1:])
for u in sorted(paths):
 p=root/u.strip('/')/'index.html';b=p.read_bytes()
 assert hashlib.sha256(b).hexdigest()==offline[u]['sha256'],u
 assert len(b)==offline[u]['bytes'],u
 q=Page();q.feed(b.decode())
 assert q.lang==('en' if u.startswith('/en/') else 'it') and q.h1==1 and q.canonical=='https://webinsolito.vercel.app'+u,u
 assert q.anchors<=q.ids,(u,q.anchors-q.ids)
for u in retired:assert not (root/u.strip('/')/'index.html').exists(),u
print('PASS 212 registered guide files, 32 retired URLs excluded, index, sitemap, offline SHA256 and local anchors')
