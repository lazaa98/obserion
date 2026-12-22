/* Obserion: the flat version of the eye in the hero, for browsers without 3D (see scene3d.js).
   Blue on the left, silver on the right, as in the logo. The outer ticks are the 24 hours of the
   demo's simulated alerts, four per hour. It opens on load, blinks, and follows the pointer.
   Decorative only: the canvas is hidden from screen readers. */
(function(){
  const flatEye=()=>{
  const cv=document.getElementById('eye');
  if(!cv||!cv.getContext)return;
  const c=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOURS=[118,112,104,99,101,108,131,188,246,268,259,241,232,251,263,248,226,187,161,149,143,137,129,121];
  const TAU=Math.PI*2;
  let W=0,H=0,R=0,cx=0,cy=0,visible=true,raf=0,t0=0;
  const gaze={x:0,y:0,tx:0,ty:0};

  /* fixed pseudo-random texture, so the iris looks the same on every visit */
  const rnd=i=>{const s=Math.sin(i*127.1+3.7)*43758.5453;return s-Math.floor(s);};
  const FIBRES=Array.from({length:260},(_,i)=>({a:i/260*TAU,from:.43+rnd(i)*.05,to:.58+rnd(i+500)*.17,w:rnd(i+900)}));
  const TICKS=Array.from({length:96},(_,i)=>{
    const h=i/4,a=HOURS[Math.floor(h)],b=HOURS[(Math.floor(h)+1)%24],f=h%1;
    return{a:i/96*TAU-Math.PI/2,v:(a+(b-a)*f)/268*(.86+rnd(i+40)*.14),hot:i===37||i===38||i===57};
  });

  /* circuit traces from the logo, in iris radii around the centre */
  const TRACES=[
    {s:'l',p:[[-1.62,-1.02],[-1.3,-1.02],[-.78,-1.56],[-.42,-1.56]]},
    {s:'l',p:[[-2.02,-.72],[-2.02,-1.02],[-1.72,-1.34],[-1.36,-1.34],[-.96,-1.76],[-.16,-1.76]]},
    {s:'r',p:[[.36,1.98],[.36,1.6],[.72,1.26],[1.06,1.26],[1.6,.74]]},
    {s:'r',p:[[.86,1.98],[.86,1.68],[1.14,1.44],[1.44,1.44],[2.06,.84]]},
    {s:'r',p:[[1.34,1.9],[1.34,1.76],[1.62,1.5]]}
  ].map(t=>{
    let len=0;const seg=t.p.slice(1).map((q,i)=>{const d=Math.hypot(q[0]-t.p[i][0],q[1]-t.p[i][1]),s={at:len,d:d};len+=d;return s;});
    return Object.assign(t,{seg:seg,len:len});
  });

  function size(){
    const dpr=Math.min(2,window.devicePixelRatio||1),b=cv.getBoundingClientRect();
    if(!b.width)return;
    W=b.width;H=b.height;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
    c.setTransform(dpr,0,0,dpr,0,0);
    R=Math.min(W/4.6,H/4.1);cx=W*.485;cy=H*.485;
  }

  /* lid edges as curves; o is how far the eye is open, 0 to 1 */
  const mix=(a,b,o)=>a+(b-a)*o;
  function lid(o,edge){
    const X=v=>cx+v*R,Y=v=>cy+v*R;
    if(edge==='upOut')return[[X(-2),Y(.03)],[X(-1.05),Y(mix(.22,-1.62,o))],[X(.95),Y(mix(.22,-1.66,o))],[X(2.2),Y(.15)]];
    if(edge==='upIn') return[[X(-2),Y(.03)],[X(-.95),Y(mix(.34,-1.36,o))],[X(.85),Y(mix(.34,-1.36,o))],[X(2.2),Y(.15)]];
    if(edge==='loIn') return[[X(-1.72),Y(.14)],[X(-.82),Y(mix(.4,1.26,o))],[X(.82),Y(mix(.4,1.26,o))],[X(1.72),Y(.14)]];
    return[[X(-1.72),Y(.14)],[X(-.86),Y(mix(.6,1.52,o))],[X(.86),Y(mix(.6,1.52,o))],[X(1.72),Y(.14)]];
  }
  const go=(p,rev)=>{const q=rev?p.slice().reverse():p;c.bezierCurveTo(q[1][0],q[1][1],q[2][0],q[2][1],q[3][0],q[3][1]);};
  function band(a,b){c.beginPath();c.moveTo(a[0][0],a[0][1]);go(a);go(b,true);c.closePath();}
  function half(side,draw){
    c.save();c.beginPath();
    side<0?c.rect(0,0,cx,H):c.rect(cx,0,W-cx,H);
    c.clip();draw();c.restore();
  }
  function rays(list,r0,r1,style,width){
    c.beginPath();
    list.forEach(f=>{const s=Math.sin(f.a),k=Math.cos(f.a);c.moveTo(k*r0(f)*R,s*r0(f)*R);c.lineTo(k*r1(f)*R,s*r1(f)*R);});
    c.strokeStyle=style;c.lineWidth=width;c.stroke();
  }
  const left=f=>Math.cos(f.a)<0;

  function traces(ms,o){
    c.lineWidth=1.4;c.lineJoin='round';
    TRACES.forEach((t,n)=>{
      const col=t.s==='l'?'10,132,255':'201,206,214';
      c.beginPath();t.p.forEach((q,i)=>{const x=cx+q[0]*R,y=cy+q[1]*R;i?c.lineTo(x,y):c.moveTo(x,y);});
      c.strokeStyle='rgba('+col+','+.5*o+')';c.stroke();
      [t.p[0],t.p[t.p.length-1]].forEach(q=>{c.beginPath();c.arc(cx+q[0]*R,cy+q[1]*R,3.2,0,TAU);c.fillStyle='#030915';c.fill();c.strokeStyle='rgba('+col+','+.85*o+')';c.stroke();});
      if(still)return;
      const at=((ms/1000*.55+n*.9)%(t.len+1.6));
      if(at>t.len)return;
      const i=t.seg.findIndex(s=>at<=s.at+s.d),s=t.seg[i],f=(at-s.at)/s.d,p=t.p[i],q=t.p[i+1];
      c.beginPath();c.arc(cx+(p[0]+(q[0]-p[0])*f)*R,cy+(p[1]+(q[1]-p[1])*f)*R,2.6,0,TAU);
      c.fillStyle=t.s==='l'?'#7cc0ff':'#fff';c.fill();
    });
  }

  function draw(ms,o){
    c.clearRect(0,0,W,H);
    traces(ms,o);
    /* everything inside the opening */
    c.save();
    const a=lid(o,'upIn'),b=lid(o,'loIn');
    c.beginPath();c.moveTo(a[0][0],a[0][1]);go(a);c.lineTo(b[3][0],b[3][1]);go(b,true);c.closePath();c.clip();
    /* dark behind the iris, fading out towards the corners */
    let g=c.createRadialGradient(cx,cy,R*1.05,cx,cy,R*1.95);
    g.addColorStop(0,'#040b19');g.addColorStop(1,'rgba(4,11,25,0)');
    c.fillStyle=g;c.fillRect(0,0,W,H);
    c.translate(cx+gaze.x*R*.2,cy+gaze.y*R*.12);

    g=c.createRadialGradient(-R*.32,R*.05,R*.05,0,0,R);
    g.addColorStop(0,'#1a8bff');g.addColorStop(.45,'#0a4fae');g.addColorStop(1,'#04112a');
    c.beginPath();c.arc(0,0,R,0,TAU);c.fillStyle=g;c.fill();
    g=c.createLinearGradient(-R*.1,0,R*.75,0);
    g.addColorStop(0,'rgba(4,14,34,0)');g.addColorStop(1,'rgba(4,14,34,.82)');
    c.beginPath();c.arc(0,0,R,0,TAU);c.fillStyle=g;c.fill();

    const wave=f=>still?0:Math.sin(ms/1400+f.a*5)*.012;
    rays(FIBRES.filter(left),f=>f.from,f=>f.to+wave(f),'rgba(124,192,255,.5)',1.1);
    rays(FIBRES.filter(f=>!left(f)),f=>f.from,f=>f.to+wave(f),'rgba(214,222,233,.34)',1.1);

    /* slow rings */
    c.lineWidth=1.6;
    const spin=still?.6:ms/9000;
    [[.765,0,1.3],[.765,2.1,1.2],[.765,4.1,1.5]].forEach(s=>{c.beginPath();c.arc(0,0,s[0]*R,s[1]+spin,s[1]+s[2]+spin);c.strokeStyle='rgba(108,178,255,.75)';c.stroke();});
    c.beginPath();c.arc(0,0,R*.985,0,TAU);c.strokeStyle='rgba(108,178,255,.55)';c.lineWidth=1.4;c.stroke();

    /* 24 hours of alerts */
    const r0=()=>.805,r1=f=>.82+f.v*.14;
    rays(TICKS.filter(f=>left(f)&&!f.hot),r0,r1,'#4da6ff',2.1);
    rays(TICKS.filter(f=>!left(f)&&!f.hot),r0,r1,'#d9dfe7',2.1);
    rays(TICKS.filter(f=>f.hot),r0,()=>.965,'#ff8a3d',2.6);

    /* pupil and the light in it */
    g=c.createRadialGradient(0,0,R*.1,0,0,R*.42);
    g.addColorStop(0,'#01030a');g.addColorStop(.86,'#01030a');g.addColorStop(1,'rgba(1,3,10,0)');
    c.beginPath();c.arc(0,0,R*.42,0,TAU);c.fillStyle=g;c.fill();
    c.beginPath();c.arc(R*.1-gaze.x*R*.05,-R*.2-gaze.y*R*.03,R*.085,0,TAU);c.fillStyle='#fff';c.fill();
    c.setTransform(1,0,0,1,0,0);
    const dpr=cv.width/W;c.scale(dpr,dpr);

    /* shadow of the upper lid */
    g=c.createLinearGradient(0,cy-R*1.1,0,cy-R*.4);
    g.addColorStop(0,'rgba(1,4,12,.75)');g.addColorStop(1,'rgba(1,4,12,0)');
    c.fillStyle=g;c.fillRect(0,0,W,H);
    c.restore();

    /* lids */
    const blue=c.createLinearGradient(cx-2*R,0,cx,0);blue.addColorStop(0,'#0a55c4');blue.addColorStop(1,'#1e90ff');
    const silver=c.createLinearGradient(cx,0,cx+2.2*R,0);silver.addColorStop(0,'#fbfcfe');silver.addColorStop(1,'#9ea8b6');
    const up=()=>{band(lid(o,'upOut'),lid(o,'upIn'));};
    half(-1,()=>{up();c.fillStyle=blue;c.fill();});
    half(1,()=>{up();c.fillStyle=silver;c.fill();});
    const lo=c.createLinearGradient(cx-1.72*R,0,cx+1.72*R,0);lo.addColorStop(0,'#eef1f5');lo.addColorStop(.6,'#c3cad4');lo.addColorStop(1,'#f4f6f9');
    band(lid(o,'loIn'),lid(o,'loOut'));c.fillStyle=lo;c.fill();
  }

  const ease=x=>1-Math.pow(1-x,3);
  function openness(ms){
    if(still)return 1;
    const start=Math.min(1,Math.max(0,(ms-250)/1300));
    if(start<1)return ease(start);
    const b=(ms-4200)%8200;                      /* a blink every 8 seconds */
    return b>=0&&b<260?Math.abs(b-130)/130:1;
  }
  function frame(now){
    raf=0;if(!visible)return;
    t0=t0||now;
    gaze.x+=(gaze.tx-gaze.x)*.07;gaze.y+=(gaze.ty-gaze.y)*.07;
    draw(now-t0,openness(now-t0));
    if(!still)raf=requestAnimationFrame(frame);
  }
  const start=()=>{if(!raf)raf=requestAnimationFrame(frame);};

  size();start();
  new ResizeObserver(()=>{size();start();}).observe(cv);
  new IntersectionObserver(e=>{visible=e[e.length-1].isIntersecting;if(visible)start();}).observe(cv);
  if(!still)addEventListener('pointermove',e=>{
    const b=cv.getBoundingClientRect(),dx=e.clientX-b.left-cx,dy=e.clientY-b.top-cy,d=Math.hypot(dx,dy)||1,k=Math.min(1,d/420);
    gaze.tx=dx/d*k;gaze.ty=dy/d*k;
  },{passive:true});
  };
  /* now, or later if the 3D graphics fail while the page is open */
  if(document.documentElement.classList.contains('no-3d'))flatEye();else document.addEventListener('no-3d',flatEye,{once:true});
})();
