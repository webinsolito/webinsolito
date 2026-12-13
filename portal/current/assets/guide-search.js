(() => {
  const clean = s => s.toLocaleLowerCase('it').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g,' ').trim();
  const split = s => clean(s).split(' ').filter(Boolean);
  const omit = new Set('a al alla che chi ci con cosa da dal del della di due e gli ho i il in io la le lo mi nel non per piu posso prima quale quali se si su un una vedere vedo vorrei voglio fare come hai hanno mio mia quando'.split(' '));
  const terms = s => [...new Set(split(s).filter(w => !omit.has(w)))];
  const hints = {
    'liberare-spazio-iphone-senza-perdere-foto': ['memoria piena liberare iphone spazio foto salvare', /(?=.*(?:iphone|telefono))(?=.*(?:memoria|spazio|pieno))|liberare spazio/],
    'foto-icloud-non-si-sincronizzano': ['foto sparite mancanti scomparse non vedo piu foto icloud caricamento sincronizzazione', /foto (?:sparite|scomparse|mancanti)|non (?:vedo|trovo) (?:piu )?(?:le )?foto|(?=.*icloud)(?=.*(?:foto|sincronizz))/],
    'instagram-hackerato-recuperare-account': ['rubato profilo hackerato rubare instagram perso account bloccato accesso'],
    'whatsapp-controllare-dispositivi-collegati': ['chi legge chat whatsapp accesso sospetto dispositivi mettere sicuro', /^(?:whatsapp|whatapp|watsapp)$/],
    'truffa-ballerina-whatsapp': ['falso concorso ballerina votare voto codice whatsapp link'],
    'truffa-sms-finta-chiamata-banca': ['sms banca bonifico soldi addebito 890 codice telefonata'],
    'truffa-voce-clonata': ['voce deepfake imitata clonata figlio chiamata intelligenza artificiale'],
    'riconoscere-negozio-online-falso': ['negozio sito acquisto cuffie truffa pagamento falso venditore spedizione'],
    'whatsapp-cambiare-numero-senza-perdere-chat': ['trasferire chat nuovo numero whatsapp telefono cambio trasloco'],
    'password-guide': ['password riutilizzate compromessa stessa piu account'],
    'passkey-configurare-cambio-telefono': ['passkey chiavi accesso login impronta'],
    'email-fuga-di-dati': ['dark web email dati rubati violazione breach mail indirizzo'],
    'gmail-inoltro-filtri-sospetti': ['gmail email inoltro filtri mail sparite sospetti'],
    'bloccare-pop-up-safari': ['popup pop up finestre schede internet pubblicita bloccare avviso safari'],
    'cookie-quali-rifiutare': ['cancella cancellare banner accetta siti browser navigazione privata incognito cookie'],
    'telefono-ti-ascolta-microfono': ['permessi microfono ascolta spia registrazione telefono app'],
    'windows-11-avvio-lento-app': ['pc computer lento prestazioni rallenta avvio pin windows accensione'],
    'windows-11-impostazioni-utili': ['impostazioni windows pc spazio memoria notifiche'],
    'dieci-siti-utili-weekend': ['organizzare amici gita weekend meteo mappe']
  };
  const entry = node => {
    const href=node.getAttribute('href')||'';
    if(!/^\/guide\/[a-z0-9-]+\/$/.test(href)) return null;
    const slug=href.split('/')[2],title=node.querySelector('h3')?.textContent?.trim();
    if(!title) return null;
    const detail=node.querySelector('p')?.textContent?.trim()||'';
    return {href,title,detail,slug,head:split(title),tag:split(hints[slug]?.[0]||''),body:split(detail+' '+(node.querySelector('.muted')?.textContent||''))};
  };
  const entries = doc => [...doc.querySelectorAll('#guide-results .guidecard')].map(node => {
    const data=entry(node); return data?{...data,node}:null;
  }).filter(Boolean);
  const typo = (a,b) => {
    if(a.length<5 || Math.abs(a.length-b.length)>1 || a[0]!==b[0]) return false;
    let i=0,j=0,d=0;
    while(i<a.length&&j<b.length){
      if(a[i]===b[j]){i++;j++;continue;}
      if(++d>1)return false;
      if(a.length>=b.length)i++;
      if(b.length>=a.length)j++;
    }
    return d+(a.length-i)+(b.length-j)===1;
  };
  const find = (all,query) => {
    const words=terms(query), full=clean(query);
    if(!words.length)return [];
    return all.map(g=>{
      let n=0, score=0, exact=0;
      for(const w of words){
        const strong=g.head.includes(w)||g.tag.includes(w), soft=g.body.includes(w);
        if(strong||soft){n++;exact++;score+=g.head.includes(w)?8:g.tag.includes(w)?5:3;}
        else if(w.length>=4&&[...g.head,...g.tag,...g.body].some(t=>t.startsWith(w)||(t.length>=4&&w.startsWith(t)))){n++;score+=2;}
        else if(words.length===1&&[...g.head,...g.tag].some(t=>typo(w,t))){n++;score+=1;}
      }
      const boost=hints[g.slug]?.[1]?.test(full)?16:0;
      if(n < Math.max(1,Math.ceil(words.length*.6)) && !boost) return {g,score:0};
      return {g,score:score+n*3+exact+boost+(clean(g.title).includes(full)?9:0)};
    }).filter(x=>x.score).sort((a,b)=>b.score-a.score).map(x=>x.g);
  };
  const form=document.getElementById('start-guide-search'), input=document.getElementById('start-guide-input');
  if(form&&input){
    let index, ticket=0;
    const panel=document.getElementById('start-guide-results'), list=panel.querySelector('ul'), info=panel.querySelector('[role=status]'), clear=panel.querySelector('button');
    const load=()=>index??=(fetch('/guide/',{credentials:'same-origin'}).then(response=>{
      if(!response.ok)throw Error('guide');
      return response.text();
    }).then(html=>{
      const records=entries(new DOMParser().parseFromString(html,'text/html'));
      if(!records.length)throw Error('guide');
      return records;
    }).catch(error=>{index=undefined;throw error;}));
    const reset=()=>{ticket++;list.replaceChildren();info.textContent='';panel.hidden=true;};
    clear.addEventListener('click',()=>{input.value='';reset();input.focus();});
    input.addEventListener('focus',()=>void load().catch(()=>{}),{once:true});
    input.addEventListener('input',()=>{if(!input.value.trim())reset();});
    form.addEventListener('submit',async e=>{
      e.preventDefault();
      const query=input.value.trim(), id=++ticket;
      if(!query){reset();input.focus();return;}
      panel.hidden=false;list.replaceChildren();info.textContent='Cerco nelle guide…';
      try{
        const matches=find(await load(),query);
        if(id!==ticket)return;
        info.textContent=matches.length?'Risultati per «'+query+'»':'Nessuna guida trovata. Prova con una parola, per esempio «iPhone».';
        for(const row of matches.slice(0,5)){
          const item=document.createElement('li'), a=document.createElement('a'), title=document.createElement('strong');
          a.href=row.href;title.textContent=row.title;a.append(title);
          if(row.detail){const detail=document.createElement('span');detail.textContent=row.detail;a.append(detail);}
          item.append(a); list.append(item);
        }
      }catch{if(id===ticket)info.textContent='La ricerca non si è caricata. Riprova o apri tutte le guide.';}
    });
  }
  const filters=document.getElementById('guide-search'), results=document.getElementById('guide-results');
  if(!filters||!results)return;
  const field=document.getElementById('guide-search-input'), clear=document.getElementById('guide-search-clear'), info=document.getElementById('guide-search-info');
  const all=entries(document);
  const topics = document.getElementById('guide-topics'), topicInfo = document.getElementById('guide-topic-info'), topicReset = document.getElementById('guide-topic-reset');
  const buttons = [...(topics?.querySelectorAll('[data-topic]') || [])];
  const choices = {
    telefono: 'bloccare-pop-up-safari foto-icloud-non-si-sincronizzano whatsapp-cambiare-numero-senza-perdere-chat telefono-ti-ascolta-microfono whatsapp-controllare-dispositivi-collegati liberare-spazio-iphone-senza-perdere-foto',
    truffe: 'truffa-voce-clonata truffa-ballerina-whatsapp truffa-sms-finta-chiamata-banca riconoscere-negozio-online-falso',
    account: 'gmail-inoltro-filtri-sospetti passkey-configurare-cambio-telefono email-fuga-di-dati instagram-hackerato-recuperare-account password-guide whatsapp-controllare-dispositivi-collegati',
    computer: 'comprimere-pdf-senza-perdere-testo windows-11-avvio-lento-app dieci-siti-utili-weekend cookie-quali-rifiutare windows-11-impostazioni-utili download backup bloccare-pop-up-safari'
  };
  const membership = Object.fromEntries(Object.entries(choices).map(([id,list])=>[id,new Set(list.split(' '))]));
  const valid = id => Object.prototype.hasOwnProperty.call(membership,id);
  const known = new Set(Object.values(membership).flatMap(set=>[...set]));
  const shownIn = (g,id) => membership[id].has(g.slug) || (!known.has(g.slug) && ({
    telefono:/iphone|android|whatsapp|telefono/,truffe:/truff[ae]|fals[oa]|phishing/,
    account:/password|account|passkey|email|gmail/,computer:/windows|computer|pc|browser|backup/
  })[id].test(clean(g.title+' '+g.detail)));
  const hashTopic=()=>location.hash.startsWith('#argomento-')?location.hash.slice(11):'';
  let topic=valid(hashTopic())?hashTopic():'';
  const selectTopic=(id,changeUrl=true)=>{
    topic=valid(id)?id:'';
    if(topic)field.value='';
    if(changeUrl&&(topic||hashTopic())){
      const url=location.pathname+location.search+(topic?'#argomento-'+topic:'');
      try{history.replaceState(null,'',url);}catch{}
    }
  };
  const update=()=>{
    const query=field.value.trim(), hits=query?find(all,query):topic?all.filter(g=>shownIn(g,topic)):all;
    const visible=new Set(hits);
    for(const g of all)g.node.hidden=!visible.has(g);
    results.append(...hits.map(g=>g.node));
    const n=hits.length;
    const count=n===0?'Nessuna guida trovata. Prova con una parola, per esempio «iPhone».':n===1?'1 guida trovata.':n+' guide trovate.';
    const current=buttons.find(b=>b.dataset.topic===topic);
    info.textContent=topic?'':count;
    if(topicInfo)topicInfo.textContent=current?current.textContent+': '+n+(n===1?' guida.':' guide.'):'';
    for(const button of buttons)button.setAttribute('aria-pressed',String(button===current));
    if(topicReset)topicReset.hidden=!topic;
  };
  filters.addEventListener('submit',e=>{e.preventDefault();selectTopic('');update();});
  field.addEventListener('input',()=>{selectTopic('');update();});
  clear.addEventListener('click',()=>{field.value='';selectTopic('');update();field.focus();});
  for(const button of buttons)button.addEventListener('click',()=>{const id=button.dataset.topic;field.value='';selectTopic(topic===id?'':id);update();});
  topicReset?.addEventListener('click',()=>{field.value='';selectTopic('');update();buttons[0]?.focus();});
  window.addEventListener('hashchange',()=>{selectTopic(hashTopic(),false);update();});
  if(topic)field.value='';
  update();filters.hidden=false;if(topics)topics.hidden=false;
})();
