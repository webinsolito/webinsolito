import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=process.argv[2]||'editorial-preview';
const text=s=>s.replace(/<[^>]*>/g,' ').replace(/&[a-z#0-9]+;/gi,' ').replace(/\s+/g,' ').trim();
const tokens=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[a-z0-9]{4,}/g)||[];
const stop=new Set('della delle dello degli questo questa questi queste quando quale quali oppure anche prima dopo dalla dalle nella nelle nello negli sono essere avere abbiamo senza stesso stessi guida sito fonti verifica esempio controllo controlla possibile'.split(' '));
const sets=s=>new Set(tokens(s).filter(x=>!stop.has(x)));
const entries=[];
for(const d of await fs.readdir(path.join(root,'guide'),{withFileTypes:true})){
 if(!d.isDirectory()||d.name==='scheda')continue;
 const html=await fs.readFile(path.join(root,'guide',d.name,'index.html'),'utf8');
 const article=html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1];assert(article,d.name);
 const body=article.replace(/<nav\b[\s\S]*?<\/nav>/gi,'').replace(/<aside\b[\s\S]*?<\/aside>/gi,'');
 const prose=text(body),title=text(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]||d.name);
 const words=prose.split(/\s+/).length,sections=[...body.matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/gi)].map(m=>text(m[1]));
 const sourceUrls=[...new Set([...body.matchAll(/href="(https:\/\/[^"]+)"/g)].map(m=>m[1].replace(/&amp;/g,'&')).filter(u=>!u.includes('webinsolito.vercel.app')))];
 const procedure=/<ol\b|<h[23][^>]*>\s*\d+[.)]/i.test(body);
 const example=/esempio|prova pratica|caso pratico/i.test(prose);
 const verification=/verific|risultato atteso|controll|confront/i.test(prose);
 const alternative=/alternativ|se non|se il problema|se fallisce/i.test(prose);
 const risk=/formatta|cancell|elimin|ripristin|firmware|bios|partizion|password|pagamento|bonifico|ransomware/i.test(prose);
 const caution=/attenzione|non |prima di |backup|rischio|evita/i.test(prose);
 const date=/<time\b[^>]*datetime=|ultima verifica documentale/i.test(html);
 const paragraphs=[...body.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map(m=>text(m[1])).filter(p=>p.length>70);
 const duplicates=paragraphs.length-new Set(paragraphs.map(p=>p.toLowerCase())).size;
 const visuals=[...body.matchAll(/<img\b/gi)].length;
 const rubric={structure:Math.min(15,sections.length*3),depth:Math.min(15,Math.round(words/40)),procedure:procedure?15:0,example:example?10:0,verification:verification?10:0,alternatives:alternative?10:0,sources:Math.min(10,sourceUrls.length*3),riskSignals:risk?(caution?5:0):5,dated:date?5:0,visuals:visuals?5:0};
 const score=Math.max(0,Object.values(rubric).reduce((a,b)=>a+b,0)-Math.min(10,duplicates*5));
 const flags=[];if(words<300)flags.push('limited depth');if(!procedure)flags.push('no detected step sequence');if(!example)flags.push('no detected example');if(!alternative)flags.push('no detected alternative');if(!sourceUrls.length)flags.push('no external reference');if(!date)flags.push('source date missing');if(!visuals)flags.push('no article image');if(risk)flags.push('manual safety review required');if(duplicates)flags.push('repeated paragraph');
 entries.push({slug:d.name,title,words,sections,sourceUrls,score,rubric,flags,manualReview:'pending',procedureTest:'not performed',screenshotReview:'pending',keywords:sets(title+' '+(html.match(/<meta name="description" content="([^"]*)"/)?.[1]||'')),para:paragraphs});
}
const overlaps=[];
for(let i=0;i<entries.length;i++)for(let j=i+1;j<entries.length;j++){
 const a=entries[i],b=entries[j],intersection=[...a.keywords].filter(x=>b.keywords.has(x)).length,union=new Set([...a.keywords,...b.keywords]).size;
 const similarity=union?intersection/union:0;const repeated=a.para.filter(x=>b.para.includes(x)).length;
 if(similarity>=.35||repeated>=2)overlaps.push({a:a.slug,b:b.slug,similarity:Math.round(similarity*100),identicalParagraphs:repeated,decision:'manual comparison; do not delete automatically'});
}
const ranked=entries.map(({keywords,para,...e})=>e).sort((a,b)=>a.score-b.score||a.slug.localeCompare(b.slug));
assert(ranked.length>=116);
const report={method:'Automated editorial structure indicators only; not factual accuracy, usefulness or manual quality certification. Scores are internal triage, not public ratings.',count:ranked.length,scoreBands:{below60:ranked.filter(x=>x.score<60).length,from60to79:ranked.filter(x=>x.score>=60&&x.score<80).length,atLeast80:ranked.filter(x=>x.score>=80).length},entries:ranked,overlaps};
await fs.writeFile('guide-quality-report.json',JSON.stringify(report,null,2));
console.log('QUALITY TRIAGE '+JSON.stringify({count:report.count,bands:report.scoreBands,overlaps:overlaps.length,lowest:ranked.slice(0,12).map(x=>({slug:x.slug,score:x.score,flags:x.flags}))}));
