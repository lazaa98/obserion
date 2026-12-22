/* Obserion: business details from content.js, menu, calculator and contact form. Shared by all pages. */
(function(){
  const sr=document.documentElement.lang.startsWith('sr');

  /* ---------- business details from content.js ----------
     data-fill="path"   puts one value into the element
     data-each="path"   repeats the element's first child for every item in a list
     data-block         disappears when none of the details inside it are filled in
     A detail that is missing or still in [BRACKETS] is removed, except on your own computer (draft view). */
  const local=location.protocol==='file:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const draft=local&&!/[?&]live\b/.test(location.search);
  const pick=v=>v&&typeof v==='object'&&('sr' in v||'en' in v)?v[sr?'sr':'en']:v;
  const at=(from,path)=>pick(path.split('.').reduce((o,k)=>o===undefined||o===null?o:o[k],from));
  const missing=v=>v===undefined||v===null||!String(v).trim()||/^\s*\[[\s\S]*\]\s*$/.test(v);
  const C=window.OBSERION_CONTENT||{};
  let todo=0;
  function put(el,v,name){
    if(!missing(v)){el.textContent=v;return;}
    if(!draft){el.remove();return;}
    todo++;el.classList.add('todo');el.textContent=v&&String(v).trim()?v:'['+name+']';
  }
  document.querySelectorAll('[data-each]').forEach(list=>{
    const row=list.firstElementChild;
    (at(C,list.dataset.each)||[]).forEach(item=>{
      const parts=typeof item==='string'||'sr' in item||'en' in item?null:item;
      const values=parts?Object.keys(parts).map(k=>pick(parts[k])):[pick(item)];
      if(!draft&&values.every(missing))return;
      const copy=row.cloneNode(true);
      if(parts)copy.querySelectorAll('[data-item]').forEach(el=>put(el,pick(parts[el.dataset.item]),el.dataset.item));
      else put(copy,values[0],list.dataset.each);
      if(draft||copy.textContent.trim())list.append(copy);
    });
    row.remove();
    if(!list.children.length)list.remove();
  });
  /* a detail already written in the page (the city) stays if content.js does not have it */
  document.querySelectorAll('[data-fill]').forEach(el=>{
    const v=at(C,el.dataset.fill);
    if(!missing(v)||!el.textContent.trim())put(el,v,el.dataset.fill);
  });
  /* innermost blocks first, so that an outer block sees what is left of them */
  [...document.querySelectorAll('[data-block]')].reverse().forEach(el=>{
    if(el.querySelector('[data-fill],[data-each]'))el.hidden=false;else el.remove();
  });
  const mail=missing(at(C,'company.email'))?'info@obserion.com':at(C,'company.email');
  document.querySelectorAll('a[data-mail]').forEach(a=>{a.href='mailto:'+mail;a.textContent=mail;});
  /* the same details for search engines */
  const ld=document.querySelector('script[type="application/ld+json"]');
  if(ld&&!missing(at(C,'company.address')))try{
    const o=JSON.parse(ld.textContent),org=o.provider||o;
    org.address=Object.assign({'@type':'PostalAddress',addressCountry:'RS'},org.address,{streetAddress:at(C,'company.address')});
    if(!missing(at(C,'company.legalName')))org.legalName=at(C,'company.legalName');
    ld.textContent=JSON.stringify(o);
  }catch(e){}
  if(draft&&todo){
    const bar=document.createElement('p');bar.className='draft-bar';
    bar.innerHTML=!window.OBSERION_CONTENT?'<b>content.js has an error.</b> None of its details can be shown. Check the last thing you changed: a missing quote or comma is the usual cause.':'<b>Draft view</b> '+todo+' missing details on this page. Fill them in <code>content.js</code>. Visitors do not see them. <a href="?live">Show the page as visitors see it</a>';
    document.body.append(bar);
  }

  /* ---------- examples of detection: one tab per example ---------- */
  document.querySelectorAll('[role=tablist]').forEach(list=>{
    const tabs=[...list.querySelectorAll('[role=tab]')];
    const show=(tab,focus)=>{
      tabs.forEach(x=>{const on=x===tab;x.setAttribute('aria-selected',on);x.tabIndex=on?0:-1;document.getElementById(x.getAttribute('aria-controls')).hidden=!on;});
      if(focus)tab.focus();
    };
    tabs.forEach((x,i)=>{
      x.addEventListener('click',()=>show(x));
      x.addEventListener('keydown',e=>{
        const to={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:tabs.length-1}[e.key];
        if(to!==undefined){e.preventDefault();show(tabs[(to+tabs.length)%tabs.length],true);}
      });
    });
  });

  /* menu on small screens */
  const btn=document.getElementById('menuBtn'),menu=document.getElementById('menu');
  if(btn&&menu){
    const set=open=>{menu.classList.toggle('open',open);btn.setAttribute('aria-expanded',open);};
    btn.addEventListener('click',()=>set(!menu.classList.contains('open')));
    menu.addEventListener('click',e=>{if(e.target.closest('a'))set(false);});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.classList.contains('open')){set(false);btn.focus();}});
  }

  /* cards lean towards the pointer */
  if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches)
    document.querySelectorAll('.plan,.plate,blockquote').forEach(el=>{
      const set=(x,y,on)=>{
        el.style.setProperty('--ry',(x*7).toFixed(2)+'deg');el.style.setProperty('--rx',(-y*5).toFixed(2)+'deg');
        el.style.setProperty('--mx',(x*50+50)+'%');el.style.setProperty('--my',(y*50+50)+'%');
        el.classList.toggle('lean',on);
      };
      el.addEventListener('pointermove',e=>{const b=el.parentElement.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight;
        set(((e.clientX-b.left-el.offsetLeft+el.parentElement.offsetLeft)/w)*2-1,((e.clientY-b.top-el.offsetTop+el.parentElement.offsetTop)/h)*2-1,true);});
      el.addEventListener('pointerleave',()=>set(0,0,false));
    });

  /* price calculator: same prices as in the two plans above it */
  const range=document.getElementById('devices');
  if(range){
    const $=id=>document.getElementById(id),quote=sr?'po ponudi':'by quote',min=' (minimum)';
    const calc=()=>{
      const n=+range.value,big=n>50;
      range.style.setProperty('--at',(n-range.min)/(range.max-range.min)*100+'%');
      $('calcN').textContent=big?'50+':n;
      $('calcA').textContent=big?quote:n<=25?'€490':'€790';
      $('calcB').innerHTML=big?quote:'€'+Math.max(150,n*7)+(n*7<150?'<small>'+min+'</small>':'');
      range.setAttribute('aria-valuetext',big?'50+':n);
    };
    range.addEventListener('input',calc);calc();
  }

  /* the connection switch in the diagram */
  const sw=document.getElementById('wireSwitch');
  if(sw)sw.addEventListener('click',()=>{
    const on=sw.getAttribute('aria-checked')!=='true',text=document.getElementById('wireText');
    sw.setAttribute('aria-checked',on);
    document.getElementById('where').classList.toggle('cut',!on);
    text.textContent=on?text.dataset.on:text.dataset.off;
  });

  /* ---------- contact form ---------- */
  const form=document.getElementById('contactForm');
  if(!form)return;
  const el=id=>document.getElementById(id),field=n=>form.elements[n],val=n=>field(n).value.trim();

  /* the calculator hands over the number of devices */
  const go=el('calcGo');
  if(go)go.addEventListener('click',()=>{field('devices').value=el('calcN').textContent;});

  /* buttons for a specific service preselect it, also from another page (?service=...) */
  const choose=s=>{if([...field('service').options].some(o=>o.value===s))field('service').value=s;};
  document.querySelectorAll('a[data-service]').forEach(a=>a.addEventListener('click',()=>choose(a.dataset.service)));
  choose(new URLSearchParams(location.search).get('service'));

  const T=sr?{
    name:'Unesite ime i prezime.',email:'Unesite ispravnu email adresu, na primer ime@firma.rs.',service:'Izaberite uslugu.',long:'Tekst je predugačak.',
    sending:'Šaljemo…',copied:'Kopirano',manual:'Označeno. Kopirajte tekst.',
    many:'Primili smo previše poruka sa vaše mreže. Pokušajte ponovo za desetak minuta ili nam pišite direktno.',
    net:'Nema odgovora sa servera. Proverite internet vezu i pokušajte ponovo, ili nam pišite direktno.',
    off:'Slanje preko sajta trenutno ne radi. Pošaljite nam istu poruku emailom.',
    subject:'Upit',labels:['Ime','Email','Kompanija','Broj uređaja','Usluga']
  }:{
    name:'Enter your name.',email:'Enter a valid email address, for example name@company.com.',service:'Choose a service.',long:'This text is too long.',
    sending:'Sending…',copied:'Copied',manual:'Selected. Copy the text.',
    many:'We received too many messages from your network. Try again in about ten minutes, or write to us directly.',
    net:'The server did not answer. Check your internet connection and try again, or write to us directly.',
    off:'Sending from the website is not working at the moment. Please send us the same message by email.',
    subject:'Inquiry',labels:['Name','Email','Company','Number of devices','Service']
  };
  const NAMES=['name','email','company','devices','service','message'];
  function mark(n,text){
    const f=field(n),note=el('e-'+n);
    f.toggleAttribute('aria-invalid',!!text);if(text)f.setAttribute('aria-invalid','true');
    if(note){note.textContent=text||'';note.hidden=!text;}
  }
  const wrong=n=>n==='name'?(val('name')?'':T.name):n==='email'?(val('email')&&field('email').validity.valid&&/\.[^.\s]{2,}$/.test(val('email'))?'':T.email):'';
  function report(list){
    NAMES.forEach(n=>mark(n,list[n]));
    const first=NAMES.find(n=>list[n]);
    if(first)field(first).focus();
    return !first;
  }
  NAMES.forEach(n=>field(n).addEventListener('input',()=>{if(field(n).hasAttribute('aria-invalid'))mark(n,wrong(n));}));

  const sent=el('sent'),failed=el('notSent'),button=form.querySelector('[type=submit]'),label=button.textContent;
  const copy=el('copyBtn'),copyLabel=copy.textContent,text=el('readyText');
  function fail(why){
    const service=field('service').selectedOptions[0].textContent,v=[val('name'),val('email'),val('company'),val('devices'),service];
    text.value=T.labels.map((l,i)=>v[i]&&l+': '+v[i]).filter(Boolean).join('\n')+(val('message')?'\n\n'+val('message'):'');
    el('mailLink').href='mailto:'+mail+'?subject='+encodeURIComponent(T.subject+': '+service+(val('company')?', '+val('company'):''))+'&body='+encodeURIComponent(text.value);
    el('notSentWhy').textContent=why;copy.textContent=copyLabel;
    failed.hidden=false;failed.focus();
  }

  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(button.disabled)return;
    sent.hidden=failed.hidden=true;
    if(!report({name:wrong('name'),email:wrong('email')}))return;
    button.disabled=true;button.textContent=T.sending;form.setAttribute('aria-busy','true');
    const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),15000);
    let status=0,answer={};
    try{
      const r=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},signal:stop.signal,
        body:JSON.stringify({name:val('name'),email:val('email'),company:val('company'),devices:val('devices'),service:val('service'),message:val('message'),website:val('website'),lang:sr?'sr':'en'})});
      status=r.status;answer=await r.json().catch(()=>({}));
    }catch(err){}
    clearTimeout(timer);
    button.disabled=false;button.textContent=label;form.removeAttribute('aria-busy');
    /* success only when the server confirms that the email was accepted for sending */
    if(status===200&&answer.ok===true){form.reset();sent.hidden=false;sent.focus();return;}
    const bad=answer.error==='invalid'&&answer.fields?answer.fields.filter(n=>NAMES.includes(n)):[];
    if(bad.length){report(Object.fromEntries(bad.map(n=>[n,wrong(n)||(n==='email'?T.email:n==='service'?T.service:T.long)])));return;}
    fail(status===429?T.many:status?T.off:T.net);
  });

  copy.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(text.value);copy.textContent=T.copied;}
    catch(err){text.focus();text.select();copy.textContent=T.manual;}
  });
})();
