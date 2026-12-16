export const norm=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const omit=new Set('a al alla che chi ci con cosa da dal del della di due e gli ho i il in io la le lo mi nel non per piu posso prima quale quali se si su un una vedere vedo vorrei voglio fare come hai hanno mio mia quando ad riesco troppo the to is it my can i how do a an on in of for with and or not what should you your very please'.split(' '));
const tokens=s=>[...new Set(norm(s).split(' ').filter(x=>x&&!omit.has(x)))];
export const language=x=>x.href.startsWith('/en/')?'en':'it';
export const isGuide=x=>/^\/(?:guide|en\/guides)\/[^/]+\/$/.test(x.href);
export const categories={it:['Telefono e app','Truffe online','Account e privacy','Computer e Internet','Produttività e strumenti'],en:['Phones and apps','Online scams','Accounts and privacy','Computers and Internet','Productivity and tools']};
export function category(x){const s=norm(x.href+' '+x.title);
 if(/truff|scam|phishing|fraud|fals[oa]|fake|impersonat|ransomware/.test(s))return 1;
 if(/password|passkey|account|privacy|spyware|microfon|microphone|session|breach|fuga di dati|cookie|autentic|authentic|cifr|encrypt|spid/.test(s))return 2;
 if(/iphone|android|whatsapp|smartphone|telefono|phone|icloud|instagram|safari|foto cancellate|deleted photos/.test(s))return 0;
 if(/windows|linux|router|wi fi|wifi|internet|computer|desktop|ssd|bios|ram|usb|vpn|browser|backup|rete|network|pc /.test(s))return 3;
 return 4;
}
const rules=[
 [/((password|accesso).*(dimentic|pers|recuper|blocc)|(forgot|lost).*(password|account)|password reset)/, 'recuperare-account-senza-numero-autenticatore|recover-account-without-old-phone-or-authenticator|recuperare-account-compromesso'],
 [/((rubat|hacker|pers|recuper).*(instagram)|instagram.*(rubat|hacker|pers|recuper)|hacked instagram)/,'instagram-hackerato-recuperare-account|recover-hacked-instagram-account'],
 [/(foto.*(sparit|cancell|pers|scompars)|deleted photos|missing photos)/,'recuperare-foto-cancellate-smartphone|foto-icloud-non-si-sincronizzano|fix-icloud-photos-not-syncing'],
 [/((spazio|memoria|storage).*(iphone)|iphone.*(spazio|memoria|storage))/, 'liberare-spazio-iphone-senza-perdere-foto|free-iphone-space-without-losing-photos'],
 [/(whatsapp.*(codice|vot|ballerina)|dance.*whatsapp)/,'truffa-ballerina-whatsapp|whatsapp-dance-vote-scam-recover-account'],
 [/(whatsapp.*(chat|backup|ripristin)|recover whatsapp chats)/,'recuperare-chat-whatsapp-backup|recover-whatsapp-chats-from-backup'],
 [/(whatsapp.*(accesso|entra|blocc|aprire)|(?:aprire|entrare).*whatsapp|whatsapp.*(sign in|locked))/, 'whatsapp-controllare-dispositivi-collegati|check-whatsapp-linked-devices|recuperare-account-senza-numero-autenticatore|recover-account-without-old-phone-or-authenticator'],
 [/(pdf.*(pesant|grande|compr|large|compress|smaller)|(compr|ridurr).*(pdf))/, 'op=pdf-img-opt|op=opt|op=comprimi'],
 [/(unir|unisc|combin|merge|join).*(pdf)|pdf.*(unir|unisc|merge)/,'op=unisci'],
 [/(heic|heif).*(jpg|jpeg|convert)|convert.*(heic|heif)/,'op=heic'],
 [/(pc|computer|windows).*(lent|slow)|slow.*(pc|computer|windows)/,'windows-11-avvio-lento-app|windows-11-slow-after-sign-in'],
 [/(firma digitale|digital signature|firma qualificata|qualified signature)/,'op=firma'],
 [/(negozio|shop|store).*(fals|fake|truff|scam)/,'riconoscere-negozio-online-falso|check-fake-online-store-before-paying']
];
const aliases={unire:'unisci combina merge',dividere:'dividi estrai split',jpg:'jpeg',jpeg:'jpg',grande:'pesante comprimi',lento:'avvio rallenta prestazioni',rubato:'hackerato compromesso',sparite:'cancellate scomparse recuperare',dimenticata:'recupero accesso',pdf:'documento pdf',password:'credenziali accesso',microfono:'permessi ascolta',truffa:'frode falso',foto:'immagini',compress:'reduce smaller',forgot:'recover access'};
function editOne(a,b){if(a.length<5||Math.abs(a.length-b.length)>1)return false;let i=0,j=0,n=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++n>1)return false;if(a.length>=b.length)i++;if(b.length>=a.length)j++}return n+a.length-i+b.length-j===1}
export function rank(rows,query,{lang='it',limit=24,guideOnly=false}={}){
 const q=norm(query),w=tokens(q);if(!w.length)return [];
 const priorities=rules.filter(([re])=>re.test(q)).flatMap(([,s])=>s.split('|'));
 return rows.filter(x=>language(x)===lang&&(!guideOnly||isGuide(x))).map((x,i)=>{
  const t=norm(x.title),d=norm(x.desc),title=tokens(t),body=tokens(d+' '+x.href),matches=priorities.filter(p=>x.href.includes(p));
  let score=matches.length?75-Math.min(20,priorities.indexOf(matches[0])*4):0, direct=0,weak=0;
  for(const k of w){if(title.includes(k)){score+=14;direct++}else if(body.includes(k)){score+=7;direct++}else if(k.length>=4&&title.some(z=>z.startsWith(k)||k.startsWith(z)&&z.length>=4)){score+=5;direct++}else if(k.length>=4&&body.some(z=>z.startsWith(k)||k.startsWith(z)&&z.length>=4)){score+=3;direct++}else if(title.some(z=>editOne(k,z))){score+=3;direct++}else if((aliases[k]||'').split(' ').filter(Boolean).some(z=>title.includes(z)||body.includes(z))){score+=2;weak++}}
  if(t===q)score+=40;else if(t.includes(q))score+=18;
  if(!matches.length&&(direct<Math.max(1,Math.ceil(w.length*.5))||!direct))score=0;
  return {x,score,i};
 }).filter(r=>r.score>0).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,limit).map(r=>r.x)
}
export function related(rows,current,limit=3){const cat=category(current),words=tokens(current.title+' '+current.desc).filter(w=>w.length>3);return rows.filter(x=>x.href!==current.href&&language(x)===language(current)&&isGuide(x)).map(x=>{const title=new Set(tokens(x.title)),body=new Set(tokens(x.desc));let overlap=words.reduce((n,w)=>n+(title.has(w)?3:body.has(w)?1:0),0);return {x,score:overlap+(category(x)===cat?3:0),overlap}}).filter(x=>x.overlap>=3).sort((a,b)=>b.score-a.score).slice(0,limit).map(x=>x.x)}
