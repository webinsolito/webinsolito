import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=process.argv[2]||'public';
const read=p=>fs.readFile(path.join(root,p),'utf8'), write=(p,s)=>fs.writeFile(path.join(root,p),s);
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const plain=s=>s.replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|#160);/g,' ').replace(/&amp;/g,'&').replace(/&gt;/g,'>').replace(/&lt;/g,'<').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();
const groups={
 'windows':['Windows e computer','Windows and computers','creare-macchina-virtuale-virtualbox installare-linux-mint-vecchio-pc diagnosticare-surriscaldamento-pc creare-chiavetta-usb-emergenza diagnosticare-riavvii-improvvisi-pc testare-ram-difettosa-windows-11 diagnosticare-schermata-blu-windows-11 riparare-avvio-windows-11 windows-11-avvio-lento-app windows-11-impostazioni-utili dual-boot-windows-11-ubuntu riparare-file-sistema-windows-dism-sfc periferica-usb-non-riconosciuta-windows-11 controllare-pc-desktop-remoto-sicurezza'],
 'phone':['Smartphone e tablet','Phones and tablets','automazioni-iphone-comandi-rapidi bloccare-pop-up-safari foto-icloud-non-si-sincronizzano liberare-spazio-iphone-senza-perdere-foto notifiche-android-in-ritardo telefono-si-surriscalda-diagnosi registrare-audio-pulito-smartphone smartphone-come-computer-desktop smartphone-come-webcam risolvere-carplay-android-auto diagnosi-batteria-smartphone'],
 'accounts':['Account e password','Accounts and passwords','alias-email-proteggere-indirizzo configurare-chiave-sicurezza-fisica configurare-gestore-password-gratuito email-fuga-di-dati gestire-eredita-digitale-account gmail-inoltro-filtri-sospetti passkey-configurare-cambio-telefono password-guide proteggere-spid-cie-truffe-accessi recuperare-account-compromesso recuperare-account-senza-numero-autenticatore instagram-hackerato-recuperare-account'],
 'privacy':['Sicurezza e privacy','Security and privacy','airtag-localizzatore-sconosciuto analizzare-intestazioni-email-mittente bloccare-pixel-tracciamento-email cancellare-dati-prima-vendere-dispositivo cifrare-chiavetta-usb-hard-disk controllare-propria-impronta-digitale cookie-quali-rifiutare download prevenire-furto-sessione-browser privacy-navigazione-privata-vpn-dns-tor riconoscere-estensioni-browser-pericolose riconoscere-spyware-smartphone rimuovere-app-malevole-android rimuovere-dati-personali-google-bing rimuovere-gps-metadati-foto telecamere-nascoste-controlli-falsi-miti telefono-smarrito-proteggere-dati telefono-ti-ascolta-microfono verificare-vpn-privacy-ip-dns proteggere-pc-ransomware-recuperare-file'],
 'fraud':['Truffe online','Online scams','conservare-prove-digitali-dopo-truffa controllare-allegato-email-sospetto proteggersi-da-sim-swapping riconoscere-false-offerte-lavoro riconoscere-foto-falsa-manipolata riconoscere-negozio-online-falso riconoscere-piattaforma-investimenti-falsa riconoscere-profilo-social-falso riconoscere-recensioni-false riconoscere-truffe-affitti-case-vacanza riconoscere-truffe-sentimentali-online riconoscere-video-deepfake truffa-ballerina-whatsapp truffa-falso-tecnico-informatico truffa-iban-fattura-bonifico truffa-sms-finta-chiamata-banca truffa-voce-clonata truffe-subito-facebook-marketplace verificare-biglietti-concerti-eventi verificare-qr-code-prima-di-aprirlo'],
 'backup':['Backup e recupero dati','Backup and data recovery','backup recuperare-dati-smartphone-schermo-rotto recuperare-file-cancellati-dopo-cestino recuperare-foto-cancellate-smartphone recuperare-foto-scheda-sd-danneggiata trasferire-windows-nuovo-ssd immagine-sistema-windows-11-rescuezilla sincronizzare-file-syncthing-senza-cloud cloud-personale-nextcloud-senza-abbonamento'],
 'hardware':['Hardware e accessori','Hardware and accessories','aggiornare-bios-uefi-sicurezza compatibilita-componenti-pc controllare-salute-ssd-hard-disk controllare-telefono-ricondizionato riconoscere-caricabatterie-pericoloso verificare-capacita-chiavetta-usb-scheda-sd'],
 'network':['Internet e reti','Internet and networking','diagnosi-ricezione-rete-mobile roaming-estero-sim-esim configurare-rete-wifi-mesh-verificare-copertura connessione-internet-riserva-hotspot-failover diagnosticare-fibra-lenta-ethernet filtrare-pubblicita-tracciamenti-rete-pihole ottimizzare-wifi-casa-canali-interferenze rete-iot-separata-domotica-wifi-vlan riconoscere-dispositivi-sconosciuti-rete-casa ridurre-ping-lag-gaming-online verificare-sicurezza-router-casa vpn-personale-wireguard-casa'],
 'social':['Social e messaggistica','Social and messaging','recuperare-chat-whatsapp-backup trasferire-whatsapp-android-iphone whatsapp-cambiare-numero-senza-perdere-chat whatsapp-controllare-dispositivi-collegati'],
 'ai':['Intelligenza artificiale e produttività','AI and productivity','ai-offline-locale-ollama generare-immagini-ai-pc-comfyui restaurare-vecchie-foto-ai-real-esrgan tradurre-video-ai-sottotitoli-ollama trascrivere-audio-video-sottotitoli-whisper dieci-siti-utili-weekend home-assistant-domotica-senza-abbonamento vecchio-pc-server-multimediale-jellyfin assistente-ai-locale-file-anythingllm automatizzare-attivita-n8n-ollama confrontare-chatgpt-claude-gemini-test creare-pubblicare-sito-gratis-ai-cloudflare verificare-allucinazioni-intelligenza-artificiale']
};
const bySlug=new Map();for(const [id,g] of Object.entries(groups))for(const s of g[2].split(' ')){assert(!bySlug.has(s),s);bySlug.set(s,id);}
const titles={
 'backup':'Come fare un backup sicuro con la regola 3-2-1',
 'download':'Come scaricare programmi in sicurezza e verificare un file',
 'verificare-vpn-privacy-ip-dns':'Come verificare una VPN: test IP, DNS e WebRTC',
 'recuperare-account-senza-numero-autenticatore':'Come recuperare un account senza autenticatore o vecchio numero',
 'riconoscere-estensioni-browser-pericolose':'Come riconoscere le estensioni pericolose del browser',
 'recuperare-foto-scheda-sd-danneggiata':'Come recuperare foto da una scheda SD danneggiata',
 'truffa-iban-fattura-bonifico':'Truffa del cambio IBAN in fattura: come riconoscerla',
 'riconoscere-recensioni-false':'Come riconoscere recensioni false o manipolate',
 'dieci-siti-utili-weekend':'10 siti gratuiti da provare: mappe, meteo, immagini e traduzioni'
};
const advanced=/bios|dual-boot|virtualbox|clone|trasferire-windows|rescuezilla|scheda-sd-danneggiata|win-dbg|schermata-blu|wireguard|pihole|vlan|nextcloud|ollama|comfyui|esrgan|whisper|jellyfin|home-assistant|dism|ram-difettosa/;
const intermediate=/diagnos|configurare|cifrare|recuperare|verificare|riparare|trasferire|sincronizzare|ottimizzare|analizzare|installare|creare-chiavetta/;
const device=(slug,body)=>{const s=slug+' '+body.slice(0,1600);const out=[];for(const [id,r] of Object.entries({windows:/windows|powershell|win\+r/i,ios:/iphone|ipad|ios\b/i,android:/android|galaxy|pixel/i,mac:/macos|mac\b|macbook/i,linux:/linux|ubuntu|mint\b/i,web:/browser|sito|website|account|email|web\b/i,network:/router|wifi|wi-fi|rete|network/i}))if(r.test(s))out.push(id);return out.length?out:['web'];};
const summary={articles:{it:0,en:0},tables:0,markdownRemaining:[],missingCategory:[],missingDates:[],short:[],missingInternal:[],externalLinks:[],translationMissing:[],changes:[]};
const pages=[];
for(const [lang,dir] of [['it','guide'],['en','en/guides']]){
 for(const d of await fs.readdir(path.join(root,dir),{withFileTypes:true})){
  if(!d.isDirectory()||d.name==='scheda')continue;
  const rel=dir+'/'+d.name+'/index.html';let html=await read(rel);
  const a=html.match(/<article\b[^>]*>[\s\S]*?<\/article>/i);
  if(!a)throw Error('Missing article: '+rel);
  const canonical='/'+dir+'/'+d.name+'/';
  const itSlug=lang==='it'?d.name:html.match(/<link[^>]*hreflang="it"[^>]*href="[^"]*\/guide\/([^/"]+)\/"/i)?.[1];
  const cat=bySlug.get(itSlug)||'other';
  if(cat==='other')summary.missingCategory.push(rel);
  pages.push({lang,dir,slug:d.name,itSlug,rel,html,canonical,cat});
 }
}
const catalog={it:[],en:[]};
const extra={
 it:{
 backup:'<h2 id="esempio-backup-321">Esempio pratico: documenti e foto di famiglia</h2><p>Conserva i file sul computer, crea una copia su un disco USB dedicato e una seconda copia in un luogo distinto. Scollega il disco USB dopo il backup: un ransomware o un errore non deve poter raggiungere tutte le copie insieme. Una cartella sincronizzata non sostituisce un backup con versioni recuperabili.</p><div class="wi-backup-diagram" role="group" aria-label="Schema illustrativo 3-2-1"><span>1 · Originale sul PC</span><span>2 · Backup su disco USB</span><span>3 · Copia in luogo separato</span></div><h2 id="piano-backup">Imposta un piano e verifica il recupero</h2><ol><li>Elenca le cartelle importanti e calcola lo spazio necessario. Seleziona un disco dedicato e non formattare dischi che contengono file utili.</li><li>Imposta un backup periodico con Cronologia file su Windows, Time Machine su Mac o un programma compatibile con il tuo sistema. Verifica quali cartelle sono comprese e quanto tempo vengono conservate le versioni.</li><li>Crea la copia separata e proteggila con cifratura quando contiene dati riservati. Conserva la chiave di recupero separatamente.</li><li>Ripristina un file in una nuova cartella, senza sovrascrivere l’originale. Apri una foto e un documento, poi annota data, destinazione ed esito.</li></ol><p>Se il recupero fallisce, correggi il piano prima di affidargli altri dati. Approfondisci <a href="/guide/recuperare-file-cancellati-dopo-cestino/">il recupero di file eliminati</a> e <a href="/guide/cifrare-chiavetta-usb-hard-disk/">la cifratura dei dischi esterni</a>.</p>',
 download:'<h2 id="esempio-firma-hash">Esempio pratico: controlla un installer prima di aprirlo</h2><ol><li>Raggiungi il sito del produttore digitando un indirizzo già noto. Cerca la pagina Download o Releases ufficiale e scegli sistema e architettura corretti.</li><li>Su Windows fai clic destro sul file scaricato, apri Proprietà e Firme digitali, se presente. Seleziona la firma e controlla i dettagli e il nome dell’editore. Un nome diverso da quello atteso richiede ulteriori verifiche; alcuni progetti legittimi non firmano i file.</li><li>Se il produttore pubblica lo SHA-256 per quella versione esatta, apri PowerShell nella cartella del file e usa <code>Get-FileHash -Algorithm SHA256 ".\\installer.exe"</code>, sostituendo il nome con quello reale. Confronta tutte le cifre, non soltanto le prime.</li><li>Se non coincide, non aprire il file. Se coincide, mantieni comunque attivi antivirus e protezioni del sistema.</li></ol><p>Su macOS usa il sito ufficiale o App Store e rispetta gli avvisi di Gatekeeper. Su Linux preferisci i repository della distribuzione e verifica la firma quando documentata dal progetto. Nessun controllo singolo garantisce che un programma sia innocuo.</p>'
 },
 en:{
 backup:'<h2 id="backup-example">Practical example: family documents and photos</h2><p>Keep the original files on your computer, a backup on a dedicated USB disk and another copy in a separate location. Disconnect the USB disk after backing up. A synchronised folder is not a substitute for recoverable versions.</p><div class="wi-backup-diagram" role="group" aria-label="Illustrative 3-2-1 diagram"><span>1 · Original on PC</span><span>2 · USB backup</span><span>3 · Separate copy</span></div><h2 id="backup-plan">Schedule and test recovery</h2><ol><li>List important folders and estimate storage needs. Do not format a disk with valuable files.</li><li>Schedule backups with Windows File History, Mac Time Machine or a compatible backup application. Check the folders and retention settings.</li><li>Keep the separate copy protected; store any encryption recovery key separately.</li><li>Restore a sample into a new folder, open it and record the date and result.</li></ol><p>If restoration fails, fix the backup plan before relying on it.</p>',
 download:'<h2 id="verify-installer-example">Practical example: verify an installer</h2><ol><li>Open the official publisher website and select the correct operating system and architecture.</li><li>On Windows open the file properties and Digital Signatures, if present. Inspect the publisher and signature details.</li><li>When the official publisher provides the SHA-256 for the exact release, run <code>Get-FileHash -Algorithm SHA256 ".\\installer.exe"</code> in PowerShell, replacing the example filename. Compare the entire hash.</li><li>Do not execute the installer if the hashes differ. Keep security protections enabled even when they match.</li></ol><p>On macOS prefer the official publisher or App Store and respect Gatekeeper alerts. On Linux prefer distribution repositories. No single check establishes that software is safe.</p>'
 }
};
function tableFix(article){
 return article.replace(/(?:<p>\s*\|[^<]*\|\s*<\/p>\s*){3,}/g,block=>{
 const rows=[...block.matchAll(/<p>\s*\|([^<]*)\|\s*<\/p>/g)].map(m=>m[1].split('|').map(x=>x.trim()));
 if(rows.length<3||!rows[1].every(x=>/^:?-{3,}:?$/.test(x))||!rows.every(r=>r.length===rows[0].length))return block;
 summary.tables++;
 const row=(r,tag)=>'<tr>'+r.map(x=>'<'+tag+(tag==='th'?' scope="col"':'')+'>'+x+'</'+tag+'>').join('')+'</tr>';
 return '<div class="wi-table-wrap" tabindex="0"><table><thead>'+row(rows[0],'th')+'</thead><tbody>'+rows.slice(2).map(r=>row(r,'td')).join('')+'</tbody></table></div>';
 });
}
for(const p of pages){
 let html=p.html;let original=html.match(/<article\b[^>]*>[\s\S]*?<\/article>/i)[0],article=tableFix(original);
 if(p.slug==='backup'){
  article=article.replace('fuori sede o scollegata','fuori sede, preferibilmente anche scollegata').replace('off-site or disconnected','off-site, preferably also offline').replace('Conserva almeno una copia fuori sede o scollegata','Conserva almeno una copia fuori sede, preferibilmente anche scollegata');
 }
 if(p.slug==='dieci-siti-utili-weekend'&&p.lang==='it'){
  article=article.replace('Per organizzare un weekend, parti da OpenStreetMap','Per un weekend parti da OpenStreetMap').replace('Qui trovi i dieci siti dell’episodio WEBINSOLITO, nello stesso ordine, con una prova pratica per ciascuno.','Qui trovi i dieci siti dell’episodio WebInsolito, nello stesso ordine, con una prova pratica per ciascuno. Non tutti servono a organizzare un viaggio: alcuni aiutano a esplorare, modificare immagini, trovare materiale riutilizzabile o tradurre messaggi. Scegli soltanto quelli adatti al tuo obiettivo.');
 }
 const sourceNotes={
 it:{backup:'<h2 id="fonti-backup">Fonti ufficiali e verifica</h2><p>Per configurare le copie consulta <a href="https://support.microsoft.com/it-it/windows/experience/backup-recovery/backup-and-restore-with-file-history">Microsoft: Cronologia file</a> e <a href="https://support.apple.com/it-it/104984">Apple: Time Machine</a>. La regola 3-2-1 richiede una copia fuori sede, non semplicemente un disco scollegato ma lasciato accanto al PC. Se possibile mantieni la copia fuori sede anche offline, con versioni recuperabili. Consulta le istruzioni relative alla tua versione del sistema.</p>',
 download:'<h2 id="fonti-verifica-download">Fonti e verifica</h2><p>Microsoft documenta <a href="https://learn.microsoft.com/it-it/powershell/module/microsoft.powershell.utility/get-filehash">Get-FileHash</a>. Una firma digitale e un hash rispondono a domande diverse: controlla entrambi quando disponibili. Controlla la sintassi nella documentazione del tuo PowerShell.</p>'},
 en:{backup:'<h2 id="restore-check">Check your backup before an emergency</h2><p>Make a small test folder with a photo and a text document. Back it up, change the text in the original folder, then restore the older version into a different folder. Open both copies and confirm they differ as expected. Keep a second copy off-site, preferably offline, so fire, theft, ransomware or accidental deletion cannot destroy every copy at once. Set a calendar reminder to repeat the recovery check. If you back up a laptop, confirm the disk actually connects often enough for the schedule to work. Official instructions: <a href="https://support.microsoft.com/en-us/windows/experience/backup-recovery/backup-and-restore-with-file-history">Windows File History</a> and <a href="https://support.apple.com/en-us/104984">Apple Time Machine</a>.</p>',
 download:'<h2 id="download-checklist">What to do when something looks wrong</h2><p>A search advert can imitate the download button. Start from the developer’s known official address or verified repository, not a random mirror. Check whether the file extension is the one expected, whether the version matches the release and whether the download is intended for your system. If Windows reports an unknown publisher, do not dismiss the warning just because the file name looks familiar. Ask the publisher when a signature or checksum is missing. In a workplace use approved software channels instead of bypassing controls. See the <a href="https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/get-filehash">official Microsoft Get-FileHash reference</a>.</p>',
 'password-guide':'<h2 id="password-reuse-example">Start with your main email account</h2><p>If a shop suffers a data breach and you reused its password for your email, someone could try the same credentials on the mail service. Email also receives reset links for other accounts. Start by securing it from a trusted device. Check its recovery phone and email, recent security activity and connected sessions.</p><h2 id="password-change-plan">Replace reused passwords systematically</h2><ol><li>Use the password manager you already trust to identify duplicate, weak or exposed passwords. Its report covers only credentials saved there. Never submit your password to an unknown checker.</li><li>Change the primary email password first. Then secure Apple, Google or Microsoft accounts that unlock your devices, banking and payment accounts, work accounts, and social profiles. Replace remaining reused passwords.</li><li>Generate a different long password for each site. A randomly generated password or long passphrase is preferable to a minor variation of the old one. NIST requires at least 15 characters for passwords used as a single authentication factor in systems covered by its guidance.</li><li>Enable a passkey where supported or a second factor. Keep recovery codes in a safe location separate from the phone and verify your recovery options before removing an old device.</li></ol><h2 id="password-compromise">If someone already signed in</h2><p>From a trusted device, change the password, revoke unfamiliar sessions, inspect recovery methods and check email forwarding rules. If you cannot sign in, use the service’s official recovery process; never pay a stranger who promises to recover the account. Contact your bank through its official channel if you see unauthorised charges.</p><p>Try the new sign-in method from a trusted second device while the current session is still available. Keep your recovery details private. Official references: <a href="https://pages.nist.gov/800-63-4/sp800-63b.html">NIST authentication guidance</a> and <a href="https://support.google.com/accounts/answer/6294825">Google compromised account guidance</a>. For more practical steps, read <a href="/en/guides/recover-compromised-account/">account recovery</a>.</p>'}
 };
 if(sourceNotes[p.lang][p.slug]){article=article.replace(/(<aside\b[^>]*class="[^"]*wi-guide-next[^"]*"|<\/article>)/,m=>sourceNotes[p.lang][p.slug]+m);if(!summary.changes.includes(p.rel))summary.changes.push(p.rel);}
 
 if(extra[p.lang][p.slug]){article=article.replace(/(<aside\b[^>]*class="[^"]*wi-guide-next[^"]*"|<\/article>)/,m=>extra[p.lang][p.slug]+m);summary.changes.push(p.rel);}
 const titleOld=html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]||p.slug;
 const title=p.lang==='it'&&titles[p.slug]?titles[p.slug]:plain(titleOld);
 if(p.lang==='it'&&titles[p.slug]){
  html=html.replace(/(<h1\b[^>]*>)[\s\S]*?(<\/h1>)/i,'$1'+esc(title)+'$2').replace(/<title>[^<]*<\/title>/,'<title>'+esc(title)+' | WebInsolito</title>').replace(/(<meta property="og:title" content=")[^"]*(")/,'$1'+esc(title)+' | WebInsolito$2');
 }
 const desc=plain(html.match(/<meta name="description" content="([^"]*)"/)?.[1]||'');
 const body=plain(article),words=body.split(/\s+/).length;
 const minutes=Math.max(1,Math.ceil(words/180));const level=advanced.test(p.itSlug||p.slug)?'advanced':intermediate.test(p.itSlug||p.slug)?'intermediate':'basic';
 const levels=p.lang==='it'?{basic:'Base',intermediate:'Intermedio',advanced:'Avanzato'}:{basic:'Beginner',intermediate:'Intermediate',advanced:'Advanced'};
 const date=html.match(/<time datetime="(\d{4}-\d{2}-\d{2})"/)?.[1]||null;
 if(!date)summary.missingDates.push(p.rel);
 if(words<300)summary.short.push({path:p.rel,words});
 if(/<p>\s*\|[^<]*\|\s*<\/p>/.test(article))summary.markdownRemaining.push(p.rel);
 const headings=[...article.matchAll(/<h2\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/gi)].map(m=>[m[1],plain(m[2])]).filter(x=>x[0]!=='azione-subito');
 if(!article.includes('wi-guide-nav')&&headings.length>1){
 const nav='<nav class="wi-guide-nav wi-guide-toc" aria-label="'+(p.lang==='it'?'In questa guida':'On this page')+'"><strong>'+(p.lang==='it'?'In questa guida':'On this page')+'</strong><ul>'+headings.map(([id,label])=>'<li><a href="#'+esc(id)+'">'+esc(label)+'</a></li>').join('')+'</ul></nav>';
 article=article.replace(/<article\b[^>]*>/i,m=>m+nav);
 }
 if(article.includes('wi-guide-nav')){
 article=article.replace(/<nav\b[^>]*class="[^"]*wi-guide-nav[^"]*"[^>]*>[\s\S]*?<\/nav>/i,nav=>{
 const links=headings.filter(([id])=>!nav.includes('href="#'+id+'"'));
 return nav.replace('</ul>',links.map(([id,label])=>'<li><a href="#'+esc(id)+'">'+esc(label)+'</a></li>').join('')+'</ul>');
 });
 }
 html=html.replace(original,()=>article);
 const meta='<div class="wi-guide-meta" data-guide-meta><span>'+minutes+' min · '+levels[level]+'</span><span>'+(date?(p.lang==='it'?'Fonti datate ':'Sources dated ')+date:(p.lang==='it'?'Data verifica fonti da confermare':'Source verification date pending'))+'</span><button type="button" class="wi-guide-save" data-guide-save hidden>'+(p.lang==='it'?'Salva guida':'Save guide')+'</button></div>';
 html=html.replace(/(<article\b[^>]*>)/i,meta+'$1');
 const other=html.match(new RegExp('<link[^>]*hreflang="'+(p.lang==='it'?'en':'it')+'"[^>]*href="[^"]*(/(?:en/guides|guide)/[^/"]+/)"'))?.[1]||null;
 if(!other)summary.translationMissing.push(p.rel);
 const data={'@context':'https://schema.org','@type':'Article',headline:title,description:desc,inLanguage:p.lang,mainEntityOfPage:'https://webinsolito.vercel.app'+p.canonical,publisher:{'@type':'Organization',name:'WebInsolito'}};
 if(!html.includes('"@type":"Article"'))html=html.replace('</head>','<script type="application/ld+json">'+JSON.stringify(data).replace(/</g,'\\u003c')+'</script></head>');
 html=html.replace('</head>','<link rel="stylesheet" href="/assets/guide-editorial.css"></head>').replace('</body>','<script src="/assets/guide-editorial.js" defer></script></body>');
 p.html=html;p.record={href:p.canonical,title,desc,cat:p.cat,level,minutes,date,devices:device(p.itSlug||p.slug,body),other,body,slug:p.slug};
 catalog[p.lang].push(p.record);
 summary.articles[p.lang]++;
 for(const m of article.matchAll(/href="(https?:\/\/[^"]+)"/g))summary.externalLinks.push(m[1].replace(/&amp;/g,'&'));
}
for(const p of pages){
 const rec=p.record;const same=catalog[p.lang].filter(x=>x.cat===rec.cat&&x.href!==rec.href);
 const keywords=s=>new Set(s.toLowerCase().split(/[^a-zàèéìòù0-9]+/).filter(w=>w.length>=5));
 const ks=keywords(rec.title+' '+rec.desc);
 const related=same.map(x=>({x,n:[...keywords(x.title+' '+x.desc)].filter(k=>ks.has(k)).length})).sort((a,b)=>b.n-a.n).slice(0,3).map(x=>x.x);
 if(related.length){const aside='<aside class="wi-guide-related"><h2>'+(p.lang==='it'?'Approfondisci lo stesso argomento':'More on this topic')+'</h2>'+related.map(x=>'<a href="'+esc(x.href)+'">'+esc(x.title)+'</a>').join('')+'</aside>';p.html=p.html.replace('</article>',aside+'</article>');}
 await write(p.rel,p.html);
}
for(const [lang,dir] of [['it','guide'],['en','en/guides']]){
 let html=await read(dir+'/index.html');const records=catalog[lang];const lookup=new Map(records.map(x=>[x.href,x]));
 html=html.replace(/<a class="(?:guidecard|toolcard)" href="([^"]+)"[^>]*>[\s\S]*?<\/a>/g,(m,href)=>{
  const r=lookup.get(href);if(!r)return m;
  return m.replace(/<h3>[\s\S]*?<\/h3>/,'<h3>'+esc(r.title)+'</h3>').replace(/<span class="muted">[\s\S]*?<\/span>/,'<span class="muted">'+esc(groups[r.cat]?.[lang==='it'?0:1]||'Altro')+'</span>').replace(/(<a class="(?:guidecard|toolcard)")/,'$1 data-editorial-card');
 });
 const meta=records.map(({body,...x})=>x);
 html=html.replace('</head>','<link rel="stylesheet" href="/assets/guide-editorial.css"></head>').replace('</body>','<script type="application/json" id="wi-editorial-index">'+JSON.stringify({records:meta,categories:Object.fromEntries(Object.entries(groups).map(([k,g])=>[k,g[lang==='it'?0:1]]))}).replace(/</g,'\\u003c')+'</script><script src="/assets/guide-editorial.js" defer></script></body>');
 // Retain original homepage script; only this catalog is upgraded.
 html=html.replace(/<script\b[^>]*src="\/assets\/guide-search\.js"[^>]*><\/script>/g,'');
 html=html.replace(/(<section class="intro">)/,'$1<img class="wi-guide-mascot" src="/assets/mascotte-webinsolito-320.webp" alt="" width="80" height="80" decoding="async">');
 await write(dir+'/index.html',html);
 await write('assets/guide-text-'+lang+'.json',JSON.stringify(Object.fromEntries(records.map(x=>[x.href,x.body]))));
}
try{
 const globalIndex=JSON.parse(await read('search-index.json'));
 const all=new Map([...catalog.it,...catalog.en].map(r=>[r.href,r]));
 if(Array.isArray(globalIndex)){for(const x of globalIndex){const r=all.get(x.href);if(r){if(typeof x.title==='string')x.title=r.title;if(typeof x.description==='string')x.description=r.desc;if(typeof x.desc==='string')x.desc=r.desc;}}await write('search-index.json',JSON.stringify(globalIndex));}
}catch(e){if(e.code!=='ENOENT')throw e;}
summary.externalLinks=[...new Set(summary.externalLinks)].sort();
const known=new Set(pages.map(p=>p.canonical));
for(const p of pages)for(const m of p.html.matchAll(/href="(\/(?:guide|en\/guides)\/[^/#?]+\/)(?:#[^"]*)?"/g))if(!known.has(m[1])&&!m[1].endsWith('/scheda/'))summary.missingInternal.push({from:p.canonical,to:m[1]});
summary.missingInternal=[...new Map(summary.missingInternal.map(x=>[x.from+' '+x.to,x])).values()];
await fs.writeFile('guide-editorial-report.json',JSON.stringify(summary,null,2));
assert(summary.articles.it>=121&&summary.articles.en>=107,'Unexpected guide loss');
assert(!summary.markdownRemaining.length,'Unconverted tables: '+summary.markdownRemaining.join(', '));
console.log('GUIDE EDITORIAL '+JSON.stringify({...summary,externalLinks:summary.externalLinks.length,missingDates:summary.missingDates.length}));
