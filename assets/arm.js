/* 双臂小仿真：canvas 2D + 两连杆逆运动学，没有第三方库。
   鼠标进来：两只夹爪朝着鼠标、跟着走，不定时开合。点一下：近的那只夹过去，碰到方块就夹住，再点一下放下。
   不在视口里、标签页隐藏、或者已经停稳时，不占用任何一帧。
   减少动效时不跟随、不自己开合，只有点击或按键时直接摆到位。 */
(function(){
const sec=document.getElementById('arm'),cv=document.getElementById('armCv');if(!cv||!cv.getContext)return;
const g=cv.getContext('2d'),R=document.documentElement,calm=matchMedia('(prefers-reduced-motion: reduce)'),PI=Math.PI;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),near=a=>Math.atan2(Math.sin(a),Math.cos(a));
let W=0,H=0,K=1,floor=0,L=0,G=0,C={},vis=false,raf=0,last=0,ptr=null,inside=false;
/* 每条手臂：三个关节角 q，速度 v，夹爪开度 o（0 合，1 开） */
const arms=[-1,1].map(s=>({s,q:[0,0,0],v:[0,0,0],o:1,to:1,next:0,job:null,held:null}));
const boxes=[{f:.42,c:'#7c6cf0',c2:'#5b5bd6'},{f:.58,c:'#e08be6',c2:'#c05fcb'}].map(b=>({...b,x:0,y:0,vy:0,by:null}));

function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;const d=Math.min(2,devicePixelRatio||1),first=!W,k=first?1:w/W;cv.width=w*d;cv.height=h*d;g.setTransform(d,0,0,d,0,0);
  W=w;H=h;K=clamp(w/780,.66,1.25);floor=H-44*K;L=clamp(W*.2,76,(H-80)*.76);G=46*K;
  arms.forEach(a=>{a.x=W/2+a.s*W*.34;a.y=floor-46*K;if(first){aim(a,home(a));a.q=[...a.g]}});
  boxes.forEach(b=>{b.w=38*K;b.x=first?b.f*W:b.x*k;if(!b.by){b.y=floor-b.w/2;b.vy=0}});paint()}
function theme(){const dk=R.classList.contains('dark');C=dk?{body:'#d9dcf3',edge:'#1a1e2e',hi:'#ffffff',grid:'#ffffff17',table:'#262b45',dim:'#a5acc4',sh:'#0007',pad:'#8b7cf8'}:{body:'#2b2f4e',edge:'#ffffff',hi:'#4a5080',grid:'#5b5bd624',table:'#e9e8fb',dim:'#5d6679',sh:'#17203326',pad:'#8b7cf8'}}

/* ---- 运动学 ---- */
const home=a=>({x:a.x-a.s*W*.13,y:a.y-L*.95,a:PI/2});
function tip(a){const[q,r,t]=a.q,x=a.x+L*Math.cos(q)+L*Math.cos(r),y=a.y+L*Math.sin(q)+L*Math.sin(r);return{wx:x,wy:y,x:x+G*Math.cos(t),y:y+G*Math.sin(t)}}
/* 手腕要到 p，夹爪朝 p.a：解出两根连杆的朝向，肘部取高的那一侧 */
function aim(a,p){let dx=p.x-a.x,dy=p.y-a.y,d=clamp(Math.hypot(dx,dy),L*.35,L*1.97);const b=Math.atan2(dy,dx),c=Math.acos(d/(2*L)),q=Math.sin(b-c)<Math.sin(b+c)?b-c:b+c;a.g=[q,2*b-q,p.a]}
function goal(a){const c=a.job;if(c){const ang=c.down?PI/2:Math.atan2(c.y-a.y+L*.6,c.x-a.x);return{x:c.x-G*Math.cos(ang),y:Math.min(c.y,floor-8)-G*Math.sin(ang),a:ang}}
  if(!ptr||!inside||calm.matches){const h=home(a);if(ptr&&!calm.matches){const e=Math.atan2(ptr.y-h.y,ptr.x-h.x);h.a=PI/2+clamp(near(e-PI/2),-1.5,1.5)}if(a.held)h.a=PI/2;return h}
  /* 跟着鼠标：夹着东西时爪尖朝下、把东西送到鼠标处，空手时停在旁边一点，两只不打架 */
  if(a.held)return{x:ptr.x,y:Math.min(ptr.y,floor-a.held.w/2)-G,a:PI/2};
  const tx=ptr.x+a.s*34*K,ty=Math.min(ptr.y,floor-10),cx=a.x-a.s*L*.25,cy=a.y-L*.9,e=Math.atan2(ty-cy,tx-cx);return{x:tx-G*Math.cos(e),y:Math.min(ty-G*Math.sin(e),floor-20*K),a:e}}

/* ---- 点一下 ---- */
const hit=p=>boxes.find(b=>!b.by&&Math.abs(b.x-p.x)<b.w*.9&&Math.abs(b.y-p.y)<b.w*.9);
function grab(p){const h=arms.find(a=>a.held);if(h){const b=h.held;h.held=b.by=null;b.vy=0;h.to=1;h.next=last+1200;if(calm.matches)still();wake();return}
  const b=hit(p),x=b?b.x:p.x,y=b?b.y:p.y,d=a=>Math.hypot(a.x-x,a.y-y),a=d(arms[0])<=d(arms[1])?arms[0]:arms[1];a.job={x,y,b,down:!!b||y>floor-60*K,t:0};a.to=1;if(calm.matches)still();wake()}
function shut(a){const b=a.job.b;a.to=0;if(b&&!b.by){a.held=b;b.by=a;a.to=b.w/(2*17*K)}a.job=b?null:{...a.job,t:.01,end:1};a.next=last+(b?1e9:500)}
/* 减少动效：不走过程，直接到结果 */
function still(){arms.forEach(a=>{if(a.job){aim(a,goal(a));a.q=[...a.g];const b=a.job.b;shut(a);a.o=a.to;if(!b)a.job=null}a.o=a.to;a.v=[0,0,0]});for(let i=0;i<240;i++)fall(1/60);carry();paint()}

/* ---- 每一帧 ---- */
function carry(){arms.forEach(a=>{if(a.held){const t=tip(a);a.held.x=clamp(t.x,20,W-20);a.held.y=Math.min(t.y,floor-a.held.w/2)}})}
function fall(dt){let on=false;boxes.forEach((b,i)=>{if(b.by)return;const o=boxes[1-i],dx=b.x-o.x,over=!o.by&&Math.abs(dx)<b.w&&b.y<o.y-2;let rest=floor-b.w/2;if(over){if(Math.abs(dx)<b.w*.62)rest=o.y-b.w;else b.x+=Math.sign(dx||1)*dt*160}
  b.vy+=1900*dt;b.y+=b.vy*dt;if(b.y>=rest){b.y=rest;b.vy=b.vy>260?-b.vy*.2:0}if(Math.abs(b.y-rest)>.3||b.vy)on=true});return on}
function step(now){raf=0;if(!vis||document.hidden)return;const dt=Math.min(.033,(now-(last||now))/1000||.016);last=now;let on=false;
  for(const a of arms){aim(a,goal(a));const w=a.job?17:a.s<0?12.5:10.5,n=2,h=dt/n;let err=0;
    for(let i=0;i<3;i++){for(let k=0;k<n;k++){const e=near(a.g[i]-a.q[i]);a.v[i]+=(w*w*e-2*w*a.v[i])*h;a.q[i]+=a.v[i]*h}err+=Math.abs(near(a.g[i]-a.q[i]))+Math.abs(a.v[i])*.05}
    if(a.job){a.job.t+=dt;on=true;if(a.job.end){if(a.job.t>.45){a.job=null;a.to=1}}else if(err<.06||a.job.t>.9)shut(a)}
    else if(!a.held&&inside&&now>a.next){if(a.next)a.to=a.to>.5?.12+Math.random()*.2:1;a.next=now+(a.to>.5?900+Math.random()*2200:260+Math.random()*420)}
    a.o+=(a.to-a.o)*Math.min(1,dt*16);if(err>.004||Math.abs(a.to-a.o)>.01)on=true}
  if(!inside)arms.forEach(a=>{if(!a.held&&!a.job)a.to=1});
  carry();if(fall(dt))on=true;paint();if(on||inside)raf=requestAnimationFrame(step);else last=0}
function wake(){if(!raf&&vis&&!document.hidden&&!calm.matches)raf=requestAnimationFrame(step)}

/* ---- 画 ---- */
const line=(w,c,...p)=>{g.lineWidth=w;g.strokeStyle=c;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()};
const dot=(x,y,r,c,e)=>{g.beginPath();g.arc(x,y,r,0,PI*2);g.fillStyle=c;g.fill();if(e){g.lineWidth=1.6*K;g.strokeStyle=e;g.stroke()}};
const rr=(x,y,w,h,r,c,e)=>{g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h);g.fillStyle=c;g.fill();if(e){g.lineWidth=1.6*K;g.strokeStyle=e;g.stroke()}};
function paint(){if(!W)return;g.clearRect(0,0,W,H);g.lineCap=g.lineJoin='round';
  /* 台面：往里收的网格，像仿真器里的地面 */
  const hz=floor-30*K;g.fillStyle=C.table;g.beginPath();g.moveTo(W*.06,hz);g.lineTo(W*.94,hz);g.lineTo(W+20,H);g.lineTo(-20,H);g.fill();
  for(let i=-8;i<=8;i++)line(1,C.grid,[W/2+i*W*.055,hz],[W/2+i*W*.07,H]);for(const t of[0,.3,.65])line(1,C.grid,[0,hz+(H-hz)*t],[W,hz+(H-hz)*t]);
  const sh=(x,w,h)=>{const k=clamp(1-h/(H*.9),.25,1);g.fillStyle=C.sh;g.beginPath();g.ellipse(x,floor+2,w*(.6+.4*k),5*K*k,0,0,PI*2);g.fill()};
  boxes.forEach(b=>sh(b.x,b.w*.62,floor-b.y));arms.forEach(a=>{const t=tip(a);sh(t.x,20*K,floor-t.y)});
  boxes.filter(b=>!b.by).forEach(cube);arms.forEach(arm);
  g.font=`500 12px JB,ui-monospace,Consolas,monospace`;g.fillStyle=C.dim;arms.forEach(a=>{const d=a.q.map(x=>String(Math.round(near(x)*-57.3)).padStart(4)+'°').join(' ');g.textAlign=a.s<0?'left':'right';g.fillText((a.s<0?'L ':'R ')+(W<560?'':d),a.s<0?18:W-18,H-10)})}
function cube(b){const w=b.w,x=b.x-w/2,y=b.y-w/2;rr(x,y,w,w,7*K,b.c2);rr(x,y,w,w*.3,7*K,b.c)}
function arm(a){const[q,r,t]=a.q,ex=a.x+L*Math.cos(q),ey=a.y+L*Math.sin(q),p=tip(a),w=27*K;
  rr(a.x-34*K,floor-14*K,68*K,16*K,5*K,C.body,C.edge);rr(a.x-19*K,a.y-4*K,38*K,floor-a.y-8*K,6*K,C.body,C.edge);
  const seg=(x0,y0,x1,y1,w)=>{line(w+3*K,C.edge,[x0,y0],[x1,y1]);line(w,C.body,[x0,y0],[x1,y1])};
  seg(a.x,a.y,ex,ey,w);seg(ex,ey,p.wx,p.wy,w*.78);line(4*K,C.hi,[a.x+(ex-a.x)*.22,a.y+(ey-a.y)*.22],[a.x+(ex-a.x)*.78,a.y+(ey-a.y)*.78]);line(3.4*K,C.hi,[ex+(p.wx-ex)*.25,ey+(p.wy-ey)*.25],[ex+(p.wx-ex)*.75,ey+(p.wy-ey)*.75]);
  dot(a.x,a.y,16*K,C.body,C.edge);dot(a.x,a.y,8*K,C.pad);dot(ex,ey,14*K,C.body,C.edge);dot(ex,ey,7*K,C.pad);
  /* 夹爪 */
  g.save();g.translate(p.wx,p.wy);g.rotate(t);const o=(5+17*a.o-2.5)*K;if(a.held){g.save();g.translate(G,0);g.rotate(-t);const h=a.held;cube({...h,x:0,y:0});g.restore()}
  rr(6*K,-20*K,11*K,40*K,4*K,C.body,C.edge);for(const s of[-1,1]){const y=s*(a.held?a.held.w/2+4*K:o);rr(15*K,y-4*K,36*K,8*K,3*K,C.body,C.edge);rr(37*K,y-4*K,14*K,8*K,3*K,C.pad)}
  g.restore();dot(p.wx,p.wy,11*K,C.body,C.edge);dot(p.wx,p.wy,5*K,C.pad)}

/* ---- 输入。上下滑仍然是滚动页面，不抢 ---- */
const at=e=>{const r=cv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
addEventListener('pointermove',e=>{if(!vis||calm.matches)return;ptr=at(e);inside=e.target===cv;wake()},{passive:true});
cv.addEventListener('pointerleave',()=>{inside=false;wake()});
cv.addEventListener('click',e=>{if(e.detail===0)return;ptr=at(e);inside=!calm.matches;grab(ptr)});
cv.addEventListener('keydown',e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d&&e.key!==' '&&e.key!=='Enter')return;e.preventDefault();if(!ptr||ptr.x<0||ptr.x>W||ptr.y<0||ptr.y>H)ptr={x:W/2,y:H*.5};inside=true;
  if(d){ptr={x:clamp(ptr.x+d[0]*24,10,W-10),y:clamp(ptr.y+d[1]*24,10,floor)};if(calm.matches){const a=arms.find(a=>a.held)||arms[ptr.x<W/2?0:1];a.job={x:ptr.x,y:ptr.y,down:true,t:0};aim(a,goal(a));a.q=[...a.g];a.job=null;carry();paint()}else wake()}else grab(ptr)});
cv.addEventListener('blur',()=>{inside=false;wake()});
new IntersectionObserver(l=>{vis=l[l.length-1].isIntersecting;if(vis){last=0;paint();wake()}else inside=false}).observe(cv);
document.addEventListener('visibilitychange',()=>{last=0;wake()});
new MutationObserver(()=>{theme();paint()}).observe(R,{attributes:true,attributeFilter:['class']});
theme();sec.hidden=false;new ResizeObserver(()=>{if(cv.clientWidth!==W||cv.clientHeight!==H)size()}).observe(cv);size();
window.ARM={arms,boxes,get raf(){return raf}};
})();
