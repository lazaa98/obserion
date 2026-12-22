/* Obserion: menu and contact form. Shared by the Serbian and English pages. */
(function(){
  const sr=document.documentElement.lang.startsWith('sr');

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

  const form=document.getElementById('contactForm');
  if(!form)return;

  /* carry the number of devices from the calculator into an empty message */
  const go=document.getElementById('calcGo');
  if(go)go.addEventListener('click',()=>{
    const m=form.elements.message,label=sr?'Broj uređaja: ':'Number of devices: ';
    if(!m.value.trim()||m.value.startsWith(label))m.value=label+document.getElementById('calcN').textContent;
  });

  /* the buttons in the price list preselect the service */
  document.querySelectorAll('a[data-service]').forEach(a=>a.addEventListener('click',()=>{
    form.elements.service.selectedIndex=+a.dataset.service;
  }));

  /* There is no server behind the form. It opens the visitor's email program and also
     shows the message, so nothing is lost when no email program is set up. */
  const T=sr
    ?{subject:'Upit',name:'Ime',email:'Email',company:'Kompanija',service:'Usluga',copied:'Kopirano',manual:'Označeno. Kopirajte tekst.'}
    :{subject:'Inquiry',name:'Name',email:'Email',company:'Company',service:'Service',copied:'Copied',manual:'Selected. Copy the text.'};
  const ready=document.getElementById('ready'),text=document.getElementById('readyText'),copy=document.getElementById('copyBtn');
  const copyLabel=copy.textContent;

  form.addEventListener('submit',e=>{
    e.preventDefault();
    const v=n=>form.elements[n].value.trim();
    const subject=T.subject+': '+v('service')+(v('company')?', '+v('company'):'');
    const body=[
      T.name+': '+v('first')+' '+v('last'),
      T.email+': '+v('email'),
      v('company')&&T.company+': '+v('company'),
      T.service+': '+v('service')
    ].filter(Boolean).join('\n')+(v('message')?'\n\n'+v('message'):'');
    text.value=body;
    copy.textContent=copyLabel;
    ready.hidden=false;
    ready.scrollIntoView({block:'nearest'});
    window.location.href='mailto:info@obserion.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  });

  copy.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(text.value);copy.textContent=T.copied;}
    catch(err){text.focus();text.select();copy.textContent=T.manual;}
  });
})();
