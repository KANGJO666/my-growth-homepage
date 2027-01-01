/* 小鼠标搭网页：几个带名牌的鼠标跟着滚动往下飞，画框、打字、拖照片，把每一块摆好。
   只是装饰：出错、关掉或系统要求减少动态时，页面照常出现；一块最多等 0.45 秒，等不到鼠标就直接显示。
   箭头、抓手图形和飞行手感（微弧、倾角、按压）取自 守拙 Shouzhuo-Cursor-Skill（MIT）；
   “多人光标画框搭页面”的做法参考 Martin Geltl 的 build-crew（MIT）。许可全文见 assets/THIRD-PARTY.txt。 */
window.CREW=(function(){
const H=document.documentElement,KEY='growth-crew',ART=`<svg class="a" viewBox="0 0 512 512"><path d="M130 66C133 62 136 60 140 58C143 56 147 54 150 52C154 51 157 50 162 49C166 48 172 48 176 48C179 48 181 48 184 49C188 50 194 52 198 53C201 55 203 55 206 58C210 61 181 37 220 69C260 102 406 222 444 254C483 286 449 258 451 260C453 263 454 265 456 268C458 270 460 274 461 278C462 280 462 283 463 286C463 288 464 291 464 294C464 298 463 303 463 306C462 310 462 312 461 314C460 317 459 319 458 322C456 324 454 328 452 330C450 333 448 335 446 336C444 338 442 340 440 342C437 343 434 345 430 347C427 348 424 349 420 350C417 351 426 351 410 351C393 351 338 351 322 351C305 351 316 352 312 352C309 353 306 354 302 355C300 356 297 358 294 359C292 360 291 361 288 363C286 365 289 359 278 372C268 386 234 431 224 444C214 458 220 449 218 451C215 453 213 454 210 456C208 458 203 460 200 461C198 462 196 462 194 463C191 463 189 464 186 464C184 464 180 464 178 464C175 464 172 463 170 463C167 462 163 461 160 460C158 459 155 457 152 456C150 454 148 452 146 451C143 449 142 448 140 446C138 443 135 439 133 436C131 432 130 430 129 426C128 423 130 468 127 416C124 365 115 168 112 116C110 63 112 107 112 102C113 98 114 94 115 90C117 85 119 80 121 76C124 72 127 69 130 66Z" fill="#fff"/><path d="M152 88C154 87 154 86 156 85C159 84 162 82 164 81C167 80 168 80 170 80C171 80 172 80 174 80C177 80 182 81 184 82C187 83 188 84 190 85C191 86 155 57 194 89C234 122 386 247 426 280C465 313 429 284 430 286C431 289 432 291 432 294C432 296 432 298 432 300C432 301 432 302 431 304C430 305 429 308 427 310C425 313 423 315 420 316C418 317 430 318 412 319C396 319 336 319 318 319C300 320 310 320 304 321C300 322 293 325 288 326C284 328 282 330 278 331C275 333 272 335 270 337C267 339 264 342 262 344C259 346 264 339 254 352C244 364 211 408 202 420C192 433 199 425 196 426C194 428 192 430 190 431C187 432 183 432 182 432C180 432 180 432 178 432C177 431 174 431 172 430C169 429 167 427 166 426C164 424 163 423 162 422C161 420 161 419 160 418C160 416 159 416 159 414C159 413 161 456 158 406C156 356 147 165 144 114C142 64 144 108 144 106C144 103 144 102 145 100C146 98 147 96 148 94C149 92 151 90 152 88Z" fill="currentColor"/></svg><svg class="g" viewBox="0 0 512 512"><path d="M114 52C116 49 119 47 122 44C126 42 130 39 134 37C139 35 143 34 148 33C152 32 157 32 162 32C166 32 168 32 172 33C176 34 181 35 186 37C190 39 194 41 198 44C201 47 206 52 208 53C209 55 207 55 208 53C210 52 215 47 218 44C222 41 226 39 230 37C235 35 239 34 244 33C248 32 252 32 256 32C261 32 264 32 268 33C273 34 277 35 282 37C286 39 290 41 294 44C297 47 302 52 304 53C305 55 303 55 304 53C306 52 311 47 314 44C318 41 322 39 326 37C331 35 336 34 340 33C343 32 344 32 348 32C350 32 355 32 358 32C360 32 362 33 364 33C367 34 370 34 372 35C375 36 379 38 382 39C384 41 387 42 390 44C392 46 395 48 397 50C399 53 402 56 404 58C406 61 407 64 409 66C410 69 411 74 412 75C414 75 417 72 420 70C424 69 428 67 432 66C435 65 439 64 442 64C446 64 451 64 454 64C458 65 461 65 464 66C468 67 473 69 478 71C482 73 486 77 490 79C493 82 495 84 497 86C499 89 500 91 502 94C504 96 505 99 507 102C508 106 510 112 511 116C512 119 512 104 512 124C512 144 512 213 512 236C511 258 511 251 510 258C509 266 507 274 506 280C504 287 503 293 501 300C499 306 496 314 493 322C490 329 486 336 483 342C480 349 477 353 474 358C470 364 466 371 462 376C457 382 453 388 449 392C445 397 442 401 436 406C431 410 425 417 418 422C412 427 406 432 398 437C391 442 381 448 374 452C366 456 361 458 354 461C346 464 337 467 328 470C320 472 311 474 304 476C296 477 289 478 282 479C274 480 266 480 258 480C249 480 239 480 230 479C222 478 213 477 204 475C196 473 188 471 180 469C173 466 166 464 158 461C151 458 141 453 134 449C126 445 120 441 114 437C107 432 100 427 94 422C87 416 80 410 74 405C69 399 63 393 58 386C53 380 48 373 43 366C39 360 35 353 31 346C28 340 25 335 22 328C19 322 16 314 13 306C10 298 8 288 6 280C4 273 3 267 2 258C1 250 0 238 0 232C-0 225 -0 223 0 220C0 216 0 215 1 212C2 208 3 203 5 198C7 194 10 189 12 186C14 184 14 183 16 182C18 180 20 177 22 175C25 173 27 172 30 170C32 169 34 167 36 166C39 165 41 164 44 163C46 162 49 162 52 161C54 161 57 160 60 160C62 160 65 160 68 160C72 160 77 161 80 162C84 163 87 164 90 165C92 166 94 168 96 168C97 169 96 180 96 168C96 155 96 110 96 96C96 82 97 87 97 84C98 80 98 78 99 76C100 73 102 69 103 66C105 64 106 61 108 58C110 56 112 54 114 52Z" fill="#fff"/><path d="M137 74C139 71 141 70 142 69C144 68 146 67 148 66C151 65 154 65 156 64C157 64 158 64 160 64C161 64 162 64 164 64C166 65 169 65 172 66C174 67 176 68 178 69C179 70 181 72 183 74C184 75 186 77 187 78C188 80 188 80 189 82C190 85 191 83 192 92C192 100 192 124 192 132C193 139 194 135 194 136C195 138 196 138 197 140C198 141 200 142 202 143C203 143 204 144 206 144C207 144 209 144 210 144C212 144 213 143 214 143C216 142 218 140 220 139C221 138 222 136 223 134C223 133 224 136 224 130C224 122 224 100 224 92C224 85 225 87 226 84C227 82 228 80 229 78C230 77 232 75 233 74C235 72 237 70 238 69C240 68 242 67 244 66C247 65 250 64 252 64C255 64 258 64 260 64C263 65 267 66 270 67C272 68 274 69 276 71C279 73 281 76 283 78C284 81 285 82 286 84C287 87 287 85 288 92C288 100 288 124 288 132C289 139 290 135 290 136C291 138 292 138 293 140C294 141 296 142 298 143C299 143 300 144 302 144C303 144 305 144 306 144C308 144 309 143 310 143C312 142 314 140 316 139C317 138 318 136 319 134C319 133 320 136 320 130C320 122 320 100 320 92C320 85 321 87 322 84C323 82 324 81 325 78C327 76 329 74 330 72C332 71 334 69 336 68C339 67 342 66 344 65C346 64 346 64 348 64C350 64 353 64 356 64C358 64 361 65 364 66C366 67 370 69 372 71C375 73 377 76 379 78C380 81 381 82 382 84C383 87 383 85 384 92C384 100 384 124 384 132C385 139 386 135 386 136C387 138 388 138 389 140C390 141 392 142 394 143C395 143 395 143 396 144C398 144 401 144 402 144C404 144 405 143 406 143C408 142 408 142 410 141C411 140 412 139 413 138C414 136 415 134 416 132C416 128 416 123 417 120C418 116 419 115 420 112C421 110 424 107 426 105C427 103 429 102 430 101C432 100 432 100 434 99C437 98 442 97 444 96C447 96 450 96 452 96C454 96 454 96 456 97C459 98 463 99 466 101C468 103 471 105 473 108C475 110 477 114 478 116C479 119 479 122 480 124C480 126 480 110 480 128C480 147 480 214 480 236C479 257 479 249 478 256C477 264 475 273 473 280C471 288 468 295 467 300C465 306 464 308 462 312C460 317 457 324 454 330C451 335 448 340 445 344C442 349 440 353 436 358C432 362 428 368 423 374C418 379 412 384 408 388C404 393 402 394 398 398C393 401 386 407 380 411C373 415 366 419 360 423C353 426 349 428 342 431C336 433 327 437 320 439C312 441 306 442 300 444C293 445 287 446 280 447C272 448 264 448 256 448C249 448 240 448 232 447C225 446 220 445 212 444C205 442 196 440 188 438C181 436 176 433 170 431C163 428 157 425 150 422C144 418 137 414 130 410C124 405 119 401 114 397C108 392 103 388 98 382C93 377 88 372 83 366C79 361 74 354 70 350C67 344 65 341 62 336C60 332 57 328 54 322C51 316 48 307 45 300C43 294 41 288 39 280C37 273 35 264 34 256C33 249 33 242 32 236C32 229 32 223 32 220C32 216 33 216 33 214C34 213 35 210 36 208C37 207 38 205 39 204C41 202 42 201 44 199C45 198 46 197 48 196C50 195 54 194 56 193C58 192 58 192 60 192C63 192 66 192 68 192C71 192 72 193 74 193C75 194 78 195 80 196C81 197 83 198 84 199C86 201 87 202 89 204C90 205 91 207 92 208C93 210 94 212 95 214C95 216 96 218 96 220C96 222 96 225 96 226C96 228 97 229 97 230C98 232 98 232 99 234C100 235 101 236 102 237C104 238 106 239 108 240C110 240 112 240 114 240C116 240 119 239 120 238C122 236 124 235 125 234C126 232 126 232 127 230C127 229 128 248 128 224C128 202 128 116 128 92C128 70 129 88 129 86C130 85 130 84 131 82C133 79 135 76 137 74Z" fill="currentColor"/></svg>`;
const ROLES=[['title','文案','#d9480f'],['card','排版','#5b5bd6'],['photo','图片','#d6336c'],['list','动效','#0b7a55']];
const IN='cubic-bezier(.18,.88,.28,1)',GO='cubic-bezier(.45,0,.22,1)',CAP=450;
const E=(t,c)=>{const e=document.createElement(t);if(c)e.className=c;return e},wait=ms=>new Promise(f=>setTimeout(f,ms)),T_=s=>typeof T==='function'?T(s):s;
const off=()=>{try{if(/[?&]crew=off/.test(location.search))return true;return localStorage.getItem(KEY)==='off'}catch(_){return false}};
const kind=e=>e.matches('.section-title')?'title':e.matches('.wk,.ch-f')?'photo':e.matches('.feed>li,.certs>button,.works-more>*,.ch,.story-side')?'list':'card';

function start(items,show){
 const main=document.getElementById('main'),foot=document.querySelector('.footer'),set=E('span','crew-set'),again=E('button'),sw=E('button');
 again.type=sw.type='button';set.append(again,sw);foot.append(set);
 const names=()=>{if(!set.isConnected)foot.append(set);   // 页脚文字换语言时会被整段替换
  again.textContent=T_('让小鼠标重搭一遍');sw.textContent=T_(off()?'打开小鼠标':'关掉小鼠标');again.hidden=off();team.forEach(c=>{c.b.textContent=T_(c.say||c.name)})};
 const team=[];let fast=/\//.test(location.hash)?2500:0,layer,Q=new Map(),epoch=0,idle=0,bye=false;
 sw.onclick=()=>{const o=off();try{localStorage.setItem(KEY,o?'on':'off')}catch(_){}if(o)replay();else stop();names()};
 again.onclick=()=>replay();document.addEventListener('langchange',()=>names());

 /* 还没出现的块带着 24px 的下移，量位置时要减掉 */
 const box=e=>{const o=e.classList.contains('fx-r')&&!e.classList.contains('in')?24:0,a=e.getBoundingClientRect(),m=main.getBoundingClientRect();return{x:a.left-m.left,y:a.top-m.top-o,w:a.width,h:a.height}};
 const view=()=>{const m=main.getBoundingClientRect();return{t:-m.top,b:-m.top+innerHeight,w:m.width}};
 const at=(x,y)=>`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;

 function make(i){const[k,name,c]=ROLES[i],e=E('div','crew-c'),g=E('i'),b=E('b');e.style.setProperty('--c',c);g.innerHTML=ART;e.append(g,b);layer.append(e);return{e,g,b,k,name,c,i,x:0,y:-80,job:null,on:false}}
 const fade=(c,o,ms=260)=>{if(c.o===o)return;c.o=o;c.e.animate({opacity:o},{duration:ms,fill:'forwards'})};
 /* 沿二次曲线飞，带一点速度倾角；离得太远就先挪到屏幕上沿外面，看起来总是从上面飞下来 */
 async function fly(c,x,y,o={}){const v=view();if(!c.on||c.y<v.t-60||c.y>v.b+60){c.on=true;c.x=v.w*(.16+.22*c.i);c.y=Math.min(v.t-50,y-60)}
  const dx=x-c.x,dy=y-c.y,d=Math.hypot(dx,dy);fade(c,1);c.e.classList.toggle('flip',x>v.w-90);if(d<2)return;
  const a=o.arc??(c.i%2?-.15:.15),mx=c.x+dx/2-dy*a,my=c.y+dy/2+dx*a,K=[];for(let i=0;i<=10;i++){const t=i/10,u=1-t;K.push({transform:at(u*u*c.x+2*u*t*mx+t*t*x,u*u*c.y+2*u*t*my+t*t*y)})}
  const ms=o.ms||Math.min(640,200+d*.55),tilt=Math.min(26,d*.07)*(dx<0?-1:1);c.x=x;c.y=y;
  c.g.animate([{rotate:'0deg'},{rotate:tilt+'deg',offset:.35},{rotate:'0deg'}],{duration:ms,easing:'ease-out'});
  await c.e.animate(K,{duration:ms,easing:o.ease||(d>260?IN:GO),fill:'forwards'}).finished.catch(()=>{})}
 const press=c=>c.g.animate([{scale:1},{scale:.8},{scale:1}],{duration:150});
 const reveal=(j,kf,ms,ease=GO)=>{j.done=true;j.e.classList.add('cr');show(j.e);return j.e.animate(kf,{duration:ms,easing:ease}).finished.catch(()=>{}).then(()=>j.e.classList.remove('cr'))};

 /* 画框：四条边各自缩放，不动宽高，只走合成层 */
 function frame(c,b,ms,tag=true){const f=E('div','crew-f'),o={duration:ms,easing:GO,fill:'both'},w=b.w,h=b.h;f.style.cssText=`--c:${c.c};transform:${at(b.x,b.y)}`;
  [[w,1.5,'scaleX(0)','none'],[1.5,h,'scaleY(0)','none'],[w,1.5,'scaleX(0)',`translateY(${h-1.5}px)`,1],[1.5,h,'scaleY(0)',`translateX(${w-1.5}px)`,2]].forEach(([W,H_,z,t,m])=>{const i=E('i');i.style.width=W+'px';i.style.height=H_+'px';f.append(i);
   i.animate(m===1?[{transform:'translateY(0) scaleX(0)'},{transform:t+' scaleX(1)'}]:m===2?[{transform:'translateX(0) scaleY(0)'},{transform:t+' scaleY(1)'}]:[{transform:z},{transform:z.replace('0','1')}],o)});
  [[0,0],[1,0],[0,1],[1,1]].forEach(([X,Y])=>{const u=E('u');f.append(u);u.animate([{transform:at(0,0)},{transform:at(X*w,Y*h)}],o)});
  if(tag){const m=E('em');m.textContent=Math.round(w)+' × '+Math.round(h);m.style.transform=at(Math.max(0,w/2-34),h+8);f.append(m);m.animate([{opacity:0},{opacity:0,offset:.6},{opacity:1}],o)}
  layer.prepend(f);setTimeout(()=>f.animate({opacity:0},{duration:320,fill:'forwards'}).finished.then(()=>f.remove(),()=>f.remove()),ms+180)}

 /* 每种内容的起手位置和搭法 */
 const PLAN={
  title:{at:b=>[b.x-2,b.y+b.h*.3],async do(c,j,b){const g=document.createRange();g.selectNodeContents(j.e);const w=Math.min(b.w,g.getBoundingClientRect().width+8),ms=Math.min(460,200+w*.9),t=E('div','crew-t');t.style.cssText=`--c:${c.c};height:${Math.min(44,b.h-12)}px`;layer.append(t);
    t.animate([{transform:at(b.x,b.y+2)},{transform:at(b.x+w,b.y+2)}],{duration:ms,fill:'both'}).finished.then(()=>wait(160)).then(()=>t.remove(),()=>t.remove());
    const k=Math.max(0,100-w/b.w*100);reveal(j,[{clipPath:'inset(-10px 100% -10px 0)',opacity:1},{clipPath:`inset(-10px ${k}% -10px 0)`,opacity:1}],ms,'linear');await fly(c,b.x+w+4,b.y+b.h*.45,{ms,ease:'linear',arc:0})}},
  card:{at:b=>[b.x,b.y],async do(c,j,b){const v=view(),h=Math.min(b.h,innerHeight*.72,Math.max(120,v.b-b.y-12)),ms=Math.min(430,230+Math.hypot(b.w,h)*.22);frame(c,{...b,h},ms);setTimeout(()=>reveal(j,[{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],340,IN),ms*.45);await fly(c,b.x+b.w,b.y+h,{ms,ease:GO,arc:0})}},
  photo:{at:b=>[b.x+b.w*.5+70*(b.x>300?1:-1),b.y+64],async do(c,j,b){const s=b.x>300?1:-1;c.e.classList.add('grab');press(c);const ms=560;reveal(j,[{opacity:0,translate:`${s*70}px 40px`,rotate:s*3+'deg'},{opacity:1,offset:.22},{opacity:1,translate:`${-s*5}px -2px`,rotate:-s*.6+'deg',offset:.8},{opacity:1,translate:'0 0',rotate:'0deg'}],ms);await fly(c,b.x+b.w*.5,b.y+24,{ms:ms*.8,ease:GO,arc:0});await wait(ms*.2);c.e.classList.remove('grab')}},
  list:{at:b=>[Math.max(4,b.x-16),b.y+Math.min(20,b.h*.5)],async do(c,j,b){press(c);reveal(j,[{opacity:0,translate:'-16px 0',scale:.985},{opacity:1,translate:'0 0',scale:1}],380,IN);await wait(130)}}};

 async function work(c,j){const my=epoch;c.job=j;j.c=c;const p=PLAN[j.k],b0=box(j.e);await fly(c,...p.at(b0));if(my!==epoch)return;j.here=true;
  if(!j.seen)await new Promise(f=>{j.go=f});if(my!==epoch)return;
  if(c.job!==j)return;                       // 被更急的活叫走了
  if(!j.done){const b=box(j.e);if(b.w){j.busy=true;try{await p.do(c,j,b)}catch(e){show(j.e)}}}
  if(my!==epoch)return;Q.delete(j.e);c.job=null;pump()}
 function pump(){if(!team.length)return;const v=view(),l=[...Q.values()].filter(j=>!j.c&&!j.done).sort((a,b)=>(b.seen-a.seen)||a.n-b.n);
  for(const j of l){let c=null,best=1e9;for(const t of team){if(t.job)continue;const b=box(j.e),s=Math.hypot(t.x-b.x,t.y-b.y)-(t.k===j.k?500:0);if(s<best){best=s;c=t}}
   if(!c&&j.seen){c=team.find(t=>t.job&&!t.job.seen&&t.job.here);if(c){const o=c.job;o.c=null;o.here=false;c.job=null}}
   if(!c)break;work(c,j)}
  clearTimeout(idle);if(team.some(t=>!t.job))idle=setTimeout(park,520)}
 /* 没活的时候停到两边空白处；屏幕窄、没有空白就淡出去 */
 function park(){const v=view(),gap=(v.w-1080)/2;if(!team.length||v.w<1)return;
  team.forEach((c,i)=>{if(c.job)return;if(gap<84){fade(c,0,420);c.on=c.on&&true;return}
   fly(c,i%2?v.w-gap+26:Math.max(14,gap-76),v.t+innerHeight*(.34+.3*(i>>1))+(i%2)*46).then(()=>{if(!c.job)fade(c,.55,700)})})}
 let st;const onScroll=()=>{clearTimeout(st);st=setTimeout(()=>{if(team.some(t=>!t.job))park()},170)};

 const near=new IntersectionObserver(l=>{let n=0;l.forEach(x=>{if(!x.isIntersecting)return;near.unobserve(x.target);const e=x.target;if(e.classList.contains('in')||Q.has(e))return;Q.set(e,{e,k:kind(e),n:items.indexOf(e),seen:false,done:false,c:null});n++});if(n)pump()},{rootMargin:'0px 0px 22% 0px'});
 function enter(e){let j=Q.get(e);if(!team.length){show(e);return}
  if(!j){near.unobserve(e);Q.set(e,j={e,k:kind(e),n:items.indexOf(e),seen:false,done:false,c:null})}
  j.seen=true;if(j.go)j.go();
  if(!j.c)pump();setTimeout(()=>{if(!j.busy&&!j.done){j.done=true;show(e);if(!j.c)Q.delete(e)}},performance.now()<1500&&scrollY<200?900:performance.now()<fast?200:CAP);
  if(e.matches('.contact'))setTimeout(finish,1100)}
 /* 搭到最后一块，几个小鼠标凑过来打个招呼 */
 async function finish(){if(bye||!team.length)return;bye=true;const my=epoch,e=document.querySelector('.contact'),b=box(e);if(!b.w)return;
  await Promise.all(team.map(async(c,i)=>{await wait(i*70);if(my!==epoch)return;c.job={seen:true};await fly(c,b.x+b.w*(team.length>2?.16+.2*i:.25+.35*i),b.y-30);press(c)}));if(my!==epoch)return;
  team[0].say='搭好了';names();await wait(1700);if(my!==epoch)return;team[0].say='';team.forEach(c=>{c.job=null});names();park()}
 /* 首屏本来就在，只让小鼠标在标题上比划一下 */
 async function hello(){const my=epoch,h=document.querySelector('.fxhero h1 em');if(!h||scrollY>200)return;await wait(1500);const c=team.find(t=>!t.job);if(my!==epoch||!c||scrollY>200||!h.getClientRects().length)return;
  c.job={seen:true};const b=box(h);await fly(c,b.x-6,b.y-4);if(my===epoch){const ms=460;frame(c,{x:b.x-8,y:b.y-4,w:b.w+14,h:b.h+6},ms,false);await fly(c,b.x+b.w+6,b.y+b.h+2,{ms,ease:GO,arc:0});await wait(500)}if(my===epoch){c.job=null;pump()}}

 function stop(){epoch++;clearTimeout(idle);near.disconnect();Q.forEach(j=>show(j.e));Q.clear();items.forEach(e=>{if(!e.closest('[hidden]'))show(e)});if(layer)layer.remove();layer=null;team.length=0;removeEventListener('scroll',onScroll);H.classList.remove('crew-on')}
 function run(){if(off()||layer)return;epoch++;bye=false;layer=E('div','crew');layer.setAttribute('aria-hidden','true');main.append(layer);for(let i=0;i<(innerWidth<700?2:4);i++)team.push(make(innerWidth<700?i+1:i));names();items.forEach(e=>{if(!e.classList.contains('in'))near.observe(e)});addEventListener('scroll',onScroll,{passive:true});H.classList.add('crew-on');hello()}
 const again_=new IntersectionObserver(l=>l.forEach(x=>{if(x.isIntersecting){again_.unobserve(x.target);enter(x.target)}}),{rootMargin:'0px 0px -6% 0px'});
 function replay(){if(layer)stop();scrollTo({top:0,behavior:'instant'});items.forEach(e=>{if(!e.closest('[hidden]')){e.classList.add('cr');e.classList.remove('in');void e.offsetWidth;e.classList.remove('cr');again_.observe(e)}});run()}
 /* 换页面：没干完的直接显示，小鼠标从新页面上方重新飞下来 */
 addEventListener('hashchange',()=>{if(!layer)return;fast=performance.now()+(/\//.test(location.hash)?900:0);epoch++;Q.forEach(j=>{if(j.seen)show(j.e);else near.observe(j.e)});Q.clear();document.querySelectorAll('.crew-f,.crew-t').forEach(e=>e.remove());team.forEach(c=>{c.job=null;c.on=false;c.say='';c.e.classList.remove('grab')});names();clearTimeout(idle);idle=setTimeout(pump,60)});
 names();run();return e=>{try{enter(e)}catch(_){show(e)}};
}
return{start};
})();
