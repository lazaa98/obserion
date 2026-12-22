/* Obserion: the 3D models on the page, in plain WebGL without a library.
   <canvas data-3d="name"> marks a model. One hidden WebGL canvas draws them in turn and each picture is
   copied to its own canvas. Only models on screen are drawn, and with "reduce motion" they stand still.
   Without working 3D graphics the page gets the class no-3d: eye.js then draws a flat eye and the rest is hidden. */
(function(){
  const nodes=[...document.querySelectorAll('canvas[data-3d]')];
  if(!nodes.length)return;
  const glc=document.createElement('canvas');
  const gl=glc.getContext('webgl',{alpha:true,antialias:true,stencil:true,premultipliedAlpha:true,failIfMajorPerformanceCaveat:true});
  const flat=()=>{document.documentElement.classList.add('no-3d');document.dispatchEvent(new Event('no-3d'));};
  if(!gl||gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT).precision<23){flat();return;}
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU=Math.PI*2,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
  const rnd=i=>{const s=Math.sin(i*127.1+3.7)*43758.5453;return s-Math.floor(s);};
  const rgb=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));

  /* ---------- matrices, column by column ---------- */
  const mul=(...m)=>m.reduce((a,b)=>{const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;});
  const T=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1];
  const S=(x,y=x,z=x)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1];
  const RX=a=>{const s=Math.sin(a),c=Math.cos(a);return[1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1];};
  const RY=a=>{const s=Math.sin(a),c=Math.cos(a);return[c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1];};
  const RZ=a=>{const s=Math.sin(a),c=Math.cos(a);return[c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1];};
  const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  /* halfW and halfH are what the camera must show at the point it looks at */
  function camera(eye,at,halfW,halfH,aspect){
    const f=norm(at.map((v,i)=>v-eye[i])),s=norm(cross(f,[0,1,0])),u=cross(s,f),d=Math.hypot(...at.map((v,i)=>v-eye[i]));
    const half=Math.max(halfH,halfW/aspect)/d,n=.5,z=60;
    return{eye:eye,vp:mul([1/(half*aspect),0,0,0,0,1/half,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0],
      [s[0],u[0],-f[0],0,s[1],u[1],-f[1],0,s[2],u[2],-f[2],0,-dot(s,eye),-dot(u,eye),dot(f,eye),1])};
  }

  /* ---------- shapes: v holds position and normal, i the triangles ---------- */
  const grid=(rows,cols,at)=>{
    const v=[],i=[];
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)v.push(...at(r,c));
    for(let r=0;r<rows-1;r++)for(let c=0;c<cols-1;c++){const a=r*cols+c;i.push(a,a+1,a+cols,a+1,a+cols+1,a+cols);}
    return{v:new Float32Array(v),i:new Uint16Array(i)};
  };
  function merge(list){
    const v=[],i=[];
    list.forEach(m=>{const at=v.length/6;for(const x of m.v)v.push(x);for(const x of m.i)i.push(x+at);});
    return{v:new Float32Array(v),i:new Uint16Array(i)};
  }
  function place(m,M){
    const v=new Float32Array(m.v.length);
    for(let k=0;k<v.length;k+=6)for(let r=0;r<3;r++){
      v[k+r]=M[r]*m.v[k]+M[4+r]*m.v[k+1]+M[8+r]*m.v[k+2]+M[12+r];
      v[k+3+r]=M[r]*m.v[k+3]+M[4+r]*m.v[k+4]+M[8+r]*m.v[k+5];
    }
    return{v:v,i:m.i};
  }
  function rbox(w,h,d,r,k=4){
    const half=[w/2,h/2,d/2],faces=[];
    r=Math.min(r,...half);
    const line=H=>{const a=H-r,o=[];for(let j=0;j<=k;j++)o.push(-a-r*Math.tan(Math.PI/4*(1-j/k)));for(let j=0;j<=k;j++)o.push(a+r*Math.tan(Math.PI/4*j/k));return o;};
    for(let ax=0;ax<3;ax++)for(const sg of[-1,1]){
      const u=(ax+1)%3,w2=(ax+2)%3,U=line(half[u]),V=line(half[w2]);
      faces.push(grid(U.length,V.length,(a,b)=>{
        const p=[0,0,0],q=[0,0,0];
        p[u]=U[a];p[w2]=V[b];p[ax]=sg*half[ax];
        for(let c=0;c<3;c++)q[c]=clamp(p[c],-(half[c]-r),half[c]-r);
        const n=norm(p.map((x,c)=>x-q[c]));
        return[...q.map((x,c)=>x+n[c]*r),...n];
      }));
    }
    return merge(faces);
  }
  const sphere=(R,a=24,b=36)=>grid(a+1,b+1,(r,c)=>{const t=r/a*Math.PI,p=c/b*TAU,n=[Math.sin(t)*Math.cos(p),Math.cos(t),Math.sin(t)*Math.sin(p)];return[...n.map(x=>x*R),...n];});
  const torus=(R,q,a=96,b=20)=>grid(a+1,b+1,(r,c)=>{const t=r/a*TAU,p=c/b*TAU,n=[Math.cos(p)*Math.cos(t),Math.cos(p)*Math.sin(t),Math.sin(p)];return[R*Math.cos(t)+q*n[0],R*Math.sin(t)+q*n[1],q*n[2],...n];});
  function tube(a,b,q){
    const f=norm([b[0]-a[0],b[1]-a[1],0]),s=[-f[1],f[0],0];
    return grid(2,11,(r,c)=>{const t=c/10*TAU,e=r?b:a,n=[s[0]*Math.cos(t),s[1]*Math.cos(t),Math.sin(t)];return[e[0]+n[0]*q,e[1]+n[1]*q,n[2]*q,...n];});
  }
  const quad=grid(2,2,(r,c)=>[c*2-1,r*2-1,0,0,0,1]);

  /* ---------- shader: soft studio light, plus the eyeball ---------- */
  const VS='attribute vec3 aP,aN;uniform mat4 uVP,uM;uniform vec3 uS;varying vec3 vN,vW,vL;'+
    'void main(){vec4 w=uM*vec4(aP*uS,1.);vW=w.xyz;vL=aP;vN=(uM*vec4(aN/uS,0.)).xyz;gl_Position=uVP*w;}';
  const FS=`precision highp float;
varying vec3 vN,vW,vL;
uniform vec3 uEye,uC,uC2,uLocal;
uniform float uMetal,uGloss,uAlpha,uAmb,uSweep,uPupil,uLid;
uniform int uMode;
const vec3 K=vec3(-.443,.689,.574);
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float lamp(vec3 d,vec3 l,float w,float h,float s){
  vec3 a=normalize(cross(vec3(0,1,0),l)),b=cross(l,a);
  return step(0.,dot(d,l))*(1.-smoothstep(w-s,w+s,abs(dot(d,a))))*(1.-smoothstep(h-s,h+s,abs(dot(d,b))));}
vec3 room(vec3 d){
  float s=mix(.5,.05,uGloss);
  vec3 c=mix(vec3(.02,.035,.08),vec3(.2,.31,.5),smoothstep(-.6,1.,d.y))*mix(1.,1.7,uAmb-.5);
  c+=lamp(d,K,.42,.26,s)*vec3(1.9);
  c+=lamp(d,normalize(vec3(.88,.12,.3)),.16,.62,s)*vec3(.5,.8,1.35);
  c+=lamp(d,normalize(vec3(.1,-.8,.5)),.6,.14,s)*vec3(.2,.32,.5);
  return c;}
void main(){
  if(uMode==3){float q=max(0.,1.-dot(vL.xy,vL.xy));float a=uAlpha*q*q;gl_FragColor=vec4(pow(uC,vec3(1./2.2))*a,a);return;}
  if(uMode==4){gl_FragColor=vec4(pow(uC,vec3(1./2.2))*uAlpha,uAlpha);return;}
  vec3 n=normalize(vN),v=normalize(uEye-vW),r=reflect(-v,n),col=uC,glow=vec3(0.);
  float nv=max(dot(n,v),0.),metal=uMetal;
  if(uMode==1||uMode==5)col=mix(uC,uC2,smoothstep(-.012,.012,vL.x));
  if(uMode==5){float a=fract((atan(vL.y,vL.x)-uSweep)/6.28318);glow=col*pow(a,9.)*2.2;}
  if(uMode==2){
    vec3 rd=refract(normalize(vL-uLocal),normalize(vL),.746);
    vec2 q=(vL+rd*((1.-vL.z)/min(rd.z,-.05))).xy;
    float R=vL.z<.8?2.:length(q);
    vec2 cs=q/max(R,.001);
    float fib=noise(vec3(cs*13.,R*2.2))*.45+noise(vec3(cs*34.,R*3.5))*.55;
    float crown=smoothstep(.17,.0,abs(R-uPupil-.12-.05*fib));
    vec3 blue=mix(vec3(.003,.045,.24),vec3(.05,.42,1.),fib)+crown*vec3(.06,.4,.9);
    vec3 silver=mix(vec3(.02,.05,.12),vec3(.5,.62,.8),fib)+crown*vec3(.4,.5,.62);
    vec3 iris=mix(blue,silver,smoothstep(-.1,.3,q.x)*.72);
    iris*=.55+.95*smoothstep(-.5,.75,dot(cs*R,vec2(.55,-.83)));
    iris*=smoothstep(uPupil-.015,uPupil+.03,R)*(1.-smoothstep(.62,.77,R));
    col=vec3(.004,.009,.026);
    glow=iris*1.25*(1.-.85*smoothstep(uLid-.55,uLid-.02,vW.y));
    metal=0.;
  }
  float dif=max(dot(n,K),0.)*.95+max(dot(n,vec3(.85,.1,.5)),0.)*.22;
  vec3 amb=mix(vec3(.12,.15,.24),vec3(.55,.58,.65),n.y*.5+.5)*uAmb;
  vec3 F=mix(vec3(.045),col,metal);F+=(1.-F)*pow(1.-nv,5.)*mix(.5,1.,uGloss);
  vec3 c=col*(dif+amb)*(1.-.7*metal)+room(r)*F*(1.+.5*metal)+glow;
  if(uMode==2){
    float lampS=lamp(r,K,.42,.26,.06),rim=lamp(r,normalize(vec3(.88,.12,.3)),.2,.7,.2);
    c=col*.3+glow+vec3(.55,.75,1.)*(lampS*.17+rim*.10)+vec3(.008,.045,.13)*pow(1.-nv,2.5);
    c=mix(vec3(.0012,.0032,.0095),c,smoothstep(.06,.5,nv));
    c+=vec3(1.5)*smoothstep(.9925,.9950,dot(normalize(mix(n,normalize(vL),.75)),normalize(vec3(-.10,.24,1.))));}
  c=c/(1.+max(0.,max(c.r,max(c.g,c.b))-.82)*.6);
  gl_FragColor=vec4(pow(c,vec3(1./2.2))*uAlpha,uAlpha);
}`;
  let U,meshes=new Set();
  function setup(){
    const p=gl.createProgram();
    [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]].forEach(s=>{
      const o=gl.createShader(s[0]);gl.shaderSource(o,s[1]);gl.compileShader(o);
      if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(p,o);
    });
    gl.bindAttribLocation(p,0,'aP');gl.bindAttribLocation(p,1,'aN');
    gl.linkProgram(p);gl.useProgram(p);
    U={};['uVP','uM','uS','uEye','uC','uC2','uLocal','uMetal','uGloss','uAlpha','uAmb','uSweep','uPupil','uLid','uMode'].forEach(k=>U[k]=gl.getUniformLocation(p,k));
    gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.enable(gl.SCISSOR_TEST);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
    meshes.forEach(m=>{m.vb=null;});
  }
  function draw(m,M,o={}){
    if(!m.vb||m.dirty){
      if(!m.vb){m.vb=gl.createBuffer();m.ib=gl.createBuffer();meshes.add(m);}
      gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.bufferData(gl.ARRAY_BUFFER,m.v,gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.i,gl.STATIC_DRAW);
      m.dirty=false;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
    gl.uniformMatrix4fv(U.uM,false,M);
    gl.uniform3fv(U.uS,o.s||[1,1,1]);gl.uniform3fv(U.uC,o.c||[1,1,1]);gl.uniform3fv(U.uC2,o.c2||[1,1,1]);
    gl.uniform1f(U.uMetal,o.metal||0);gl.uniform1f(U.uGloss,o.gloss===undefined?.8:o.gloss);
    gl.uniform1f(U.uAlpha,o.a===undefined?1:o.a);gl.uniform1i(U.uMode,o.mode||0);
    gl.drawElements(gl.TRIANGLES,m.i.length,gl.UNSIGNED_SHORT,0);
  }
  function view(cam,amb){gl.uniformMatrix4fv(U.uVP,false,cam.vp);gl.uniform3fv(U.uEye,cam.eye);gl.uniform1f(U.uAmb,amb);}
  function shadow(M,a,c){gl.depthMask(false);draw(quad,M,{mode:3,a:a,c:c||C.night});gl.depthMask(true);}

  const C={blue:rgb('#1272ee'),sky:rgb('#5fb0ff'),silver:rgb('#e6ebf2'),steel:rgb('#aeb9c8'),pale:rgb('#dde5ef'),navy:rgb('#14294d'),night:rgb('#04102a'),amber:rgb('#ff8f3f'),white:[1,1,1],green:rgb('#58e0a5'),off:rgb('#54719c')};

  /* ---------- the eye from the logo ---------- */
  const HOURS=[118,112,104,99,101,108,131,188,246,268,259,241,232,251,263,248,226,187,161,149,143,137,129,121];
  const HOT=[37,38,57],ball=sphere(1.35,48,64),bead=sphere(1,16,22);
  const bars=hot=>merge(Array.from({length:96},(_,i)=>i).filter(i=>HOT.includes(i)===hot).map(i=>{
    const h=i/4,a=HOURS[Math.floor(h)],b=HOURS[(Math.floor(h)+1)%24],len=hot?.17:.05+(a+(b-a)*(h%1))/268*.1;
    return place(rbox(.027,len,.03,.013,2),mul(RZ(-i/96*TAU),T(0,.83+len/2,0)));
  }));
  const ticks=bars(false),hotTicks=bars(true),ringThin=torus(.8,.007,120,8);
  const TRACES=[
    {l:1,p:[[-1.62,-1.02],[-1.3,-1.02],[-.78,-1.56],[-.42,-1.56]]},
    {l:1,p:[[-2.02,-.72],[-2.02,-1.02],[-1.72,-1.34],[-1.36,-1.34],[-.96,-1.76],[-.16,-1.76]]},
    {l:0,p:[[.36,1.98],[.36,1.6],[.72,1.26],[1.06,1.26],[1.6,.74]]},
    {l:0,p:[[.86,1.98],[.86,1.68],[1.14,1.44],[1.44,1.44],[2.06,.84]]},
    {l:0,p:[[1.34,1.9],[1.34,1.76],[1.62,1.5]]}
  ].map(t=>{
    const p=t.p.map(q=>[q[0],-q[1],0]),parts=[];let len=0;const seg=[];
    p.slice(1).forEach((q,i)=>{const d=Math.hypot(q[0]-p[i][0],q[1]-p[i][1]);seg.push([len,d]);len+=d;parts.push(tube(p[i],q,.017));});
    p.forEach((q,i)=>parts.push(place(sphere(i&&i<p.length-1?.017:.05,10,14),T(...q))));
    return{l:t.l,p:p,seg:seg,len:len,m:merge(parts)};
  });

  const bez=(p,t)=>{const u=1-t,a=u*u*u,b=3*u*u*t,c=3*u*t*t,d=t*t*t;return[0,1].map(k=>a*p[0][k]+b*p[1][k]+c*p[2][k]+d*p[3][k]);};
  function lids(o){
    const up1=[[-2.04,-.05],[-1.05,mix(.12,1.76,o)],[.95,mix(.12,1.8,o)],[2.24,-.17]],up2=[[-2.04,-.05],[-.95,mix(-.42,1.36,o)],[.85,mix(-.42,1.36,o)],[2.24,-.17]];
    const lo1=[[-1.74,-.16],[-.82,mix(-.3,-1.28,o)],[.82,mix(-.3,-1.28,o)],[1.74,-.16]],lo2=[[-1.74,-.16],[-.86,mix(-.84,-1.62,o)],[.86,mix(-.84,-1.62,o)],[1.74,-.16]];
    const N=72,M=20,curve=(a,b,t)=>{const p=bez(a,t),q=bez(b,t),x=(p[0]+q[0])/2,y=(p[1]+q[1])/2;return{x:x,y:y,z:.5-.2*x*x,dx:(p[0]-q[0])/2,dy:(p[1]-q[1])/2};};
    const lid=(a,b)=>{
      const at=(i,j)=>{const c=curve(a,b,mix(.002,.998,clamp(i/N,0,1))),w=Math.hypot(c.dx,c.dy),f=j/M*TAU,k=Math.cos(f);return[c.x+c.dx*k,c.y+c.dy*k,c.z+(w*.8+.012)*Math.sin(f)];};
      return grid(N+1,M+1,(i,j)=>{
        const p=at(i,j),e=1e-2,a1=at(i-e*20,j),a2=at(i+e*20,j),b1=at(i,j-e*20),b2=at(i,j+e*20);
        let n=norm(cross([0,1,2].map(k=>a2[k]-a1[k]),[0,1,2].map(k=>b2[k]-b1[k])));
        const c=curve(a,b,i/N);if(dot(n,[p[0]-c.x,p[1]-c.y,p[2]-c.z])<0)n=n.map(x=>-x);
        return[...p,...n];
      });
    };
    const gap=grid(49,2,(r,c)=>{const q=c?curve(lo1,lo2,r/48):curve(up1,up2,r/48);return[q.x,q.y,q.z,0,0,1];});
    return{up:lid(up1,up2),lo:lid(lo1,lo2),gap:gap,top:curve(up1,up2,.5).y};
  }
  function eye(s,t,open,small){
    const key=Math.round(open*200)/200;
    if(s.lidAt!==key){
      const m=lids(key);
      if(!s.lid)s.lid=m;else{['up','lo','gap'].forEach(k=>{s.lid[k].v=m[k].v;s.lid[k].dirty=true;});s.lid.top=m.top;}
      s.lidAt=key;
    }
    const cam=camera([0,0,9],[0,0,0],small?2.45:2.42,small?1.45:2.16,s.w/s.h);
    view(cam,.75);
    const G=mul(RY(s.gx*.3),RX(s.gy*.2),T(0,small?.05:Math.sin(t*.9)*.035,0));
    if(!small)TRACES.forEach((r,n)=>{
      const D=mul(G,T(0,0,-.35));
      draw(r.m,D,{c:r.l?C.blue:C.steel,metal:.55,gloss:.6});
      if(still)return;
      const at=(t*.55+n*.9)%(r.len+1.6);if(at>r.len)return;
      const i=r.seg.findIndex(q=>at<=q[0]+q[1]),f=(at-r.seg[i][0])/r.seg[i][1],p=r.p[i],q=r.p[i+1];
      draw(bead,mul(D,T(mix(p[0],q[0],f),mix(p[1],q[1],f),0),S(.05)),{mode:4,c:r.l?C.sky:C.white});
    });
    /* what is inside the opening shows only between the lids */
    if(open>.05){
    gl.enable(gl.STENCIL_TEST);gl.stencilFunc(gl.ALWAYS,1,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);
    gl.colorMask(false,false,false,false);gl.depthMask(false);gl.disable(gl.DEPTH_TEST);
    draw(s.lid.gap,G,{mode:4});
    gl.colorMask(true,true,true,true);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
    gl.stencilFunc(gl.EQUAL,1,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP);
    shadow(mul(G,T(0,-.05,-.9),S(2.5,1.9,1)),.96,rgb('#030a18'));
    const B=mul(G,T(0,0,-.75),RY(s.gx*.3),RX(s.gy*.25)),d=[0,1,2].map(k=>cam.eye[k]-B[12+k]);
    gl.uniform3fv(U.uLocal,[0,1,2].map(k=>B[k*4]*d[0]+B[k*4+1]*d[1]+B[k*4+2]*d[2]));
    gl.uniform1f(U.uPupil,.31+Math.sin(t*.7)*.018);gl.uniform1f(U.uLid,s.lid.top);
    draw(ball,B,{mode:2,gloss:.95});
    gl.uniform1f(U.uSweep,-t*.8);
    const Q=mul(G,T(0,0,-.75),RY(s.gx*.2),RX(s.gy*.17),T(0,0,1.21));
    draw(ticks,Q,{mode:5,c:C.blue,c2:C.silver,metal:.3,gloss:.7});
    draw(hotTicks,Q,{c:C.amber,metal:.1,gloss:.7});
    draw(ringThin,Q,{c:C.sky,metal:.4});
    gl.disable(gl.STENCIL_TEST);
    }
    draw(s.lid.lo,G,{c:C.silver,metal:.72,gloss:.72});
    draw(s.lid.up,G,{mode:1,c:C.blue,c2:C.silver,metal:.66,gloss:.72});
  }
  function blink(t){
    if(still)return 1;
    const a=clamp((t-.25)/1.3,0,1);if(a<1)return 1-Math.pow(1-a,3);
    const b=(t-4.2)%8.2;return b>=0&&b<.26?Math.abs(b-.13)/.13:1;
  }

  /* ---------- the other models ---------- */
  const cube=rbox(.8,.8,.8,.2,4),tray=rbox(10.7,.3,5.7,.15,5);
  const unit=rbox(2.1,.44,1.5,.17,5),slot=rbox(.82,.07,.05,.025,3),foot=rbox(2.4,.16,1.8,.08,4);
  const lapBase=rbox(1.9,.11,1.24,.055,4),lapLid=rbox(1.9,1.2,.09,.045,4),lapScreen=rbox(1.72,1.02,.03,.015,3),keys=rbox(1.5,.03,.56,.015,3);
  const tower=rbox(.66,1.42,1.05,.15,4),wall=rbox(1.2,.32,.82,.12,4),line=rbox(.62,.075,.03,.015,3);
  const dial=torus(1.62,.075,120,22),hourBar=rbox(.12,.34,.12,.06,4);
  const board=rbox(1.95,2.5,.16,.08,4),paper=rbox(1.66,2.08,.05,.02,3),clip=rbox(.72,.24,.24,.1,4),entry=rbox(.86,.085,.04,.02,3);
  const brick=rbox(.84,.4,.46,.1,4),halfBrick=rbox(.4,.4,.46,.1,4);
  const led=(M,on,c)=>draw(bead,mul(M,S(.036)),{mode:4,c:on?c||C.sky:C.off});

  function stack(t,n,M,dark){
    for(let k=0;k<n;k++){
      const y=k*.56+Math.sin(t*1.3-k*.7)*.03,D=mul(M,T(0,y,0));
      draw(unit,D,{c:dark?C.steel:C.silver,metal:.42,gloss:.68});
      draw(slot,mul(D,T(-.42,0,.752)),{mode:4,c:C.blue});
      for(let q=0;q<4;q++)led(mul(D,T(.3+q*.17,0,.755)),still||Math.sin(t*(2.1+rnd(k*4+q)*3.4)+q*2+k)>-.35,q===3?C.green:C.sky);
    }
  }
  const scenes={
    eye:(s,t)=>eye(s,t,blink(t)),
    /* in the connection diagram it is open while the connection is on and closed when it is off */
    watch(s,t){
      const w=s.cv.closest('#where')&&document.getElementById('wireSwitch'),on=!w||w.getAttribute('aria-checked')==='true'?1:0;
      s.o=s.o===undefined||still?on:s.o+(on-s.o)*.14;
      eye(s,t,s.o>.98?blink(t+3):s.o,true);
    },
    /* one block per device, following the slider in the price calculator */
    devices(s,t){
      const n=Math.min(50,+document.getElementById('devices').value);
      s.up=s.up||Array(50).fill(0);s.vel=s.vel||Array(50).fill(0);
      view(camera([0,8.6,10.4],[0,-.05,.25],7,4.1,s.w/s.h),1.15);
      const G=mul(RX(s.gy*.08),RY(-.42+s.gx*.22+Math.sin(t*.4)*.03));
      shadow(mul(G,T(.15,-.62,.45),RX(-Math.PI/2),S(6.7,4.2,1)),.42);
      draw(tray,mul(G,T(0,-.34,0)),{c:C.silver,metal:.2,gloss:.55});
      for(let i=0;i<50;i++){
        const x=i%10,z=Math.floor(i/10),goal=i<n?1:.13;
        if(still)s.up[i]=goal;
        else{s.vel[i]=(s.vel[i]+(goal-s.up[i])*(.09+rnd(i)*.07))*.76;s.up[i]=Math.max(.08,s.up[i]+s.vel[i]);}
        const h=s.up[i],k=clamp((h-.2)/.5,0,1),lift=k*(still?0:Math.sin(t*1.5-x*.55-z*.8)*.035+.035);
        draw(cube,mul(G,T((x-4.5)*1.02,-.19+.4*h+lift,(z-2)*1.02)),{s:[1,h,1],c:C.pale.map((v,q)=>mix(v,C.blue[q],k)),metal:.12*k,gloss:.78});
        if(k>.6)led(mul(G,T((x-4.5)*1.02+.2,-.19+.8*h+lift+.005,(z-2)*1.02+.2)),true,Math.sin(t*(1.6+rnd(i)*3)+i)>-.5?C.white:C.sky);
      }
    },
    clients(s,t){
      view(camera([0,2.5,7.2],[0,.6,0],2.3,1.2,s.w/s.h),.95);
      const G=mul(RX(s.gy*.1),RY(-.38+s.gx*.35+Math.sin(t*.6)*.05)),L=mul(G,T(-.75,.06,.3));
      shadow(mul(G,T(0,-.06,.1),RX(-Math.PI/2),S(2.2,1.35,1)),.7,[0,0,.004]);
      draw(lapBase,L,{c:C.silver,metal:.5,gloss:.7});
      draw(keys,mul(L,T(0,.05,-.1)),{c:C.navy,gloss:.4});
      const H=mul(L,T(0,.05,-.6),RX(-.26),T(0,.6,0));
      draw(lapLid,H,{c:C.silver,metal:.5,gloss:.7});
      draw(lapScreen,mul(H,T(0,0,.04)),{c:C.blue,gloss:.95});
      for(let q=0;q<3;q++)draw(line,mul(H,T(-.42+q*.06*(q%2),.24-q*.2,.062)),{mode:4,c:q?C.sky:C.white,s:[1-.2*q+(still?0:Math.sin(t*1.1+q)*.12),1,1]});
      const W=mul(G,T(1.05,.71,-.35));
      draw(tower,W,{c:C.steel,metal:.42,gloss:.68});
      draw(slot,mul(W,T(0,.45,.525),S(.5,1,1)),{mode:4,c:C.blue});
      for(let q=0;q<3;q++)led(mul(W,T(-.14+q*.14,.24,.527)),still||Math.sin(t*(2+q)+q)>-.3,q?C.sky:C.green);
      const F=mul(G,T(1.0,.16,.85));
      draw(wall,F,{c:C.amber,metal:.12,gloss:.7});
      for(let q=0;q<4;q++)led(mul(F,T(-.33+q*.17,0,.412)),still||Math.sin(t*(3+q)+q*3)>-.2,C.white);
    },
    /* Assess: a checklist that fills in; one item turns out to be a finding */
    checklist(s,t){
      view(camera([0,.7,8],[0,.04,0],1.75,1.42,s.w/s.h),1);
      const G=mul(RX(-.12+s.gy*.12),RY(-.42+s.gx*.35+Math.sin(t*.6)*.05)),u=still?9:t%10;
      shadow(mul(G,T(.1,-.16,-.5),S(1.5,1.75,1)),.6,[0,0,.004]);
      draw(board,G,{c:C.steel,metal:.5,gloss:.68});
      draw(paper,mul(G,T(0,-.08,.1)),{c:C.pale,gloss:.35});
      draw(clip,mul(G,T(0,1.17,.12)),{c:C.blue,metal:.4,gloss:.8});
      for(let i=0;i<4;i++){
        const k=clamp((u-.8-i*.9)*2.4,0,1)*(still?1:1-clamp((u-9.3)/.6,0,1)),D=mul(G,T(0,.6-i*.46,.14));
        draw(bead,mul(D,T(-.52,0,.02),S(.11+.045*k)),{c:C.steel.map((v,q)=>mix(v,(i===2?C.amber:C.blue)[q],k)),metal:.15,gloss:.85});
        draw(entry,mul(D,T(.2-(i%2)*.06,0,0)),{s:[1-(i%2)*.14,1,1],c:C.off.map((v,q)=>mix(v,C.navy[q],k)),gloss:.5});
      }
    },
    /* Protect: a wall; what does not belong bounces off it */
    bricks(s,t){
      view(camera([0,1.5,8],[.1,.02,.2],1.95,1.35,s.w/s.h),.95);
      const G=mul(RX(.06+s.gy*.1),RY(-.62+s.gx*.35+Math.sin(t*.55)*.05)),u=still?.62:(t*.34)%1,near=1-Math.min(1,Math.abs(u-.5)*9);
      shadow(mul(G,T(.1,-1.0,.3),RX(-Math.PI/2),S(2,1.3,1)),.7,[0,0,.004]);
      for(let r=0;r<4;r++){
        const y=-.72+r*.46,odd=r%2,row=odd?[[-1.1,1],[-.44,0],[.44,0],[1.1,1]]:[[-.88,0],[0,0],[.88,0]];
        row.forEach((b,i)=>{
          const hit=r===2&&i===1&&!still?near:0,blue=(r*3+i)%4===1;
          draw(b[1]?halfBrick:brick,mul(G,T(b[0],y,-.09*hit)),{c:(blue?C.blue:C.silver).map((v,q)=>mix(v,C.sky[q],hit*.8)),metal:.4,gloss:.7});
        });
      }
      const z=u<.5?mix(3,.36,Math.pow(u*2,1.2)):mix(.36,2.6,(u-.5)*2),y=u<.5?.2:.2+Math.sin((u-.5)*2*Math.PI)*.42;
      draw(bead,mul(G,T(u<.5?0:(u-.5)*1.1,y,z),S(.15*clamp(Math.min(u,1-u)*9,0,1)+.001)),{c:C.amber,metal:.1,gloss:.85});
    },
    server(s,t){
      view(camera([0,2.6,7.4],[0,.52,0],1.8,1.3,s.w/s.h),.95);
      const G=mul(RX(s.gy*.1),RY(.48+s.gx*.35+Math.sin(t*.6)*.07));
      shadow(mul(G,T(0,-.24,.1),RX(-Math.PI/2),S(1.65,1.25,1)),.75,[0,0,.004]);
      stack(t,3,mul(G,T(0,.06,0)),true);
    },
    /* server sizes: the bigger one has twice the processors and disk, so twice the stack */
    rack(s,t){
      const n=+s.cv.dataset.units||2;
      view(camera([0,3.1,8],[0,.66,0],1.78,1.7,s.w/s.h),1.15);
      const G=mul(RX(s.gy*.1),RY(-.55+s.gx*.4+Math.sin(t*.5+n)*.06));
      shadow(mul(G,T(.1,-.42,.15),RX(-Math.PI/2),S(1.9,1.4,1)),.55);
      draw(foot,mul(G,T(0,-.3,0)),{c:C.blue,metal:.3,gloss:.75});
      stack(t,n,mul(G,T(0,.05,0)),false);
    },
    /* 24 hours, filling up one by one */
    clock(s,t){
      view(camera([0,0,9],[0,0,0],1.95,1.95,s.w/s.h),1.15);
      const G=mul(RY(-.3+s.gx*.4+Math.sin(t*.5)*.05),RX(.2+s.gy*.3)),at=still?24:clamp((t%11)/8,0,1)*24;
      shadow(mul(T(.08,-.34,-1.2),S(1.95,1.85,1)),.6);
      draw(bead,mul(G,T(0,0,-.2),S(1.6,1.6,1)),{s:[1,1,.13],c:C.pale,gloss:.35});
      draw(dial,G,{c:C.silver,metal:.55,gloss:.72});
      for(let i=0;i<24;i++){
        const k=clamp(at-i,0,1)*(still?1:1-clamp((t%11-10.2)/.8,0,1)),a=-(i+.5)/24*TAU;
        draw(hourBar,mul(G,RZ(a),T(0,1.27,.05+k*.1)),{s:[1+k*.25,.8+k*.35,1+k*.4],c:C.pale.map((v,q)=>mix(v,C.blue[q],k)),metal:.15*k,gloss:.8});
      }
      draw(bead,mul(G,RZ(-at/24*TAU),T(0,1.62,0),S(.17)),{c:C.blue,metal:.3,gloss:.92});
    }
  };

  /* ---------- drawing loop ---------- */
  const list=nodes.map(cv=>({cv:cv,ctx:cv.getContext('2d'),run:scenes[cv.dataset['3d']],big:cv.dataset['3d']==='eye',w:0,h:0,gx:0,gy:0,seen:false,t0:0})).filter(s=>s.run&&s.ctx);
  const mouse={x:0,y:0,at:-1e9};
  let raf=0,lost=false,count=0;
  function size(s){
    /* never above 1600 pixels, whatever the styles say, so graphics memory cannot run out */
    const b=s.cv,d=Math.min(2,window.devicePixelRatio||1,1600/Math.max(1,b.clientWidth,b.clientHeight)),w=Math.round(b.clientWidth*d),h=Math.round(b.clientHeight*d);
    if(w===s.w&&h===s.h)return;
    s.w=w;s.h=h;b.width=w;b.height=h;
    if(w>glc.width||h>glc.height){glc.width=Math.max(w,glc.width);glc.height=Math.max(h,glc.height);}
  }
  function paint(s,now){
    if(!s.w||!s.h)return;
    s.t0=s.t0||now;
    const t=still?1.2:(now-s.t0)/1000;
    let x=0,y=0;
    if(!still){
      if(now-mouse.at<5000){
        const b=s.cv.getBoundingClientRect(),dx=mouse.x-b.left-b.width/2,dy=mouse.y-b.top-b.height/2,d=Math.hypot(dx,dy)||1,k=Math.min(1,d/440);
        x=dx/d*k;y=dy/d*k;
      }else{x=Math.sin(t*.55)*.55;y=Math.sin(t*.83+1)*.3;}      /* nobody is pointing: look around */
      const e=s.big?.07:.12;s.gx+=(x-s.gx)*e;s.gy+=(y-s.gy)*e;
    }
    gl.viewport(0,0,s.w,s.h);gl.scissor(0,0,s.w,s.h);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);
    s.run(s,t);
    s.ctx.globalCompositeOperation='copy';
    s.ctx.drawImage(glc,0,glc.height-s.h,s.w,s.h,0,0,s.w,s.h);
  }
  function frame(now){
    raf=0;if(lost)return;
    count++;
    let any=false;
    list.forEach((s,i)=>{if(!s.seen)return;any=true;if(still||s.big||(count+i)%2===0)paint(s,now);});   /* small ones at half rate */
    if(any&&!still)raf=requestAnimationFrame(frame);
  }
  const go=()=>{if(!raf)raf=requestAnimationFrame(frame);};
  list.forEach(size);setup();
  const ro=new ResizeObserver(()=>{list.forEach(size);go();}),io=new IntersectionObserver(es=>{es.forEach(e=>{list.find(s=>s.cv===e.target).seen=e.isIntersecting;});go();},{rootMargin:'60px'});
  list.forEach(s=>{ro.observe(s.cv);io.observe(s.cv);});
  addEventListener('pointermove',e=>{if(e.pointerType!=='touch'){mouse.x=e.clientX;mouse.y=e.clientY;mouse.at=performance.now();}},{passive:true});
  if(still){document.addEventListener('input',go);document.addEventListener('click',()=>setTimeout(go));}
  let giveUp=0;
  glc.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;giveUp=setTimeout(()=>{giveUp=-1;io.disconnect();ro.disconnect();flat();},2000);});
  glc.addEventListener('webglcontextrestored',()=>{if(giveUp===-1)return;clearTimeout(giveUp);lost=false;setup();go();});
})();
