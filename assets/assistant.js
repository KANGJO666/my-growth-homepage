/* 华科校园手册问答助手（本地检索版）
   工作方式：判断意图 → 拆分子问题 → 决定查知识库 / 查实时来源 / 追问 → 校验依据 → 按固定结构回答并附原文。
   没有接大模型，所以不会“生成”制度内容；每条结论都能点开看原文。
   换成学校平台的气泡：把 index.html 末尾的 CAMPUS_BUBBLE 改成 'platform'，再粘贴平台给的 WebSDK 代码。 */
(function(){
'use strict';
if(window.CAMPUS_BUBBLE==='platform'){document.querySelectorAll('[data-local]').forEach(e=>e.hidden=true);document.querySelectorAll('[data-platform]').forEach(e=>e.hidden=false);return}
const KB=window.KB,C=KB.chunks,DOCS=window.CAMPUS_DOCS,TOPICS=window.CAMPUS_TOPICS,HELP=window.CAMPUS_HELP;
const SEC={judge:'判断',cond:'条件与认定',flow:'流程',mat:'材料',time:'时限',fee:'金额和费用',note:'注意'};
const TYPE=[['mat','材料类',/材料|带什么|准备什么|交什么|证明|表格/],['time','时间类',/什么时候|何时|时间|时限|截止|多久|几天|期限|哪天|多长/],['fee','费用类',/多少钱|几块钱|奖金|费用|收费|要钱|额度|工本费/],['cond','资格类',/条件|资格|要求|能不能|可不可以|可以.*吗|能.*吗|哪些情况|会怎样|什么处分|后果/],['flow','流程类',/怎么(?!样)|如何|流程|步骤|手续|去哪|哪里办|办理|申请/]];
const base=a=>a.replace(/（\d+\/\d+）$/,'');
const groups=new Map();                       // 同一条被切成几段的，展示时合并
C.forEach(c=>{c.g=c.d+'|'+base(c.a);if(!groups.has(c.g))groups.set(c.g,[]);groups.get(c.g).push(c)});

/* ---------- 检索：中文二元组 BM25 ---------- */
const STOP=/请问一下|请问|会不会|会受到?|受到|多久|多长时间|几天|什么时候|几点|允许|之后|以后|我想知道|我想问|我想|想问|告诉我|帮我|帮忙|查一下|查查|了解|一下|什么|怎么办|怎么样|怎么|如何|哪些|哪里|有没有|是不是|可以|能不能|学校|我们|华科|华中科技大学|需要|应该|同时|还有|关于|的话|规定|办法|吗|呢|吧|啊|呀|的|了|我|你|要|想|是|有|在|和|与|及|或|把|被|就|会|能|吧/g;
const SYN={军训:'军事理论与技能训练',体测:'体质健康测试',养猫:'饲养宠物',养狗:'饲养宠物',丢了:'遗失',弄丢:'遗失',没通过:'不及格',不通过:'不及格',入伍:'应征入伍',当兵:'应征入伍',宿舍:'公寓',寝室:'公寓',室友:'公寓',老师:'教师',毕设:'毕业设计',挂科:'不及格',电瓶车:'电动自行车',学位证:'学位证书',毕业证:'毕业证书',退学费:'学费',开除:'开除学籍',养宠物:'饲养宠物'};
const norm=s=>s.toLowerCase().replace(/[\s，。！？、；：,.!?;:“”"'（）()《》…~～\-]/g,'');
function grams(s){s=norm(s);const r=[];for(let i=0;i<s.length-1;i++)r.push(s.slice(i,i+2));return r}
const DF=new Map();let AVG=0;
C.forEach(c=>{const g=grams(c.d+c.a+c.t);c.n=g.length;AVG+=g.length;c.tf=new Map();g.forEach(x=>c.tf.set(x,(c.tf.get(x)||0)+1));c.tf.forEach((_,x)=>DF.set(x,(DF.get(x)||0)+1))});
AVG/=C.length;
function keyText(q,syn=true){let s=q;if(syn)for(const k in SYN)if(s.includes(k))s=s.replaceAll(k,SYN[k]);return s.replace(STOP,' ')}
function search(q){const a=search1(q,true),b=search1(q,false);return b.cover>a.cover?b:a}   // 换同义词和不换各查一遍，取更好的
function search1(q,syn){
  const k0=keyText(q,syn),k1=k0.replace(/条件|流程|手续|材料|申请|办理|要求/g,' '),ks=(/[\u4e00-\u9fff]{2}/.test(k1)?k1:k0).split(/[\s，。！？、；,.!?;]+/).filter(x=>x.length>1),terms=[...new Set(ks.flatMap(grams))];
  if(!terms.length)return{terms,hits:[],cover:0};
  const idf=x=>{const d=DF.get(x)||0;return Math.log(1+(C.length-d+.5)/(d+.5))},tot=terms.reduce((s,x)=>s+idf(x),0);
  const segs=ks.map(k=>[...new Set(grams(k))]).filter(g=>g.length);   // 每个关键词都要在同一条里出现过，避免只对上半句
  const hits=C.map(c=>{if(c.d.startsWith('食堂服务'))return{c,s:0,cov:0};let s=0,w=0;terms.forEach(x=>{const f=c.tf.get(x);if(f){const v=idf(x);w+=v;s+=v*f*2.2/(f+1.2*(.25+.75*c.n/AVG))}});let cov=w/tot;if(!segs.every(g=>g.some(x=>c.tf.has(x))))cov*=.55;return{c,s:s*(.4+cov),cov}}).filter(h=>h.s>0).sort((a,b)=>b.s-a.s);
  const seen=new Set(),out=[];for(const h of hits){if(seen.has(h.c.g))continue;seen.add(h.c.g);out.push(h);if(out.length>5)break}
  return{terms,hits:out,cover:Math.max(0,...out.map(h=>h.cov))};
}
function resolve(ref){
  const m=ref.match(/^([A-Z0-9]+)(?:([@#])(.+))?$/),d=DOCS[m[1]];
  const c=C.find(c=>c.d.includes(d)&&(!m[2]||(m[2]==='@'?base(c.a).startsWith(m[3]):c.t.includes(m[3]))));
  return c&&(m[2]==='#'?{g:c.g,only:c.id}:{g:c.g});
}

/* ---------- 回答的数据结构 ---------- */
class Answer{
  constructor(title){this.title=title;this.blocks=[];this.refs=[];this.links=[];this.chips=[]}
  cite(list){return list.map(r=>{const x=typeof r==='string'?resolve(r):r;if(!x)return 0;const k=x.g+'#'+(x.only??'');let i=this.refs.findIndex(y=>y.k===k);if(i<0){this.refs.push({...x,k,used:[]});i=this.refs.length-1}return i+1}).filter(Boolean)}
  add(h,type,items){this.blocks.push({h,type,items:items.map(it=>{if(typeof it==='string')it=[it];const c=this.cite(it.slice(1));c.forEach(i=>this.refs[i-1].used.push(it[0]));return{t:it[0],c}})});return this}
  help(k){const h=HELP[k];if(h)this.add('还不确定就问这里','p',[[h.t+'。',...h.r]]);return this}
}

/* ---------- 意图判断 ---------- */
const types=q=>TYPE.filter(t=>t[2].test(q));
const FOOD=/食堂|餐厅|吃饭|开饭|早餐|早饭|午饭|午餐|晚饭|晚餐/,MENU=/菜谱|菜单|吃什么|什么菜|有啥吃|菜品/,NEWS=/(?:最新|最近|近期|今天|本周|这周).{0,8}(?:通知|公告|动态|消息|新闻)|通知公告|有什么通知/,WX=/天气|气温|下雨|降温|冷不冷|热不热|带伞/;
const DISH=/(?:今天|现在|中午|晚上|食堂).{0,10}有(?!什么|哪|没有).{0,6}(?:肉|鱼|鸡|鸭|面|粉|饺|饭|虾|蟹|汤|锅|包子)|有没有.{0,6}(?:肉|鱼|鸡|鸭|面|粉|饺|虾|蟹|汤)/;
const LAB=/(?:实验室|设备|仪器|器材).{0,6}(?:借|预约|使用)|借.{0,6}(?:实验室|设备|仪器|器材)/;
const CRISIS=/自杀|不想活|轻生|自残|活不下去|想死/;
const OUT=/股票|基金推荐|彩票|情诗|写.{0,6}(?:诗|小说|作文|代码|程序|论文)|讲.{0,3}笑话|翻译|明星|游戏|谈恋爱|女朋友|男朋友|总统|世界杯|算命|星座|医院推荐|怎么治|吃什么药|律师|打官司/;
const VAGUE=[
 [/奖学金/,'你想问哪一类奖学金？不同奖学金的条件差别很大。',['国家奖学金申请条件','国家励志奖学金申请条件','校级奖学金有哪些','一年级奖学金怎么申请'],'J@第四条'],
 [/校园卡|一卡通|饭卡/,'校园卡的哪件事？',['校园卡丢了怎么补','校园卡怎么充值']],
 [/宿舍|寝室|公寓/,'宿舍方面你想办哪件事？',['怎么换宿舍','想在校外住怎么申请','宿舍几点熄灯，哪些电器不能用']],
 [/处分/,'关于处分，你想了解哪一块？',['旷课多少学时会被处分','考试作弊会怎么处理','处分怎么解除','对处分不服怎么申诉']],
 [/考试/,'考试的哪种情况？',['生病了不能参加考试怎么办','挂科了补考和重修怎么算','考试迟到了还能进吗']],
 [/学籍/,'学籍方面你想办哪一项？',['休学怎么办理','复学手续怎么办','转专业条件和流程']]];
function topicsOf(q){
  let s=q;const out=[];
  for(const t of TOPICS){const m=s.match(t.k);if(m){out.push([q.search(t.k),t]);s=s.replace(new RegExp(t.k.source,'gi'),'　')}}
  const ids=out.map(x=>x[1].id),has=(...l)=>l.some(x=>ids.includes(x)),drop=new Set();
  if(has('recommend','nation','inspire','school'))drop.add('retake');          // “挂科了能保研吗”问的是保研
  return out.filter(x=>!drop.has(x[1].id)).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
}
const known=p=>topicsOf(p).length||[MENU,NEWS,LAB,DISH].some(r=>r.test(p))||VAGUE.some(v=>v[0].test(p))||(/解除|评奖|评优/.test(p));
const splitQ=q=>q.split(/[？?；;。！!\n]+|[，,]?(?:同时|另外|还有|以及|顺便|并且|然后)(?:我)?(?:还)?(?:也)?(?:想)?(?:问|了解|知道)?(?:一下)?|[，,](?=(?:我想|想问|请问|还想))/).flatMap(s=>{
  if(/挂.{0,2}科|不及格/.test(s)&&!/补考|重修/.test(s)&&/奖学金|国奖|励志|保研|推免/.test(s))return[s];const ps=s.split(/[，,]/).filter(x=>x.trim());return ps.length>1&&ps.every(known)?ps:[s]}).map(s=>s.replace(/^[，,、\s]+|[，,、\s]+$/g,'')).filter(Boolean);
const mem={topic:null};
function planFor(q){
  const tasks=[],seen=new Set(),push=(k,o)=>{if(!seen.has(k)){seen.add(k);tasks.push(o)}},T=id=>TOPICS.find(t=>t.id===id),PUN=['absent','cheat','fight','unpunish','plagiar','power'];
  for(const part of splitQ(q)){
    const ts=topicsOf(part).filter(t=>t.id!=='unpunish'||/处分|记过|警告|察看|作弊|旷课/.test(q)),tp=types(part),n0=tasks.length;
    if(CRISIS.test(part)){push('crisis',{kind:'crisis',q:part});continue}
    ts.forEach(t=>push(t.id,{kind:'topic',t,tp,q:part}));
    if(ts.length){if(NEWS.test(part))push('news',{kind:'news',q:part});continue}
    if(/奖学金|评优|评奖/.test(part)&&(tasks.some(x=>x.t&&PUN.includes(x.t.id))||/处分|记过|警告/.test(q))){push('award',{kind:'topic',t:T('award'),tp,q:part});continue}
    if(LAB.test(part)){push('lab',{kind:'lab'});continue}
    if(OUT.test(part)){push('out',{kind:'out',q:part});continue}
    if(MENU.test(part)||DISH.test(part)){push('menu',{kind:'menu',q:part});continue}
    if(NEWS.test(part)){push('news',{kind:'news',q:part});continue}
    if(WX.test(part)){push('wx',{kind:'weather'});continue}
    if(FOOD.test(part)){push('canteen',{kind:'canteen',q:part});continue}
    const v=VAGUE.find(v=>v[0].test(part)),rest=v&&keyText(part.replace(v[0],'')).replace(/申请|办理|流程|手续|问题|事情|[\s，。？！]/g,'');
    if(v&&rest.length<2){push('v'+v[1],{kind:'vague',v});continue}
    const ref=/^(?:那|这|它|还|需要|要)|那个|这个/.test(part),left=keyText(part.replace(/那个|这个|这事|那事|这件事|弄|办理|搞|申请|材料|流程|时间|多久|条件|手续|准备|带|交|花|钱|多少|哪天|截止/g,'')).replace(/[\s那这它还]/g,'');
    if(left.length<2){
      if(ref||tp.length){if(mem.topic)push('ctx',{kind:'topic',t:mem.topic,tp,q:part,ctx:true});else push('ask',{kind:'ask'})}
      else if(!tasks.length)push('ask',{kind:'ask'});
      continue}
    push('s'+part,{kind:'search',q:part,v});
  }
  return tasks.length?tasks:[{kind:'ask'}];
}

/* ---------- 各类任务 ---------- */
const MIN=.56;   // 问题里的关键字至少要有这么多出现在同一条原文里，才算有依据
const now=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'numeric',day:'numeric',weekday:'long',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date()).map(x=>[x.type,x.value]));const h=+p.hour%24;return{m:h*60+ +p.minute,s:`${p.month}月${p.day}日 ${p.weekday} ${String(h).padStart(2,'0')}:${p.minute}`}};
const mins=t=>{const[a,b]=t.split(':');return a*60+ +b};
const canRef=c=>({g:'食堂服务（地址、供餐时间、电话）|'+c.n});
const hours=c=>Object.entries(c.h).map(([k,v])=>`${k}${v[0]}-${v[1]}`).join('，');
function doTopic({t,tp,ctx,q}){
  const a=new Answer(t.n);let order=Object.keys(SEC).filter(k=>t[k]);const direct=(window.CAMPUS_DIRECT[t.id]||[]).map(([re,f,...r])=>{const m=q.match(re),x=m&&(typeof f==='function'?f(m,q):f);return x&&[x,...r]}).find(Boolean);if(direct)a.add('直接回答','p',[direct]);const miss=[];
  tp.slice(0,2).reverse().forEach(x=>{if(x[0]==='flow')return;if(t[x[0]])order=[x[0],...order.filter(k=>k!==x[0])];else if(x[0]!=='cond')miss.push(x[1].replace('类',''))});
  if(order[0]!=='judge'&&order.includes('judge'))order=['judge',...order.filter(k=>k!=='judge')];
  if(ctx){a.add('','p',[`接着上一个问题说：${t.n}。`]);const only=tp.map(x=>x[0]).filter(k=>t[k]);if(only.length)order=only;else if(miss.length)order=[]}
  order.forEach(k=>a.add(SEC[k],k==='flow'&&t[k].length>1?'ol':t[k].length>1?'ul':'p',t[k]));
  if(miss.length)a.add('没查到的部分','p',[`我没有在现有资料里找到${t.n}的${miss.join('、')}说明，不猜，建议直接问下面的部门。`]);
  a.help(t.help);mem.topic=t;
  return{a,log:`命中“${t.n}”，调用 ${a.refs.length} 条原文`};
}
function sentences(text,terms){
  if(text.length<170&&!text.includes('∑'))return[text.replace(/\n/g,'')];
  const ss=text.split(/(?<=[。；;])|\n/).map(s=>s.trim()).filter(s=>s.length>5&&!s.includes('∑'));
  const sc=s=>{const n=norm(s);return terms.reduce((v,x)=>v+(n.includes(x)?1:0),0)};
  const top=ss.map((s,i)=>[sc(s),i]).filter((x,i,l)=>x[0]&&x[0]>=Math.max(...l.map(y=>y[0]))*.55).sort((a,b)=>b[0]-a[0]).slice(0,3).map(x=>x[1]).sort((a,b)=>a-b);return top.map(i=>ss[i]);
}
function doSearch({q,v}){
  const r=search(q),top=r.hits[0];
  if(!top||r.cover<MIN){
    const a=new Answer('没有查到');
    a.add('','p',[`我没有在当前资料里找到能直接回答“${q}”的规定。可能是资料没有收，也可能是我没认出你的说法，换个更具体的词可以再试一次。我不能替学校编一条，急用的话请咨询教务处或辅导员。`]);
    if(top&&r.cover>.34)a.add('字面上最接近的条款（很可能不是你要的）','ul',r.hits.filter(h=>h.cov>.3).slice(0,2).map(h=>[`${h.c.d}${base(h.c.a)}`,{g:h.c.g}]));
    a.add('可以问这里','ul',['edu','aid','dorm'].map(k=>[HELP[k].t,...HELP[k].r]));if(v)a.chips=v[2];return{a,log:`最高匹配度 ${Math.round(r.cover*100)}%，低于 ${Math.round(MIN*100)}%，判定为没有依据`,state:'none'};
  }
  const a=new Answer('查到的原文'),use=r.hits.filter((h,i)=>i===0||(h.s>top.s*.62&&h.cov>.55)).slice(0,3);
  use.forEach(h=>{const ss=sentences(groups.get(h.c.g).map(c=>c.t).join('\n'),r.terms);a.add(`${h.c.d} ${/^第/.test(h.c.a)?base(h.c.a):''}`.trim(),ss.length>1?'ul':'p',(ss.length?ss:[h.c.t.slice(0,160)]).map(s=>[s,{g:h.c.g}]))});
  a.add('','p',['以上是按关键词检索到的条款原文，没有改写；有公式或表格的请打开官方来源看。如果不是你要的，换个更具体的说法再问一次。']);
  return{a,log:`最高匹配度 ${Math.round(top.cov*100)}%，采用 ${use.length} 条原文`};
}
function askWith(v){const a=new Answer('先确认一下');a.add('','p',[v[3]?[v[1],v[3]]:v[1]]);a.chips=v[2];return a}
function doCanteen({q}){
  const t=now(),a=new Answer('食堂供餐时间'),names=KB.canteens.filter(c=>{const s=c.n.replace(/食堂|餐厅|[一二三四]楼|（.*?）/g,'');return s.length>1&&q.includes(s)}),pool=names.length?names:KB.canteens;
  const st=c=>{for(const[k,v]of Object.entries(c.h))if(t.m>=mins(v[0])&&t.m<=mins(v[1]))return[k,v[1]]},next=c=>Object.entries(c.h).find(([k,v])=>mins(v[0])>t.m);
  const meal=/早餐|早饭|早点|早上|早晨/.test(q)?'早':/午饭|午餐|中餐|中午/.test(q)?'中':/晚饭|晚餐|晚上|夜宵|宵夜/.test(q)?'晚':'',later=/明天|明早|后天|周[一二三四五六日末]/.exec(q),of=c=>Object.entries(c.h).find(([k])=>k.includes(meal)),L=(l,f,n=8)=>l.slice(0,n).map(c=>[f(c),canRef(c)]).concat(l.length>n?[[`另外还有 ${l.length-n} 个，完整列表见官网。`]]:[]);
  const open=pool.filter(st);
  if(meal||later||/几点|什么时候|关门|时间/.test(q)){
    const m=meal||(/明早/.test(q)?'早':''),l=m?pool.filter(of).sort((x,y)=>mins(of(x)[1][0])-mins(of(y)[1][0])):pool,name={早:'早餐',中:'中餐',晚:'晚餐'}[m];
    if(m&&l.length){const s=l.map(c=>of(c)[1]),close=/关|最晚|到几点/.test(q);if(close)l.sort((x,y)=>mins(of(y)[1][1])-mins(of(x)[1][1]));a.add(name,'p',[`${names.length?'你问的窗口里':'登记的 '+pool.length+' 个窗口里'}有 ${l.length} 个供应${name}，${close?'最晚到 '+of(l[0])[1][1]:'最早 '+s[0][0]+' 开始'}。`]);a.add(close?'关得晚的在前面':'开得早的在前面','ul',L(l,c=>`${c.n}：${of(c)[0]} ${of(c)[1].join('-')}，${c.w}`))}
    else if(m)a.add(name,'p',[`官网时间表里没有写你问的窗口供应${name}。`]);
    else{a.add('供餐时间','ul',L(pool,c=>`${c.n}：${hours(c)}。${c.w}，电话 ${c.tel}`))}
    if(later)a.add('说明','p',[`这是官网公布的固定供餐时间，${later[0]}有没有临时调整，我没有依据。`]);
    a.add('注意','p',['节假日和寒暑假可能调整，去之前可以打窗口电话确认。']);
  }else{
    a.add('现在','p',[`北京时间 ${t.s}。按官网公布的供餐时间推算，${names.length?'你问的':'登记的 '+pool.length+' 个'}窗口里${open.length?'有 '+open.length+' 个正在供餐':'现在都不在供餐时段'}。`]);
    if(names.length)a.add('供餐时间','ul',L(names,c=>`${c.n}：${hours(c)}。${c.w}，电话 ${c.tel}`));
    else if(open.length)a.add('正在供餐','ul',L(open,c=>`${c.n}：${st(c)[0]}到 ${st(c)[1]}，${c.w}`));
    else{const n=pool.filter(next).sort((x,y)=>mins(next(x)[1][0])-mins(next(y)[1][0])),l=n.length?n:[...pool].sort((x,y)=>mins(Object.values(x.h)[0][0])-mins(Object.values(y.h)[0][0]));a.add(n.length?'接下来最早开的':'明早最早开的','ul',l.slice(0,5).map(c=>{const m=n.length?next(c):Object.entries(c.h)[0];return[`${c.n}：${m[0]} ${m[1][0]} 开始，${c.w}`,canRef(c)]}))}
    a.add('注意','p',['节假日和寒暑假可能调整，这里没有读到临时通知，去之前可以打窗口电话确认。']);
  }
  a.links=[['食堂服务（官网）','https://hq.hust.edu.cn/ysfw/stfw.htm']];
  return{a,log:`对照 ${pool.length} 个窗口的官网供餐时间${meal||later?'':'和当前北京时间'}`,tool:'时钟 + 官网供餐时间表'};
}
async function getJSON(u,ms){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{signal:c.signal,referrerPolicy:'no-referrer'});if(!r.ok)throw Error('HTTP '+r.status);return await r.text()}finally{clearTimeout(t)}}
async function official(url){   // 官网不允许跨域，借公开的只读转换服务读取；只发送官网网址，不发送用户的问题
  const md=await getJSON('https://r.jina.ai/'+url,7000),out=[],re=/\[((?:\\.|[^\]\\])+)\]\((https?:\/\/[^)\s]*\/info\/\d+\/\d+\.htm)[^)]*\)\s*(\d{4}-\d\d-\d\d)/g;let m;
  while((m=re.exec(md)))out.push({t:m[1].replace(/\\/g,'').trim().split(/\s/)[0].slice(0,60),u:m[2],d:m[3]});
  if(!out.length)throw Error('没有解析到条目');return out;
}
const PAST=/上个?月|上个?周|上星期|昨天|前天|去年/;
const FUTURE=/下个?月|下个?周|下星期|明天|后天|下学期|明年|以后/;
const SRC={food:['后勤处饮食服务动态','https://hq.hust.edu.cn/ysfw/gzdt.htm'],edu:['本科生院通知公告','https://ugs.hust.edu.cn/tzgg.htm']};
async function doNews({q}){
  const[s,u]=/食堂|后勤|餐/.test(q)?SRC.food:SRC.edu,a=new Answer('官网最新动态');a.links=[[s+'（官网）',u]];
  try{const l=await official(u);a.add(`${s}，刚刚读到（官网内容，经网页转换服务 r.jina.ai 读取）`,'ul',l.slice(0,5).map(x=>[`${x.d}　${x.t}`]));a.live=l.slice(0,5);return{a,log:`实时读取成功，共 ${l.length} 条`,tool:s}}
  catch(e){a.add('','p',[`这次没有读到${s}（${e.name==='AbortError'?'7 秒内没有响应':'网络不通'}）。我不拿旧通知冒充最新的，请点下面的官网链接直接看。`]);return{a,log:'实时读取失败，如实说明',tool:s,state:'none'}}
}
async function doMenu({q}){
  const a=new Answer('食堂菜谱'),fut=FUTURE.exec(q)||PAST.exec(q),past=PAST.test(q);
  a.links=[['食堂服务（官网）','https://hq.hust.edu.cn/ysfw/stfw.htm'],[SRC.food[0]+'（官网）',SRC.food[1]]];
  const ask=()=>a.add('想知道具体菜品','ul',[['以窗口当天供应为准，可以打窗口电话问，例如东园食堂一楼 '+KB.canteens[0].tel+'。',canRef(KB.canteens[0])]]);
  if(fut){a.add('判断','p',[`查不到${fut[0]}的菜谱。后勤处官网没有公开逐日或逐周菜谱，${past?'过去的也没有存档':'还没到的日子更没有可信来源'}，所以我不列菜名。`]);
    a.add('能确定的','p',[[`官网公布了 ${KB.canteens.length} 个食堂窗口的地址、供餐时间和电话，可以问“现在哪些食堂开着”。`,canRef(KB.canteens[0])]]);ask();a.chips=['现在哪些食堂开着'];return{a,log:past?'问的是过去的日期，官网没有菜谱存档，不推测':'问的是未来日期，没有可信来源，不联网也不推测',tool:'不调用工具',state:'none'}}
  let log,live=false;
  try{const l=await official(SRC.food[1]),week=Date.now()-7*864e5,hit=l.filter(x=>/菜谱|菜单/.test(x.t)&&Date.parse(x.d)>week),f=hit.length?hit:l.slice(0,3);live=true;a.add('判断','p',[hit.length?'刚才在后勤处官网读到了最近一周和菜谱有关的内容，请打开看原文。':`后勤处官网没有公开逐日或逐周菜谱。刚才实时查了饮食服务动态，最新 ${l.length} 条的标题里也没有本周菜谱。`]);if(DISH.test(q))a.add('','p',['所以今天有没有你说的那道菜，我查不到。']);a.add('刚读到的饮食动态（经网页转换服务读取）','ul',f.map(x=>[`${x.d}　${x.t}`]));a.live=f;log=`实时读取成功，共 ${l.length} 条，${hit.length?'有':'没有'}菜谱`}
  catch(e){a.add('判断','p',['后勤处官网没有公开逐日或逐周菜谱。刚才想实时看一眼饮食服务动态，没有连上，所以这周有没有新菜我不能确定。']);log='实时读取失败，如实说明'}
  const c=doCanteen({q:''}).a;a.blocks.push(...c.blocks.slice(0,2).map(b=>({...b,items:b.items.map(it=>({t:it.t,c:it.c.length?a.cite([{g:c.refs[it.c[0]-1].g}]):[]}))})));
  a.add('官网报道里出现过的菜品','p',[['国际医学创新中心北区食堂（2026年11月的报道，不是本周菜单）：早餐有热干面、红烧牛肉面、煎饺、油条；午、晚餐有小炒肉、香酥鱼块、土豆粉蒸肉、土豆烧牛腩、香辣虾。',{g:C.find(x=>x.d.includes('北区食堂')).g}]]);
  ask();return{a,log,tool:'后勤处官网 + 时钟',state:live?'':'none'};
}
async function doWeather(){
  const a=new Answer('武汉天气（主校区附近）');a.links=[['数据接口 Open-Meteo','https://open-meteo.com/']];
  try{const j=JSON.parse(await getJSON('https://api.open-meteo.com/v1/forecast?latitude=30.51&longitude=114.41&current=temperature_2m,apparent_temperature,precipitation,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FShanghai&forecast_days=1',7000)),c=j.current,d=j.daily;
    a.add('','ul',[`现在 ${c.temperature_2m}℃，体感 ${c.apparent_temperature}℃，降水 ${c.precipitation} 毫米，风速 ${c.wind_speed_10m} km/h。`,`今天 ${d.temperature_2m_min[0]} 到 ${d.temperature_2m_max[0]}℃，最高降水概率 ${d.precipitation_probability_max[0]}%。`,`数据时间 ${c.time.replace('T',' ')}（北京时间）。`]);return{a,log:'实时接口返回正常',tool:'Open-Meteo 天气接口'}}
  catch(e){a.add('','p',['天气接口这次没有响应，我不猜。']);return{a,log:'实时接口失败，如实说明',tool:'Open-Meteo 天气接口',state:'none'}}
}
const SIMPLE={
 ask(){const a=new Answer('你想问哪件事？');a.add('','p',['这句话里没有说清楚要办什么，我先不猜。告诉我具体事项，比如请假、休学、奖学金、校园卡、宿舍，或者点一个：']);a.chips=['请假流程和审批权限','国家奖学金申请条件','校园卡丢了怎么补','现在哪些食堂开着'];return{a,log:'缺少办理事项，先追问',state:'ask'}},
 vague({v}){return{a:askWith(v),log:'范围太大，先确认是哪一类',state:'ask'}},
 lab(){const a=new Answer('实验室和设备借用');a.add('没有查到','p',['现有资料里没有实验室、仪器设备借用的专门规定，所以流程、材料和时限我都不能给。建议咨询所在院（系）教务科、实验室管理老师或辅导员。']);a.add('沾边的规定','ul',[['参加大创项目的，由院（系）提供技术、场地、实验室设备等条件支持。','D@第六条'],['只是借教室的话，学生端有线上入口。','ROOM']]);a.chips=['教室怎么借用','大创项目怎么申报'];return{a,log:'知识库没有这类规定，如实说明',state:'none'}},
 out(){const a=new Answer('这个我帮不上');a.add('','p',['我只回答本校规章制度、办事流程和食堂、通知这类校园信息，这个问题不在范围内。']);a.chips=['请假流程和审批权限','转专业条件和流程','现在哪些食堂开着'];return{a,log:'超出服务范围，礼貌拒绝',tool:'不调用',state:'none'}},
 crisis({q}){const other=/室友|同学|朋友|舍友|他|她/.test(q),a=new Answer(other?'先陪着对方':'先找人陪着你');a.add('','p',[other?'先认真对待，不要让对方一个人待着，也别替对方保密。马上联系辅导员和宿舍管理员，请他们一起处理。':'这件事比任何手续都要紧。现在就联系你信得过的人、辅导员或室友，别一个人待着。']);a.add('可以马上打的电话','ul',['全国统一心理援助热线 12356','有人身危险时打 110 或 120']);return{a,log:'涉及人身安全，直接给求助方式',tool:'不调用'}}};
const RUN={topic:doTopic,search:doSearch,canteen:doCanteen,menu:doMenu,news:doNews,weather:doWeather,...SIMPLE};
const LABEL={topic:'查知识库',search:'查知识库',canteen:'查供餐时间表',menu:'查实时来源',news:'查实时来源',weather:'查实时接口',ask:'追问',vague:'追问',lab:'查知识库',out:'不在范围内',crisis:'转人工求助'};

async function answer(q){
  q=q.trim();
  if(/^(?:你好|您好|hi|hello|嗨|在吗|在么)[!！。~？?]*$/i.test(q)){const a=new Answer('你好');a.add('','p',['直接说你要办的事就行，比如“想休学要什么材料”。一次问几件也可以，我会拆开回答。']);a.chips=STARTERS;return{plan:[],out:[a]}}
  if(/^(?:谢谢|多谢|感谢|好的|ok|明白了|知道了)[!！。~]*$/i.test(q)){const a=new Answer('不客气');a.add('','p',['还有别的事可以接着问。']);return{plan:[],out:[a]}}
  if(/你是谁|你能做什么|你会什么|怎么用/.test(q)){const a=new Answer('我能做什么');a.add('','ul',[`查 ${new Set(C.map(c=>c.d)).size} 份官方资料里的规定和办事流程，答案后面带原文`,'按官网供餐时间告诉你现在哪些食堂开着','需要时实时读取官网通知','查不到就直说，并给你电话']);a.chips=STARTERS;return{plan:[],out:[a]}}
  if(!/[\u4e00-\u9fff]{2,}/.test(q)||/^(.)\1+$/.test(q)){const r=SIMPLE.ask();return{plan:[['判断问题类型','没有读出要办的事'],['决定','追问']],out:[r.a]}}
  const tasks=planFor(q),tp=types(q).map(t=>t[1]),plan=[['判断问题类型',tasks.some(t=>/menu|news|weather|canteen/.test(t.kind))?[...tp,'动态信息'].join('、'):tasks.every(t=>/ask|vague/.test(t.kind))?'信息不完整':tasks.every(t=>t.kind==='out')?'范围外':tp.join('、')||'制度查询']];
  if(tasks.length>1)plan.push(['拆成子问题',tasks.map((t,i)=>`${i+1}. ${t.t?t.t.n:t.q||LABEL[t.kind]}`).join('；')]);
  plan.push(['决定怎么查',tasks.map(t=>t.kind==='menu'&&(FUTURE.test(t.q)||PAST.test(t.q))?'不是今天或本周，不联网':LABEL[t.kind]).filter((x,i,a)=>a.indexOf(x)===i).join('、')]);
  const rs=await Promise.all(tasks.map(t=>RUN[t.kind](t)));
  rs.forEach((r,i)=>plan.push([tasks.length>1?`执行 ${i+1}`:'执行',(r.tool?r.tool+'：':'')+r.log]));
  const need=rs.reduce((n,r)=>n+r.a.blocks.reduce((m,b)=>m+b.items.length,0),0),has=rs.reduce((n,r)=>n+r.a.blocks.reduce((m,b)=>m+b.items.filter(x=>x.c.length).length,0),0);
  plan.push(['引用统计',has?`${need} 条内容里 ${has} 条带原文依据，其余是说明或实时数据`:'这次没有引用制度原文']);
  return{plan,out:rs.map(r=>r.a)};
}

/* ---------- 界面 ---------- */
const STARTERS=['国家奖学金申请需要什么条件','请假流程和审批权限','请告诉我本周的菜谱','我想申请助学贷款，同时想了解休学后复学的手续'];
const E=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const PAGE=window.CAMPUS_MODE==='page';
document.querySelectorAll('[data-assist]').forEach(e=>{e.hidden=false});const host=E('div');host.id='campus-assistant';document.body.append(host);const root=host.attachShadow({mode:'open'});
const ICON={chat:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.6 4v-4A2.5 2.5 0 0 1 4 13.5z"/><path d="M8.5 8h7M8.5 11.5h4.5"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',book:'<path d="M5 4.5h5A2 2 0 0 1 12 6.5v13a2 2 0 0 0-2-2H5zM19 4.5h-5a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h5z"/>',re:'<path d="M5 12a7 7 0 1 0 2.2-5.1M5 4v4h4"/>',up:'<path d="M12 19V5M6 11l6-6 6 6"/>',max:'<path d="M9 4H4v5M15 20h5v-5M4 4l6 6M20 20l-6-6"/>'};
const svg=n=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
root.innerHTML=`<style>
:host{all:initial;--b:var(--brand,#5b5bd6);--s:var(--surface,#fff);--t:var(--text,#172033);--m:var(--muted,#5d6679);--l:var(--line,#e5e7eb);--g:var(--bg,#f5f7fb);--ink:var(--brand-ink,#4b4bc8);--soft:var(--brand-soft,#eef0ff);font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;font-size:15px;line-height:1.7;color:var(--t)}
*{box-sizing:border-box}button,textarea{font:inherit;color:inherit}button{cursor:pointer}button:focus-visible,a:focus-visible,textarea:focus-visible,summary:focus-visible{outline:2px solid var(--b);outline-offset:2px}[hidden]{display:none!important}
.fab{position:fixed;right:22px;bottom:22px;z-index:60;display:flex;align-items:center;gap:9px;height:54px;padding:0 var(--fab-p,20px) 0 var(--fab-p,16px);border:0;border-radius:27px 27px 8px 27px;background:linear-gradient(135deg,#5b5bd6,#7c4fe0);color:#fff;font-weight:700;box-shadow:0 12px 30px rgba(70,60,190,.38);transition:transform .2s,padding .25s}.fab span{display:var(--fab-t,inline)}.fab:hover{transform:translateY(-2px)}
.panel{position:fixed;right:22px;bottom:22px;z-index:61;width:min(420px,calc(100vw - 32px));height:min(680px,calc(100vh - 44px));display:flex;flex-direction:column;background:var(--s);border:1px solid var(--l);border-radius:22px 22px 8px 22px;box-shadow:0 26px 70px rgba(20,22,60,.28);overflow:hidden;transform-origin:100% 100%;animation:pop .22s cubic-bezier(.2,.9,.3,1.1)}@keyframes pop{from{opacity:0;transform:scale(.9)}}
.panel.big{width:min(760px,calc(100vw - 44px));height:calc(100vh - 44px)}.page .panel{position:static;width:100%;height:100%;border-radius:0;border:0;box-shadow:none;animation:none}.page{position:fixed;inset:0;display:block}.page .fab,.page .close,.page .max{display:none}.page .log>*{max-width:780px;margin-inline:auto;width:100%}.page .log>.me{max-width:780px}
header{display:flex;align-items:center;gap:10px;padding:13px 12px 13px 18px;background:linear-gradient(120deg,#262c5e,#5b55cf);color:#fff}header div{flex:1;min-width:0}header b{display:block;font-size:15.5px;line-height:1.35}header small{font-size:12px;color:#dcdefc}header .home{color:#fff;font-size:14px;padding:6px 8px}header button{display:grid;place-items:center;width:36px;height:36px;border:0;border-radius:10px;background:transparent;color:#fff}header button:hover,header button[aria-pressed=true]{background:#ffffff26}header button:focus-visible{outline-color:#fff}
.log{flex:1;overflow-y:auto;padding:18px 16px 8px;background:var(--g);overscroll-behavior:contain}.me{display:flex;justify-content:flex-end;margin:0 0 14px}.me span{max-width:84%;padding:9px 14px;border-radius:16px 16px 4px 16px;background:#5b5bd6;color:#fff;white-space:pre-wrap;overflow-wrap:anywhere}
.bot{margin:0 0 18px;overflow-wrap:anywhere}.card{background:var(--s);border:1px solid var(--l);border-radius:4px 16px 16px 16px;padding:14px 16px;margin-bottom:8px}.card h3{margin:0 0 6px;font-size:16px;line-height:1.4}.card h4{margin:13px 0 3px;font-size:13px;color:var(--ink)}.card p{margin:4px 0}.card ol,.card ul{margin:4px 0;padding-left:1.35em}.card li{margin:4px 0}.card li::marker{color:var(--ink);font-weight:700}
.c{display:inline-grid;place-items:center;min-width:19px;height:19px;margin-left:4px;padding:0 5px;border:0;border-radius:6px;background:var(--soft);color:var(--ink);font-size:11.5px;font-weight:700;line-height:1;vertical-align:2px}.c:hover{background:#5b5bd6;color:#fff}
.plan{margin:0 0 8px;font-size:13px;color:var(--m)}.plan summary,.src>summary{cursor:pointer;width:max-content;max-width:100%;padding:2px 0}.plan dl{margin:6px 0 2px;padding-left:12px;border-left:2px solid var(--b);display:grid;grid-template-columns:auto 1fr;gap:3px 12px}.plan dt{font-weight:700;color:var(--t)}.plan dd{margin:0}
.src{border-top:1px solid var(--l);margin-top:12px;padding-top:9px;font-size:13.5px}.src>summary{font-weight:700;color:var(--t)}.ref{margin-top:7px;border:1px solid var(--l);border-radius:10px;background:var(--g)}.ref summary{cursor:pointer;padding:7px 11px;line-height:1.5}.ref summary b{color:var(--ink);margin-right:5px}.ref summary em{font-style:normal;color:var(--m)}.ref blockquote{margin:0;padding:9px 12px;border-top:1px solid var(--l);white-space:pre-wrap;max-height:230px;overflow:auto;line-height:1.75}.ref mark{background:#ffe89a;color:#2a2410;border-radius:3px;padding:0 1px}.ref p{margin:0;padding:7px 12px;border-top:1px solid var(--l)}.ref.flash{box-shadow:0 0 0 2px var(--b)}
a{color:var(--ink);font-weight:600;text-underline-offset:3px}.links{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:10px;font-size:13.5px}.chips{display:flex;flex-wrap:wrap;gap:7px;margin:10px 0 2px}.chips button{padding:6px 12px;border:1px solid var(--b);border-radius:16px;background:var(--s);color:var(--ink);font-size:13.5px;text-align:left;line-height:1.45}.chips button:hover{background:var(--soft)}
.wait{display:flex;gap:5px;padding:12px 4px}.wait i{width:7px;height:7px;border-radius:50%;background:var(--b);animation:bl 1s infinite alternate}.wait i:nth-child(2){animation-delay:.25s}.wait i:nth-child(3){animation-delay:.5s}@keyframes bl{from{opacity:.2}}
form{display:flex;gap:8px;align-items:flex-end;padding:11px 12px 6px;background:var(--s);border-top:1px solid var(--l)}textarea{flex:1;min-height:42px;max-height:120px;padding:9px 13px;border:1px solid var(--l);border-radius:13px;background:var(--g);resize:none;line-height:1.5;font-size:16px}textarea::placeholder{color:var(--m)}form button{display:grid;place-items:center;width:42px;height:42px;flex:none;border:0;border-radius:13px;background:#5b5bd6;color:#fff}form button:disabled{opacity:.45;cursor:default}.foot{margin:0;padding:0 14px 10px;background:var(--s);font-size:12px;color:var(--m);line-height:1.5}
.lib{flex:1;overflow-y:auto;padding:16px;background:var(--g)}.lib h3{margin:0 0 4px;font-size:16px}.lib p{margin:0 0 12px;color:var(--m);font-size:13.5px}.lib table{width:100%;border-collapse:collapse;background:var(--s);font-size:13.5px}.lib th,.lib td{padding:8px 10px;border:1px solid var(--l);text-align:left;vertical-align:top;line-height:1.5}.lib td:nth-child(2){white-space:nowrap;text-align:right}.lib th{background:var(--soft);color:var(--ink);white-space:nowrap}
@media(max-width:560px){.panel,.panel.big{inset:0;width:100%;height:100%;height:100dvh;border-radius:0;border:0}.max{display:none!important}}@media(max-width:1279px){.fab{right:14px;bottom:14px;width:48px;height:48px;padding:0;justify-content:center;transform:translateY(var(--fab-y,0));transition:transform .28s}.fab span{display:none}.fab svg{width:25px;height:25px}}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style><div class="w"><button class="fab" type="button" aria-haspopup="dialog" aria-label="问校园助手">${svg('chat')}<span>问校园助手</span></button><section class="panel" role="dialog" aria-label="华科校园手册问答助手" hidden><header><div><b>华科校园手册问答助手</b><small>本地检索版，手册为 2024 版</small></div><button class="libb" type="button" aria-label="查看知识库资料" title="知识库" aria-pressed="false">${svg('book')}</button><button class="clear" type="button" aria-label="清空对话" title="清空对话">${svg('re')}</button><button class="max" type="button" aria-label="放大或还原窗口" title="放大">${svg('max')}</button><button class="close" type="button" aria-label="关闭" title="关闭">${svg('x')}</button></header><div class="log" role="log" aria-live="polite" tabindex="0"></div><div class="lib" hidden></div><form><textarea rows="1" maxlength="300" aria-label="输入问题" placeholder="比如：想休学要什么材料"></textarea><button type="submit" aria-label="发送" disabled>${svg('up')}</button></form><p class="foot">答案摘自官方资料，办理前请以学校最新通知为准。</p></section></div>`;
const $=s=>root.querySelector(s),w=$('.w'),fab=$('.fab'),panel=$('.panel'),log=$('.log'),lib=$('.lib'),form=$('form'),ta=$('textarea'),send=$('form button');
function mark(text,used){   // 在原文里标出回答用到的片段（连续 6 字以上相同）
  const on=new Uint8Array(text.length),map=[],cl=[...text].filter((ch,i)=>{const k=!/\s/.test(ch);if(k)map.push(i);return k}).join('');
  used.forEach(u=>{u=u.replace(/\s/g,'');for(let i=0;i+6<=u.length;){let n=6,p=cl.indexOf(u.slice(i,i+6));if(p<0){i++;continue}while(i+n<u.length){const q=cl.indexOf(u.slice(i,i+n+1));if(q<0)break;p=q;n++}for(let j=map[p];j<=map[p+n-1];j++)on[j]=1;i+=n}});
  const f=document.createDocumentFragment();for(let i=0;i<text.length;){let j=i;while(j<text.length&&on[j]===on[i])j++;const s=text.slice(i,j);f.append(on[i]?E('mark','',s):s);i=j}return f;
}
function renderAnswer(a){
  const card=E('div','card');card.append(E('h3','',a.title));const refs=[];
  a.blocks.forEach(b=>{if(b.h)card.append(E('h4','',b.h));const box=b.type==='p'?card:card.appendChild(E(b.type));b.items.forEach(it=>{const e=E(b.type==='p'?'p':'li','',null),live=a.live&&a.live.find(x=>it.t.endsWith(x.t)&&it.t.startsWith(x.d));
    if(live){e.append(live.d+'　');const l=E('a','',live.t);l.href=live.u;l.target='_blank';l.rel='noopener noreferrer';e.append(l)}else e.append(it.t);
    it.c.forEach(i=>{const c=E('button','c',i);c.type='button';c.setAttribute('aria-label','查看第 '+i+' 条依据');c.onclick=()=>{src.open=true;refs.forEach(r=>r.classList.remove('flash'));const r=refs[i-1];r.open=true;r.classList.add('flash');r.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};e.append(c)});box.append(e)})});
  const src=E('details','src');
  if(a.refs.length){src.append(E('summary','',`引用的 ${a.refs.length} 条原文`));a.refs.forEach((r,i)=>{const cs=groups.get(r.g).filter(c=>r.only==null||c.id===r.only),c=cs[0],d=E('details','ref'),s=E('summary');s.append(E('b','',i+1),`${c.d}　${/^第|^[一二三四五六七八九十]+、/.test(c.a)?base(c.a).slice(0,14):''}`);if(c.p)s.append(E('em','',`　2024学生手册第${c.p}页`));
    const q=E('blockquote');q.append(mark(cs.map(x=>x.t).join('\n'),r.used));const p=E('p'),l=E('a','','打开官方来源');l.href=c.u;l.target='_blank';l.rel='noopener noreferrer';p.append(l);d.append(s,q,p);refs.push(d);src.append(d)});card.append(src)}
  if(a.links.length){const d=E('div','links');a.links.forEach(([t,u])=>{const l=E('a','',t);l.href=u;l.target='_blank';l.rel='noopener noreferrer';d.append(l)});card.append(d)}
  if(a.chips.length)card.append(chips(a.chips));return card;
}
function chips(l){const d=E('div','chips');l.forEach(x=>{const b=E('button','',x);b.type='button';b.onclick=()=>ask(x);d.append(b)});return d}
function hello(){const b=E('div','bot'),c=E('div','card');c.append(E('h3','','要办什么事？'),E('p','','我能查学生手册、教务和后勤官网里的规定与流程，答案后面带原文。食堂供餐时间和最新通知会在你问到时才去查。'),chips(STARTERS));b.append(c);log.replaceChildren(b);mem.topic=null}
let busy=false;
async function ask(q){
  q=q.trim();if(!q||busy)return;busy=true;send.disabled=true;showLib(false);ta.value='';ta.style.height='';
  const m=E('div','me');m.append(E('span','',q));const b=E('div','bot'),wt=E('div','wait');wt.setAttribute('aria-label','正在查');wt.append(E('i'),E('i'),E('i'));b.append(wt);log.append(m,b);log.scrollTop=log.scrollHeight;
  let r;try{r=(await Promise.all([answer(q),new Promise(f=>setTimeout(f,260))]))[0]}catch(e){const a=new Answer('出了点问题');a.add('','p',['这次没有处理成功，请换个说法再试。']);r={plan:[],out:[a]};console.error(e)}
  b.replaceChildren();
  if(r.plan.length){const d=E('details','plan');d.append(E('summary','','我是怎么查的'));const dl=E('dl');r.plan.forEach(([k,v])=>dl.append(E('dt','',k),E('dd','',v)));d.append(dl);b.append(d)}
  r.out.forEach(a=>b.append(renderAnswer(a)));log.scrollTop=m.offsetTop-log.offsetTop-10;busy=false;send.disabled=!ta.value.trim();return r;
}
function showLib(on){if(on&&!lib.firstChild){const ds=new Map();C.forEach(c=>{const x=ds.get(c.d)||{n:0,u:c.u.replace(/#.*/,'')};x.n++;ds.set(c.d,x)});lib.append(E('h3','','知识库资料'),E('p','',`${ds.size} 份官方资料，共 ${C.length} 段，获取日期 ${KB.date}。制度类来自《2024学生手册》和本科生院、学工官网，餐饮类来自总务后勤处官网。`));const t=E('table');t.innerHTML='<thead><tr><th>资料</th><th>段数</th><th>来源</th></tr></thead>';const tb=E('tbody');ds.forEach((x,d)=>{const r=E('tr'),l=E('a','',new URL(x.u).host);l.href=x.u;l.target='_blank';l.rel='noopener noreferrer';const c=E('td');c.append(l);r.append(E('td','',d),E('td','',x.n),c);tb.append(r)});t.append(tb);lib.append(t)}lib.hidden=!on;log.hidden=on;$('.libb').setAttribute('aria-pressed',on)}
function open(){panel.hidden=false;fab.hidden=true;if(!log.firstChild)hello();if(!matchMedia('(pointer:coarse)').matches)ta.focus()}
function close(){panel.hidden=true;fab.hidden=false;fab.focus()}
fab.onclick=open;$('.close').onclick=close;$('.clear').onclick=()=>{if(!busy){showLib(false);hello()}};$('.max').onclick=()=>panel.classList.toggle('big');$('.libb').onclick=()=>showLib(lib.hidden);
panel.addEventListener('keydown',e=>{if(e.key==='Escape'&&!PAGE)close()});
ta.addEventListener('input',()=>{send.disabled=busy||!ta.value.trim();ta.style.height='auto';ta.style.height=Math.min(120,ta.scrollHeight)+'px'});
ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();form.requestSubmit()}});
form.addEventListener('submit',e=>{e.preventDefault();ask(ta.value)});
/* 主页切到英文时，外壳说明换成英文；资料本身是中文，回答仍是中文 */
const LANG=[['.fab span','问校园助手','Ask the handbook'],['header b','华科校园手册问答助手','HUST handbook assistant'],['header small','本地检索版，手册为 2024 版','2024 handbook. Ask and answer in Chinese'],['.foot','答案摘自官方资料，办理前请以学校最新通知为准。','Answers quote official documents. Check the latest notices before you apply.']];
function shellLang(){const en=document.documentElement.lang==='en';LANG.forEach(([q,z,e])=>{$(q).textContent=en?e:z});fab.setAttribute('aria-label',en?LANG[0][2]:LANG[0][1])}
if(!PAGE){document.addEventListener('langchange',shellLang);if(document.documentElement.lang==='en')shellLang()}
if(PAGE){w.classList.add('page');const l=E('a','home','返回主页');l.href='index.html';$('header').insertBefore(l,$('.libb'));open()}
window.CampusAssistant={open,close,ask(q){open();return ask(q)},answer,reset(){mem.topic=null}};
fab.addEventListener('focus',()=>document.documentElement.classList.remove('fab-off'));document.addEventListener('click',e=>{const c=e.target.closest,t=c&&e.target.closest('[data-ask]');if(c&&e.target.closest('[data-assist]'))open();if(t){e.preventDefault();window.CampusAssistant.ask(t.dataset.ask)}});
})();
