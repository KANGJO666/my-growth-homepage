/* 首屏窗口墙和页面动效。都是锦上添花：这个文件出错或没加载，页面内容照样完整。 */
(function(){
const H=document.documentElement,Q=(s,r=document)=>r.querySelector(s),A=(s,r=document)=>[...r.querySelectorAll(s)],E=(t,c)=>{const e=document.createElement(t);if(c)e.className=c;return e};
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
try{

/* 滚动进场：快进视口时整块淡入，0.28 秒，不排队。小鼠标只管首屏（crew.js） */
const items=A('.fx-tiles>div,.section-title,.wk,.works-all,.feed>li,.story-side,.ch,.certs>button,main .card,.arm-t,#armCv,.log-card,.page-head .eyebrow,.page-head h1,.page-head .lead,.page-head .filters,p.hint,.feed-old>summary').filter(e=>!e.closest('.fxhero')&&!(e.matches('p.hint')&&e.closest('.card')));
function show(e){e.classList.add('in')}
try{calm||!window.CREW?H.classList.add('crew-hd'):CREW.start()}catch(e){H.classList.add('crew-hd');console.warn('小鼠标没有启动：',e)}
const io=new IntersectionObserver(l=>l.forEach(x=>{if(x.isIntersecting){io.unobserve(x.target);show(x.target)}}),{rootMargin:'140px 0px'});
items.forEach(e=>{e.classList.add('fx-r');calm?show(e):io.observe(e)});

/* 故事：全部展开或收起；打印时全部展开 */
const all=Q('.st-all'),ds=A('.ch details'),sAll=()=>{all.textContent=T(ds.every(d=>d.open)?'全部收起':'展开全文')};
if(all){all.hidden=false;all.onclick=()=>{const o=!ds.every(d=>d.open);ds.forEach(d=>d.open=o)};ds.forEach(d=>d.addEventListener('toggle',sAll));sAll()}
addEventListener('beforeprint',()=>A('main details').forEach(d=>d.open=true));

/* 鼠标聚光 */
A('.fx-tiles>div,main .card,.log-card').forEach(e=>e.classList.add('fx-spot'));
let mv=0,last;addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;last=e;if(!mv)mv=requestAnimationFrame(()=>{mv=0;const t=last.target.closest&&last.target.closest('.fx-spot');if(!t)return;const r=t.getBoundingClientRect();t.style.setProperty('--mx',last.clientX-r.left+'px');t.style.setProperty('--my',last.clientY-r.top+'px')})},{passive:true});

/* 阅读进度和回到顶部 */
const bar=E('div','fx-progress'),up=E('button','fx-top');bar.setAttribute('aria-hidden','true');up.type='button';up.textContent='↑';up.setAttribute('aria-label',T('回到顶部'));up.onclick=()=>scrollTo({top:0,behavior:calm?'auto':'smooth'});document.body.append(bar,up);
const line=calm?null:Q('.ch-line i');let lineOn=false;if(line)new IntersectionObserver(l=>{lineOn=l[l.length-1].isIntersecting;onScroll()}).observe(line.parentElement);
let sc=0;const onScroll=()=>{sc=0;const h=H.scrollHeight-innerHeight;bar.style.transform=`scaleX(${h>0?Math.min(1,scrollY/h):0})`;if(lineOn){const b=line.parentElement.getBoundingClientRect();line.style.transform=`scaleY(${Math.min(1,Math.max(0,(innerHeight*.62-b.top)/b.height))})`}up.classList.toggle('on',scrollY>innerHeight*1.2)};
addEventListener('scroll',()=>{if(!sc)sc=requestAnimationFrame(onScroll)},{passive:true});addEventListener('hashchange',()=>requestAnimationFrame(onScroll));onScroll();

/* 证书放大；重复点同一个页内链接也要能跳 */
const box=Q('.cert-box'),shut=()=>box.close();A('[data-cert]').forEach(b=>b.onclick=()=>{const i=Q('img',box);i.src=b.dataset.cert;i.alt=Q('img',b).alt;box.showModal()});box.onclick=e=>{if(e.target!==Q('img',box))shut()};
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="#"]');if(a&&a.getAttribute('href')===location.hash&&a.hash!=='#main'){e.preventDefault();navigate()}});

/* 首屏 */
const hero=Q('#fxhero'),stat=Q('.fx-stat',hero),log=Q('.fx-log',hero),sort=Q('.fx-sort',hero);
log.textContent='';const max=Math.max(...CHARTS.k.d.map(x=>x[1]));function bars(){sort.textContent='';CHARTS.k.d.slice(0,6).forEach(([n,v],i)=>{const b=E('b');b.style.setProperty('--w',v/max*100+'%');b.style.setProperty('--n',i);b.textContent=T(n)+' · '+v;sort.append(b)})}bars();
const mk=()=>ROUNDS.flatMap((r,i)=>{const[k,v]=T(r.v).split(/[：:] ?/);return[['#'+(i+1)+' '+T(r.say).replace(/、|, /g,' '),''],[k+' '+(r.ok?T('已执行'):v.split(/[，,]/)[0]),r.ok?'y':'n']]});let lines=mk();let li=0;
function addLine(){const[t,c]=lines[li++%lines.length],p=E('p',c);p.textContent=t;log.append(p);while(log.children.length>7)log.firstChild.remove()}
const fill=()=>{for(let i=0;i<5;i++)addLine()};fill();

const W=innerWidth,net=navigator.connection||{},lite=calm||net.saveData||/2g|3g/.test(net.effectiveType||'');
let cap=lite?0:W>=1100?10:W>720?6:3,inView=false,userOff=false,begun=false,loaded=document.readyState==='complete',on=[],resumed=0,tick=0;
const live=()=>inView&&!document.hidden&&!userOff;
function label(){const n=on.filter(v=>v.dataset.ok).length,all=on.every(v=>v.dataset.ok||v.dataset.bad);
  stat.classList.toggle('play',n>0&&!userOff);stat.textContent=!on.length?'':userOff?T('背景已暂停 · 点这里继续'):!all?T('正在载入录像 {0}/{1}',n,on.length):n?T('{0} 路录像播放中 · 点这里暂停',n):T('录像没有自动播放 · 点这里试一次')}
function start(v){return new Promise(done=>{let t;const end=k=>{clearTimeout(t);if(k==='ok')delete v.dataset.bad;if(!v.dataset.ok)v.dataset[k]=1;if(k==='ok')v.closest('.fx-win').classList.add('on');label();done()};
  v.addEventListener('playing',()=>end('ok'));v.addEventListener('error',()=>end('bad'),{once:true});t=setTimeout(()=>end('bad'),8000);
  v.preload='auto';v.src=v.dataset.src;if(live())v.play().catch(e=>{if(e.name==='NotAllowedError')end('bad')})})}
function begin(){if(begun||!loaded||!inView)return;begun=true;addEventListener('hashchange',()=>H.classList.add('fx-done'),{once:true});if(!cap)return;
  const r=Q('.fx-wall',hero).getBoundingClientRect(),cx=W<=720?W*.5:W*.74,cy=r.top+r.height*.45;
  on=A('video',hero).filter(v=>v.offsetParent).map(v=>{const b=v.getBoundingClientRect();return[Math.hypot(b.x+b.width/2-cx,b.y+b.height/2-cy),v]}).sort((a,b)=>a[0]-b[0]).slice(0,cap).map(x=>x[1]);
  label();const q=[...on],next=()=>{const v=q.shift();if(v)start(v).then(next)};next();next();next()}
function sync(){const s=live();hero.classList.toggle('off',!s);if(s)resumed=performance.now();on.forEach(v=>{if(v.src)s?v.play().catch(()=>{}):v.pause()});clearInterval(tick);if(s&&!calm)tick=setInterval(addLine,1500);begin()}
new IntersectionObserver(l=>{inView=l[l.length-1].intersectionRatio>=.3;sync()},{threshold:[0,.3]}).observe(hero);
document.addEventListener('visibilitychange',sync);addEventListener('pageshow',e=>{if(e.persisted)sync()});
addEventListener('load',()=>{loaded=true;begin()});
stat.onclick=()=>{if(!on.some(v=>v.dataset.ok)){on.forEach(v=>v.play().catch(()=>{}));return}userOff=!userOff;sync();label()};
/* 丢帧太多就减少路数（看丢帧率，不看页面帧率） */
let prev=null;setInterval(()=>{if(!live()||performance.now()-resumed<2500||on.length<4){prev=null;return}
  const s=on.reduce((a,v)=>{const q=v.getVideoPlaybackQuality();return[a[0]+q.droppedVideoFrames,a[1]+q.totalVideoFrames]},[0,0]);
  if(prev&&s[1]-prev[1]>100&&(s[0]-prev[0])/(s[1]-prev[1])>.25){on.splice(on.length>6?6:3).forEach(v=>v.pause());label();prev=null}else prev=s},3000);

/* 两路同步录像 */
const demo=Q('#fxDemo'),vs=A('video',demo),seg=Q('.fx-seg',demo),btns=A('button',seg),pill=E('span','fx-pill'),pp=Q('[data-pp]',demo),sp=Q('[data-sp]',demo),trk=Q('.track i',demo),out=Q('output',demo),note=Q('.fx-note',demo),labs=A('.fx-cam span',demo);
const RUNS=[['r17','左腕相机','两条机械臂都在画面里，左臂移到瓶子旁边。'],['r4','左腕相机','左臂从桌边过来，靠近横躺的瓶子。'],['r2','右腕相机','瓶子随右臂移动，右腕相机一直对着瓶身。']];
let want=!calm,near=false,cur=-1,rate=1,tok=0,ready=false;
seg.prepend(pill);seg.classList.add('ok');const place=()=>{const b=btns[Math.max(0,cur)];if(b.offsetWidth){pill.style.width=b.offsetWidth+'px';pill.style.height=b.offsetHeight+'px';pill.style.transform=`translate(${b.offsetLeft}px,${b.offsetTop}px)`}};new ResizeObserver(place).observe(seg);
const playing=()=>want&&near&&!document.hidden;
function drive(){if(!ready)return;vs.forEach(v=>{v.playbackRate=rate;playing()?v.play().catch(()=>{want=false;ui()}):v.pause()});ui()}
function ui(){pp.textContent=T(want?'暂停':'播放');sp.textContent=rate+'×'}
const names=()=>{const[,c,t]=RUNS[Math.max(0,cur)];labs[0].textContent=T('场景相机');labs[1].textContent=T(c);note.textContent=T(t)};names();
function load(i){cur=i;ready=false;const my=++tok,[k]=RUNS[i];btns.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));place();names();out.textContent=T('载入中');trk.style.transform='scaleX(0)';
  Promise.all(vs.map((v,j)=>new Promise(ok=>{v.pause();v.poster=`assets/vid/c-${k}${j?'w':'s'}.jpg`;v.addEventListener('canplay',ok,{once:true});v.addEventListener('error',()=>ok('bad'),{once:true});v.preload='auto';v.src=`assets/vid/c-${k}${j?'w':'s'}.mp4`;v.load()}))).then(r=>{if(my!==tok)return;if(r.includes('bad')){out.textContent=T('录像没有载入');return}ready=true;drive()})}
btns.forEach((b,i)=>b.onclick=()=>{want=true;load(i)});pp.onclick=()=>{want=!want;drive();ui()};sp.onclick=()=>{rate=rate===1?2:1;drive();ui()};
vs[0].addEventListener('ended',()=>{vs.forEach(v=>v.currentTime=0);drive()});
vs[0].addEventListener('timeupdate',()=>{const d=vs[0].duration||1,t=vs[0].currentTime;trk.style.transform=`scaleX(${t/d})`;out.textContent=T('{0} / {1} 秒',t.toFixed(1),d.toFixed(1));if(Math.abs(vs[1].currentTime-t)>.12&&t<vs[1].duration)vs[1].currentTime=t});
new IntersectionObserver(l=>{near=l[l.length-1].isIntersecting;if(near&&cur<0)load(0);else drive()},{rootMargin:'120px'}).observe(demo);document.addEventListener('visibilitychange',drive);ui();

/* 代表作品里的抢球视频：露出来才载入和播放 */
const wv=Q('.wk-v'),wb=Q('.wk-pp');let wOn=!lite,wIn=false;
const wUi=()=>{wb.className='wk-pp'+(wOn?'':' off');wb.setAttribute('aria-label',T(wOn?'暂停这段视频':'播放这段视频'))};
const wSync=()=>{wb.hidden=false;const go=wOn&&wIn&&!document.hidden;if(go){if(!wv.src)wv.src=wv.dataset.src;wv.play().catch(e=>{if(e.name==='NotAllowedError'){wOn=false;wUi()}})}else wv.pause();wUi()};
wb.onclick=()=>{wOn=!wOn;wSync()};new IntersectionObserver(l=>{wIn=l[l.length-1].isIntersecting;wSync()},{threshold:.25}).observe(wv);document.addEventListener('visibilitychange',wSync);

/* 右下角只留一个助手按钮。1280 以下：滚动时收起，停下来时看它底下有没有字或能点的东西，没有才出来；页脚另有固定入口。
   1280 以上两边有空地，一直在；1440 以下只显示圆钮 */
const under=()=>{const b={l:innerWidth-64,t:innerHeight-64,r:innerWidth-12,b:innerHeight-12},g=document.createRange(),done=new Set();
  for(let x=b.l;x<=b.r;x+=13)for(let y=b.t;y<=b.b;y+=13){let e=document.elementsFromPoint(x,y).find(e=>e.id!=='campus-assistant'&&!e.closest('.crew,.crew-skip,.hole-p'));if(!e||e.closest('.fx-vp'))continue;if(e.closest('a,button,input,textarea,select,summary,video,canvas,img'))return true;
    e=e.closest('p,li,h1,h2,h3,pre')||e;if(done.has(e)||e.childElementCount>12)continue;done.add(e);const w=document.createTreeWalker(e,4);let n;while(n=w.nextNode())if(n.data.trim()){g.selectNodeContents(n);for(const q of g.getClientRects())if(q.right>b.l&&q.left<b.r&&q.bottom>b.t&&q.top<b.b)return true}}return false};
let ft;const fab=()=>{H.classList.toggle('fab-off',innerWidth<1280&&under())};
addEventListener('scroll',()=>{if(innerWidth>=1280)return;H.classList.add('fab-off');clearTimeout(ft);ft=setTimeout(fab,180)},{passive:true});
for(const e of['resize','hashchange','load'])addEventListener(e,()=>setTimeout(fab,120));document.addEventListener('toggle',()=>setTimeout(fab,60),true);if(innerWidth<1280)H.classList.add('fab-off');for(const t of[400,1200,2600])setTimeout(fab,t);if(document.fonts)document.fonts.ready.then(fab);

/* 换语言时，把这里写出来的文字也换掉 */
document.addEventListener('langchange',()=>{lines=mk();li=0;log.textContent='';fill();bars();label();ui();names();wUi();if(all)sAll();setTimeout(fab,60);up.setAttribute('aria-label',T('回到顶部'))});

window.FX=true;
}catch(e){H.classList.remove('fx-js');console.warn('动效没有启动：',e)}
})();
