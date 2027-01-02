/* 双臂 PiPER 白模：鼠标进来，两只手一起跟着走；按住左键画一条线，松手后两条臂沿线执行，线过了中间就换手。
   连杆、关节轴和限位都来自松灵官方模型（assets/piper-model.js，MIT），姿态是逆运动学实时解的，不是录好的动画。
   用浏览器自带的 WebGL2 画，没有第三方库。看不见、没在动的时候不画。 */
window.ARM=(function(){
const C=document.getElementById('armCv');if(!C)return null;
const box=C.closest('.arm-stage'),calm=matchMedia('(prefers-reduced-motion: reduce)'),{sin,cos,hypot,min,max,abs,PI}=Math,lim=(v,a,b)=>min(b,max(a,v));
const X=.47,GAP=.045,READY=[0,-.03,.27],FOLD=[0,.12,-.12,0,.3,0],PREF=[0,1.35,-1.3,0,.35,0];
let K,gl,P={},arms=[],vis=false,raf=0,last=0,aim=null,cur=READY.slice(),goal=READY.slice(),look=[0,0],W=0,H=0,cam,state='idle',mouse=false,poke=0,lk=[0,0],mode='follow',path=null,ghost=null,clock=0,used=false;
const chip=document.createElement('span');chip.className='arm-chip';chip.setAttribute('aria-hidden','true');box.append(chip);
const Tx=(s,...v)=>typeof T==='function'?T(s,...v):s.replace('{0}',v[0]),say=(s,...v)=>{const x=s?Tx(s,...v):'';if(chip.textContent!==x)chip.textContent=x;chip.dataset.m=mode};
const tip0=()=>say(used?'':matchMedia('(hover:none)').matches?'横着滑，或按住再画':'按住左键，画一条轨迹');

/* ---- 矩阵，列主序 ---- */
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
const TR=(p,q)=>{const n=hypot(...q),[w,x,y,z]=q.map(v=>v/n);return new Float32Array([1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),0,2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),0,2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y),0,...p,1])};
const norm=v=>{const n=hypot(...v)||1;return v.map(x=>x/n)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const lookAt=(e,t)=>{const f=norm(e.map((v,i)=>t[i]-v)),s=norm(cross(f,[0,0,1])),u=cross(s,f);return{m:new Float32Array([s[0],u[0],-f[0],0,s[1],u[1],-f[1],0,s[2],u[2],-f[2],0,-dot(s,e),-dot(u,e),dot(f,e),1]),e,f,s,u}};
const persp=(fy,a,n,f)=>{const t=1/Math.tan(fy/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])};
const ortho=(r,n,f)=>new Float32Array([1/r,0,0,0,0,1/r,0,0,0,0,2/(n-f),0,0,0,(f+n)/(n-f),1]);

/* ---- 运动学 ---- */
const step=(M,l,q)=>{const m=mul(M,l.L);if(l.slide){const d=l.ax*q;for(let r=0;r<3;r++)m[12+r]+=m[8+r]*d}else if(l.r){const c=cos(l.ax*q),s=sin(l.ax*q);for(let r=0;r<3;r++){const a=m[r],b=m[4+r];m[r]=a*c+b*s;m[4+r]=b*c-a*s}}return m};
const fk=(a,q,g)=>{const o=[];K.forEach((l,i)=>{const M=l.p<0?a.B:o[l.p];o.push(step(M,l,i===0?0:i<7?q[i-1]:i===7?g:-g))});return o};
let TIP=.2;
const tool=(a,q)=>{let m=a.B;for(let i=0;i<7;i++)m=step(m,K[i],i?q[i-1]:0);return[m[12]+m[8]*TIP,m[13]+m[9]*TIP,m[14]+m[10]*TIP,m[8],m[9],m[10]]};
/* 阻尼最小二乘：指尖到位、夹爪朝向鼠标，多出来的自由度往舒服的姿势靠 */
function solve(a,q,p,d,n){const w=.16,t=[...p,...d.map(v=>v*w)],f=q=>{const o=tool(a,q);return[o[0],o[1],o[2],o[3]*w,o[4]*w,o[5]*w]};q=q.slice();
 for(let it=0;it<n;it++){const y=f(q),e=y.map((v,i)=>t[i]-v),J=[];for(let j=0;j<6;j++){const k=q.slice();k[j]+=1e-4;J.push(f(k).map((v,i)=>(v-y[i])/1e-4))}
  const A=[];for(let i=0;i<6;i++){A.push([]);for(let j=0;j<6;j++){let s=i===j?(i===3||i===5?6e-4:1.5e-4):0;for(let k=0;k<6;k++)s+=J[i][k]*J[j][k];A[i].push(s)}let b=(PREF[i]-q[i])*(i===3||i===5?6e-4:i===0?0:2e-5);for(let k=0;k<6;k++)b+=J[i][k]*e[k];A[i].push(b)}
  for(let i=0;i<6;i++){for(let r=i+1;r<6;r++){const m=A[r][i]/A[i][i];for(let c=i;c<7;c++)A[r][c]-=m*A[i][c]}}
  const x=[];for(let i=5;i>=0;i--){let s=A[i][6];for(let c=i+1;c<6;c++)s-=A[i][c]*x[c];x[i]=s/A[i][i]}
  for(let i=0;i<6;i++){const r=K[i+1].r;q[i]=lim(q[i]+lim(x[i],-.35,.35),r[0],r[1])}}
 return q}
/* 两只手各守半边，指尖隔开一段，不会撞到一起 */
function plan(){arms.forEach(a=>{const s=a.s,c=goal,W0=[s*(X-.13),0,.3];let d=norm([-s*max(.16,(W0[0]-c[0])*s),c[1],c[2]-W0[2]]);let p=[c[0]-d[0]*GAP,c[1]-d[1]*GAP,c[2]-d[2]*GAP];
  p[0]=s*lim(p[0]*s,GAP*1.15,X-.17);p[2]=max(.03,p[2]);const r=p.map((v,i)=>v-[s*X,0,.123][i]),L=hypot(...r);if(L>.6)p=p.map((v,i)=>[s*X,0,.123][i]+r[i]*.6/L);a.p=p;a.q1=solve(a,a.q1,p,d,a.fresh?40:7);a.fresh=false})}

/* ---- 网格：30° 以内的面算圆滑，超过就当棱边 ---- */
const un=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
function mesh(l){const q=un(l.v,Uint16Array),ao=un(l.a,Uint8Array),f=un(l.f,Uint16Array),n=q.length/3,v=new Float32Array(q.length),N=f.length/3,fn=new Float32Array(N*3),st=new Uint32Array(n+1),ad=new Uint32Array(f.length);
 for(let i=0;i<v.length;i++)v[i]=l.lo[i%3]+q[i]*l.s;
 for(let i=0;i<N;i++){const a=f[i*3]*3,b=f[i*3+1]*3,c=f[i*3+2]*3,x=cross([v[b]-v[a],v[b+1]-v[a+1],v[b+2]-v[a+2]],[v[c]-v[a],v[c+1]-v[a+1],v[c+2]-v[a+2]]);fn.set(x,i*3)}
 for(const i of f)st[i+1]++;for(let i=0;i<n;i++)st[i+1]+=st[i];const k=st.slice();for(let i=0;i<f.length;i++)ad[k[f[i]]++]=i/3|0;
 const o=new Float32Array(f.length*7);for(let i=0;i<f.length;i++){const t=(i/3|0)*3,u=f[i],a=fn[t],b=fn[t+1],c=fn[t+2],la=hypot(a,b,c)||1;let x=0,y=0,z=0;for(let j=st[u];j<st[u+1];j++){const g=ad[j]*3,A=fn[g],B=fn[g+1],D=fn[g+2],lb=hypot(A,B,D);if((a*A+b*B+c*D)>.84*la*lb){x+=A;y+=B;z+=D}}const m=hypot(x,y,z)||1;o.set([v[u*3],v[u*3+1],v[u*3+2],x/m,y/m,z/m,ao[u]/255],i*7)}
 const va=gl.createVertexArray();gl.bindVertexArray(va);gl.bindBuffer(34962,gl.createBuffer());gl.bufferData(34962,o,35044);[[0,3,0],[1,3,12],[2,1,24]].forEach(([i,s,p])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,s,5126,false,28,p)});return{va,n:f.length}}

/* ---- 着色 ---- */
const HD='#version 300 es\nprecision highp float;precision highp sampler2DShadow;\n',SH=`uniform sampler2DShadow S;uniform mat4 LM;float sh(vec3 p,float b){vec4 q=LM*vec4(p,1.);vec3 c=q.xyz/q.w*.5+.5;if(c.x<0.||c.y<0.||c.x>1.||c.y>1.)return 1.;float s=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++)s+=texture(S,vec3(c.xy+vec2(i,j)*R,c.z-b));return s/25.;}`;
const SRC={
 a:[HD+`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in float o;uniform mat4 M,V;out vec3 w,N;out float ao;void main(){vec4 q=M*vec4(p,1.);w=q.xyz;N=mat3(M)*n;ao=o;gl_Position=V*q;}`,
  HD+`in vec3 w,N;in float ao;uniform vec3 E,D;uniform float R,dk;uniform vec4 gh;out vec4 o;`+SH+`void main(){vec3 n=normalize(N),v=normalize(E-w);if(dot(n,v)<0.)n=-n;float l=max(dot(n,D),0.)*sh(w+n*.004,.0012);float a=mix(.32,1.,ao);a*=mix(.72,1.,smoothstep(0.,.14,w.z));
   vec3 sky=mix(vec3(.80,.83,.95),vec3(.46,.48,.66),dk),gr=mix(vec3(.60,.57,.60),vec3(.16,.15,.24),dk);vec3 c=mix(gr,sky,n.z*.5+.5)*a*.62+vec3(1.,.97,.93)*l*.62;c+=vec3(.42,.38,.9)*pow(1.-max(dot(n,v),0.),3.)*mix(.10,.34,dk)*a;
   vec3 h=normalize(v+D);c+=pow(max(dot(n,h),0.),48.)*.14*l;c*=.97;o=vec4(pow(c,vec3(.94)),1.);if(gh.a>0.)o=vec4(gh.rgb*(.5+.6*(n.z*.5+.5)*a)+.25*pow(1.-max(dot(n,v),0.),2.),gh.a*(.8+.4*pow(1.-max(dot(n,v),0.),2.)));}`],
 f:[HD+`layout(location=0)in vec3 p;uniform mat4 V;out vec3 w;void main(){w=p;gl_Position=V*vec4(p,1.);}`,
  HD+`in vec3 w;uniform float R,dk;uniform vec3 G;out vec4 o;`+SH+`void main(){float r=length(w.xy*vec2(.8,1.25)),f=smoothstep(1.15,.25,r);vec2 g=abs(fract(w.xy*10.+.5)-.5)/fwidth(w.xy*10.);float l=(1.-min(min(g.x,g.y),1.))*mix(.16,.3,dk)*f;float s=(1.-sh(w,.0015))*mix(.24,.5,dk)*f;
   float k=0.;for(int i=-1;i<2;i+=2){float d=length(w.xy-vec2(float(i)*${X},0.));k+=smoothstep(.15,.045,d)*.22;}float q=length(w.xy-G.xy),t=(smoothstep(.0035,.0,abs(q-.022))*.75+smoothstep(.022,.0,q)*.22)*G.z;s=max(s,k*f);
   vec3 c=mix(mix(vec3(.16,.14,.34),vec3(0.,0.,.03),dk),mix(vec3(.36,.36,.84),vec3(.62,.6,1.),dk),step(s,max(l,t)));o=vec4(c,max(s,max(l,t)));}`],
 l:[HD+`layout(location=0)in vec3 p;layout(location=1)in vec3 a;uniform mat4 V;uniform float fl;out vec3 q;void main(){q=a;gl_Position=V*vec4(p.xy,fl>0.?.0015:p.z,1.);}`,
  HD+`in vec3 q;uniform float done,fade,hw,fl,dk;out vec4 o;void main(){vec3 c=q.z<.5?mix(vec3(.33,.33,.86),vec3(.58,.57,1.),dk):mix(vec3(.82,.18,.44),vec3(1.,.46,.66),dk);float y=abs(q.y)*hw,d=fwidth(y)+1e-5,m=mod(q.x+.0125,.025)-.0125;float ln=1.-smoothstep(hw*.3-d,hw*.3,y),dot=1.-smoothstep(hw*.8-d,hw*.8,length(vec2(m,y)));float past=step(q.x,done);float a=max(ln*mix(.55,1.,past),dot*mix(.95,1.,past));if(fl>0.){c=vec3(.1,.08,.25);a=ln*.22;}o=vec4(c,a*fade);}`],
 d:[HD+`layout(location=0)in vec3 p;uniform mat4 M,V;void main(){gl_Position=V*M*vec4(p,1.);}`,HD+`void main(){}`]};
function prog([a,b]){const p=gl.createProgram();[[35633,a],[35632,b]].forEach(([t,s])=>{const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)});gl.linkProgram(p);if(!gl.getProgramParameter(p,35714))throw Error('shader '+gl.getProgramInfoLog(p));const u={p};for(let i=gl.getProgramParameter(p,35718);i--;){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return u}
const SUN=norm([-.38,-.62,1.05]),SZ=2048;let LM,fbo,fva,lva,lvb,meshes=[];
function setup(){gl=C.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,powerPreference:'low-power'});if(!gl)throw Error('no webgl2');
 for(const k in SRC)P[k]=prog(SRC[k]);const t=gl.createTexture();gl.bindTexture(3553,t);gl.texStorage2D(3553,1,33190,SZ,SZ);[[10241,9729],[10240,9729],[10242,33071],[10243,33071],[34892,34894],[34893,515]].forEach(x=>gl.texParameteri(3553,...x));fbo=gl.createFramebuffer();gl.bindFramebuffer(36160,fbo);gl.framebufferTexture2D(36160,36096,3553,t,0);gl.bindFramebuffer(36160,null);
 fva=gl.createVertexArray();gl.bindVertexArray(fva);gl.bindBuffer(34962,gl.createBuffer());gl.bufferData(34962,new Float32Array([-2,-2,0,2,-2,0,-2,2,0,2,2,0]),35044);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,5126,false,0,0);
 lva=gl.createVertexArray();gl.bindVertexArray(lva);lvb=gl.createBuffer();gl.bindBuffer(34962,lvb);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,5126,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,5126,false,24,12);
 const c=[0,0,.2];LM=mul(ortho(.95,.2,3.4),lookAt(c.map((v,i)=>v+SUN[i]*1.8),c).m);gl.enable(2929)}
function size(){const r=C.getBoundingClientRect(),d=min(devicePixelRatio||1,2);W=r.width;H=r.height;const w=Math.round(W*d),h=Math.round(H*d);if(C.width!==w||C.height!==h){C.width=w;C.height=h}}
/* 从侧面略高处看过去，两条臂都在画面里；鼠标移动时镜头轻轻跟一点 */
function view(){const a=W/H,fy=a>1.25?.42:.5,half=Math.tan(fy/2),need=max(.66/(half*a),.40/half),yaw=-PI/2+.16+lk[0]*.07,pit=.27-lk[1]*.035,t=[0,0,.255],e=[t[0]+need*1.06*cos(yaw)*cos(pit),t[1]+need*1.06*sin(yaw)*cos(pit),t[2]+need*1.06*sin(pit)];cam=lookAt(e,t);cam.fy=fy;cam.a=a;cam.V=mul(persp(fy,a,.3,8),cam.m)}
function draw(){size();if(!W)return;view();const dk=+document.documentElement.classList.contains('dark');arms.forEach(a=>a.M=fk(a,a.q,a.g));
 const all=(u,V)=>{gl.uniformMatrix4fv(u.V,false,V);arms.forEach(a=>meshes.forEach((m,i)=>{gl.uniformMatrix4fv(u.M,false,a.M[i]);gl.bindVertexArray(m.va);gl.drawArrays(4,0,m.n)}))};
 gl.bindFramebuffer(36160,fbo);gl.viewport(0,0,SZ,SZ);gl.clear(256);gl.useProgram(P.d.p);gl.disable(3042);all(P.d,LM);
 gl.bindFramebuffer(36160,null);gl.viewport(0,0,C.width,C.height);gl.clearColor(0,0,0,0);gl.clear(16640);
 gl.useProgram(P.a.p);gl.uniform3fv(P.a.E,cam.e);gl.uniform3fv(P.a.D,SUN);gl.uniform1f(P.a.R,1.1/SZ);gl.uniform1f(P.a.dk,dk);gl.uniformMatrix4fv(P.a.LM,false,LM);gl.uniform4f(P.a.gh,0,0,0,0);all(P.a,cam.V);
 gl.enable(3042);gl.blendFuncSeparate(770,771,1,771);gl.useProgram(P.f.p);gl.uniformMatrix4fv(P.f.V,false,cam.V);gl.uniformMatrix4fv(P.f.LM,false,LM);gl.uniform1f(P.f.R,1.6/SZ);gl.uniform1f(P.f.dk,dk);gl.uniform3f(P.f.G,cur[0],cur[1],poke);gl.bindVertexArray(fva);gl.drawArrays(5,0,4);if(path)line(dk);if(ghost)shade(dk);api.frames++}
/* 轨迹：一条始终朝向镜头的带子，路点画成圆点，地上再投一条淡影 */
function line(dk){const L=path.pts,n=L.length;if(n<2)return;const hw=.0062*max(1,760/W),o=new Float32Array(n*12);for(let i=0;i<n;i++){const a=L[max(0,i-1)].p,b=L[min(n-1,i+1)].p,p=L[i].p,sd=norm(cross(b.map((v,j)=>v-a[j]),p.map((v,j)=>cam.e[j]-v)));for(let k=0;k<2;k++)o.set([...p.map((v,j)=>v+sd[j]*hw*(k?1:-1)),L[i].l,k?1:-1,L[i].k],(i*2+k)*6)}
 gl.useProgram(P.l.p);gl.bindVertexArray(lva);gl.bindBuffer(34962,lvb);gl.bufferData(34962,o,35048);gl.uniformMatrix4fv(P.l.V,false,cam.V);gl.uniform1f(P.l.done,path.done);gl.uniform1f(P.l.hw,hw);gl.uniform1f(P.l.dk,dk);gl.depthMask(false);gl.uniform1f(P.l.fl,1);gl.uniform1f(P.l.fade,path.fade);gl.drawArrays(5,0,n*2);
 gl.uniform1f(P.l.fl,0);gl.disable(2929);gl.uniform1f(P.l.fade,path.fade*.3);gl.drawArrays(5,0,n*2);gl.enable(2929);gl.uniform1f(P.l.fade,path.fade);gl.drawArrays(5,0,n*2);gl.depthMask(true)}
/* 影子臂：先只写深度，再上色，里面的零件就不会透出来 */
function shade(dk){const M=fk(ghost.a,ghost.q,.012),c=ghost.a.s<0?[.42,.42,.95]:[.9,.32,.56];gl.useProgram(P.a.p);gl.uniform4f(P.a.gh,...c,ghost.o*(dk?.55:.5));gl.enable(32823);gl.polygonOffset(1,2);for(const pass of[0,1]){gl.colorMask(pass,pass,pass,pass);if(pass)gl.depthFunc(515);meshes.forEach((m,i)=>{if(!i)return;gl.uniformMatrix4fv(P.a.M,false,M[i]);gl.bindVertexArray(m.va);gl.drawArrays(4,0,m.n)})}gl.depthFunc(513);gl.disable(32823)}

/* ---- 规划：画的线 → 平滑、等距取点 → 分给两条臂 → 每个路点解一次关节角 → 按速度和加速度上限排时间 ---- */
const side=(x,k)=>k===0?(x>.03?1:0):k===1?(x<-.03?0:1):x>0?1:0,dir=(a,p)=>{const w=[a.s*(X-.13),0,.3];return norm([-a.s*max(.16,(w[0]-p[0])*a.s),p[1]*.8,p[2]-w[2]])};
const pen=(x,y)=>{const p=ray(x,y);p[0]=lim(p[0],-.3,.3);const b=[p[0]<0?-X:X,0,.123],r=p.map((v,i)=>v-b[i]),L=hypot(...r);return L>.575?b.map((v,i)=>v+r[i]*.575/L):p};
const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function measure(P){let l=0,k=-1;path={done:-1,fade:1,pts:P.map((p,i)=>{if(i)l+=dist(p,P[i-1]);k=side(p[0],k);return{p,l,k}})};return l}
function smooth(P){for(let n=0;n<3;n++){const o=[P[0]];for(let i=1;i<P.length-1;i++)o.push(P[i].map((v,j)=>v*.5+(P[i-1][j]+P[i+1][j])*.25));o.push(P[P.length-1]);P=o}const o=[P[0]];let need=.005;for(let i=1;i<P.length;i++){let a=P[i-1],d=dist(a,P[i]);while(d>=need){a=a.map((v,j)=>v+(P[i][j]-v)*need/d);o.push(a);d-=need;need=.005}need-=d}o.push(P[P.length-1]);return o}
function compile(raw){const total=measure(smooth(raw)),L=path.pts,S=[];L.forEach((v,i)=>{const t=S[S.length-1];if(t&&t.k===v.k)t.to=i;else S.push({k:v.k,from:i,to:i})});
 for(let i=S.length-1;i>=0&&S.length>1;i--)if(L[S[i].to].l-L[S[i].from].l<.03){const m=S[i-1]||S[i+1];m.from=min(m.from,S[i].from);m.to=max(m.to,S[i].to);S.splice(i,1)}
 for(let i=S.length-1;i>0;i--)if(S[i].k===S[i-1].k){S[i-1].to=S[i].to;S.splice(i,1)}
 S.forEach((g,i)=>{if(i)g.from=S[i-1].to;const a=arms[g.k];let q=a.q;g.Q=[];for(let j=g.from;j<=g.to;j++){if(j>g.from||!i)L[j].k=g.k;q=solve(a,j===g.from?PREF:q,L[j].p,dir(a,L[j].p),j===g.from?70:12);g.Q.push(q)}
  const n=g.Q.length,ds=[],v=Array(n).fill(0);for(let j=1;j<n;j++){const d=max(1e-4,L[g.from+j].l-L[g.from+j-1].l),w=max(...g.Q[j].map((x,m)=>abs(x-g.Q[j-1][m])));ds[j]=d;v[j]=j<n-1?min(.46,d/max(1e-6,w)*2.4):0}
  v[0]=0;for(let j=1;j<n;j++)v[j]=min(v[j],Math.sqrt(v[j-1]**2+2*1.1*ds[j]));for(let j=n-2;j>=0;j--)v[j]=min(v[j],Math.sqrt(v[j+1]**2+2*1.1*ds[j+1]));g.T=[0];for(let j=1;j<n;j++)g.T.push(g.T[j-1]+2*ds[j]/max(.02,v[j]+v[j-1]));g.l=L.slice(g.from,g.to+1).map(x=>x.l)});
 const at=arms.map(a=>a.q.slice()),hold=(k,i)=>{const nx=S.slice(i).find(g=>g.k===k),a=arms[k],p=nx?[a.s*.2,L[nx.from].p[1]*.5,max(.16,L[nx.from].p[2])]:[a.s*.2,READY[1],.3];return solve(a,PREF,p,dir(a,p),60)};
 arms.forEach(a=>{a.tr=[]});const mv=(k,t,q,f=1)=>{const d=max(.42,max(...q.map((v,i)=>abs(v-at[k][i])))/1.6)*f;arms[k].tr.push({t0:t,t1:t+d,a:at[k],b:q});at[k]=q;return t+d};let t=0;
 const other=1-S[0].k;mv(other,0,hold(other,0));S.forEach((g,i)=>{const a=arms[g.k],e=i?max(t+.16,...a.tr.map(x=>x.t1)):t;let b=mv(g.k,e,g.Q[0]);a.tr.push({t0:b,t1:b+g.T[g.T.length-1],g});at[g.k]=g.Q[g.Q.length-1];t=b+g.T[g.T.length-1];if(i<S.length-1)mv(g.k,t,hold(g.k,i+1))});
 path.end=t;path.S=S;path.total=total;const z=S[S.length-1];ghost={a:arms[z.k],q:at[z.k].slice(),o:1};return path}
const ease=u=>u*u*u*(u*(u*6-15)+10);
function play(t){let who='';arms.forEach((a,k)=>{const x=a.tr.filter(x=>x.t0<=t).pop();if(!x)return;if(!x.g){const u=ease(min(1,(t-x.t0)/(x.t1-x.t0)));a.q=x.a.map((v,i)=>v+(x.b[i]-v)*u);return}
  const g=x.g,T=g.T,c=min(t-x.t0,T[T.length-1]);let i=1;while(i<T.length-1&&T[i]<c)i++;const u=lim((c-T[i-1])/max(1e-6,T[i]-T[i-1]),0,1);a.q=g.Q[i-1].map((v,j)=>v+(g.Q[i][j]-v)*u);if(t<=x.t1+.05){path.done=g.l[i-1]+(g.l[i]-g.l[i-1])*u;who=k?'右臂执行中':'左臂执行中'}});if(who)say(who);a_grip()}
const a_grip=()=>arms.forEach(a=>{a.g1=.006});
function settle(){mode='follow';ghost=null;arms.forEach(a=>{a.v.fill(0);a.q1=a.q.slice();a.w=3.2;a.n=performance.now()+600});tip0()}

/* 鼠标落在一个稍微后仰的面上：往上是抬高，往下是靠近看的人 */
function ray(x,y){const t=Math.tan(cam.fy/2),u=(x/W*2-1)*t*cam.a,v=(1-y/H*2)*t,d=norm([0,1,2].map(i=>cam.f[i]+cam.s[i]*u+cam.u[i]*v)),n=norm([0,1,-.55]),p0=[0,0,.27],k=dot(n,p0.map((c,i)=>c-cam.e[i]))/dot(n,d),h=cam.e.map((c,i)=>c+d[i]*k);return[lim(h[0],-.42,.42),lim(h[1],-.22,.2),lim(h[2],.05,.56)]}
const aimAt=(x,y)=>{if(!cam||mode==='draw')return;aim=ray(x,y);look=[lim(x/W*2-1,-1,1),lim(y/H*2-1,-1,1)];if(!calm.matches)go()};

function frame(now){raf=0;if(!vis||document.hidden||state!=='on')return;const dt=min(.05,(now-(last||now-16))/1000);last=now;let live=false;const T=aim||READY;
 for(let i=0;i<3;i++){const d=T[i]-goal[i];goal[i]+=d*(1-Math.exp(-dt*13));cur[i]+=(goal[i]-cur[i])*(1-Math.exp(-dt*20));if(abs(d)>4e-4)live=true}
 const po=(mouse&&mode!=='run'||aim&&mode==='follow'?1:0)-poke;poke+=po*(1-Math.exp(-dt*8));if(abs(po)>.01)live=true;
 if(mode==='follow'){for(let i=0;i<2;i++){const d=look[i]-lk[i];lk[i]+=d*(1-Math.exp(-dt*6));if(abs(d)>.004)live=true}plan();if(path){path.fade-=dt*1.3;live=true;if(path.fade<=0)path=null}}
 else{live=true;if(mode==='run'){clock+=dt;play(clock);if(clock>=path.end+.12){path.done=1e3;settle()}}else if(ghost)ghost.q=solve(ghost.a,ghost.q,ghost.p,dir(ghost.a,ghost.p),8)}
 arms.forEach((a,k)=>{if(mode!=='run')for(let i=0;i<6;i++){const w=a.w,acc=w*w*(a.q1[i]-a.q[i])-2*w*a.v[i];a.v[i]=lim(a.v[i]+acc*dt,-3.6,3.6);a.q[i]+=a.v[i]*dt;if(abs(a.v[i])>.002||abs(a.q1[i]-a.q[i])>.002)live=true}
  a.w+=(11-a.w)*(1-Math.exp(-dt*1.4));if(mouse&&mode==='follow'&&now>a.n){a.g1=a.g1>.02?.004+Math.random()*.012:.026+Math.random()*.009;a.n=now+900+Math.random()*2600}const d=a.g1-a.g;a.g+=d*(1-Math.exp(-dt*11));if(abs(d)>2e-4)live=true});
 draw();if(live||mouse)raf=requestAnimationFrame(frame);else last=0}
/* 小鼠标把卡片搭出来之后才展开，不在幕后先动 */
const card=C.closest('.card')||box,up=()=>!card.classList.contains('fx-r')||card.classList.contains('in');new MutationObserver(()=>go()).observe(card,{attributes:true,attributeFilter:['class']});
const go=()=>{if(!raf&&vis&&up()&&state==='on'&&!document.hidden)raf=requestAnimationFrame(frame)};
/* 减少动效：不跟随，点哪儿直接摆到哪儿 */
const snap=()=>{goal=(aim||READY).slice();cur=goal.slice();poke=aim?1:0;arms.forEach(a=>{a.fresh=true});plan();arms.forEach(a=>{a.q=a.q1.slice();a.v.fill(0);a.g=a.g1});look=[0,0];lk=[0,0];draw()};
const pinch=()=>{arms.forEach(a=>{a.g1=a.g1>.018?.002:.034;a.n=performance.now()+1500})};

async function load(){if(state!=='idle')return;state='loading';try{if(!window.PIPER)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='assets/piper-model.js';s.onload=ok;s.onerror=no;document.head.append(s)});
  K=window.PIPER.map(l=>({...l,L:TR(l.pos,l.q)}));setup();for(const l of K){meshes.push(mesh(l));await new Promise(f=>setTimeout(f))}
  TIP=api.tip();arms=[-1,1].map(s=>({s,B:s<0?TR([-X,0,0],[1,0,0,0]):TR([X,0,0],[0,0,0,1]),q:FOLD.slice(),q1:PREF.slice(),v:[0,0,0,0,0,0],g:.004,g1:.03,w:3.2,n:0,fresh:true}));
  state='on';size();view();if(calm.matches)snap();else{draw();go()}box.classList.add('on');tip0()}catch(e){state='off';console.warn('白模没加载出来，显示静态图',e)}}
const api={get state(){return state},get mode(){return mode},get path(){return path},get clock(){return clock},get arms(){return arms},get goal(){return goal},frames:0,fk:(k,q,g)=>fk(arms[k],q,g),busy:()=>raf,solve,tool,
 tip(){const l=K[7],v=un(l.v,Uint16Array);let m=-1;for(let i=0;i<v.length;i+=3){const p=[0,1,2].map(j=>l.lo[j]+v[i+j]*l.s);m=max(m,l.L[2]*p[0]+l.L[6]*p[1]+l.L[10]*p[2]+l.L[14])}return m},set(x,y){aimAt(x,y)},
 still(q){arms.forEach((a,i)=>{a.q=q[i].slice()});draw()}};

const pos=e=>{const r=C.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
let raw=null,hit=0;
const add=(x,y)=>{const p=pen(x,y);goal=p.slice();aim=p.slice();if(raw.length&&dist(p,raw[raw.length-1])<.004)return;raw.push(p);const n=measure(raw);if(n>.03){if(mode!=='draw'){mode='draw';arms.forEach(a=>{a.q1=a.q.slice()})}const k=path.pts[path.pts.length-1].k,a=arms[k];if(!ghost||ghost.a!==a)ghost={a,q:solve(a,a.q,p,dir(a,p),40),o:1};ghost.p=p;say('规划中，{0} 个路点',Math.floor(n/.025)+1)}if(calm.matches){if(ghost)ghost.q=solve(ghost.a,ghost.q,p,dir(ghost.a,p),20);draw()}else go()};
const run=()=>{used=true;compile(raw);raw=null;if(calm.matches){arms.forEach(a=>{const x=a.tr[a.tr.length-1];a.q=(x.g?x.g.Q[x.g.Q.length-1]:x.b).slice();a.q1=a.q.slice();a.v.fill(0)});path.done=1e3;ghost=null;mode='follow';tip0();draw()}else{mode='run';clock=-.18;go()}};
const begin=(x,y)=>{if(mode==='run')settle();size();view();path=null;ghost=null;raw=[];if(!calm.matches)aimAt(x,y);raw.push(pen(x,y))},drop=()=>{if(raw){raw=path=ghost=null;if(mode==='draw')settle();go()}};
/* 手指要先分清是画线还是翻页：横着起手、或按住一小会儿再动，是画线；直接上下滑，是翻页；两根手指归浏览器缩放 */
let tap=null;
C.addEventListener('touchstart',e=>{if(e.touches.length>1){tap=null;drop();return}if(state!=='on')return;const t=e.touches[0];tap={x:t.clientX,y:t.clientY,at:pos(t),t:performance.now()}},{passive:true});
C.addEventListener('touchmove',e=>{if(tap&&!raw){const t=e.touches[0],x=abs(t.clientX-tap.x),y=abs(t.clientY-tap.y);if(hypot(x,y)<5)return;if(e.cancelable&&(x>y*.8||performance.now()-tap.t>220)){begin(...tap.at);add(...pos(t))}tap=null}if(raw&&e.cancelable)e.preventDefault()},{passive:false});
C.addEventListener('contextmenu',e=>{if(tap||raw&&e.pointerType!=='mouse')e.preventDefault()});
C.addEventListener('pointerdown',e=>{if(state!=='on'||e.button||!e.isPrimary)return;hit=0;try{C.setPointerCapture(e.pointerId)}catch(_){}if(e.pointerType==='touch'){if(mode==='follow'&&!calm.matches)aimAt(...pos(e));return}begin(...pos(e))});
C.addEventListener('pointermove',e=>{if(state!=='on'||e.pointerType==='touch'&&!raw)return;if(e.pointerType==='mouse')mouse=!calm.matches;if(raw){(e.getCoalescedEvents?.()||[]).concat(e).slice(-6).forEach(v=>add(...pos(v)));return}if(!calm.matches&&mode==='follow')aimAt(...pos(e));else if(mode==='run'){aim=ray(...pos(e))}});
C.addEventListener('pointerup',()=>{if(!raw)return;if(mode==='draw'&&path&&path.pts[path.pts.length-1].l>.03){hit=1;run()}else{raw=path=ghost=null}});
C.addEventListener('pointercancel',()=>{tap=null;drop()});
C.addEventListener('pointerleave',()=>{mouse=false;if(!calm.matches){aim=null;look=[0,0]}go()});
C.addEventListener('click',e=>{tap=null;if(state!=='on'||hit){hit=0;return}if(mode==='run')settle();aimAt(...pos(e));pinch();calm.matches?snap():go()});
/* 回车：不用鼠标也能看一遍规划和执行 */
const demo=()=>{if(mode==='run')settle();raw=[];for(let i=0;i<=60;i++){const u=i/60,z=.27+.11*sin(u*PI*3);raw.push([-.27+.54*u,(z-.27)*.55,z])}run()};
C.addEventListener('keydown',e=>{const d={ArrowLeft:[-.05,0],ArrowRight:[.05,0],ArrowUp:[0,.05],ArrowDown:[0,-.05]}[e.key];if(state!=='on'||!d&&e.key!==' '&&e.key!=='Enter')return;e.preventDefault();if(e.key==='Enter'){demo();return}if(mode!=='follow')return;if(d){const a=aim||READY;const z=lim(a[2]+d[1],.05,.56);aim=[lim(a[0]+d[0],-.42,.42),lim((z-.27)*.55,-.22,.2),z]}else pinch();calm.matches?snap():go()});
C.addEventListener('blur',()=>{if(!mouse&&!calm.matches){aim=null;go()}});
C.addEventListener('webglcontextlost',e=>{e.preventDefault();state='off';box.classList.remove('on');chip.textContent=''});document.addEventListener('langchange',()=>{if(state==='on'&&mode==='follow')tip0()});
new IntersectionObserver((l,o)=>{if(l.some(x=>x.isIntersecting)){o.disconnect();load()}},{rootMargin:'700px 0px'}).observe(box);
/* 手机网慢：离得还远时先把模型文件下载好，不解析，不影响正在放的动画 */
if(matchMedia('(hover:none)').matches)new IntersectionObserver((l,o)=>{if(l.some(x=>x.isIntersecting)){o.disconnect();if(state==='idle'){const k=document.createElement('link');k.rel='preload';k.as='script';k.href='assets/piper-model.js';document.head.append(k)}}},{rootMargin:'2600px 0px'}).observe(box);
/* 露出小半之后才从收起的姿势展开 */
new IntersectionObserver(l=>{vis=l[l.length-1].isIntersecting;last=0;go()},{threshold:.35}).observe(box);
addEventListener('resize',()=>{if(state==='on')draw()});document.addEventListener('visibilitychange',()=>{last=0;go()});
new MutationObserver(()=>{if(state==='on')draw()}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
return api})();
