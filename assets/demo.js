/* Obserion: interactive Wazuh demo with simulated data. Shared by the Serbian and English pages.
   Rule IDs, levels, descriptions and MITRE tags follow the official ruleset (wazuh/wazuh v4.12.0).
   Rules 100000 and above are custom rules, as they would be in local_rules.xml. */
(function(){
  const app=document.getElementById('wzApp');
  if(!app)return;
  const sr=document.documentElement.lang.startsWith('sr');
  const H=3600e3;

  /* ---------- text outside the Wazuh window ---------- */
  const SRC_BRUTE='203.0.113.45',SRC_SCAN='198.51.100.20';
  const review=sr
    ?' Uz upravljano praćenje, analitičar ga pregleda najkasnije do kraja sledećeg radnog dana.'
    :' With managed monitoring, an analyst reviews it by the end of the next business day.';
  const T=sr?{
    idle:'Nema napada u toku. Pokrenite primer iznad i pratite nove alarme.',run:'Napad je u toku…',
    brute:['Alarm je poslat na email. Adresa '+SRC_BRUTE+' nije blokirana jer je active response isključen.','Active response je blokirao adresu '+SRC_BRUTE+'. Alarm je poslat na email.'],
    ransom:['Alarm je poslat na email, a fajl nije uklonjen jer je active response isključen. Pravila prepoznaju sumnjivo ponašanje, ali ne garantuju da će svaki ransomware biti otkriven.','Active response je uklonio fajl koji je VirusTotal prepoznao kao zlonameran. Alarm je poslat na email. Potpuno nov fajl VirusTotal možda ne bi prepoznao.'],
    recon:['Alarm je poslat na email. Adresa '+SRC_SCAN+' nije blokirana jer je active response isključen.','Active response je blokirao adresu '+SRC_SCAN+'. Alarm je poslat na email.']
  }:{
    idle:'No attack in progress. Launch an example above and watch the new alerts.',run:'Attack in progress…',
    brute:['An alert was sent by email. '+SRC_BRUTE+' was not blocked because active response is off.','Active response blocked '+SRC_BRUTE+'. An alert was sent by email.'],
    ransom:['An alert was sent by email, but the file was not removed because active response is off. The rules recognize suspicious behavior; they cannot guarantee that every ransomware is detected.','Active response removed a file that VirusTotal recognized as malicious. An alert was sent by email. VirusTotal might not recognize a brand new file.'],
    recon:['An alert was sent by email. '+SRC_SCAN+' was not blocked because active response is off.','Active response blocked '+SRC_SCAN+'. An alert was sent by email.']
  };

  /* ---------- reference data ---------- */
  const TQ={
    'T1021':['Remote Services','Lateral Movement'],
    'T1021.004':['SSH','Lateral Movement'],
    'T1078':['Valid Accounts','Defense Evasion, Persistence, Privilege Escalation, Initial Access'],
    'T1110':['Brute Force','Credential Access'],
    'T1110.001':['Password Guessing','Credential Access'],
    'T1203':['Exploitation for Client Execution','Execution'],
    'T1486':['Data Encrypted for Impact','Impact'],
    'T1490':['Inhibit System Recovery','Impact'],
    'T1531':['Account Access Removal','Impact'],
    'T1548.003':['Sudo and Sudo Caching','Privilege Escalation, Defense Evasion'],
    'T1565.001':['Stored Data Manipulation','Impact'],
    'T1595.002':['Vulnerability Scanning','Reconnaissance']
  };
  /* every alert takes its level, text and tags from here */
  const R={
    533:{l:7,d:'Listened ports status (netstat) changed (new port opened or closed).',g:'ossec',f:'0015-ossec_rules.xml',m:[],pci:'10.2.7,10.6.1',gd:'IV_35.7.d',dec:'ossec',loc:'netstat listening ports'},
    550:{l:7,d:'Integrity checksum changed.',g:'ossec,syscheck,syscheck_entry_modified,syscheck_file',f:'0015-ossec_rules.xml',m:['T1565.001'],pci:'11.5',gd:'II_5.1.f',dec:'syscheck_integrity_changed',loc:'syscheck'},
    554:{l:5,d:'File added to the system.',g:'ossec,syscheck,syscheck_entry_added,syscheck_file',f:'0015-ossec_rules.xml',m:[],pci:'11.5',gd:'II_5.1.f',dec:'syscheck_new_entry',loc:'syscheck'},
    651:{l:3,d:'Host Blocked by firewall-drop Active Response',g:'ossec,active_response',f:'0015-ossec_rules.xml',m:[],pci:'11.4',gd:'IV_35.7.d',dec:'ar_log_json',loc:'/var/ossec/logs/active-responses.log'},
    5402:{l:3,d:'Successful sudo to ROOT executed.',g:'syslog,sudo',f:'0020-syslog_rules.xml',m:['T1548.003'],pci:'10.2.5,10.2.2',gd:'IV_32.2',dec:'sudo',loc:'journald'},
    5710:{l:5,d:'sshd: Attempt to login using a non-existent user',g:'syslog,sshd,authentication_failed,invalid_login',f:'0095-sshd_rules.xml',m:['T1110.001','T1021.004'],pci:'10.2.4,10.2.5,10.6.1',gd:'IV_35.7.d',dec:'sshd',loc:'journald'},
    5712:{l:10,d:'sshd: brute force trying to get access to the system. Non existent user.',g:'syslog,sshd,authentication_failures',f:'0095-sshd_rules.xml',m:['T1110'],pci:'11.4,10.2.4,10.2.5',gd:'IV_35.7.d',dec:'sshd',loc:'journald'},
    5715:{l:3,d:'sshd: authentication success.',g:'syslog,sshd,authentication_success',f:'0095-sshd_rules.xml',m:['T1078','T1021'],pci:'10.2.5',gd:'IV_32.2',dec:'sshd',loc:'journald'},
    5760:{l:5,d:'sshd: authentication failed.',g:'syslog,sshd,authentication_failed',f:'0095-sshd_rules.xml',m:['T1110.001','T1021.004'],pci:'10.2.4,10.2.5',gd:'IV_35.7.d',dec:'sshd',loc:'journald'},
    5763:{l:10,d:'sshd: brute force trying to get access to the system. Authentication failed.',g:'syslog,sshd,authentication_failures',f:'0095-sshd_rules.xml',m:['T1110'],pci:'11.4,10.2.4,10.2.5',gd:'IV_35.7.d',dec:'sshd',loc:'journald'},
    23505:{l:10,d:'CVE-2024-6387 affects openssh-server',g:'vulnerability-detector',f:'0520-vulnerability-detector_rules.xml',m:[],dec:'json',loc:'vulnerability-detector'},
    31101:{l:5,d:'Web server 400 error code.',g:'web,accesslog,attack',f:'0245-web_rules.xml',m:[],pci:'6.5,11.4',gd:'IV_35.7.d',dec:'web-accesslog',loc:'/var/log/nginx/access.log'},
    31151:{l:10,d:'Multiple web server 400 error codes from same source ip.',g:'web,accesslog,web_scan,recon',f:'0245-web_rules.xml',m:['T1595.002'],pci:'6.5,11.4',gd:'IV_35.7.d',dec:'web-accesslog',loc:'/var/log/nginx/access.log'},
    60106:{l:3,d:'Windows Logon Success',g:'windows,windows_security,authentication_success',f:'0580-win-security_rules.xml',m:['T1078'],pci:'10.2.5',gd:'IV_32.2',dec:'windows_eventchannel',loc:'EventChannel'},
    60122:{l:5,d:'Logon Failure - Unknown user or bad password',g:'windows,windows_security,authentication_failed',f:'0580-win-security_rules.xml',m:['T1531'],pci:'10.2.4,10.2.5',gd:'IV_35.7.d',dec:'windows_eventchannel',loc:'EventChannel'},
    60204:{l:10,d:'Multiple Windows Logon Failures',g:'windows,windows_security,authentication_failures',f:'0580-win-security_rules.xml',m:['T1110'],pci:'10.2.4,10.2.5,11.4',gd:'IV_35.7.d',dec:'windows_eventchannel',loc:'EventChannel'},
    87105:{l:12,d:'VirusTotal: Alert - $(virustotal.source.file) - $(virustotal.positives) engines detected this file',g:'virustotal',f:'0490-virustotal_rules.xml',m:['T1203'],pci:'10.6.1,11.4',gd:'IV_35.7.d',dec:'json',loc:'virustotal'},
    100092:{l:12,d:'Custom: active-response/bin/remove-threat.exe removed the threat',g:'local,virustotal,active_response',f:'local_rules.xml',m:[],dec:'ar_log_json',loc:'active-response\\active-responses.log'},
    100210:{l:12,d:'Custom: many files changed in a short time, possible ransomware',g:'local,syscheck,ransomware',f:'local_rules.xml',m:['T1486'],dec:'syscheck_integrity_changed',loc:'syscheck'},
    100211:{l:12,d:'Custom: shadow copy deletion attempt (vssadmin)',g:'local,windows,ransomware',f:'local_rules.xml',m:['T1490'],dec:'windows_eventchannel',loc:'EventChannel'}
  };
  const AGENTS=[
    {id:'001',name:'web-srv02',ip:'10.0.1.12',os:'Ubuntu 24.04 LTS',grp:'default,web',ver:'v4.14.11',st:'active',share:.42},
    {id:'002',name:'dc-srv01',ip:'10.0.1.5',os:'Windows Server 2022',grp:'default,domain-controllers',ver:'v4.14.11',st:'active',share:.25},
    {id:'003',name:'srv-db01',ip:'10.0.1.20',os:'Debian GNU/Linux 12',grp:'default,db',ver:'v4.14.11',st:'active',share:.15},
    {id:'004',name:'fin-pc-02',ip:'10.0.2.31',os:'Windows 11 Pro',grp:'default,workstations',ver:'v4.14.11',st:'active',share:.1},
    {id:'005',name:'hr-lap-07',ip:'10.0.2.44',os:'Windows 11 Pro',grp:'default,workstations',ver:'v4.14.11',st:'active',share:.08},
    {id:'006',name:'mail-srv01',ip:'10.0.1.25',os:'Ubuntu 22.04 LTS',grp:'default,mail',ver:'v4.14.9',st:'disconnected',share:0}
  ];
  const VULNS=[
    ['CVE-2024-38063','Microsoft Windows Server 2022','10.0.20348.2582','dc-srv01','Critical',9.8],
    ['CVE-2023-4863','Google Chrome','116.0.5845.97','hr-lap-07','High',8.8],
    ['CVE-2024-6387','openssh-server','1:9.6p1-3ubuntu13','web-srv02','High',8.1],
    ['CVE-2024-1086','linux-image-6.1.0-17-amd64','6.1.69-1','srv-db01','High',7.8],
    ['CVE-2023-38831','WinRAR','6.22.0','fin-pc-02','High',7.8],
    ['CVE-2023-48795','openssh-server','1:9.2p1-2+deb12u1','srv-db01','Medium',5.9]
  ];
  const SCA=[
    ['CIS Ubuntu Linux 24.04 LTS Benchmark','web-srv02',182,63,12],
    ['CIS Microsoft Windows Server 2022 Benchmark','dc-srv01',301,94,28],
    ['CIS Debian Linux 12 Benchmark','srv-db01',158,51,9],
    ['CIS Microsoft Windows 11 Enterprise Benchmark','hr-lap-07',214,88,17]
  ];
  const DAEMONS=['wazuh-analysisd','wazuh-remoted','wazuh-logcollector','wazuh-syscheckd','wazuh-modulesd','wazuh-db','wazuh-execd','wazuh-authd','wazuh-monitord','wazuh-apid'];
  const LEVEL_COL=['#84b9f3','#2370cd','#f2a600','#ec4647'],LEVEL_NAME=['3','5','7','10+'];
  const CAT=['#257de0','#f47230','#00b894','#f2a600','#ee7fac'];

  /* ---------- simulated totals for the last 24 hours ---------- */
  const BY_HOUR=[118,112,104,99,101,108,131,188,246,268,259,241,232,251,263,248,226,187,161,149,143,137,129,121];
  const TOP=AGENTS.filter(a=>a.share);
  let hours,uid,alerts,page='th',tab='dash',timers=[],running=false;
  const open=new Set();

  const lvlIndex=l=>l>=10?3:l>=7?2:l>=5?1:0;
  function count(al){
    const h=hours[23],n=al.n||1,l=R[al.r].l;
    h.lv[lvlIndex(l)]+=n;
    h.ag[al.a]=(h.ag[al.a]||0)+n;
    if(l>=12)h.l12+=n;
    if(R[al.r].g.includes('authentication_fail'))h.fail+=n;
    if(R[al.r].g.includes('authentication_success'))h.ok+=n;
    R[al.r].m.forEach(m=>{h.mitre[m]=(h.mitre[m]||0)+n;});
  }
  function add(al,live){
    al.u=++uid;al.t=al.t||Date.now();
    alerts.unshift(al);
    if(live){al.fresh=true;count(al);render();}
  }
  function seed(){
    const now=Date.now(),hod=new Date(now).getHours();
    uid=0;alerts=[];open.clear();
    hours=Array.from({length:24},(_,i)=>{
      const h=(hod-23+i+48)%24,ag={};
      TOP.forEach((a,k)=>{ag[a.name]=Math.round(BY_HOUR[h]*a.share*(1+((i*7+k*5)%5-2)/20));});
      const all=TOP.reduce((s,a)=>s+ag[a.name],0);
      const l10=h===9||h===14?1:0,l7=Math.round(all*.05),l5=Math.round(all*.16),l3=all-l10-l7-l5;
      const fail=Math.round(l5*.5),ok=Math.round(l3*.2);
      return{t:now-(23-i)*H,ag:ag,lv:[l3,l5,l7,l10],l12:0,fail:fail,ok:ok,
        mitre:{'T1078':ok,'T1110.001':Math.round(fail*.7),'T1531':fail-Math.round(fail*.7),'T1565.001':Math.round(l7*.6),'T1548.003':Math.round(l3*.04)}};
    });
    [
      [21,{a:'web-srv02',r:5715}],
      [20,{a:'srv-db01',r:5402}],
      [18,{a:'fin-pc-02',r:550,fim:['c:\\windows\\system32\\drivers\\etc\\hosts','modified']}],
      [16,{a:'web-srv02',r:31101}],
      [14,{a:'srv-db01',r:533}],
      [11,{a:'dc-srv01',r:60106}],
      [9,{a:'web-srv02',r:23505}],
      [7,{a:'hr-lap-07',r:554,fim:['c:\\users\\hr\\downloads\\ponuda_2641.zip','added']}],
      [5,{a:'dc-srv01',r:60122}],
      [3,{a:'fin-pc-02',r:550,fim:['c:\\program files\\finapp\\config.xml','modified']}],
      [2,{a:'web-srv02',r:31101}],
      [1,{a:'srv-db01',r:5715}]
    ].forEach(x=>{x[1].t=now-x[0]*H-(x[0]*137%3000)*1000;add(x[1]);});
  }

  /* ---------- helpers ---------- */
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
  const num=n=>n.toLocaleString('en-US');
  const p2=n=>String(n).padStart(2,'0');
  const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const time=t=>{const d=new Date(t);return "<span class='opt'>"+MON[d.getMonth()]+' '+d.getDate()+', '+d.getFullYear()+' @ </span>'+p2(d.getHours())+':'+p2(d.getMinutes())+':'+p2(d.getSeconds())+"<span class='opt'>."+String(d.getMilliseconds()).padStart(3,'0')+'</span>';};
  const hour=t=>p2(new Date(t).getHours())+':00';
  const sum=f=>hours.reduce((s,h)=>s+f(h),0);
  const total=()=>sum(h=>h.lv[0]+h.lv[1]+h.lv[2]+h.lv[3]);
  const agent=n=>AGENTS.find(a=>a.name===n);
  const text=al=>al.d||R[al.r].d;
  const lvlCls=l=>l>=12?'l12':l>=7?'l7':'l0';
  /* the table shows two tactics at most, the alert document shows them all */
  const tactics=m=>{const t=[...new Set(m.flatMap(x=>TQ[x][1].split(', ')))];return t.length?t.slice(0,2).join(', ')+(t.length>2?' +'+(t.length-2):''):'-';};
  const tags=s=>s?s.split(',').map(x=>"<span class='wz-tag'>"+esc(x)+'</span>').join(''):'-';
  const panel=(h,body,cls)=>"<div class='wz-panel "+(cls||'')+"'><div class='wz-panel-h'>"+h+'</div>'+body+'</div>';
  const stats=list=>"<div class='wz-stats'>"+list.map(x=>"<div><span>"+x[0]+"</span><b class='"+(x[2]||'')+"'>"+x[1]+'</b></div>').join('')+'</div>';
  const table=(cols,rows,id)=>"<div class='wz-scroll'><table class='wz-table'><thead><tr>"+cols.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody'+(id?" id='"+id+"'":'')+'>'+rows+'</tbody></table></div>';

  function json(al){
    const r=R[al.r],a=agent(al.a);
    const doc={timestamp:new Date(al.t).toISOString(),agent:{id:a.id,name:a.name,ip:a.ip},
      rule:{id:String(al.r),level:r.l,description:text(al),groups:r.g.split(',')}};
    if(r.m.length)doc.rule.mitre={id:r.m,technique:r.m.map(m=>TQ[m][0]),tactic:[...new Set(r.m.flatMap(m=>TQ[m][1].split(', ')))]};
    if(r.pci)doc.rule.pci_dss=r.pci.split(',');
    if(r.gd)doc.rule.gdpr=[r.gd];
    if(al.src)doc.data={srcip:al.src};
    if(al.fim)doc.syscheck={path:al.fim[0],event:al.fim[1]};
    doc.decoder={name:r.dec};doc.location=r.loc;doc.manager={name:'wazuh-server'};
    return esc(JSON.stringify(doc,null,2));
  }

  function alertTable(list,mode){
    if(!list.length)return "<div class='wz-empty'>No results match your search criteria</div>";
    const extra=mode==='pci'?'PCI DSS':mode==='gdpr'?'GDPR':'';
    /* visible columns; demo.css hides the .opt ones on phones */
    const cols=3+(mode==='fim'?2:1)+(extra?1:0)+(matchMedia('(max-width:700px)').matches?0:2+(mode==='fim'?0:extra?1:2));
    let h="<div class='wz-scroll'><table class='wz-table'><thead><tr><th>Time</th><th class='opt'>Agent</th><th>Agent name</th>"
      +(mode==='fim'?'<th>Path</th><th>Action</th>':"<th class='opt'>Technique(s)</th>"+(extra?'':"<th class='opt'>Tactic(s)</th>")+'<th>Description</th>')
      +(extra?'<th>'+extra+'</th>':'')+"<th>Level</th><th class='opt'>Rule ID</th></tr></thead><tbody>";
    list.forEach(al=>{
      const r=R[al.r],on=open.has(al.u);
      h+="<tr class='"+(al.fresh?'fresh':'')+"'><td class='wz-time'><button class='wz-exp' data-u='"+al.u+"' aria-expanded='"+on+"' aria-label='Alert details'>"+(on?'⌄':'›')+'</button>'+time(al.t)+"</td><td class='opt wz-link'>"+agent(al.a).id+'</td><td>'+al.a+'</td>'
        +(mode==='fim'?"<td class='wz-path'>"+esc(al.fim[0])+'</td><td>'+al.fim[1]+'</td>'
          :"<td class='opt wz-link'>"+(r.m.join(', ')||'-')+'</td>'+(extra?'':"<td class='opt'>"+tactics(r.m)+'</td>')+"<td class='wz-desc'>"+esc(text(al))+'</td>')
        +(extra?'<td>'+tags(mode==='pci'?r.pci:r.gd)+'</td>':'')
        +"<td><span class='wz-lvl "+lvlCls(r.l)+"'>"+r.l+"</span></td><td class='opt wz-link'>"+al.r+'</td></tr>';
      if(on)h+="<tr><td colspan='"+cols+"'><pre class='wz-json'>"+json(al)+'</pre></td></tr>';
      al.fresh=false;
    });
    return h+'</tbody></table></div>';
  }

  /* ---------- charts ---------- */
  let plots=[];
  function niceMax(v){const p=Math.pow(10,Math.floor(Math.log10(v)));return[1,2,3,4,6,8,10].map(k=>k*p).find(k=>k>=v);}
  function legend(names,cols,vals){
    return "<ul class='wz-legend'>"+names.map((n,i)=>"<li><i style='background:"+cols[i]+"'></i>"+esc(n)+(vals?" <b>"+num(vals[i])+'</b>':'')+'</li>').join('')+'</ul>';
  }
  /* cols: [{label, v:[...]}], one stack per column */
  function stacked(kind,label,cols,names,colors){
    const max=niceMax(Math.max(...cols.map(c=>c.v.reduce((s,x)=>s+x,0)),1)),n=cols.length;
    let marks;
    if(kind==='area'){
      const base=new Array(n).fill(0),x=i=>(i/(n-1)*100).toFixed(2),y=v=>(100-v/max*100).toFixed(2);
      marks="<svg viewBox='0 0 100 100' preserveAspectRatio='none' aria-hidden='true'>"+names.map((_,s)=>{
        const lo=base.slice();cols.forEach((c,i)=>{base[i]+=c.v[s];});
        return "<polygon fill='"+colors[s]+"' points='"+base.map((v,i)=>x(i)+','+y(v)).join(' ')+' '+lo.map((v,i)=>x(i)+','+y(v)).reverse().join(' ')+"'/>"
          +"<polyline class='edge' points='"+base.map((v,i)=>x(i)+','+y(v)).join(' ')+"'/>";
      }).join('')+'</svg>';
    }else{
      marks="<div class='wz-bars'>"+cols.map(c=>"<div>"+c.v.map((v,s)=>v?"<i style='height:"+(v/max*100).toFixed(2)+'%;background:'+colors[s]+"'></i>":'').join('')+'</div>').join('')+'</div>';
    }
    plots.push({cols:cols,names:names,colors:colors,kind:kind});
    const ticks=kind==='area'?[0,6,12,18,n-1]:[0,Math.floor(n/2),n-1];
    return "<div class='wz-chart'><div class='wz-plot' role='img' aria-label='"+label+"'><div class='wz-y'><span>"+num(max)+'</span><span>'+num(max/2)+"</span><span>0</span></div><div class='wz-area' data-plot='"+(plots.length-1)+"'>"+marks+"<div class='wz-cross' hidden></div><div class='wz-tip' hidden></div></div><div class='wz-x'>"+ticks.map(i=>'<span>'+cols[i].label+'</span>').join('')+'</div></div>'+legend(names,colors)+'</div>';
  }
  function donut(names,vals,colors){
    const all=vals.reduce((s,v)=>s+v,0)||1,C=2*Math.PI*38;let at=0;
    return "<div class='wz-donut'><svg viewBox='0 0 100 100' aria-hidden='true'>"+vals.map((v,i)=>{
      const len=v/all*C,seg="<circle cx='50' cy='50' r='38' fill='none' stroke='"+colors[i]+"' stroke-width='15' stroke-dasharray='"+Math.max(len-1.2,.6).toFixed(2)+' '+C.toFixed(2)+"' stroke-dashoffset='"+(-at).toFixed(2)+"' transform='rotate(-90 50 50)'/>";
      at+=len;return v?seg:'';
    }).join('')+'</svg>'+legend(names,colors,vals)+'</div>';
  }
  function hover(el){
    const pl=plots[+el.dataset.plot],n=pl.cols.length,cross=el.querySelector('.wz-cross'),tip=el.querySelector('.wz-tip');
    el.addEventListener('pointermove',e=>{
      const b=el.getBoundingClientRect(),f=Math.min(.9999,Math.max(0,(e.clientX-b.left)/b.width));
      const i=pl.kind==='area'?Math.round(f*(n-1)):Math.floor(f*n),c=pl.cols[i];
      const at=pl.kind==='area'?i/(n-1)*100:(i+.5)/n*100;
      cross.hidden=pl.kind!=='area';cross.style.left=at+'%';
      tip.hidden=false;tip.innerHTML='<b>'+c.label+'</b>'+pl.names.map((nm,s)=>"<span><i style='background:"+pl.colors[s]+"'></i>"+esc(nm)+' <b>'+num(c.v[s])+'</b></span>').join('');
      tip.style.left=at+'%';tip.style.transform='translateX('+(at>60?'calc(-100% - 10px)':'10px')+')';
    });
    el.addEventListener('pointerleave',()=>{cross.hidden=tip.hidden=true;});
  }

  /* ---------- pages ---------- */
  function mitreTotals(){
    const t={};hours.forEach(h=>Object.entries(h.mitre).forEach(([m,n])=>{t[m]=(t[m]||0)+n;}));
    return Object.entries(t).sort((a,b)=>b[1]-a[1]);
  }
  const MODULES=[['sca','Configuration Assessment'],['malware','Malware Detection'],['fim','File Integrity Monitoring'],['th','Threat Hunting'],['vuln','Vulnerability Detection'],['mitre','MITRE ATT&amp;CK'],['pci','PCI DSS'],['gdpr','GDPR']];
  /* one line about each page; it stays in place while the page below it scrolls */
  const ABOUT={
    home:'Agents and alerts in the last 24 hours',
    th:'Alerts from all agents in the last 24 hours',
    fim:'Latest changes to monitored files',
    malware:'Alerts from VirusTotal, active response and custom ransomware rules',
    pci:'Alerts tagged with related PCI DSS requirements. Tags support an audit; they do not mean compliance',
    gdpr:'Alerts tagged with related GDPR articles. Tags support an audit; they do not mean compliance',
    vuln:'Known vulnerabilities, matched from the software inventory and public vulnerability data',
    mitre:'Alerts in the last 24 hours by technique',
    sca:'Agent settings compared with CIS benchmarks',
    agents:'Agents, their groups and status',
    rules:'Part of the ruleset used in this demo',
    status:'Wazuh server services'
  };
  const PAGES={
    home(){
      const act=AGENTS.filter(a=>a.st==='active').length,l12=sum(h=>h.l12),med=sum(h=>h.lv[2]+h.lv[3])-l12;
      return "<div class='wz-row r12'>"+panel('Agents summary',donut(['Active','Disconnected'],[act,AGENTS.length-act],['#00836f','#c0392f']))
        +panel('Last 24 hours alerts',stats([['Critical (15+)',0],['High (12 to 14)',num(l12),l12?'bad':''],['Medium (7 to 11)',num(med)],['Low (0 to 6)',num(sum(h=>h.lv[0]+h.lv[1]))]]))+'</div>'
        +panel('Modules',"<div class='wz-mods'>"+MODULES.map(m=>"<button data-page='"+m[0]+"'>"+m[1]+'</button>').join('')+'</div>');
    },
    th(){
      const l12=sum(h=>h.l12);
      /* the same totals above both tabs */
      const totals=stats([['Total',num(total()),'blue'],['Level 12 or above alerts',num(l12),l12?'bad':'blue'],['Authentication failure',num(sum(h=>h.fail)),'bad'],['Authentication success',num(sum(h=>h.ok)),'blue']]);
      if(tab==='events')return totals+panel('Security alerts',alertTable(alerts));
      const mt=mitreTotals().slice(0,5),pairs=[];
      for(let i=0;i<24;i+=2)pairs.push({label:hour(hours[i].t),v:TOP.map(a=>hours[i].ag[a.name]+hours[i+1].ag[a.name])});
      return totals
        +"<div class='wz-row r21'>"+panel('Alerts level evolution',stacked('area','Alerts per hour by rule level',hours.map(h=>({label:hour(h.t),v:h.lv})),LEVEL_NAME,LEVEL_COL))
        +panel('MITRE ATT&amp;CK',donut(mt.map(m=>TQ[m[0]][0]),mt.map(m=>m[1]),CAT),'opt')+'</div>'
        +"<div class='wz-row r12 opt'>"+panel('Top 5 agents',donut(TOP.map(a=>a.name),TOP.map(a=>sum(h=>h.ag[a.name])),CAT))
        +panel('Alerts evolution - Top 5 agents',stacked('bars','Alerts every two hours by agent',pairs,TOP.map(a=>a.name),CAT))+'</div>'
        +panel('Security alerts',alertTable(alerts.slice(0,5)));
    },
    fim(){return panel('Events',alertTable(alerts.filter(a=>a.fim),'fim'));},
    malware(){return panel('Events',alertTable(alerts.filter(a=>/virustotal|ransomware/.test(R[a.r].g))));},
    pci(){return panel('Events',alertTable(alerts.filter(a=>R[a.r].pci),'pci'));},
    gdpr(){return panel('Events',alertTable(alerts.filter(a=>R[a.r].gd),'gdpr'));},
    vuln(){
      const n=s=>VULNS.filter(v=>v[4]===s).length;
      return stats([['Critical',n('Critical'),'bad'],['High',n('High')],['Medium',n('Medium')],['Low',n('Low')]])
        +panel('Inventory',table(['Vulnerability','Package','Version','Agent','Severity','CVSS'],VULNS.map(v=>"<tr><td class='wz-link'>"+v[0]+'</td><td>'+v[1]+'</td><td>'+v[2]+'</td><td>'+v[3]+'</td><td>'+v[4]+'</td><td>'+v[5].toFixed(1)+'</td></tr>').join('')));
    },
    mitre(){
      return panel('Techniques',table(['ID','Technique','Tactic(s)','Alerts'],mitreTotals().map(m=>"<tr><td class='wz-link'>"+m[0]+'</td><td>'+TQ[m[0]][0]+'</td><td>'+TQ[m[0]][1]+'</td><td>'+num(m[1])+'</td></tr>').join('')));
    },
    sca(){
      return panel('Policies',table(['Policy','Agent','Passed','Failed','Not applicable','Score'],SCA.map(s=>'<tr><td>'+s[0]+'</td><td>'+s[1]+'</td><td>'+s[2]+'</td><td>'+s[3]+'</td><td>'+s[4]+'</td><td><b>'+Math.round(s[2]/(s[2]+s[3])*100)+'%</b></td></tr>').join('')));
    },
    agents(){
      return panel('Agents ('+AGENTS.length+')',table(['ID','Name','IP address','Group(s)','Operating system','Version','Status'],AGENTS.map(a=>'<tr><td>'+a.id+"</td><td class='wz-link'>"+a.name+'</td><td>'+a.ip+'</td><td>'+tags(a.grp)+'</td><td>'+a.os+'</td><td>'+a.ver+"</td><td><span class='wz-dot "+a.st+"'></span>"+a.st+'</td></tr>').join('')));
    },
    rules(){
      return panel("Rules <input id='wzFilter' type='search' placeholder='Filter, for example sshd' aria-label='Filter rules'>",table(['ID','Description','Groups','Level','File'],ruleRows(''),'wzRules'));
    },
    status(){
      return stats([['Events decoded (24h)','2,418,907'],['Average events per second','28'],['Alerts written (24h)',num(total())],['Cluster','Disabled']])
        +panel('Services',table(['Service','Status'],DAEMONS.map(d=>'<tr><td>'+d+"</td><td><span class='wz-dot active'></span>running</td></tr>").join('')));
    }
  };
  function ruleRows(q){
    q=q.trim().toLowerCase();
    return Object.keys(R).filter(id=>!q||(id+' '+R[id].d+' '+R[id].g).toLowerCase().includes(q))
      .map(id=>"<tr><td class='wz-link'>"+id+'</td><td>'+esc(R[id].d)+'</td><td>'+tags(R[id].g)+"</td><td><span class='wz-lvl "+lvlCls(R[id].l)+"'>"+R[id].l+'</span></td><td>'+R[id].f+'</td></tr>').join('')
      ||"<tr><td colspan='5' class='wz-empty'>No rules match your filter</td></tr>";
  }

  /* ---------- window ----------
     The window has a fixed height (demo.css). The top bar, the side menu, the line with the tabs and
     the message at the bottom stay in place; only .wz-view scrolls. */
  const NAV=[['',[['home','Overview']]],['Endpoint security',[MODULES[0],MODULES[1],MODULES[2]]],['Threat intelligence',[MODULES[3],MODULES[4],MODULES[5]]],['Security operations',[MODULES[6],MODULES[7]]],['Agents management',[['agents','Summary']]],['Server management',[['rules','Rules'],['status','Status']]]];
  const NAMES=Object.fromEntries(NAV.flatMap(g=>g[1]));NAMES.agents='Endpoints';
  app.innerHTML="<div class='wz-top'><button class='wz-burger' aria-expanded='false' aria-label='Menu'>☰</button><span class='wz-logo'>wazuh<i>.</i></span><span class='wz-crumb'></span><span class='wz-sim'>"+(sr?'Simulirani podaci':'Simulated data')+"</span><span class='wz-range'>Last 24 hours</span></div>"
    +"<div class='wz-body'><nav class='wz-nav' aria-label='Wazuh demo'>"+NAV.map(g=>(g[0]?'<p>'+g[0]+'</p>':'')+g[1].map(p=>"<button data-page='"+p[0]+"'>"+p[1]+'</button>').join('')).join('')+"</nav><div class='wz-main'><div class='wz-head'></div><div class='wz-view' tabindex='0' role='region'></div></div></div>"
    +"<p class='wz-say' id='demoStatus' role='status' lang='"+(sr?'sr-Latn':'en')+"'></p>";
  const view=app.querySelector('.wz-view'),head=app.querySelector('.wz-head'),crumb=app.querySelector('.wz-crumb'),burger=app.querySelector('.wz-burger');
  const showNav=on=>{app.classList.toggle('nav-open',on);burger.setAttribute('aria-expanded',on);};

  /* opens a page or a tab, from its top */
  function go(p,t){
    page=p;tab=t||tab;
    crumb.innerHTML=NAMES[p];view.setAttribute('aria-label',crumb.textContent);
    head.innerHTML='<p>'+ABOUT[p]+'</p>'+(p==='th'?"<div class='wz-tabs'>"+[['dash','Dashboard'],['events','Events']].map(x=>"<button data-tab='"+x[0]+"' aria-pressed='"+(tab===x[0])+"'>"+x[1]+'</button>').join('')+'</div>':'');
    app.querySelectorAll('.wz-nav button').forEach(b=>b.toggleAttribute('aria-current',b.dataset.page===p));
    showNav(false);render();view.scrollTop=0;
    if(view.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)view.animate([{opacity:.25},{opacity:1}],{duration:180,easing:'ease-out'});
  }
  /* draws the open page again, for example when a new alert arrives; the scroll position stays */
  function render(){
    plots=[];
    view.innerHTML=PAGES[page]();
    view.querySelectorAll('.wz-area').forEach(hover);
    const f=document.getElementById('wzFilter');
    if(f)f.addEventListener('input',()=>{document.getElementById('wzRules').innerHTML=ruleRows(f.value);});
  }
  burger.addEventListener('click',()=>showNav(!app.classList.contains('nav-open')));
  app.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if(d.page)go(d.page);
    else if(d.tab){go('th',d.tab);head.querySelector("[data-tab='"+tab+"']").focus({preventScroll:true});}
    else if(d.u){const u=+d.u;open.has(u)?open.delete(u):open.add(u);render();view.querySelector("[data-u='"+u+"']").focus({preventScroll:true});}
  });

  /* ---------- attacks ---------- */
  const EXE='c:\\users\\hr\\downloads\\faktura.exe';
  const ATTACKS={
    brute:{steps:[[300,{a:'web-srv02',r:5710,n:70,src:SRC_BRUTE}],[1400,{a:'web-srv02',r:5760,n:120,src:SRC_BRUTE}],[2500,{a:'web-srv02',r:5712,src:SRC_BRUTE}],[3600,{a:'web-srv02',r:5763,src:SRC_BRUTE}]],
      ar:[[4700,{a:'web-srv02',r:651,src:SRC_BRUTE}]]},
    ransom:{steps:[[300,{a:'hr-lap-07',r:554,fim:[EXE,'added']}],[1500,{a:'hr-lap-07',r:87105,d:'VirusTotal: Alert - '+EXE+' - 58 engines detected this file'}]],
      ar:[[2700,{a:'hr-lap-07',r:100092}]],
      noAr:[[2800,{a:'hr-lap-07',r:550,n:90,fim:['c:\\users\\hr\\documents\\plate_2026.xlsx','modified']}],[4000,{a:'hr-lap-07',r:100210}],[5200,{a:'hr-lap-07',r:100211}]]},
    recon:{steps:[[300,{a:'web-srv02',r:31101,n:110,src:SRC_SCAN}],[1600,{a:'web-srv02',r:31151,src:SRC_SCAN}]],
      ar:[[2800,{a:'web-srv02',r:651,src:SRC_SCAN}]]}
  };
  const status=document.getElementById('demoStatus'),arBox=document.getElementById('demoAr');
  const starts=[...document.querySelectorAll('[data-attack]')];
  const lock=on=>{running=on;starts.forEach(b=>{b.disabled=on;});arBox.disabled=on;};
  function say(t,cls){status.textContent=t;status.className='wz-say '+(cls||'');}
  function run(key){
    if(running)return;
    const at=ATTACKS[key],ar=arBox.checked,steps=at.steps.concat(ar?at.ar:at.noAr||[]);
    lock(true);say(T.run,'on');
    go('th','events');                       /* new alerts appear at the top of this list */
    if(app.getBoundingClientRect().bottom>innerHeight)app.scrollIntoView({block:'end'});
    steps.forEach(s=>timers.push(setTimeout(()=>add(Object.assign({},s[1]),true),s[0])));
    timers.push(setTimeout(()=>{lock(false);say(T[key][ar?1:0]+review,'done');},steps[steps.length-1][0]+700));
  }
  function reset(){
    timers.forEach(clearTimeout);timers=[];lock(false);
    seed();say(T.idle);go('th','dash');
  }
  starts.forEach(b=>b.addEventListener('click',()=>run(b.dataset.attack)));
  document.getElementById('demoReset').addEventListener('click',reset);
  reset();
})();
