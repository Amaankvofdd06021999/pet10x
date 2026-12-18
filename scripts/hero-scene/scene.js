
/* ===== 1. TOOLKIT: maths, noise, sculpting (SDF), baked light, fur ===== */
const PI=Math.PI,C01=x=>x<0?0:x>1?1:x,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=C01((x-a)/(b-a));return x*x*(3-2*x)};
let seed=7;const R=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},RR=(a,b)=>a+(b-a)*R();
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
 dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 nrm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},mix3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const lin=c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4),H=h=>{const n=parseInt(h,16);return[lin((n>>16&255)/255),lin((n>>8&255)/255),lin((n&255)/255)]};
const NT=new Float32Array(4096);for(let i=0;i<4096;i++)NT[i]=R()*2-1;
const hs=(x,y,z)=>NT[(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791))&4095];
function ns(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);x-=i;y-=j;z-=k;x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z);
 return mix(mix(mix(hs(i,j,k),hs(i+1,j,k),x),mix(hs(i,j+1,k),hs(i+1,j+1,k),x),y),mix(mix(hs(i,j,k+1),hs(i+1,j,k+1),x),mix(hs(i,j+1,k+1),hs(i+1,j+1,k+1),x),y),z)}
const ns3=(p,f,o)=>[ns(p[0]*f+o,p[1]*f,p[2]*f),ns(p[0]*f,p[1]*f+o+17,p[2]*f),ns(p[0]*f,p[1]*f,p[2]*f+o+41)];
/* light */
const SUN=nrm([-.5,.78,.42]),SC=[1.86,1.6,1.22],SKY=[.36,.40,.50],BNC=[.34,.27,.17],HAZE=H('E6F1F8');
const shade=(n,sh,ao,L)=>{const w=Math.max(0,dot(n,L||SUN)*.76+.24)*sh,u=(.5+.5*n[1])*ao,d=(.5-.5*n[1])*ao;return[SC[0]*w+SKY[0]*u+BNC[0]*d,SC[1]*w+SKY[1]*u+BNC[1]*d,SC[2]*w+SKY[2]*u+BNC[2]*d]};
const tn=c=>c<.7?c:.7+.3*(1-Math.exp(-(c-.7)/.3)),lit=(a,l,k)=>[tn(a[0]*l[0]*k),tn(a[1]*l[1]*k),tn(a[2]*l[2]*k)];
/* light scattering inside fibres keeps shaded wool warm and saturated */
const litF=(a,l,k)=>{const b=C01((l[0]+l[1]+l[2])/3*k),e=1+.34*(1-b);return[tn(Math.pow(a[0],e*.96)*l[0]*k),tn(Math.pow(a[1],e)*l[1]*k),tn(Math.pow(a[2],e*1.02)*l[2]*k)]};
const haze=(c,z)=>mix3(c,HAZE,1-Math.exp(-Math.max(0,-z-300)/6500));
/* chunked mesh builder (Spline caps a custom mesh at 60k vertices) */
const CAP=59900;
class B{constructor(name,kind,o){this.name=name;this.kind=kind;this.o=o||{};this.ch=[];this.next()}
 next(){this.c={p:new Float32Array(CAP*3),n:new Float32Array(CAP*3),u:new Float32Array(CAP*2),c:new Float32Array(CAP*4),d:new Float32Array(CAP*4),e:new Float32Array(CAP*4),i:[],v:0};this.ch.push(this.c)}
 need(k){if(this.c.v+k>CAP)this.next()}
 v(p,c,d,e,n,u){const q=this.c,i=q.v++,a=i*3,b=i*4;q.p[a]=p[0];q.p[a+1]=p[1];q.p[a+2]=p[2];q.c[b]=c[0];q.c[b+1]=c[1];q.c[b+2]=c[2];q.c[b+3]=1;
  if(d){q.d[b]=d[0];q.d[b+1]=d[1];q.d[b+2]=d[2]||0;q.d[b+3]=d[3]||0}if(e){q.e[b]=e[0];q.e[b+1]=e[1];q.e[b+2]=e[2];q.e[b+3]=e[3]}else q.e[b+3]=-1;
  if(n){q.n[a]=n[0];q.n[a+1]=n[1];q.n[a+2]=n[2]}else q.n[a+2]=1;if(u){q.u[i*2]=u[0];q.u[i*2+1]=u[1]}return i}
 t(a,b,c){this.c.i.push(a,b,c)} q(a,b,c,d){this.c.i.push(a,b,c,a,c,d)}}
/* sculpting primitives */
const ell=(c,r,k,rz)=>({e:1,c,r,k:k||20,s:Math.sin(rz||0),o:Math.cos(rz||0)}),bx=(c,h,r,ry,k)=>({b3:1,c,h,r:r||4,k:k||1,s:Math.sin(ry||0),o:Math.cos(ry||0)}),cap=(a,b,ra,rb,k)=>({a,b,ra,rb,k:k||20,d:sub(b,a),l:dot(sub(b,a),sub(b,a))});
const mir=p=>p.e?{...p,c:[-p.c[0],p.c[1],p.c[2]],s:-p.s}:cap([-p.a[0],p.a[1],p.a[2]],[-p.b[0],p.b[1],p.b[2]],p.ra,p.rb,p.k),two=p=>[p,mir(p)];
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
function prim(q,x,y,z){if(q.b3){x-=q.c[0];y-=q.c[1];z-=q.c[2];const X=Math.abs(x*q.o-z*q.s)-q.h[0]+q.r,Y=Math.abs(y)-q.h[1]+q.r,Z=Math.abs(x*q.s+z*q.o)-q.h[2]+q.r;return Math.hypot(Math.max(X,0),Math.max(Y,0),Math.max(Z,0))+Math.min(Math.max(X,Y,Z),0)-q.r}if(q.e){x-=q.c[0];y-=q.c[1];z-=q.c[2];const X=x*q.o+y*q.s,Y=-x*q.s+y*q.o,a=X/q.r[0],b=Y/q.r[1],c=z/q.r[2],k0=Math.sqrt(a*a+b*b+c*c),u=a/q.r[0],v=b/q.r[1],w=c/q.r[2],k1=Math.sqrt(u*u+v*v+w*w)||1e-6;return k0*(k0-1)/k1}
 x-=q.a[0];y-=q.a[1];z-=q.a[2];const t=C01((x*q.d[0]+y*q.d[1]+z*q.d[2])/q.l);x-=q.d[0]*t;y-=q.d[1]*t;z-=q.d[2]*t;return Math.sqrt(x*x+y*y+z*z)-(q.ra+(q.rb-q.ra)*t)}
const sdf=(L,cut)=>(x,y,z)=>{let d=1e9;for(let i=0;i<L.length;i++)d=smin(d,prim(L[i],x,y,z),L[i].k);if(cut)d=-smin(-d,prim(cut,x,y,z),6);return d};
const grad=(f,p,h)=>{const[x,y,z]=p;h=h||1.5;return nrm([f(x+h,y,z)-f(x-h,y,z),f(x,y+h,z)-f(x,y-h,z),f(x,y,z+h)-f(x,y,z-h)])};
const ED=[0,1,2,3,4,5,6,7,0,2,1,3,4,6,5,7,0,4,1,5,2,6,3,7];
/* surface nets: turns a sculpt into a smooth mesh */
function nets(f,mn,mx,h){const nx=Math.ceil((mx[0]-mn[0])/h)+1,ny=Math.ceil((mx[1]-mn[1])/h)+1,nz=Math.ceil((mx[2]-mn[2])/h)+1,g=new Float32Array(nx*ny*nz),id=new Int32Array(nx*ny*nz).fill(-1),v=[],t=[],w=[0,0,0,0,0,0,0,0];
 for(let k=0,o=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++,o++)g[o]=f(mn[0]+i*h,mn[1]+j*h,mn[2]+k*h);
 const X=nx,Y=nx*ny;
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const o=i+j*X+k*Y;let m=0;for(let c=0;c<8;c++){w[c]=g[o+(c&1)+(c>>1&1)*X+(c>>2)*Y];if(w[c]<0)m++}if(!m||m===8)continue;
  let x=0,y=0,z=0,n=0;for(let e=0;e<24;e+=2){const a=ED[e],b=ED[e+1],A=w[a],C=w[b];if((A<0)===(C<0))continue;const s=A/(A-C);x+=mix(a&1,b&1,s);y+=mix(a>>1&1,b>>1&1,s);z+=mix(a>>2,b>>2,s);n++}
  id[o]=v.length;v.push([mn[0]+(i+x/n)*h,mn[1]+(j+y/n)*h,mn[2]+(k+z/n)*h])}
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const o=i+j*X+k*Y,s=g[o]<0;const Q=(a,b,c,d)=>{if(a>=0&&b>=0&&c>=0&&d>=0)t.push([a,b,c],[a,c,d])};
  if(s!==(g[o+1]<0))Q(id[o-X-Y],id[o-Y],id[o],id[o-X]);if(s!==(g[o+X]<0))Q(id[o-1-Y],id[o-Y],id[o],id[o-1]);if(s!==(g[o+Y]<0))Q(id[o-1-X],id[o-X],id[o],id[o-1])}
 return{v,t}}
const softSh=(f,p,n,L)=>{let t=10,r=1;for(let i=0;i<15&&t<520;i++){const h=f(p[0]+n[0]*5+L[0]*t,p[1]+n[1]*5+L[1]*t,p[2]+n[2]*5+L[2]*t);r=Math.min(r,7*h/t);if(r<=0)return 0;t+=Math.min(Math.max(h,9),60)}return C01(r)};
const occ=(f,p,n)=>{let a=0,w=.5;for(let i=1;i<=4;i++){const s=i*13;a+=w*Math.max(0,s-f(p[0]+n[0]*s,p[1]+n[1]*s,p[2]+n[2]*s))/s;w*=.75}return C01(1-a*1.15)};
/* grow fur strands on a sculpt. o: count,len,wid,seg,lift,curl,col(p,n),dat(p),piv,root */
function fur(b,f,ctx,mn,mx,h,o){const re=o.reuse,m=re||nets(f,mn,mx,h),N=re?m.N:[],S=re?m.S:[],rt=ctx.rot,nr=ctx.nrot||rt,HZ=ctx.z?c=>haze(c,ctx.z):c=>c;m.N=N;m.S=S;
 if(!re)for(const p of m.v){const n=grad(f,p);N.push(n);const sh=softSh(ctx.all,p,n,ctx.L),ao=occ(ctx.all,p,n)*mix(.55,1,C01(p[1]/60));const l=shade(nrm(nr(n)),mix(.06,1,sh),ao);const rim=Math.pow(1-Math.abs(dot(n,ctx.V)),2.4)*(.12+.75*ss(-.25,.65,dot(n,ctx.L)))*ao*mix(.35,1,sh);S.push([l[0]+rim*1.1,l[1]+rim*.98,l[2]+rim*.76])}
 /* base skin */
 const map=new Map();const gv=i=>{let q=map.get(i);if(q===undefined){const p=m.v[i],n=N[i],c=o.col(p,n);q=b.v(rt(sub(p,mul(n,o.in===undefined?3:o.in))),HZ(litF(c,S[i],o.base||.62)),o.dat(p),o.piv,nr(n));map.set(i,q)}return q};
 if(!re)for(const t of m.t){if(b.c.v+3>CAP){b.next();map.clear()}b.t(gv(t[0]),gv(t[1]),gv(t[2]))}
 const cdf=new Float32Array(m.t.length);let tot=0;m.t.forEach((t,i)=>{const a=cross(sub(m.v[t[1]],m.v[t[0]]),sub(m.v[t[2]],m.v[t[0]]));const c=m.v[t[0]];const fv=dot(N[t[0]],ctx.V),back=fv<(o.still?-.05:-.42)?.05:1;tot+=Math.hypot(a[0],a[1],a[2])*back*(o.dens?o.dens(c):1);cdf[i]=tot});
 const seg=o.seg||2,cnt=Math.round(o.count*Q);
 for(let i=0;i<cnt;i++){const r=R()*tot;let lo=0,hi=cdf.length-1;while(lo<hi){const q=lo+hi>>1;cdf[q]<r?lo=q+1:hi=q}
  const t=m.t[lo];let u=R(),v=R();if(u+v>1){u=1-u;v=1-v}const w=1-u-v,bl=A=>[A[t[0]][0]*w+A[t[1]][0]*u+A[t[2]][0]*v,A[t[0]][1]*w+A[t[1]][1]*u+A[t[2]][1]*v,A[t[0]][2]*w+A[t[1]][2]*u+A[t[2]][2]*v];
  const p=bl(m.v),n=nrm(bl(N)),l=bl(S),L=o.len(p)*(.6+.8*R()),lock=ns(p[0]*.06,p[1]*.06,p[2]*.06);if(L<.5)continue;
  let cm=o.comb?o.comb(p,n):[0,-1,0];cm=nrm(sub(cm,mul(n,dot(cm,n))));const cu=o.curl,W=ns3(p,.035,3);
  let d=nrm([n[0]*o.lift+cm[0]*.7+W[0]*cu+RR(-.3,.3),n[1]*o.lift+cm[1]*.7+W[1]*cu+RR(-.3,.3),n[2]*o.lift+cm[2]*.7+W[2]*cu+RR(-.3,.3)]);
  const c=o.col(p,n),k0=(1+.24*lock)*(.8+.4*R())*(o.k||1),dt=o.dat(p),LL=L*(1+.3*lock)/seg,wd=o.wid*(.7+.6*R()),sg=o.sw?(ns(p[0]*.045+9,p[1]*.045,p[2]*.045)>0?1:-1)*o.sw*(.45+.9*R()):0,cs=Math.cos(sg),sn=Math.sin(sg);
  b.need(seg*2+1);let q=sub(p,mul(n,1.5)),pa=-1,pb=-1;
  for(let s=0;s<=seg;s++){const f1=s/seg,sd=nrm(cross(d,ctx.V)),ww=wd*(1-f1*.75)*.5,k=k0*mix(o.root||.62,1.16,f1),C=HZ(litF(c,l,k));
   if(s<seg){const a=b.v(rt(add(q,mul(sd,ww))),C,dt,o.piv),e=b.v(rt(sub(q,mul(sd,ww))),C,dt,o.piv);if(s)b.q(pa,pb,e,a);pa=a;pb=e}
   else{const a=b.v(rt(q),C,dt,o.piv);b.t(pa,pb,a)}
   const w2=ns3([q[0]+s*9,q[1]+s*13,q[2]],.07,9);d=nrm([d[0]+cm[0]*.2+w2[0]*cu,d[1]+cm[1]*.2+w2[1]*cu,d[2]+cm[2]*.2+w2[2]*cu]);if(sg){const X=cross(n,d),e=dot(n,d)*(1-cs);d=[d[0]*cs+X[0]*sn+n[0]*e,d[1]*cs+X[1]*sn+n[1]*e,d[2]*cs+X[2]*sn+n[2]*e]}q=add(q,mul(d,LL))}}
 return m}
const crv=(P,t)=>{const n=P.length-1,x=C01(t)*n,i=Math.min(n-1,Math.floor(x)),f=x-i,a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(n,i+2)];return b.map((_,j)=>.5*(2*b[j]+(c[j]-a[j])*f+(2*a[j]-5*b[j]+4*c[j]-d[j])*f*f+(3*b[j]-a[j]-3*c[j]+d[j])*f*f*f))};
/* furry tube (tails). pts are [x,y,z,radius] */
function furTube(b,P,o){const fr=t=>{const a=crv(P,t),c=crv(P,Math.min(1,t+.02)),e=crv(P,Math.max(0,t-.02)),T=nrm(sub(c,e)),U=nrm(cross(T,[.2,.1,1])),W=cross(T,U);return{a,T,U,W}};
 const RN=34,SN=14;b.need((RN+1)*(SN+1));const ix=[];for(let i=0;i<=RN;i++){const t=i/RN,F=fr(t);for(let j=0;j<=SN;j++){const g=j/SN*2*PI,n=add(mul(F.U,Math.cos(g)),mul(F.W,Math.sin(g)));ix.push(b.v(add(F.a,mul(n,Math.max(1,F.a[3]-3))),lit(o.col(t),shade(n,.85,.85),.72),[0,t],o.piv))}}
 for(let i=0;i<RN;i++)for(let j=0;j<SN;j++){const a=i*(SN+1)+j;b.q(ix[a],ix[a+1],ix[a+SN+2],ix[a+SN+1])}
 const cnt=Math.round(o.count*Q),seg=3;for(let i=0;i<cnt;i++){const t=R(),F=fr(t),g=R()*2*PI,n=add(mul(F.U,Math.cos(g)),mul(F.W,Math.sin(g)));if(n[2]<-.45&&R()<.7)continue;let q=add(F.a,mul(n,F.a[3]-2)),cu=o.curl,W=ns3(q,.04,5),d=nrm([n[0]*o.lift+F.T[0]+W[0]*cu+RR(-.25,.25),n[1]*o.lift+F.T[1]+W[1]*cu+RR(-.25,.25),n[2]*o.lift+F.T[2]+W[2]*cu+RR(-.25,.25)]);
  const l=shade(n,.95,C01(.45+q[1]/90)),lock=ns(q[0]*.06,q[1]*.06,q[2]*.06),c=o.col(t),k0=(1+.2*lock)*(.86+.28*R()),LL=o.len*(.6+.8*R())/seg,wd=o.wid*(.75+.5*R());b.need(7);let pa,pb;
  for(let s=0;s<=seg;s++){const f=s/seg,sd=nrm(cross(d,[0,.1,1])),C=litF(c,l,k0*mix(.58,1.18,f)),ww=wd*(1-f*.75)*.5;if(s<seg){const a=b.v(add(q,mul(sd,ww)),C,[0,t],o.piv),e=b.v(sub(q,mul(sd,ww)),C,[0,t],o.piv);if(s)b.q(pa,pb,e,a);pa=a;pb=e}else b.t(pa,pb,b.v(q,C,[0,t],o.piv));
   const w2=ns3([q[0]+s*9,q[1]+s*13,q[2]],.07,9);d=nrm(add(d,mul(w2,cu*1.4)));q=add(q,mul(d,LL))}}}
/* smooth glossy ellipsoid (eyes, nose, tongue, flower hearts) */
function orb(b,c,r,col,o){o=o||{};const A=o.a||18,E=o.e||12,rt=o.rot||(x=>x);b.need((A+1)*(E+1));const st=b.c.v;for(let j=0;j<=E;j++)for(let i=0;i<=A;i++){const th=j/E*PI,ph=i/A*2*PI,n=[Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph)];let p=[n[0]*r[0],n[1]*r[1],n[2]*r[2]];if(o.tilt){const s=Math.sin(o.tilt),k=Math.cos(o.tilt);p=[p[0],p[1]*k-p[2]*s,p[1]*s+p[2]*k]}if(o.bend)p[1]-=o.bend*Math.pow(Math.max(0,p[2]/r[2]+.2),2);
  const w=nrm(rt(n)),hv=nrm(add(SUN,[0,.1,1])),sp=o.spec?Math.pow(Math.max(0,dot(w,hv)),o.sh||24)*o.spec:0;let C=lit(typeof col==='function'?col(n):col,shade(w,1,.9),1);C=[Math.min(1,C[0]+sp),Math.min(1,C[1]+sp),Math.min(1,C[2]+sp)];if(o.z)C=haze(C,o.z);b.v(rt(add(c,p)),C,o.dat,o.piv,w)}
 for(let j=0;j<E;j++)for(let i=0;i<A;i++){const a=st+j*(A+1)+i;b.q(a,a+1,a+A+2,a+A+1)}}

/* ===== 2. THE PETS ===== */
/* limb ids: 0/1 ears, 2 paw, 3 tongue (pant), 4 eye (blink), 5 tail */
const mkCtx=(yaw,px)=>{const c=Math.cos(yaw),s=Math.sin(yaw),inv=p=>[p[0]*c-p[2]*s,p[1],p[0]*s+p[2]*c];return{rot:p=>[p[0]*c+p[2]*s,p[1],-p[0]*s+p[2]*c],inv,L:inv(SUN),V:inv(nrm([-px,40,1500]))}};
const eye=(dk,lt)=>n=>{const f=Math.pow(1-Math.max(0,n[2]),2.2),r=[2*n[2]*n[0],2*n[2]*n[1],2*n[2]*n[2]-1];let c=mix3(dk,lt,C01(-n[1]*1.1)*.8);c=add(c,mul([.20,.27,.36],ss(.25,.8,r[1])*.2+f*.16));return add(c,mul([.10,.09,.03],ss(-.3,-.8,r[1])*.5))};
const stick=(f,x,y)=>{let z=260;for(let i=0;i<60;i++){const d=f(x,y,z);if(d<.5)break;z-=Math.max(d*.8,.6)}return z};
async function buildDog(px){const X=mkCtx(.5,px),rt=X.rot,b=new B('Dog','animal',{axis:'y',px}),
 CREAM=H('F0D6AC'),LIGHT=H('FAEBD2'),TAN=H('DDB078'),TAN2=H('C28E55'),DEEP=H('E0BA86');
 const headP=[ell([0,452,42],[102,90,94],34),...two(ell([44,414,82],[52,46,44],30)),...two(ell([17,414,140],[38,33,52],22)),cap([0,452,104],[0,438,160],31,24,20),ell([0,350,108],[42,21,52],10)];
 const bodyP=[cap([0,112,-90],[0,262,8],114,94,40),cap([0,262,10],[0,352,28],90,72,40),ell([0,245,55],[80,98,52],30),...two(ell([80,88,-45],[60,88,102],26)),...two(cap([100,32,15],[112,28,74],32,30,20)),...two(cap([50,235,50],[54,50,86],42,34,24)),...two(ell([56,28,108],[40,28,50],14))];
 const cut=ell([0,377,152],[40,14,56]),main=sdf([...bodyP,...headP],cut);
 const earR=sdf([ell([112,408,36],[27,96,56],20,.17),ell([86,486,34],[34,26,34],30)]),earL=sdf([ell([-112,408,36],[27,96,56],20,-.17),ell([-86,486,34],[34,26,34],30)]);
 X.all=(x,y,z)=>Math.min(main(x,y,z),earR(x,y,z),earL(x,y,z));
 const w=p=>Math.max(ss(318,405,p[1]),ss(84,114,p[2])*ss(338,358,p[1])),inMouth=p=>prim(cut,p[0],p[1],p[2])<2.5;
 const col=(p,n)=>{if(inMouth(p))return mix3(H('A34A44'),H('5E211E'),ss(165,110,p[2]));let c=CREAM;const v=ns(p[0]*.014,p[1]*.014,p[2]*.014);c=mix3(c,DEEP,C01(.35+v*.9+ns(p[0]*.07,p[1]*.07,p[2]*.07)*.5)*.7);c=mix3(c,LIGHT,ss(95,130,p[2])*ss(340,380,p[1])*.9);c=mix3(c,LIGHT,ss(30,90,p[2])*ss(150,240,p[1])*(1-ss(330,380,p[1]))*.55);c=mix3(c,TAN,ss(470,545,p[1])*ss(60,-20,p[2])*.35);return c};
 const comb=(p,n)=>p[1]>360?(p[2]>95?[p[0]*.02,.25,-1]:[p[0]*.012,-.15,-1]):[p[0]*.004,-1,-.15];
 const DO={count:62000,seg:3,wid:2.15,lift:.34,curl:.6,sw:.85,root:.5,col,comb,
  len:p=>inMouth(p)?0:p[1]>345?(p[2]>100?8:p[2]>60?12:18):p[1]<45?13:mix(18,26,ss(60,220,p[1])),dens:p=>p[1]>345?1.5:1,dat:p=>[w(p),0,p[1]<330&&p[1]>90?1:.3],piv:[0,0,0,-1]},dm=fur(b,main,X,[-190,-4,-225],[190,560,210],7.5,DO);
 fur(b,main,X,0,0,0,{...DO,reuse:dm,count:15000,seg:2,wid:1.05,lift:1.15,curl:.9,sw:0,root:.75,k:1.12,len:p=>DO.len(p)*.95});
 await tick();
 const ec=(p,n)=>mix3(TAN,TAN2,C01(.4+ns(p[0]*.02,p[1]*.02,p[2]*.02)*.9+ss(400,320,p[1])*.35));
 [[earR,1,0],[earL,-1,1]].forEach(([f,s,i])=>fur(b,f,X,s>0?[50,290,-40]:[-165,290,-40],s>0?[165,530,110]:[-50,530,110],7,{count:9500,seg:3,wid:2.25,lift:.3,curl:.6,sw:.7,root:.5,len:p=>mix(13,27,ss(470,340,p[1])),col:ec,comb:()=>[0,-1,0],dat:p=>[1,ss(495,400,p[1]),0],piv:[...rt([s*88,494,34]),i]}));
 await tick();
 /* face */
 const E=H('140B08'),o1={rot:rt,dat:[1,0,0],piv:[0,0,0,-1]};
 for(const s of[-1,1]){const x=s*41,y=462,z=stick(main,x,y)+3,pv=[...rt([x,y,z]),4],eo={rot:rt,dat:[1,1,0],piv:pv,a:26,e:18};orb(b,[x,y,z],[15,16.5,10],eye(E,H('4A2614')),{...eo,spec:.55,sh:50});orb(b,[x-5,y+6.5,z+8.5],[4.4,4.8,2],[1,1,1],{...eo,a:10,e:6});orb(b,[x+5,y-6,z+8.5],[2,2,1],[.6,.6,.6],{...eo,a:8,e:5})}
 const nz=stick(main,0,434);orb(b,[0,436,nz+3],[23,17,15],n=>mul(mix3(H('2A1814'),H('6A4A40'),C01(n[1]*.9)),1+.35*ns(n[0]*14,n[1]*14,n[2]*14)),{...o1,spec:.2,sh:9,a:34,e:24});for(const s of[-1,1])orb(b,[s*9,431,nz+14.5],[4.6,3.6,3.4],H('0C0605'),{...o1,a:10,e:6});
 orb(b,[0,366,146],[25,7.5,47],n=>mix3(H('F2808C'),H('D9596B'),Math.exp(-n[0]*n[0]*60)*.8),{rot:rt,dat:[1,1,0],piv:[0,0,0,3],a:24,e:16,bend:13,spec:.14,sh:20});
 /* collar, follows the neck */
 const CB=H('1F3F9E'),rg=[];for(let i=0;i<64;i++){const g=i/64*2*PI,dx=Math.sin(g),dz=Math.cos(g),cy=336-dz*20;let r=170;for(let k=0;k<40;k++){const d=main(dx*r,cy,20+dz*r);if(d<4)break;r-=Math.max(d*.7,.6)}rg.push([dx*(r+9),cy,20+dz*(r+9),dx,dz])}
 for(let i=0;i<64;i++){const a=rg[i],c=rg[(i+1)%64],P=(q,y,o)=>rt([q[0]+q[3]*o,q[1]+y,q[2]+q[4]*o]),prof=[[-15,-6],[-13,3],[-5,7],[5,7],[13,3],[15,-6]];b.need(12);const ids=prof.map(([y,o],k)=>[a,c].map(q=>{const n=rt(nrm([q[3],(k-2.5)*.35,q[4]]));return b.v(P(q,y,o),lit(CB,shade(n,.8,.8),1+.12*ns(i*3,y,1)),[w(q),0,.5],null)}));for(let k=0;k<5;k++)b.q(ids[k][0],ids[k][1],ids[k+1][1],ids[k+1][0]);
  for(let k=0;k<90*Q;k++){const f=R(),y=RR(-14,14),q=mix3(a,c,f),n=rt(nrm([a[3],y*.03,a[4]])),s=add(rt([q[0]+a[3]*6,q[1]+y,q[2]+a[4]*6]),[0,0,0]),e=add(s,[n[0]*5+RR(-6,6),n[1]*5+RR(-5,5),n[2]*5+RR(-4,4)]),C=lit(CB,shade(n,.85,.85),RR(.8,1.35)),D=[w(q),0,.5];b.need(3);b.t(b.v(s,C,D),b.v(add(s,[1.6,.8,0]),C,D),b.v(e,C,D))}}
 /* gold tag */
 const g0=rg[0],tc=add(rt([g0[0],g0[1]-46,g0[2]+17]),[6,0,12]),GO=H('E2A93B'),pv=[...add(tc,[0,40,0]),2];
 {const D=[.12,1,.5],dsc=(c,r,z,hx,g)=>{b.need(34);const L=(n)=>lit(H(hx),[1.15,1.08,.9],1+g*(n[1]*.8-n[0]*.5)),m=b.v(add(c,[0,0,z]),L([0,0]),D,pv),ring=[];for(let i=0;i<32;i++){const a=i/32*2*PI,n=[Math.cos(a),Math.sin(a)];ring.push(b.v(add(c,[n[0]*r,n[1]*r,z]),L(n),D,pv))}for(let i=0;i<32;i++)b.t(m,ring[i],ring[(i+1)%32])};dsc(tc,27,0,'A86F1C',.25);dsc(tc,25,2,'E9B23F',.3);dsc(tc,20,3,'C98E2A',-.3);dsc(tc,18.6,4,'F3C659',.22);dsc(add(tc,[0,-4,0]),6.6,5,'B97F24',-.2);for(const[u,v]of[[-8.5,4],[-3,8.5],[3,8.5],[8.5,4]])dsc(add(tc,[u,v,0]),2.9,5,'B97F24',-.2)}
 for(let i=0;i<16;i++){const g=i/16*2*PI,h=(i+1)/16*2*PI,P=(a,r)=>add(tc,[Math.sin(a)*r*.75,31+Math.cos(a)*r,2]);b.need(4);const C=k=>lit(GO,[1.2,1.1,.9],k);const D=[.12,1,.5];b.q(b.v(P(g,8),C(.8),D,pv),b.v(P(h,8),C(.8),D,pv),b.v(P(h,12),C(1.2),D,pv),b.v(P(g,12),C(1.2),D,pv))}
 furTube(b,[[-95,70,-70,38],[-175,50,-40,44],[-250,50,5,46],[-310,66,40,32],[-345,92,55,8]],{count:13500,len:27,wid:2.4,lift:.55,curl:.8,col:t=>mix3(CREAM,DEEP,C01(.3+ns(t*9,2,3))*.7),piv:[-95,70,-70,5]});
 return{b,X,all:X.all,pivot:rt([0,352,20])}}

async function buildCat(px){const X=mkCtx(-.42,px),rt=X.rot,b=new B('Cat','animal',{axis:'z',px}),W=H('FBF3E6'),O=H('E9A163'),D=H('C9763A'),PK=H('F0B0A4');
 const pawW=[-168,219,82],paw=X.inv(pawW),sh=[-46,196,34],mid=[(paw[0]+sh[0])/2-6,(paw[1]+sh[1])/2-16,(paw[2]+sh[2])/2];
 const headP=[ell([0,312,34],[104,84,84],30),...two(ell([48,288,68],[52,44,42],26)),...two(ell([20,276,112],[28,22,24],12)),ell([0,256,100],[23,16,22],12)];
 const bodyP=[cap([0,98,-72],[0,192,8],104,76,36),cap([0,192,10],[0,262,24],76,60,34),ell([0,170,42],[60,74,44],26),...two(ell([76,72,-42],[52,72,88],24)),...two(cap([82,24,10],[92,22,62],26,24,16)),cap([42,182,42],[46,38,78],31,26,22),ell([47,22,94],[32,22,42],12)];
 const main=sdf([...bodyP,...headP]),pf=sdf([cap(sh,mid,32,27,16),cap(mid,paw,27,27,16),ell(paw,[34,27,36],14)]);
 const ear=s=>sdf([cap([s*64,368,24],[s*88,446,16],40,7,20)]),eR=ear(1),eL=ear(-1);
 X.all=(x,y,z)=>Math.min(main(x,y,z),pf(x,y,z),eR(x,y,z),eL(x,y,z));
 const w=p=>Math.max(ss(226,290,p[1]),ss(72,96,p[2])*ss(232,250,p[1]));
 const col=(p,n)=>{const ax=Math.abs(p[0]),v=ns(p[0]*.03,p[1]*.03,p[2]*.03)*9;let wh;
  if(p[1]>240){wh=Math.max(ss(300,276,p[1]+v*.6-Math.max(0,p[2]-70)*.25)*ss(20,60,p[2]),ss(17,9,ax+v*.5+(p[1]-300)*.07)*ss(40,80,p[2])*ss(378,350,p[1]));
   let st=0;if(p[1]>330)st=ss(.35,.7,Math.cos(p[0]*.135))*ss(345,365,p[1])*(ax<62?1:0)*(ax<8?.4:1);st=Math.max(st,ss(.45,.8,Math.sin((p[1]+v)*.13+1))*ss(64,84,ax));return mix3(mix3(O,D,st*.85),W,wh)}
  wh=Math.max(ss(46,70,p[2]+v-ss(60,120,ax)*60)*ss(22,60,200-ax*1.6),ss(40,24,p[1]+v*.4));const st=ss(.2,.65,Math.sin((p[1]*.62-p[2]*.75+v*1.6)*.083));return mix3(mix3(O,D,st*.85),W,wh)};
 const CO={count:50000,seg:2,wid:1.9,lift:.5,curl:.4,sw:.35,root:.56,col,dens:p=>p[1]>250?1.35:1,len:p=>p[1]>240?(p[2]>95?8:13):p[1]<34?10:18,comb:(p,n)=>p[1]>250?[p[0]*.012,p[1]>300?.35:-.2,-1]:[p[0]*.004,-1,-.3],dat:p=>[w(p),0,p[1]<240&&p[1]>70?1:.3],piv:[0,0,0,-1]},cm=fur(b,main,X,[-160,-4,-190],[160,412,160],7,CO);
 fur(b,main,X,0,0,0,{...CO,reuse:cm,count:12000,wid:.95,lift:1.2,curl:.6,sw:0,root:.75,k:1.12,len:p=>CO.len(p)*1.05});
 await tick();
 fur(b,pf,X,[-230,120,-10],[0,270,205],6,{count:13000,seg:2,wid:1.9,base:1,lift:.85,curl:.6,root:.8,col:(p,n)=>W,len:p=>11,comb:()=>[-.8,-.2,.4],dat:p=>[0,ss(0,60,Math.hypot(p[0]-sh[0],p[2]-sh[2])),0],piv:[...rt(sh),2]});
 [[eR,1,0],[eL,-1,1]].forEach(([f,s,i])=>fur(b,f,X,s>0?[18,325,-25]:[-135,325,-25],s>0?[135,462,70]:[-18,462,70],5.5,{count:6000,seg:2,wid:1.6,lift:.45,curl:.3,root:.7,base:.85,col:(p,n)=>{const h=(p[1]-368)/78,ax=s*(64+24*h);return n[2]>.25&&h>-.15&&h<.85&&Math.abs(p[0]-ax)<24*(1-h)?PK:mix3(O,D,ss(.6,1,h)*.6)},len:p=>9,comb:()=>[s*.3,1,0],dat:p=>[1,ss(365,420,p[1]),0],piv:[...rt([s*66,368,24]),i]}));
 await tick();
 const E=H('0E0B0C');for(const s of[-1,1]){const x=s*44,y=318,z=stick(main,x,y)+3,eo={rot:rt,dat:[1,1,0],piv:[...rt([x,y,z]),4],a:26,e:18};orb(b,[x,y,z-1],[18.5,19.5,9],H('7A3D14'),{...eo});orb(b,[x,y,z+2],[16,17.5,10],eye(E,H('5F3C1C')),{...eo,spec:.5,sh:60});orb(b,[x-5,y+7,z+11],[4.6,5,2],[1,1,1],{...eo,a:10,e:6});orb(b,[x+5,y-7,z+10.5],[2.2,2.2,1],[.6,.6,.6],{...eo,a:8,e:5})}
 const o1={rot:rt,dat:[1,0,0],piv:[0,0,0,-1]},nz=stick(main,0,293);orb(b,[0,293,nz+3],[10.5,7.5,6],n=>mix3(H('E8887F'),H('F6B0A6'),C01(n[1])),{...o1,spec:.25,sh:16});
 /* mouth + whiskers */
 const line=(P,wd,C)=>{const m=14;let A=-1,Bq=-1;b.need(m*2+2);for(let i=0;i<=m;i++){const t=i/m,p=rt(crv(P,t)),ww=wd*(1-t*(C[3]||0));const a=b.v(add(p,[0,ww/2,0]),C,[1,0,0]),e=b.v(sub(p,[0,ww/2,0]),C,[1,0,0]);if(i)b.q(A,Bq,e,a);A=a;Bq=e}};
 const mz=(x,y)=>[x,y,stick(main,x,y)+5];for(const s of[-1,1]){line([mz(0,281),mz(s*4,271),mz(s*13,265),mz(s*24,269)],3.2,H('4A201A'));
  for(let k=0;k<4;k++){const y=278-k*6;line([[s*32,y,128],[s*80,y+14-k*7,136],[s*135,y+16-k*15,118]],1.7,[1,.98,.95,.7])}}
 const tc=t=>{const s=ss(.1,.5,Math.sin(t*38+.6));return t>.93?O:mix3(H('F2C793'),D,s)};
 furTube(b,[[50,60,-95,32],[128,62,-62,34],[176,128,-50,34],[168,230,-50,33],[138,320,-50,31],[120,396,-48,30],[150,454,-44,29],[200,446,-40,27],[206,404,-38,14]],{count:13000,len:15,wid:2.1,lift:.75,curl:.35,col:tc,piv:[128,62,-62,5]});
 return{b,X,all:X.all,pivot:rt([0,262,15])}}

/* felt ball, lit in the shader so the light stays put while it rolls */
function buildBall(){const b=new B('Felt ball','ball'),r=101,C0=H('2A4FB0'),C1=H('17307F');const A=56,E=36;b.need((A+1)*(E+1));for(let j=0;j<=E;j++)for(let i=0;i<=A;i++){const th=j/E*PI,ph=i/A*2*PI,n=[Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph)];b.v(mul(n,r-3),mul(C1,.8),null,null,n)}
 for(let j=0;j<E;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i;b.q(a,a+1,a+A+2,a+A+1)}
 const cnt=16000*Q;for(let i=0;i<cnt;i++){const n=nrm([RR(-1,1),RR(-1,1),RR(-1,1)]),w=ns3(n,3.2,2),T=nrm(cross(n,nrm([w[0]+RR(-.6,.6),w[1]+RR(-.6,.6),w[2]+RR(-.6,.6)]))),S=cross(n,T),L=RR(9,20),c=mul(mix3(C0,C1,R()),RR(.75,1.35)*(1+.25*ns(n[0]*6,n[1]*6,n[2]*6)));b.need(5);const p=mul(n,r-2),q=add(mul(n,r+RR(1,4)),mul(T,L*.5)),e=add(mul(n,r+RR(-1,7)),mul(T,L)),h=mul(S,.85);const a=b.v(add(p,h),mul(c,.75),null,null,n),d=b.v(sub(p,h),mul(c,.75),null,null,n),f=b.v(add(q,h),c,null,null,n),g=b.v(sub(q,h),c,null,null,n),z=b.v(e,mul(c,1.15),null,null,n);b.q(a,d,g,f);b.t(f,g,z)}
 return b}

/* ===== 3. THE PARK: a handmade miniature (felt, clay, flocked lawn) ===== */
const PTH=[[-3600,-420],[-3000,-230],[-2384,30],[-1850,190],[-1500,40],[-1005,-210],[-502,-70],[-114,40],[264,-50],[700,-110],[1200,-140]];
const pathX=z=>{let i=0;while(i<PTH.length-2&&PTH[i+1][0]<z)i++;const a=PTH[Math.max(0,i-1)],b=PTH[i],c=PTH[i+1],d=PTH[Math.min(PTH.length-1,i+2)],f=C01((z-b[0])/(c[0]-b[0])),m1=(c[1]-a[1])/(c[0]-a[0])*(c[0]-b[0]),m2=(d[1]-b[1])/(d[0]-b[0])*(c[0]-b[0]),f2=f*f,f3=f2*f;return(2*f3-3*f2+1)*b[1]+(f3-2*f2+f)*m1+(-2*f3+3*f2)*c[1]+(f3-f2)*m2};

const HILLS=[[-1250,-3500,470,780,620],[1380,-3900,560,900,700],[-2900,-3700,620,1000,800],[3000,-3500,520,900,800],[-700,-5600,400,900,600],[1400,-6100,470,1100,600]];
const hillY=(x,z)=>{let h=0;for(const q of HILLS){const a=(x-q[0])/q[3],b=(z-q[1])/q[4],e=a*a+b*b;if(e<5)h+=q[2]*Math.exp(-e)}return h};
const PW=z=>128+12*Math.sin(z*.004),gy=(x,z)=>{const a=Math.abs(x),o=ss(0,260,Math.abs(x-pathX(z))-PW(z));return 70*ss(620,1500,a)*ss(150,-600,z)+o*ss(-250,-900,z)*(22+20*ns(x*.0022,3,z*.0022))+(z<-1300?hillY(x,z):0)};
const G1=H('6F8C36'),G2=H('93A94A'),G3=H('3E6430'),GT=H('BCC566'),GD=H('2E5733'),LF=[H('6E8F3E'),H('88A44C'),H('4F7438'),H('9FB65A')];
/* a pool of sunlight with the lawn falling off to deep green */
const pool=(x,z)=>Math.max(.82*ss(-1700,-2700,z),Math.exp(-(Math.pow(x/1750,4)+Math.pow((z+420)/(z>-420?1500:2900),4))));
const SHD=[];let petSh=()=>[1,1];
const envSh=(x,z)=>{let s=1;for(const q of SHD){const a=(x-q[0])/q[2],b=(z-q[1])/q[2]*1.7,d=a*a+b*b;if(d<4)s*=1-q[3]*Math.exp(-d*1.3)}return s};
function bakePetShadows(pets){/* soft contact + sun shadows of dog and cat on the lawn */
 const x0=-1150,z0=-520,h=17,nx=136,nz=62,g=new Float32Array(nx*nz*2).fill(1);
 for(const q of pets)for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){const x=x0+i*h-q.px,z=z0+k*h;if(Math.abs(x)>640)continue;const f=(a,b,c)=>{const p=q.X.inv([a,b,c]);return q.all(p[0],p[1],p[2])};const o=(k*nx+i)*2;g[o]=Math.min(g[o],mix(.08,1,softSh(f,[x,2,z],[0,1,0],SUN)));let a=0;for(let s=0;s<3;s++){const y=10+s*28;a+=Math.max(0,y*1.5-f(x,y,z))/(y*1.5)*[.5,.3,.2][s]}g[o+1]=Math.min(g[o+1],1-.95*C01(a*1.25))}
 petSh=(x,z)=>{const u=(x-x0)/h,v=(z-z0)/h,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>=nx-1||j>=nz-1)return[1,1];const a=u-i,b=v-j,o=(j*nx+i)*2,e=o+nx*2,r=k=>mix(mix(g[o+k],g[o+2+k],a),mix(g[e+k],g[e+2+k],a),b);return[r(0),r(1)]}}

const gLight=(x,z)=>{const p=petSh(x,z),e=envSh(x,z),q=mix(.62,1,pool(x,z));return shade([0,1,0],p[0]*e,p[1]*mix(.5,1,e)).map(v=>v*.8*q)};
function buildGround(camZ){const b=new B('Lawn','lawn'),NR=120,NC=110,top=camZ-nearR()*.76+1300;/* spare lawn for when the window narrows */b.need((NR+1)*(NC+1));for(let j=0;j<=NR;j++){const z=top-Math.pow(j/NR,1.8)*(top+8200),r=Math.max(1200,camZ-z);for(let i=0;i<=NC;i++){const x=(i/NC*2-1)*(r*.36*Math.max(ASP,1.2)+200),v=ns(x*.006,1,z*.006),e=30,n=nrm([gy(x-e,z)-gy(x+e,z),2*e,gy(x,z-e)-gy(x,z+e)]),P=pool(x,z),s=envSh(x,z),q=petSh(x,z);b.v([x,gy(x,z)-3,z],haze(lit(mix3(GD,mix3(G1,G2,.3+.4*v),C01(P*.85+v*.2+.3*ss(-1500,-3200,z))),shade(n,q[0]*s,q[1]*mix(.5,1,s)),.66),z))}}
 for(let j=0;j<NR;j++)for(let i=0;i<NC;i++){const a=j*(NC+1)+i;b.q(a,a+1,a+NC+2,a+NC+1)}
 const p=new B('Path','path'),PR=150,PC=14,S0=H('E6D6BC'),S1=H('CDB795');p.need((PR+1)*(PC+1));for(let j=0;j<=PR;j++){const z=top-Math.pow(j/PR,1.7)*(top+3300);for(let i=0;i<=PC;i++){const f=i/PC*2-1,x=pathX(z)+f*PW(z)*(1+.03*ns(z*.03,f>0?1:5,0));p.v([x,gy(x,z)+2-Math.pow(Math.abs(f),8)*6,z],haze(lit(mix3(S0,S1,C01(.4+.6*ns(x*.02,4,z*.02)+Math.pow(Math.abs(f),6)*.7)),gLight(x,z),.95*(1-.35*Math.pow(Math.abs(f),10))),z))}}
 for(let j=0;j<PR;j++)for(let i=0;i<PC;i++){const a=j*(PC+1)+i;p.q(a,a+1,a+PC+2,a+PC+1)}
 return[b,p]}
/* static-grass flocking: short fibres, two sprayed tones */
function buildGrass(camZ){const b=new B('Grass','grass');const n=215000*Q,r0=nearR()*.9,r1=6900;for(let i=0;i<n;i++){const u=R(),r=1/mix(1/r0,1/r1,Math.pow(u,1.12)),ex=ASP>1&&i<n*.13,z=ex?camZ-r0+R()*1150:camZ-r,x=RR(-1,1)*(ex?950:r*TV*ASP*1.16+90);const pd=Math.abs(x-pathX(z))-PW(z);if(pd<-5+R()*9&&r<4900)continue;
  const v=ns(x*.006,1,z*.006),v2=ns(x*.04,7,z*.04),k=(ex?1.35:Math.max(.8,Math.pow(r/1500,.85)))*(Q<.5?1.35:1),P=pool(x,z),lt=R()<C01(P*.95+v*.22-.06),h=RR(8,18)*Math.min(k,1.9)*(1+.3*v2)*(pd<20?.7:1),wd=RR(1.45,2.8)*k,y=gy(x,z)-2,a=RR(-.75,.75),tone=R();
  let l=gLight(x,z);if(r>2600){const e=40,nn=nrm([gy(x-e,z)-gy(x+e,z),2*e,gy(x,z-e)-gy(x,z+e)]),s=envSh(x,z);l=shade(nn,s,mix(.5,1,s)).map(q=>q*.84*mix(.62,1,P))}
  const fr=ss(-1500,-3200,z),c=mix3(lt?mix3(G1,G2,tone):mix3(GD,G3,tone),G2,fr*.55),tip=mix3(lt?mix3(G2,GT,RR(.05,.75)):mix3(G3,G1,RR(0,.7)),GT,fr*.45),ph=R()*6.28,c0=haze(litF(c,l,mix(.5,.85,fr)),z),c1=haze(litF(tip,l,RR(.9,1.2)+.12*v2),z),am=h*.13;b.need(3);
  b.t(b.v([x-wd,y,z],c0,[0,ph]),b.v([x+wd,y,z],c0,[0,ph]),b.v([x+a*h,y+h,z+RR(-.4,.7)*h],c1,[am,ph]))}return b}
/* needle-felted volume from a sculpt */
let LV;function felt(b,L,p,o){const f=sdf(L),mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9],ph=R()*6;for(const q of L){const P=q.e?[[q.c,q.r]]:[[q.a,[q.ra,q.ra,q.ra]],[q.b,[q.rb,q.rb,q.rb]]];for(const[c,r]of P)for(let i=0;i<3;i++){mn[i]=Math.min(mn[i],c[i]-r[i]-o.h*2);mx[i]=Math.max(mx[i],c[i]+r[i]+o.h*2)}}
 const X={rot:q=>add(q,p),nrot:n=>n,all:f,L:SUN,V:nrm([-p[0],200,1500-p[2]]),z:o.hz||p[2]};
 if(o.count)o={...o,count:o.count*(p[2]<-2600?.22:p[2]<-900?.42:o.hz?.8:.5),wid:o.wid*(p[2]<-2600?1.7:o.hz?1:1.3)};
 return fur(b,f,X,mn,mx,o.h,{seg:2,still:!o.hz,lift:.5,curl:.8,sw:.6,root:.5,base:.6,in:1,comb:()=>[0,-1,0],dat:q=>[q[1]*(o.sway||0),ph],piv:[0,0,0,-1],...o})}
const greens=(a,b,c)=>(p,n)=>{const v=ns(p[0]*.022,p[1]*.022,p[2]*.022)+.5*ns(p[0]*.09,p[1]*.09,p[2]*.09);return mix3(mix3(a,b,C01(.5+v*.9)),c,C01(-v*.8))};
const TC=[greens(H('6F9440'),H('94AE52'),H('4A7038')),greens(H('4F7F4A'),H('719A55'),H('356046')),greens(H('85A044'),H('A9BB5C'),H('5F8038'))];
const cone=(x,z,h,w,t,n)=>{const y=gy(x,z),k=(1500-z)/1600;SHD.push([x+w*.7,z-w*.2,w*1.6,.62]);tube3(LV,[[x,y-6,z],[x,y+h*.2,z]],w*.13,H('8A6242'),z);const L=[];for(let i=0;i<n;i++){const a=.2+i/n*.62,e=n>1?Math.min(.97,a+.95/n+.06):.95,r=w*(1-i/n*.5)*.86;L.push(cap([0,h*a,0],[0,h*e,0],r,r*.14,w*.1))}felt(LV,L,[x,y,z],{h:Math.max(7,w/8),count:5200*Math.min(1,w/90),len:()=>Math.min(22,w*.15),wid:1.7*k,col:TC[t],sway:.008})};
const roundT=(x,z,h,t)=>{const y=gy(x,z),r=h*.3,k=(1500-z)/1600;SHD.push([x+r*.8,z-20,r*1.6,.6]);tube3(LV,[[x,y-6,z],[x+r*.05,y+h*.3,z],[x,y+h*.6,z]],r*.15,H('8A6242'),z,{tp:.7});felt(LV,[ell([0,h*.66,0],[r,r*.95,r*.9],r*.25),ell([-r*.72,h*.52,r*.1],[r*.62,r*.56,r*.6],r*.25),ell([r*.74,h*.55,0],[r*.6,r*.56,r*.6],r*.25),ell([r*.15,h*.86,0],[r*.6,r*.5,r*.55],r*.25)],[x,y,z],{h:Math.max(8,r/8),count:6400*Math.min(1,r/100),len:()=>Math.min(22,r*.16),wid:1.7*k,col:TC[t],sway:.008})};
const balls=(b,c,rx,ry,rz,n,r,pal,z)=>{for(let i=0;i<n;i++){const a=R()*6.28,e=RR(.1,1),q=Math.sqrt(1-e*e*.8);orb(b,[c[0]+Math.cos(a)*rx*q,c[1]+ry*e,c[2]+Math.abs(Math.sin(a))*rz*q],[r*RR(.75,1.2),r*RR(.7,1.1),r],pal[R()*pal.length|0],{a:7,e:5,z})}};
const FL={w:[H('FFF8EA'),H('F6E6CF'),H('FFFDF6')],b:[H('4468CF'),H('6F8CE4'),H('3554B4')],p:[H('F4A7A0'),H('F8C9BB'),H('FFF4E4')]};
const shrub=(x,z,r,t,fl)=>{const y=gy(x,z),k=(1500-z)/1600;SHD.push([x+r*.5,z,r*1.5,.6]);felt(LV,[ell([0,r*.5,0],[r,r*.72,r*.8],r*.3),ell([-r*.8,r*.32,r*.15],[r*.58,r*.46,r*.5],r*.3),ell([r*.84,r*.34,r*.1],[r*.56,r*.48,r*.5],r*.3)],[x,y,z],{h:Math.max(7,r/8),count:5200,len:()=>Math.min(20,r*.16),wid:1.7*k,col:TC[t],sway:.006});
 if(fl)for(let i=0;i<26;i++){const a=RR(.1,3.04),e=RR(.15,1.35),X=Math.cos(a)*Math.cos(e),s=r*.085*RR(.8,1.25),P=[x+X*r*1.22,y+r*.5+Math.sin(e)*r*.66,z+Math.sin(a)*Math.cos(e)*r*.84];for(let j=0;j<5;j++){const g=j/5*6.28;orb(LV,add(P,[Math.cos(g)*s,Math.sin(g)*s,2]),[s*.8,s*.8,s*.45],FL[fl][i%3],{a:6,e:4,z})}orb(LV,add(P,[0,0,s*.5]),[s*.55,s*.55,s*.4],H('F2B73C'),{a:6,e:4,z})}};
function tube3(b,P,r,col,z,o){o=o||{};const N=o.n||8,S=o.s||8;b.need((N+1)*(S+1));const st=b.c.v;for(let i=0;i<=N;i++){const t=i/N,p=crv(P,t),T=nrm(sub(crv(P,Math.min(1,t+.03)),crv(P,Math.max(0,t-.03)))),U=nrm(cross(T,[.3,.2,1])),W=cross(T,U),q=r*(o.tp?mix(1,o.tp,t):1);for(let j=0;j<=S;j++){const g=j/S*6.283,n=add(mul(U,Math.cos(g)),mul(W,Math.sin(g)));b.v(add(p,mul(n,q)),haze(lit(col,shade(n,1,.9),1),z),o.dat,o.piv)}}for(let i=0;i<N;i++)for(let j=0;j<S;j++){const a=st+i*(S+1)+j;b.q(a,a+1,a+S+2,a+S+1)}}

/* clay houses: rounded blocks, real cast shadows between parts */
let XF={p:[0,0,0],c:1,s:0},HP=0,HS=[],HF=null;const xf=p=>[XF.p[0]+p[0]*XF.c+p[2]*XF.s,XF.p[1]+p[1],XF.p[2]-p[0]*XF.s+p[2]*XF.c],xn=n=>[n[0]*XF.c+n[2]*XF.s,n[1],-n[0]*XF.s+n[2]*XF.c];
const FILL=[.24,.2,.15],SA=(w,N)=>HF?[mix(.16,1,softSh(HF,w,N,SUN)),mix(.5,1,occ(HF,w,N))]:[1,.92],litB=(N,q)=>add(shade(N,q[0],q[1]),mul(FILL,q[1])),hl=(w,N)=>litB(N,SA(w,N));
function quad(b,P,col,n,k){if(HP)return;b.need(4);const N=xn(n),z=XF.p[2];b.q(...P.map((p,i)=>{const w=xf(p);return b.v(w,haze(lit(Array.isArray(col[0])?col[i]:col,hl(w,N),(k||1)*(Array.isArray(k)?k[i]:1)),z))}))}
function box(b,c,s,col,k,o){o=o||{};const e=[s[0]/2,s[1]/2,s[2]/2],r=Math.min(o.r||6,e[0],e[1],e[2]);if(HP){if(o.cast)HS.push(bx(xf(c),e,r,Math.atan2(XF.s,XF.c)));return}const z=XF.p[2],cs=a=>[-a,-a+r*.3,-a+r,a-r,a-r*.3,a];
 for(const[ax,sg]of[[2,1],[1,1],[1,-1],[0,1],[0,-1]]){const u=(ax+1)%3,v=(ax+2)%3,U=cs(e[u]),V=cs(e[v]);b.need(36);const big=Math.max(...s)>130,fc=[0,0,0];fc[ax]=sg*e[ax];const fn=[0,0,0];fn[ax]=sg;const q0=big?null:SA(xf(add(c,fc)),xn(fn));const st=b.c.v;for(let i=0;i<6;i++)for(let j=0;j<6;j++){const p=[0,0,0];p[ax]=sg*e[ax];p[u]=U[i];p[v]=V[j];const q=p.map((x,m)=>Math.max(-(e[m]-r),Math.min(e[m]-r,x))),n=nrm(sub(p,q)),w=xf(add(c,add(q,mul(n,r)))),N=xn(n),wb=1.6*ns(w[0]*.03,w[1]*.03,w[2]*.03);b.v(add(w,[wb,wb*.6,0]),haze(lit(col,q0?litB(N,q0):hl(w,N),k||1),z))}for(let i=0;i<5;i++)for(let j=0;j<5;j++){const a=st+i*6+j;b.q(a,a+1,a+7,a+6)}}}
function wall(b,w,h,d,col){if(HP)return;const X=24,Y=36;b.need((X+1)*(Y+1));const st=b.c.v;for(let j=0;j<=Y;j++)for(let i=0;i<=X;i++){const p=xf([(i/X-.5)*w,j/Y*h,d]),N=xn([0,0,1]);b.v(p,haze(lit(col,hl(p,N),mix(.82,1,C01(j/5))),XF.p[2]))}for(let j=0;j<Y;j++)for(let i=0;i<X;i++){const a=st+j*(X+1)+i;b.q(a,a+1,a+X+2,a+X+1)}}
const ST=H('F0E2C8'),ST2=H('DCC9A8'),TR=H('FFF8EA'),BLU=H('3F63BC'),BL2=H('2A4690'),GL=H('6E83A6'),GW=H('FFCF8C');
function win(b,u,y,w,h,arch){box(b,[u,y+h/2,3],[w+20,h+20,10],TR);const g0=mix3(GL,GW,R()*.7);quad(b,[[u-w/2,y,9],[u+w/2,y,9],[u+w/2,y+h,9],[u-w/2,y+h,9]],[mix3(g0,GW,.55),g0,mul(GL,.65),mul(GL,.95)],[0,0,1],.95);quad(b,[[u-w*.42,y+h*.3,9.5],[u-w*.1,y+h*.62,9.5],[u-w*.1,y+h*.95,9.5],[u-w*.42,y+h*.7,9.5]],mix3(GL,[1,1,1],.35),[0,0,1],.9);box(b,[u,y+h/2,10],[6,h,6],TR,1,{r:3});box(b,[u,y+h*.6,10],[w,6,6],TR,1,{r:3});box(b,[u,y-9,13],[w+34,11,24],TR,1,{r:5});
 if(arch){const m=14;for(let i=0;i<m;i++){const a=i/m*PI,c=(i+1)/m*PI,P=(g,r,d)=>[u+Math.cos(g)*r,y+h+Math.sin(g)*r,d];quad(b,[[u,y+h,9.6],P(a,w/2,9.6),P(c,w/2,9.6),[u,y+h,9.6]],mul(GL,.8),[0,0,1]);quad(b,[P(a,w/2,10),P(a,w/2+12,13),P(c,w/2+12,13),P(c,w/2,10)],TR,[Math.cos(a)*.3,Math.sin(a)*.4,1]);quad(b,[P(a,w/2+12,13),P(a,w/2+13,0),P(c,w/2+13,0),P(c,w/2+12,13)],TR,[Math.cos(a),Math.sin(a),.2])}}}
function awning(b,u,y,w){if(HP){box(b,[u,y-20,34],[w,14,60],TR,1,{cast:1});return}const n=Math.max(6,Math.round(w/20));for(let i=0;i<n;i++){const a=u-w/2+i*w/n,c=a+w/n,col=i%2?TR:BLU,S=4;for(let s=0;s<S;s++){const f=s/S,g=(s+1)/S,Y=q=>y-38*q+7*Math.sin(q*PI),Zz=q=>6+62*q;quad(b,[[a,Y(g),Zz(g)],[(a+c)/2,Y(g)+3,Zz(g)+1],[(a+c)/2,Y(f)+3,Zz(f)+1],[a,Y(f),Zz(f)]],col,[-.25,.8,.6]);quad(b,[[(a+c)/2,Y(g)+3,Zz(g)+1],[c,Y(g),Zz(g)],[c,Y(f),Zz(f)],[(a+c)/2,Y(f)+3,Zz(f)+1]],col,[.25,.8,.6])}orb(b,xf([(a+c)/2,y-44,66]),[w/n*.5,13,4],col,{a:9,e:6,z:XF.p[2]})}}
function facade(b,w,fl){const nc=Math.max(2,Math.round(w/165)),cw=w/nc,FH=172;wall(b,w-6,fl*FH,1,ST);for(let f=0;f<fl;f++){const y=f*FH;box(b,[0,y+FH-6,9],[w+18,15,26],TR,1,{r:7,cast:1});
  for(let i=0;i<nc;i++){const u=-w/2+cw*(i+.5);if(f===0){win(b,u,16,cw*.56,98);awning(b,u,148,cw*.86)}else{const bal=f===1||(i%2===0&&f===2);win(b,u,y+(bal?20:42),60,bal?106:86,f===fl-1);
    if(bal){const bw=cw*.8;box(b,[u,y+6,36],[bw,13,70],TR,1,{r:6,cast:1});box(b,[u,y+52,66],[bw,8,8],BL2,1,{r:4});for(const q of[-1,1])box(b,[u+q*bw/2,y+52,36],[8,8,62],BL2,1,{r:4});const m=7;for(let k=0;k<=m;k++)box(b,[u-bw/2+k*bw/m,y+31,66],[5,40,5],BL2,1,{r:2.5});
     box(b,[u,y+30,82],[bw*.78,24,24],BLU,1,{r:7,cast:1});if(!HP){const o=xf([u,y+38,82]),z=o[2],fc=R()<.6?FL.w:R()<.5?FL.b:FL.p;balls(b,o,bw*.4,15,15,26,9,[H('5F8040'),H('7C9A4A'),H('48693A')],z);balls(b,add(o,[0,5,4]),bw*.4,17,15,20,6.4,fc,z);balls(b,add(o,[0,-22,10]),bw*.34,10,6,9,6.4,[H('5F8040'),H('7C9A4A')],z)}}}}}
 for(const q of[-1,1])for(let y=14;y<fl*FH-20;y+=36)box(b,[q*(w/2-10),y+15,4],[y/36%2<1?34:24,32,14],TR,.97,{r:6})}
function house(b,x,z,yaw,W,D,fl,near){const y=gy(x,z)-12,H0=fl*172,at=(u,v,dy,a)=>{const c=Math.cos(yaw),s=Math.sin(yaw);XF={p:[x+u*c+v*s,y+(dy||0),z-u*s+v*c],c:Math.cos(yaw+(a||0)),s:Math.sin(yaw+(a||0))}};SHD.push([x+150,z+D*.3,W*.85,.6]);const sd=x<0?1:-1;HS=[];HF=null;
 for(HP=1;HP>=0;HP--){if(!HP&&near)HF=sdf(HS);at(0,0);box(b,[0,H0/2,0],[W,H0,D],ST,1,{r:16,cast:1});at(0,D/2);facade(b,W,fl);at(sd*W/2,0,0,sd*PI/2);facade(b,D,fl);at(0,0,H0);box(b,[0,-4,0],[W+50,22,D+50],TR,1,{r:10,cast:1});
 const RW=10,RH=230,S=h=>Math.pow(1-Math.pow(h,2.3),.5)*.82+.18*(1-h);const hf=HF;HF=null;if(!HP)for(let r=0;r<RW;r++){const h0=r/RW*.985,h1=(r+1)/RW*.985,s0=S(h0),s1=S(h1),y0=Math.sin(h0*PI/2)*RH,y1=Math.sin(h1*PI/2)*RH;for(const[wx,wz,n,ax]of[[W/2+16,D/2+16,[0,0,1],0],[D/2+16,W/2+16,[1,0,0],1],[D/2+16,W/2+16,[-1,0,0],-1]]){const m=Math.round(wx*2/36);for(let i=0;i<=m;i++){const o=(r%2)*.5,a=C01((i+o-.5)/m)*2-1,e=C01((i+o+.5)/m)*2-1;if(a===e)continue;const P=(u,q,yy,l)=>ax===0?[u*wx*q,yy,wz*q+l]:[ax*(wz*q+l),yy,u*wx*q],col=mul(mix3(BLU,BL2,R()*.5),RR(.88,1.12)),up=(y1-y0),ot=(s0-s1)*wz,nn=nrm([n[0]*up,ot,n[2]*up]),md=(a+e)/2;
   for(const[A,E,t]of[[a,md,-.3],[md,e,.3]]){const N=nrm(ax===0?[nn[0]+t,nn[1],nn[2]]:[nn[0],nn[1],nn[2]+t]);quad(b,[P(A,s0,y0-(A===a?0:5),A===a?7:11),P(E,s0,y0-(E===e?0:5),E===e?7:11),P(E,s1,y1,E===e?0:3),P(A,s1,y1,A===a?0:3)],[mul(col,1.06),mul(col,1.06),mul(col,.55),mul(col,.55)],N)}}}}
 HF=hf;at(0,0,H0);box(b,[0,RH+6,0],[W*.24,18,D*.24],BL2,1,{r:8});
 for(const[u,v,a]of[[0,D/2-4,0],[sd*(W/2-4),0,sd*PI/2]]){at(u,v,H0+18,a);box(b,[0,62,-20],[122,128,74],TR,1,{r:9,cast:1});XF.p=add(XF.p,xn([0,0,18]));win(b,0,14,56,66,1);const m=16;for(let i=0;i<m;i++){const g=i/m*PI,e=(i+1)/m*PI,P=(q,r,d)=>[Math.cos(q)*r,122+Math.sin(q)*r*.5,d];quad(b,[P(g,70,12),P(e,70,12),P(e,70,-74),P(g,70,-74)],BLU,[Math.cos(g),Math.sin(g),.1],1.05);quad(b,[P(g,58,12),P(g,70,12),P(e,70,12),P(e,58,12)],TR,[0,.2,1]);quad(b,[[0,122,6],P(g,58,6),P(e,58,6),[0,122,6]],ST,[0,0,1])}}}HP=0;HF=null}
function daisy(b,x,y,z,s,dat,stem){const ph=R()*6,tl=RR(-.35,.35),H1=stem===undefined?RR(26,44)*s:stem,cx=x+tl*H1*.5,am=dat?0:H1*.1,D=dat||[am,ph],hz=c=>haze(c,z),gl=dat?[1.25,1.25,1.1]:gLight(x,z);
 b.need(3);b.t(b.v([x-1.6*s,y,z],hz(lit(LF[2],gl,.6)),[0,ph]),b.v([x+1.6*s,y,z],hz(lit(LF[2],gl,.6)),[0,ph]),b.v([cx,y+H1,z],hz(lit(LF[1],gl,.8)),D));
 const c=[cx,y+H1,z+2],N=nrm([tl*.8,.55,1]),U=nrm(cross([0,1,0],N)),W=cross(N,U),np=11,r=RR(12,15)*s,r0=R();for(let k=0;k<np*2;k++){const g=(k+r0)/np*PI*(k<np?2:2)+(k<np?0:.28),q=k<np?1:.78,d=add(mul(U,Math.cos(g)),mul(W,Math.sin(g))),t=cross(N,d),w=r*.25,cup=k<np?.1:.3,sh=shade(nrm(add(N,mul(d,-.35))),1,.95).map((v,i)=>v*mix(.55,1,C01(gl[i]))),P=(a,e)=>add(c,add(add(mul(d,a*r*q),mul(t,e*w)),mul(N,a*a*r*cup+(k<np?0:1.5)))),C=hz(lit(H('FFFCF4'),sh,RR(.93,1.04))),C2=hz(lit(H('EADFCB'),sh,.8));b.need(6);const i0=b.v(P(.12,0),C2,D),a=b.v(P(.55,-1),C,D),e=b.v(P(.55,1),C,D),f=b.v(P(.95,-.75),C,D),h=b.v(P(.95,.75),C,D);b.t(i0,a,e);b.q(a,e,h,f)}
 orb(b,add(c,mul(N,2.5*s)),[4.4*s,4.4*s,3.4*s],n=>mix3(H('FFC93A'),H('E89A1C'),C01(.5-n[1]*.6+RR(-.2,.2))),{a:9,e:6,dat:D,z})}
function mailbox(b,x,z,s){const y=gy(x,z),at=q=>{XF={p:[x,y,z],c:Math.cos(.35),s:Math.sin(.35)}};at();for(const[u,v]of[[-1,-1],[1,-1],[-1,1],[1,1]])box(b,[u*24*s,10*s,v*18*s],[9*s,24*s,9*s],BL2);box(b,[0,62*s,0],[64*s,84*s,52*s],BLU);box(b,[0,24*s,0],[70*s,8*s,58*s],BL2);const m=14;for(let i=0;i<m;i++){const a=i/m*PI,e=(i+1)/m*PI,P=(g,u)=>[u*32*s,104*s+Math.sin(g)*30*s,Math.cos(g)*26*s];quad(b,[P(a,-1),P(a,1),P(e,1),P(e,-1)],BLU,nrm([0,Math.sin(a+.1),Math.cos(a+.1)]),1.05);for(const q of[-1,1])quad(b,[[q*32*s,104*s,0],P(a,q),P(e,q),[q*32*s,104*s,0]],BLU,[q,0,0])}box(b,[0,98*s,27*s],[44*s,7*s,4*s],BL2,.5);box(b,[0,66*s,27*s],[26*s,20*s,2*s],TR)}

/* modelling-clay props */
function clay(b,f,mn,mx,h,p,col){const m=nets(f,mn,mx,h),ix=m.v.map(v=>{const n=grad(f,v),l=shade(n,mix(.08,1,softSh(f,v,n,SUN)),occ(f,v,n)*mix(.6,1,C01(v[1]/30)));return[v,n,l]});b.need(ix.length);const st=b.c.v;for(const[v,n,l]of ix)b.v(add(v,p),lit(col(v,n),l,1.02));for(const t of m.t)b.t(st+t[0],st+t[1],st+t[2])}
function props(){const b=new B('Clay props','static',{clay:1});
 {const x=DX+395,z=-215,y=gy(x,z);SHD.push([x+30,z-5,95,.7]);const f=sdf([ell([0,34,0],[72,48,72],10)],ell([0,86,0],[59,40,59]));clay(b,f,[-82,-10,-82],[82,90,82],5,[x,y-3,z],(v,n)=>Math.abs(v[1]-30)<5&&n[1]<.6?H('FFF4E0'):H('3D66C8'));for(let i=0;i<46;i++){const a=R()*6.28,q=Math.sqrt(R())*48;orb(b,[x+Math.cos(a)*q,y+56+(1-q/48)*15,z+Math.sin(a)*q],[9,7,9],mix3(H('A8683A'),H('C98B52'),R()),{a:9,e:6})}}
 {const x=mix(120,262,LAY),z=262,y=gy(x,z)+8,c=Math.cos(.42),s=Math.sin(.42),P=(u,v)=>[u*c-v*s,14,u*s+v*c];SHD.push([x+12,z-4,88,.72]);const f=sdf([cap(P(-44,0),P(44,0),12,12,10),...[[-50,-13],[-50,13],[50,-13],[50,13]].map(q=>ell(P(...q),[17,15,17],10))]);clay(b,f,[-84,-8,-54],[84,38,54],4,[x,y-6,z],()=>H('F3E3C6'))}
 return b}
function buildScenery(camZ){const b=new B('Houses','static',{clay:1});LV=new B('Trees and hedges','sway');
 const E=Math.min(1,ASP/2.1),HX=mix(1010,1270,E);
 house(b,-HX-70,-760,.42,470,400,3,1);house(b,HX+90,-800,-.42,470,400,3,1);house(b,-HX+150,-1650,.5,430,360,2);house(b,HX-190,-1750,-.5,430,360,2);
 mailbox(b,-HX+345,-470,1.15);
 /* pastel clay skyline */
 const sky=new B('Skyline','static'),SK=[H('9DBBD8'),H('B9CFE2'),H('D6CDBF'),H('8DAFD2')];for(let i=0;i<46;i++){const x=(i/45*2-1)*3700+RR(-50,50),m=Math.exp(-x*x/7e6),h=RR(420,700)*mix(.75,1.4,m)*(R()<.16?1.35:1),w=RR(110,190);XF={p:[0,0,-7700],c:1,s:0};const c=SK[R()*4|0],zz=RR(-300,300);box(sky,[x,h/2,zz],[w,h,w],c,.95,{r:16});if(R()<.4)box(sky,[x,h+14,zz],[w*.5,44,w*.5],c,.92,{r:12})}
 /* felt trees dotted over the hills: x, z, height, width, colour, tiers */
 [[-1480,-3480,400,104,1,2],[-1210,-3400,300,84,0,1],[-930,-3560,240,70,1,1],[-2600,-3500,440,110,1,2],[1120,-3820,300,84,1,1],[1400,-3780,430,108,0,2],[1660,-3850,330,90,1,1],[2700,-3400,440,110,1,2],[-860,-5500,300,90,1,1],[-560,-5520,360,100,1,2],[830,-5900,330,96,1,1],[1120,-5950,420,110,0,2]].forEach(a=>cone(...a));
 roundT(-700,-2050,430,0);roundT(930,-2250,460,2);roundT(-1350,-2500,440,2);roundT(1500,-2500,430,0);
 cone(-470,-1230,380,106,0,1);cone(640,-1280,420,114,1,3);cone(-HX+100,-330,260,62,1,1);cone(HX-120,-430,310,76,0,1);cone(-HX-140,-330,330,82,0,1);cone(HX+160,-380,310,80,1,1);cone(330,-2350,300,84,1,2);
 shrub(-330,-1520,92,2);shrub(-760,-1060,112,0,'w');shrub(430,-1660,96,0);shrub(810,-1060,116,2,'p');shrub(980,-1500,118,1);
 shrub(-HX+230,-600,88,0,'w');shrub(-HX-50,-250,104,1,'b');shrub(HX-250,-640,96,0,'w');shrub(HX+40,-300,104,1,'b');shrub(CX+440,-40,104,2,'w');shrub(DX-440,-60,98,2,'p');
 const pr=props();
 const f=new B('Daisies','sway'),cl=(x,z,n,r,s)=>{for(let i=0;i<n;i++){const a=R()*6.28,q=Math.sqrt(R())*r,X=x+Math.cos(a)*q,Zz=z+Math.sin(a)*q*.6;if(Math.abs(X-pathX(Zz))<PW(Zz)+12)continue;daisy(f,X,gy(X,Zz)-2,Zz,s*RR(.7,1.2))}};
 cl(DX-200,200,7,90,1.15);cl(DX-340,110,6,90,1.05);cl(DX+330,-420,6,80,.85);cl(CX-330,-60,6,70,.95);cl(CX+250,175,8,100,1.2);cl(CX+120,255,3,50,1.1);cl(-430,-760,6,100,.8);cl(270,-700,7,100,.8);cl(440,-1050,6,120,.8);cl(-560,-950,6,120,.8);
 return[b,sky,LV,f,pr]}
/* felt people out walking their dogs */
function buildWalker(i){const b=new B('Walker '+(i+1),'walker'),Z=-1400,JK=[H('EFE0C6'),H('3F63BC'),H('D98F6A')][i],TRO=[H('44577F'),H('CDB48E'),H('4C5F8A')][i],SK=[H('F0C3A0'),H('C98F6A'),H('F0C3A0')][i],HR=[H('6B4630'),H('2E221E'),H('A8683A')][i],HT=[H('3F63BC'),H('EFE0C6'),H('F2B73C')][i],BR=[H('B8763F'),H('F5EBDC'),H('6B4630')][i];
 const F=(L,c,d,p,n,o)=>felt(b,L,[0,0,0],{h:4,hz:Z,count:n||900,len:()=>4.5,wid:1.9,lift:.6,col:q=>c,dat:()=>d||[0,0],piv:p||[0,0,0,-1],...o});
 for(const s of[-1,1]){const p=[s*12,108,0,0];F([cap([s*12,112,0],[s*13,22,2],15,11,8)],TRO,[s,0],p,700);F([ell([s*13,10,7],[11,10,19],6)],H('5A3F2E'),[s,0],p,260,{h:3.5})}
 F([cap([0,108,0],[0,158,0],32,25,14),cap([0,158,0],[0,178,0],25,15,14)],JK,0,0,1700);F([cap([-13,182,2],[13,182,2],11,11,6)],HT,0,0,350,{h:3.5});
 F([ell([0,207,3],[20,21,19],8),ell([0,205,22],[4,4,4],5)],SK,0,0,500,{len:()=>1.6,h:3.4});F([ell([0,212,-5],[22,19,19],6)],HR,0,0,500,{h:3.5});F([ell([0,224,-1],[23,13,22],5),ell([0,219,18],[16,3.6,12],5)],HT,0,0,700,{h:3.2});
 for(const s of[-1,1])orb(b,[s*7.5,209,20.5],[2.2,2.6,1.6],H('1E1410'),{a:8,e:6,dat:[0,0]});
 F([cap([27,172,0],[35,142,2],11,9.5,6),cap([35,142,2],[31,114,10],9.5,8,6)],JK,[-.8,0],[27,172,0,0],600,{h:3.5});F([cap([-27,172,0],[-36,146,12],11,9.5,6),cap([-36,146,12],[-32,130,36],9.5,8,6)],JK,[.12,0],[-27,172,0,0],600,{h:3.5});
 orb(b,[-32,129,42],[8.5,8.5,8.5],SK,{a:12,e:8,dat:[0,0]});orb(b,[30,108,11],[8.5,8.5,8.5],SK,{a:12,e:8,dat:[-.8,0],piv:[27,172,0,0]});
 tube3(b,[[-32,128,44],[-42,78,80],[-46,60,118]],2,H('2A3F80'),Z,{dat:[0,0],n:8,s:6});
 const dx=-46,dz=110,hd=mix3(BR,[1,1,1],.3);F([cap([dx,46,dz-22],[dx,48,dz+20],17,16,8),ell([dx,68,dz+36],[16,16,16],8),ell([dx,63,dz+52],[8.5,8,11],6),ell([dx-9,84,dz+32],[4,9,4],4),ell([dx+9,84,dz+32],[4,9,4],4)],BR,0,0,1600,{h:4,len:()=>6});orb(b,[dx,65,dz+63],[4,3.4,3.4],H('201512'),{a:8,e:6,dat:[0,0]});for(const s of[-1,1])orb(b,[dx+s*7,73,dz+50],[2,2.2,1.6],H('150D0A'),{a:7,e:5,dat:[0,0]});
 F([cap([dx,54,dz-32],[dx,80,dz-46],6,4,4)],BR,[0,1],[dx,52,dz-30,1],260,{h:3});F([cap([dx-12,55,dz+25],[dx+12,55,dz+25],7,7,4)],HT,0,0,160,{h:3.2});
 for(const[u,v,s]of[[-9,20,1],[9,20,-1],[-9,-22,-1],[9,-22,1]])F([cap([dx+u,42,dz+v],[dx+u,7,dz+v+2],8,7,5)],hd,[s*1.1,0],[dx+u,40,dz+v,0],240,{h:3.4});return b}
function buildFly(i){const b=new B('Butterfly '+(i+1),'fly'),c=[[H('3F63E0'),H('9DB4FF')],[H('FFFDF5'),H('FFE7B0')],[H('F7B733'),H('FFE08A')]][i];for(const s of[-1,1])for(const[P,k]of[[[[0,0,2],[s*9,0,13],[s*22,0,15],[s*25,0,6],[s*14,0,-1]],1],[[[0,0,0],[s*14,0,-1],[s*19,0,-9],[s*12,0,-17],[s*3,0,-9]],.85]]){b.need(6);const m=b.v([s*10,0,(P[2][2])*.45],mul(c[1],k),[s,0]),q=P.map((p,j)=>b.v(p,mul(j===2||j===3?mul(c[0],.75):c[0],k),[s,0]));for(let j=0;j<5;j++)b.t(m,q[j],q[(j+1)%5])}orb(b,[0,0,0],[1.8,1.8,10],H('2A2233'),{a:8,e:6});return b}
function buildHeart(i){const b=new B('Heart '+i,'static'),f=sdf([ell([-11,9,0],[14,15,10],8),ell([11,9,0],[14,15,10],8),cap([0,0,0],[0,-20,0],15,3,14)]);const X={...mkCtx(0,0),all:()=>99};fur(b,f,X,[-32,-34,-16],[32,32,16],4,{count:1500/Q,seg:2,wid:1.6,lift:.5,curl:.5,root:.75,len:()=>6,col:()=>[H('2B44FF'),H('F2808C'),H('FF9E6B')][i%3],dat:()=>[0,0],piv:null});return b}

/* ===== 4. MATERIALS (GPU animation) ===== */
const Q=(innerWidth<760||(navigator.deviceMemory||8)<=4)?.4:.82,ASP=Math.max(.5,innerWidth/Math.max(1,innerHeight));
const LAY=C01((ASP-.6)/1.3),DX=-mix(300,640,LAY),CX=mix(330,600,LAY),BX0=CX-197,BZ=46,camDist=()=>Math.max(1500,Math.max(-DX+300,CX+270)/(TV*Math.max(.4,innerWidth/innerHeight)));
/* TV = real vertical lens (tan of half the fov), read back from Spline's camera; nearR = closest visible lawn */
let CAMR=null,TV=.3153;const pitch=()=>CAMR?Math.asin(-CAMR.matrixWorld.elements[9]):.1379;const nearR=()=>209/Math.tan(Math.max(.06,Math.atan(TV)-pitch()));
const tick=()=>new Promise(r=>setTimeout(r,0)),U={},PET={};
async function initU(){await spline.createCustomMaterial(three=>{const t=three.tsl,u=v=>t.uniform(v);U.time=u(0);U.gust=u(1);U.tv=u(.3153).onRenderUpdate(f=>{const c=f&&f.camera;if(c&&c.isPerspectiveCamera)CAMR=c;const e=c&&c.isPerspectiveCamera&&c.projectionMatrix.elements[5];return e>0?1/e:TV});U.cx=u(0);U.cz=u(9999);U.cp=u(0);U.bx=u(0);U.by=u(0);U.br=u(0);
 for(const k of['dog','cat'])PET[k]={yaw:u(0),pitch:u(0),roll:u(0),earR:u(0),earL:u(0),paw:u(0),pant:u(0),blink:u(1),tA:u(.2),tP:u(0),tL:u(0),hop:u(0),sq:u(1),br:u(0),lean:u(0)};return new three.MeshBasicNodeMaterial()})}
/* Spline shows material colour as-is, so encode linear light to sRGB here */
const enc=(t,c)=>t.pow(t.max(c,t.vec3(0,0,0)),t.vec3(.4545,.4545,.4545));
function material(three,ch,b,pet,pv){const t=three.tsl,m=new three.MeshBasicNodeMaterial({side:three.DoubleSide}),n=ch.v,at=a=>t.bufferAttribute(a.slice(0,n*4),'vec4'),col=at(ch.c),P=t.positionGeometry,k=b.kind;m.toneMapped=false;m.fog=false;
 const rot2=(a,c,g)=>[a.mul(t.cos(g)).sub(c.mul(t.sin(g))),a.mul(t.sin(g)).add(c.mul(t.cos(g)))];
 let cn=t.varying(col).xyz;
 const bump=(s,a)=>{const f=v=>t.mx_noise_float(v.mul(s));return f(P).sub(f(P.add(t.vec3(SUN[0],SUN[1]*.6,SUN[2]).mul(.38/s)))).mul(a)};
 if(b.o.clay)cn=cn.mul(bump(.028,.2).add(bump(.11,.12)).add(bump(.55,.07)).add(1));
 if(k==='animal'){const d=at(ch.d),e=at(ch.e),A=pet,is=i=>t.step(t.abs(e.w.sub(i)),t.float(.1));
  let q=P.sub(e.xyz),x=q.x,y=q.y,z=q.z;
  const tail=t.sin(A.tP.sub(d.y.mul(2.1))).mul(A.tA).add(A.tL).mul(t.pow(d.y,t.float(1.2))).mul(is(5));
  const gz=is(0).mul(A.earR).add(is(1).mul(A.earL)).add(is(2).mul(A.paw)).mul(d.y).add(b.o.axis==='z'?tail:t.float(0));
  y=t.mix(y,y.mul(A.blink),is(4));y=y.add(is(3).mul(A.pant));
  [x,y]=rot2(x,y,gz);if(b.o.axis==='y'){[x,z]=rot2(x,z,tail);y=y.add(t.abs(tail).mul(26))}
  x=x.add(e.x);y=y.add(e.y);z=z.add(e.z);
  const br=A.br.mul(d.z);x=x.mul(br.add(1));z=z.mul(br.add(1));
  x=x.sub(pv[0]);y=y.sub(pv[1]);z=z.sub(pv[2]);const w=d.x;[x,y]=rot2(x,y,A.roll.mul(w));[y,z]=rot2(y,z,A.pitch.mul(w));[z,x]=rot2(z,x,A.yaw.mul(w));
  x=x.add(pv[0]);y=y.add(pv[1]);z=z.add(pv[2]);x=x.add(y.mul(A.lean));const iq=t.float(1).div(t.sqrt(A.sq));m.positionNode=t.vec3(x.mul(iq),y.mul(A.sq).add(A.hop),z.mul(iq))}
 else if(k==='sway'||k==='grass'){const d=at(ch.d),T=U.time,g=t.sin(T.mul(1.15).add(P.x.mul(.0035)).add(P.z.mul(.002))).mul(.65).add(t.sin(T.mul(2.6).add(d.y).add(P.x.mul(.01))).mul(.4)).mul(U.gust).mul(d.x);let o=t.vec3(g,0,g.mul(.35));
  if(k==='grass'){const v=t.vec2(P.x.sub(U.cx),P.z.sub(U.cz)),l=t.length(v).add(.001),f=t.smoothstep(t.float(0),t.float(150),l).oneMinus().mul(U.cp).mul(d.x);o=o.add(t.vec3(v.x.div(l).mul(f).mul(5),f.mul(-3.2),v.y.div(l).mul(f).mul(3)))}m.positionNode=P.add(o)}
 else if(k==='ball'){const c=t.cos(U.br),s=t.sin(U.br),nn=t.normalGeometry,r=v=>t.vec3(v.x.mul(c).sub(v.y.mul(s)),v.x.mul(s).add(v.y.mul(c)),v.z);m.positionNode=r(P).add(t.vec3(U.bx,U.by,0));const N=t.varying(r(nn)),S=t.vec3(...SUN),sh=t.max(t.dot(N,S).mul(.8).add(.2),0),up=N.y.mul(.5).add(.5);cn=cn.mul(t.vec3(...SC).mul(sh).mul(.98).add(t.vec3(...SKY).mul(up)).add(t.vec3(...BNC).mul(up.oneMinus()).mul(.6)))}
 else if(k==='walker'){const d=at(ch.d),e=at(ch.e),sw=t.sin(U.time.mul(5.2).add(pv[0])).mul(.48).mul(d.x),dw=t.sin(U.time.mul(13)).mul(.5).mul(d.y);let q=P.sub(e.xyz),y=q.y,z=q.z,x=q.x;[y,z]=rot2(y,z,sw);[x,y]=rot2(x,y,dw);m.positionNode=t.vec3(x,y.add(t.abs(t.sin(U.time.mul(5.2).add(pv[0]))).mul(4)),z).add(e.xyz)}
 else if(k==='fly'){const d=at(ch.d),a=t.sin(U.time.mul(17).add(pv[0])).mul(.95).add(.25).mul(d.x),[x,y]=rot2(P.x,P.y,a);m.positionNode=t.vec3(x,y,P.z)}
 else if(k==='lawn'){const sp=t.mx_noise_float(P.xz.mul(.16)).add(t.mx_noise_float(P.xz.mul(.45)).mul(.7));cn=cn.mul(t.smoothstep(t.float(-.15),t.float(.3),sp).mul(.4).add(.8))}
 else if(k==='path'){const w=P.xz.mul(t.vec2(.0125,.0082)),f=t.mx_worley_noise_vec2(w,.85),e=t.smoothstep(t.float(.01),t.float(.09),f.y.sub(f.x)),far=t.smoothstep(t.float(-2600),t.float(-600),P.z);cn=cn.mul(t.mix(t.float(1),t.mix(t.float(.52),t.mx_noise_float(P.xz.mul(.012)).mul(.1).add(bump(.05,.5)).add(bump(.28,.2)).add(1),e),far))}
 m.colorNode=enc(t,cn);return m}
async function put(b,pos,pet,pv){for(let i=0;i<b.ch.length;i++){const c=b.ch[i];if(!c.v||!c.i.length)continue;const name=b.name+(b.ch.length>1?' · '+(i+1):''),n=c.v;await spline.createObject('CustomMesh',{name,vertices:c.p.slice(0,n*3),normals:c.n.slice(0,n*3),uvs:c.u.slice(0,n*2),indices:new Uint32Array(c.i),position:{x:pos[0],y:pos[1],z:pos[2]}});
 await spline.setMaterial(name,await spline.createCustomMaterial(three=>material(three,c,b,pet,pv||[0,0,0])));STAT.v+=n;STAT.t+=c.i.length/3;c.p=c.n=c.c=c.d=c.e=c.u=null;if(!(++PN%5))await tick()}}
let PN=0;
const STAT={v:0,t:0};
async function buildSky(){const s=15000,z=-9200;await spline.createObject('CustomMesh',{name:'Sky',vertices:[-s,-900,z,s,-900,z,s,11000,z,-s,11000,z],normals:[0,0,1,0,0,1,0,0,1,0,0,1],uvs:[0,0,1,0,1,1,0,1],indices:[0,1,2,0,2,3]});
 await spline.setMaterial('Sky',await spline.createCustomMaterial(three=>{const t=three.tsl,m=new three.MeshBasicNodeMaterial({side:three.DoubleSide}),P=t.positionGeometry,y=P.y,f=(a,b)=>t.smoothstep(t.float(a),t.float(b),y),W=t.vec3(1,1,1),B1=t.vec3(...H('B9DDF6')),B0=t.vec3(...H('EAF5FD'));let c=t.mix(B0,B1,f(150,1300));c=t.mix(c,W,f(1500,4700));
  /* airbrushed clouds: soft body, sprayed speckled edge */
  const q=t.vec3(P.x.mul(.00062).add(U.time.mul(.006)),y.mul(.00155),U.time.mul(.006)),n=t.mx_fractal_noise_float(q,2,2,.45,1),gr=t.mx_cell_noise_float(t.vec3(P.x.mul(.07),y.mul(.07),1)),cl=t.smoothstep(t.float(-.02),t.float(.42),n.add(gr.sub(.5).mul(.2))).mul(f(150,700)).mul(.86);m.colorNode=enc(t,t.mix(c,W,cl)).add(U.tv.mul(0));m.toneMapped=false;m.fog=false;return m}))}
/* soft moving shadows (ball, hops, walkers) */
async function blob(name,x,y,z,rx,rz,op){const s=1;await spline.createObject('CustomMesh',{name,vertices:[-s,0,-s,s,0,-s,s,0,s,-s,0,s],normals:[0,1,0,0,1,0,0,1,0,0,1,0],uvs:[0,0,1,0,1,1,0,1],indices:[0,2,1,0,3,2],position:{x,y,z},scale:{x:rx,y:1,z:rz}});
 await spline.setMaterial(name,await spline.createCustomMaterial(three=>{const t=three.tsl,m=new three.MeshBasicNodeMaterial({side:three.DoubleSide,transparent:true,depthWrite:false});m.colorNode=t.vec3(...H('24351A'));const l=t.length(t.uv().sub(.5)).mul(2);m.opacityNode=t.smoothstep(t.float(.15),t.float(1),l).oneMinus().mul(op);m.toneMapped=false;return m}))}

/* ===== 5. DIRECTOR: idle loop + interaction ===== */
async function main(){await spline.ready;await initU();const T0=performance.now();
 const A=document.getElementById('veil');await buildSky();const camZ=camDist();await spline.updateObject('Camera',{position:{x:0,y:209,z:camZ}});await new Promise(r=>setTimeout(r,300));TV=U.tv.value||TV;
 const ball=buildBall();const dog=await buildDog(DX);await put(dog.b,[DX,0,0],PET.dog,dog.pivot);const cat=await buildCat(CX);await put(cat.b,[CX,0,0],PET.cat,cat.pivot);await put(ball,[BX0,101,BZ]);
 SHD.length=0;bakePetShadows([{px:DX,X:dog.X,all:dog.all},{px:CX,X:cat.X,all:cat.all}]);await tick();
 for(const b of buildScenery(camZ))await put(b,[0,0,0]);
 for(const b of buildGround(camZ))await put(b,[0,0,0]);await put(buildGrass(camZ),[0,0,0]);
 await blob('Ball shadow',BX0+22,9,BZ+8,150,75,.62);
 const walkers=[];for(let i=0;i<3;i++){await put(buildWalker(i),[0,0,-1500],null,[i*1.7,0,0]);await blob('Walker shadow '+(i+1),0,6,-1500,62,34,.5);walkers.push({n:'Walker '+(i+1),s:'Walker shadow '+(i+1),a:[-900,-1700,-2300][i],b:[-1750,-2600,-3200][i],v:[62,-55,58][i],z:[-1080,-2100,-3050][i],o:[-55,45,100][i],sc:[1,1.02,.98][i],yaw:0})}
 const flies=[];for(let i=0;i<3;i++){await put(buildFly(i),[0,300,100],null,[i*2,0,0]);flies.push({n:'Butterfly '+(i+1),p:[[-200,330,60],[250,380,20],[CX+120,480,60]][i],s:i*9,v:[0,0,0]})}
 const hearts=[];for(let i=0;i<6;i++){const n='Heart '+i;await put(buildHeart(i),[0,-900,0]);hearts.push({n,t:9})}
 const blooms=[];for(let i=0;i<12;i++){const b=new B('Bloom '+i,'sway');daisy(b,0,0,0,1.5,[4,i],40);daisy(b,-20,0,6,1.1,[3,i],26);daisy(b,19,0,8,1.2,[3,i+1],30);await put(b,[0,-900,0]);blooms.push({n:'Bloom '+i,t:-1})}
 window.__stat={...STAT,ms:performance.now()-T0};
 /* ---- pointer ---- */
 const M={x:0,y:.1,t:-99,sx:0,sy:0},TH=7.9*PI/180,cam={x:0,y:209,z:camZ};let now=0;
 const ray=()=>{const a=innerWidth/innerHeight,dx=M.x*TV*a,dy=M.y*TV,e=CAMR&&CAMR.matrixWorld.elements,c=Math.cos(TH),s=Math.sin(TH);return e?[0,1,2].map(i=>e[i]*dx+e[4+i]*dy-e[8+i]):[dx,dy*c+s,dy*s-c]},atZ=z=>{const r=ray(),k=(z-cam.z)/r[2];return[cam.x+r[0]*k,cam.y+r[1]*k,z]},ground=()=>{const r=ray();if(r[1]>-.012)return null;const k=-cam.y/r[1];return[cam.x+r[0]*k,0,cam.z+r[2]*k]};
 const inE=(p,x,y,a,b)=>((p[0]-x)/a)**2+((p[1]-y)/b)**2<1;
 const hit=()=>{const p=atZ(BZ);if(Math.hypot(p[0]-BX0-B1.x,p[1]-101-B1.y)<104)return'ball';const q=atZ(30);if(inE(q,DX+60,430,170,130)||inE(q,DX-10,170,210,200))return'dog';if(inE(q,CX-30,340,145,130)||inE(q,CX+20,150,180,170))return'cat';return null};
 const move=e=>{const t=e.touches?e.touches[0]:e;if(!t)return;M.x=t.clientX/innerWidth*2-1;M.y=1-t.clientY/innerHeight*2;M.t=now};
 addEventListener('pointermove',move,{passive:true,capture:true});addEventListener('touchmove',move,{passive:true,capture:true});
 const st={dog:{joy:0,hop:-9,bt:2,ear:0,tilt:0,tt:5},cat:{joy:0,hop:-9,bt:3.4,ear:0,tilt:0,tt:7,pat:-9}},B1={x:0,y:0,r:0,ph:0,t:0,auto:11};
 const love=(x,y)=>{let k=0;for(const h of hearts)if(h.t>1.6&&k<3){h.t=-.14*k;h.x=x+RR(-50,50);h.y=y;h.w=RR(0,6);k++}};
 const kick=()=>{if(B1.ph)return;B1.ph=1;B1.t=0;st.cat.pat=now;st.cat.joy=Math.max(st.cat.joy,.6);st.dog.joy=Math.max(st.dog.joy,.7)};
 let dn=null;addEventListener('pointerdown',e=>{move(e);dn=[e.clientX,e.clientY]},{passive:true,capture:true});addEventListener('pointerup',e=>{if(!dn||Math.hypot(e.clientX-dn[0],e.clientY-dn[1])>9)return;move(e);const h=hit();
  if(h==='dog'){st.dog.joy=1.6;st.dog.hop=now;love(DX+90,560)}else if(h==='cat'){st.cat.joy=1.6;st.cat.hop=now;love(CX-60,440)}else if(h==='ball')kick();else{const g=ground();if(g&&g[2]>-2600){const b=blooms.reduce((a,c)=>c.t<a.t?c:a);b.t=now;b.x=g[0];b.z=g[2];U.gust.value=2.6}}},{passive:true,capture:true});
 /* ---- frame loop ---- */
 const D={y:0,p:0},C={y:0,p:0},ez=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),up=(n,p)=>spline.updateObject(n,p),reach=BX0-(DX+262);let last=performance.now(),cur='',fc=0;const soft=document.getElementById('soft');
 const frame=()=>{requestAnimationFrame(frame);const pn=performance.now(),dt=Math.min(.05,(pn-last)/1000);last=pn;now+=dt;U.time.value=now;TV=U.tv.value||TV;U.gust.value=ez(U.gust.value,1+.35*Math.sin(now*.23),.9,dt);
  const act=now-M.t<5&&M.t>=0;M.sx=ez(M.sx,act?M.x:Math.sin(now*.17)*.35,2.2,dt);M.sy=ez(M.sy,act?M.y:Math.sin(now*.13)*.15,2.2,dt);
  cam.x=M.sx*46;cam.y=209+M.sy*14;cam.z=camDist()+Math.sin(now*.11)*12;up('Camera',{position:{x:cam.x,y:cam.y,z:cam.z},rotation:{x:7.9,y:M.sx*1.1,z:0}});
  const g=act?ground():null;U.cp.value=ez(U.cp.value,g?1:0,5,dt);if(g){U.cx.value=ez(U.cx.value,g[0],14,dt);U.cz.value=ez(U.cz.value,g[2],14,dt)}
  /* butterflies: one is curious about the pointer */
  flies.forEach((f,i)=>{const s=now*.5+f.s;let h=[[-60+Math.sin(s)*330,330+Math.sin(s*1.7)*90,120+Math.cos(s*.9)*130],[150+Math.sin(s*.8)*300,400+Math.sin(s*1.3)*70,-200+Math.cos(s)*150],[CX-60+Math.sin(s*.9)*200,500+Math.sin(s*1.9)*50,130+Math.cos(s*.7)*70]][i];if(i===0&&act){h=atZ(170);h=[h[0]+Math.sin(now*2.3)*38,Math.max(60,h[1]+45+Math.sin(now*3.1)*24),170]}
   const o=f.p.slice();for(let k=0;k<3;k++)f.p[k]=ez(f.p[k],h[k],1.7,dt);const vx=f.p[0]-o[0],vz=f.p[2]-o[2];f.yaw=Math.atan2(vx,vz+.001)*57.3;up(f.n,{position:{x:f.p[0],y:f.p[1]+Math.sin(now*9+i)*4,z:f.p[2]},rotation:{x:-38,y:f.yaw,z:Math.sin(now*3+i)*14},scale:{x:1.35,y:1.35,z:1.35}})});
  /* gaze */
  const h=act?hit():null,tg=act?atZ(430):B1.ph?[BX0+B1.x,120,260]:flies[0].p;if((h||'')!==cur){cur=h||'';document.documentElement.style.cursor=document.body.style.cursor=h?'pointer':''}
  const look=(o,px,hy,by,lim,k)=>{const dx=tg[0]-px,dz=Math.max(260,tg[2]+330),y=Math.atan2(dx,dz)-by,p=-Math.atan2(tg[1]-hy,Math.hypot(dx,dz));o.y=ez(o.y,Math.max(-lim,Math.min(lim,y)),k,dt);o.p=ez(o.p,Math.max(-.34,Math.min(.3,p)),k,dt)};
  look(D,DX+60,430,.5,.5,4);look(C,CX-30,310,-.42,.55,3.2);
  for(const[n,P,s,o]of[['dog',PET.dog,st.dog,D],['cat',PET.cat,st.cat,C]]){const dg=n==='dog';if(h===n)s.joy=Math.max(s.joy,dg?.9:.75);s.joy=Math.max(0,s.joy-dt*.45);const j=Math.min(1,s.joy);
   if(now>s.bt+.16)s.bt=now+RR(2,5.5);const bl=now>s.bt?Math.abs(Math.cos((now-s.bt)/.16*PI)):1;P.blink.value=Math.max(.08,Math.min(bl,dg?1:1-.62*j*(h==='cat'?1:0)));
   if(now>s.tt){s.tt=now+RR(5,10);s.tilt=s.tilt?0:RR(-.2,.2)}
   s.r=ez(s.r||0,s.tilt+(j>.6?(dg?.13:-.1)*Math.sin(now*2):0),3,dt);P.yaw.value=o.y+Math.sin(now*.6)*.02;P.pitch.value=o.p+Math.sin(now*1.6)*.012;P.roll.value=s.r+(dg?-.1:.08);P.br.value=Math.sin(now*(dg?2.4+2*j:1.7))*(dg?.011:.009);
   const e=now-s.hop,ju=e<.62?Math.sin(e/.62*PI):0;P.hop.value=ju*(dg?62:48);P.sq.value=1+(e<.62?.05*Math.cos(e/.62*2*PI)*-1:e<1.05?-.06*Math.sin((e-.62)/.43*PI):0);
   const fl=Math.sin(now*1.6)*.02;if(dg){P.tP.value+=dt*mix(4.5,15,j);P.tA.value=mix(.2,.46,j);P.pant.value=Math.sin(now*(7+4*j))*(1.6+1.6*j)-1;const f=fl+ju*.3+Math.abs(o.y)*.05+j*.06*Math.sin(now*9);P.earR.value=ez(P.earR.value,f,9,dt);P.earL.value=ez(P.earL.value,-f,9,dt);P.paw.value=Math.sin(now*2.1)*.06+Math.sin(now*9)*.16*j}
   else{P.tP.value+=dt*mix(1.5,3.4,j);P.tA.value=mix(.26,.42,j);const tw=now%6.3<.35?Math.sin(now*34)*.16:0;P.earR.value=ez(P.earR.value,tw-j*.06,16,dt);P.earL.value=ez(P.earL.value,now%8.1<.3?Math.sin(now*34)*.16:j*.06,16,dt);const pt=now-s.pat,pw=pt<.9?Math.sin(pt/.9*PI*2)*-.42*(1-pt/.9):B1.ph?Math.sin(now*3)*.09-.1:Math.sin(now*1.2)*.025;P.paw.value=ez(P.paw.value,pw,14,dt)}}
  /* ball game: cat pats it to the dog, dog boops it back */
  if(!B1.ph&&!act&&now>B1.auto)kick();if(B1.ph){B1.t+=dt;const k=B1.ph===1?1.5:1.9,f=C01((B1.t-(B1.ph===1?.12:0))/k),e=B1.ph===1?1-Math.pow(1-f,2.2):f*f*(3-2*f);B1.x=-reach*(B1.ph===1?e:1-e);B1.y=Math.abs(Math.sin(f*PI*2.5))*26*Math.pow(1-f,1.4);if(f>=1){if(B1.ph===1){B1.ph=2;B1.t=-.35;st.dog.hop=now;st.dog.joy=1.5}else{B1.ph=0;B1.x=0;B1.auto=now+RR(12,19);st.cat.joy=1.2}}}
  else if(h==='ball')B1.y=ez(B1.y,6+4*Math.sin(now*8),8,dt);else B1.y=ez(B1.y,0,8,dt);
  U.bx.value=B1.x;U.by.value=B1.y;U.br.value=-B1.x/101;up('Ball shadow',{position:{x:BX0+22+B1.x,y:9,z:BZ+8},scale:{x:150-B1.y*.9,y:1,z:75-B1.y*.5}});
  /* focus plane */
  if(!(fc++%12)){const X=(x,z)=>50+50*(x-cam.x)/((cam.z-z)*TV*innerWidth/innerHeight),y=50+50*Math.tan(pitch())/TV,a=X(DX+190,60),d=X(BX0-95,60),S=soft.style,set=(k,v)=>S.setProperty('--'+k,v.toFixed(2)+'%');set('a',a);set('b',a+4);set('c',d-4);set('d',d);set('t',y-17);set('u',y-8);set('v',y+1);set('w',y+7);S.opacity=B1.ph?0:1}
  /* walkers */
  for(const w of walkers){w.z-=w.v*dt;if(w.z<w.b){w.z=w.b;w.v=-Math.abs(w.v)}if(w.z>w.a){w.z=w.a;w.v=Math.abs(w.v)}const x=pathX(w.z)+w.o,dz=w.v>0?-1:1,sl=(pathX(w.z+dz*30)-pathX(w.z))/30,ty=Math.atan2(sl,dz)*57.3;let d=ty-w.yaw;d=((d+540)%360)-180;w.yaw+=d*(1-Math.exp(-3*dt));up(w.n,{position:{x,y:gy(x,w.z)+2,z:w.z},rotation:{x:0,y:w.yaw,z:0},scale:{x:w.sc,y:w.sc,z:w.sc}});up(w.s,{position:{x:x+14,y:gy(x,w.z)+6,z:w.z}})}
  for(const q of hearts){q.t+=dt;if(q.t<0||q.t>1.75)continue;const f=q.t/1.7,s=Math.max(.001,ss(0,.18,f)*(1-ss(.7,1,f)));up(q.n,{position:{x:q.x+Math.sin(q.w+f*6)*22,y:q.y+f*190,z:150},rotation:{x:0,y:Math.sin(q.w+f*5)*35,z:Math.sin(q.w+f*4)*12},scale:{x:s,y:s,z:s}})}
  for(const q of blooms)if(q.t>=0){const f=Math.min(1,(now-q.t)/.9);if(q.done===q.t)continue;const s=Math.max(.001,1-Math.pow(1-f,3)*Math.cos(f*9));up(q.n,{position:{x:q.x,y:gy(q.x,q.z)-2,z:q.z},scale:{x:s,y:s,z:s}});if(f>=1)q.done=q.t}};
 frame();setTimeout(()=>{let c=0,t=performance.now();const f=()=>{c++;const e=performance.now()-t;if(e<2500)return requestAnimationFrame(f);if(c/e*1000<38)for(let i=2;i<12;i+=2)up('Grass · '+i,{visible:false})};f()},2500);await new Promise(r=>setTimeout(r,500));A.style.opacity=0;setTimeout(()=>A.remove(),1400)}
main().catch(e=>{console.error('Pet10x scene',e);window.__err=String(e&&e.stack||e);const v=document.getElementById('veil');if(v)v.remove()});
