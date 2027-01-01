'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
/* 三个视图共用一个文件，地址形如 #projects.html 或 #projects.html/replay */
const pages=$$('[data-page]');
function navigate(){
  if(location.hash==='#main')return;
  const[name,target]=(location.hash.slice(1)||'index.html').split('/'),current=pages.some(p=>p.dataset.page===name)?name:'index.html';
  pages.forEach(p=>p.hidden=p.dataset.page!==current);
  $$('.site-header nav a').forEach(a=>a.getAttribute('href')==='#'+current?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  const el=target&&document.getElementById(target);
  if(el)el.scrollIntoView({behavior:'auto',block:'start'});else window.scrollTo({top:0,behavior:'instant'});
}
addEventListener('hashchange',navigate);

/* 明暗主题 */
const rootEl=document.documentElement,toggle=$('#themeToggle'),themeLabel=()=>{const d=rootEl.classList.contains('dark');toggle.textContent=d?'☀':'☾';toggle.setAttribute('aria-label',d?'切换到浅色':'切换到深色')};
themeLabel();toggle.addEventListener('click',()=>{rootEl.classList.toggle('dark');themeLabel();try{localStorage.setItem('growth-theme',rootEl.classList.contains('dark')?'dark':'light')}catch(_){}});

/* 留言：只存在本机浏览器，沿用旧版的 growth-logs */
const form=$('#contactForm'),list=$('#savedLogList');
function readLogs(){try{const d=JSON.parse(localStorage.getItem('growth-logs')||'[]');return Array.isArray(d)?d:[]}catch(_){return[]}}
function renderLogs(){const logs=readLogs();list.replaceChildren();
  if(!logs.length){const li=document.createElement('li');li.className='hint';li.textContent='暂时没有补充记录。';list.append(li)}
  logs.forEach((x,i)=>{const li=document.createElement('li'),t=document.createElement('time'),s=document.createElement('span'),b=document.createElement('button');t.textContent=String(x.time);s.textContent=String(x.content);b.type='button';b.textContent='删除';b.setAttribute('aria-label','删除记录：'+s.textContent);b.onclick=()=>{const l=readLogs();l.splice(i,1);try{localStorage.setItem('growth-logs',JSON.stringify(l))}catch(_){}renderLogs()};li.append(t,s,b);list.append(li)})}
form.addEventListener('submit',e=>{e.preventDefault();const input=$('#message'),out=$('#formResult'),v=input.value.trim();if(!v){out.textContent='先写一句话再保存吧。';input.focus();return}
  try{const l=readLogs();l.push({time:new Date().toLocaleDateString('zh-CN'),content:v});localStorage.setItem('growth-logs',JSON.stringify(l));input.value='';out.textContent='已保存，可在学习记录页面查看。';renderLogs()}catch(_){out.textContent='浏览器无法保存，请检查本地存储设置。'}});
renderLogs();

/* 学习记录筛选 */
$$('[data-filter]').forEach(b=>b.addEventListener('click',()=>{$$('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',x===b));$$('.log-card').forEach(c=>c.hidden=b.dataset.filter!=='all'&&c.dataset.kind!==b.dataset.filter)}));

/* 实验记录工具 */
const demo=$('#demoCode'),show=r=>demo.textContent='const record = '+JSON.stringify(r,null,2)+';';
show({phenomenon:'（先选一个现象）',category:'',status:'待人工核验'});
$('#classify').addEventListener('click',()=>{const f=$('#failure');show({phenomenon:f.selectedOptions[0].text,category:f.value,status:'待人工核验',time:new Date().toLocaleString('zh-CN')})});

/* 真机回放：数据来自 2026-11-23 的一次运行记录 */
const ROUNDS=[
 {t:12,x:30,z:16,g:7,say:'左臂向前 8 cm、向下 10 cm',ok:0,v:'拒绝：单步移动 12.8 cm，超过 10 cm 上限'},
 {t:18,x:30,z:16,g:7,say:'左臂向前 6 cm、向右 4 cm、向下 7 cm',ok:0,v:'拒绝：单步移动约 10.05 cm，刚好超过 10 cm 上限'},
 {t:11,x:30,z:16,g:7,say:'左臂向前 8 cm',ok:1,v:'通过：现场确认后执行，到位误差 0.0 cm'},
 {t:11,x:38,z:16,g:7,say:'左臂向下 9 cm',ok:1,v:'通过：现场确认后执行，到位误差 0.1 cm'},
 {t:24,x:38,z:7,g:7,say:'左臂夹爪合拢 5 cm',ok:1,v:'通过：现场确认后执行。指尖比瓶子最高点还高，夹空了'},
 {t:27,x:38,z:7,g:2,say:'左臂向上 8 cm、转动约 90°',ok:0,v:'拒绝：单步转动 90°，超过 45° 上限'},
 {t:9,x:38,z:7,g:2,say:'左臂转动约 35°',ok:1,v:'通过：现场确认后执行，到位误差 0.0 cm'},
 {t:30,x:38,z:7,g:2,say:'左臂向上 8 cm',ok:0,v:'拒绝：目标位姿够不到，超出机械臂的关节范围'}];
const dots=$('#rDots'),play=$('#rPlay');let cur=0,timer=0;
ROUNDS.forEach((r,i)=>{const b=document.createElement('button');b.type='button';b.className=r.ok?'ok':'no';b.textContent=i+1;const s=document.createElement('span');s.textContent=r.ok?'执行':'拒绝';b.append(s);b.setAttribute('aria-label',`第 ${i+1} 轮，${r.ok?'执行':'拒绝'}`);b.onclick=()=>{stop();round(i)};dots.append(b)});
function round(i){cur=i;const r=ROUNDS[i];$('#rScene').src=`assets/img/r${i+1}-scene.jpg`;$('#rWrist').src=`assets/img/r${i+1}-wrist.jpg`;$('#rScene').alt=`第 ${i+1} 轮的场景相机画面`;$('#rWrist').alt=`第 ${i+1} 轮的左腕相机画面`;$('#rTurn').textContent=`第 ${i+1} / 8 轮`;$('#rThink').textContent=`模型思考 ${r.t} 秒`;$('#rSay').textContent=r.say;const v=$('#rVerdict');v.textContent=r.v;v.className='verdict '+(r.ok?'ok':'no');$('#rX').textContent=r.x+' cm';$('#rZ').textContent=r.z+' cm';$('#rG').textContent=r.g+' cm';[...dots.children].forEach((d,j)=>d.setAttribute('aria-pressed',j===i))}
function stop(){clearInterval(timer);timer=0;play.textContent='播放'}
play.addEventListener('click',()=>{if(timer)return stop();if(cur===7)round(0);play.textContent='暂停';timer=setInterval(()=>{if(cur>=7)return stop();round(cur+1);if(cur===7)stop()},2200)});
addEventListener('hashchange',stop);round(0);

/* 外部排序实验图：数据来自 task3/experiments/results.txt（2026-11-29） */
const CHARTS={k:{t:'总块读写次数，块大小 1000 个整数',a:'归并路数 k',b:'总块读写（次）',note:'初始归并段只有 10 个，路数到 16 以后一趟就能归并完，再加大也不会更少。',d:[['2 路',10000,'归并 4 趟'],['3 路',8000,'归并 3 趟'],['4 路',6000,'归并 2 趟'],['8 路',6000,'归并 2 趟'],['16 路',4000,'归并 1 趟'],['32 路',4000,'归并 1 趟'],['99 路',4000,'归并 1 趟']]},
 m:{t:'归并阶段比较次数，16 路归并',a:'方法',b:'比较次数',note:'块读写次数三种方法都一样（4000 次），差别在 CPU 要比较多少次。',d:[['逐个扫描',8999927,'每次看完所有路'],['堆',4601685,'每层比两次'],['败者树',3399984,'每层只比一次']]}};
function chart(id){const c=CHARTS[id],max=Math.max(...c.d.map(x=>x[1])),bars=$('#chartBars'),tb=$('#chartTable');$('#chartTitle').textContent=c.t;$('#chartNote').textContent=c.note;$('#thA').textContent=c.a;$('#thB').textContent=c.b;bars.replaceChildren();tb.replaceChildren();
  c.d.forEach(([n,v,x])=>{const s=document.createElement('span'),d=document.createElement('div'),i=document.createElement('i'),m=document.createElement('small');s.textContent=n;i.style.width=`calc((100% - var(--gap)) * ${v/max})`;m.textContent=x;d.tabIndex=0;d.setAttribute('role','img');d.setAttribute('aria-label',`${n}：${v.toLocaleString('zh-CN')}，${x}`);d.append(i,v.toLocaleString('zh-CN'),m);bars.append(s,d);const tr=tb.insertRow();tr.insertCell().textContent=n;tr.insertCell().textContent=v.toLocaleString('zh-CN')})}
$$('[data-chart]').forEach(b=>b.addEventListener('click',()=>{$$('[data-chart]').forEach(x=>x.setAttribute('aria-pressed',x===b));chart(b.dataset.chart)}));chart('k');
navigate();
