/* 小鼠标搭网页。规矩只有一条：内容只能由小鼠标画出来。
   打字时变成输入光标，光标走到哪个字，那个字才出现；拉卡片时变成十字，拉到哪露到哪；
   拖照片时变成抓手，照片挂在手上，到位才松手；列表是按下去的那一刻才出现。
   内容和鼠标在同一帧用同一组坐标写出来，不会一个先到一个后到。
   还没轮到的块只显示虚线草稿框。跳转、滑得太快或出错时，整块直接显示，不假装有鼠标在搭。
   小鼠标住在左下角的黑洞里：开场从里面逃出来，没活干了被吸回去，收工时黑洞张大，一口气全收走。
   动作来自 守拙 Shouzhuo-Cursor-Skill（assets/shouzhuo-cursor.js，MIT）；多人光标画框的想法参考 build-crew（MIT）。 */
window.CREW=(function(){
const H=document.documentElement,KEY='growth-crew',ART=`<svg class="a" viewBox="0 0 512 512"><path d="M130 66C133 62 136 60 140 58C143 56 147 54 150 52C154 51 157 50 162 49C166 48 172 48 176 48C179 48 181 48 184 49C188 50 194 52 198 53C201 55 203 55 206 58C210 61 181 37 220 69C260 102 406 222 444 254C483 286 449 258 451 260C453 263 454 265 456 268C458 270 460 274 461 278C462 280 462 283 463 286C463 288 464 291 464 294C464 298 463 303 463 306C462 310 462 312 461 314C460 317 459 319 458 322C456 324 454 328 452 330C450 333 448 335 446 336C444 338 442 340 440 342C437 343 434 345 430 347C427 348 424 349 420 350C417 351 426 351 410 351C393 351 338 351 322 351C305 351 316 352 312 352C309 353 306 354 302 355C300 356 297 358 294 359C292 360 291 361 288 363C286 365 289 359 278 372C268 386 234 431 224 444C214 458 220 449 218 451C215 453 213 454 210 456C208 458 203 460 200 461C198 462 196 462 194 463C191 463 189 464 186 464C184 464 180 464 178 464C175 464 172 463 170 463C167 462 163 461 160 460C158 459 155 457 152 456C150 454 148 452 146 451C143 449 142 448 140 446C138 443 135 439 133 436C131 432 130 430 129 426C128 423 130 468 127 416C124 365 115 168 112 116C110 63 112 107 112 102C113 98 114 94 115 90C117 85 119 80 121 76C124 72 127 69 130 66Z" fill="#fff"/><path d="M152 88C154 87 154 86 156 85C159 84 162 82 164 81C167 80 168 80 170 80C171 80 172 80 174 80C177 80 182 81 184 82C187 83 188 84 190 85C191 86 155 57 194 89C234 122 386 247 426 280C465 313 429 284 430 286C431 289 432 291 432 294C432 296 432 298 432 300C432 301 432 302 431 304C430 305 429 308 427 310C425 313 423 315 420 316C418 317 430 318 412 319C396 319 336 319 318 319C300 320 310 320 304 321C300 322 293 325 288 326C284 328 282 330 278 331C275 333 272 335 270 337C267 339 264 342 262 344C259 346 264 339 254 352C244 364 211 408 202 420C192 433 199 425 196 426C194 428 192 430 190 431C187 432 183 432 182 432C180 432 180 432 178 432C177 431 174 431 172 430C169 429 167 427 166 426C164 424 163 423 162 422C161 420 161 419 160 418C160 416 159 416 159 414C159 413 161 456 158 406C156 356 147 165 144 114C142 64 144 108 144 106C144 103 144 102 145 100C146 98 147 96 148 94C149 92 151 90 152 88Z" fill="currentColor"/></svg><svg class="g" viewBox="0 0 512 512"><path d="M114 52C116 49 119 47 122 44C126 42 130 39 134 37C139 35 143 34 148 33C152 32 157 32 162 32C166 32 168 32 172 33C176 34 181 35 186 37C190 39 194 41 198 44C201 47 206 52 208 53C209 55 207 55 208 53C210 52 215 47 218 44C222 41 226 39 230 37C235 35 239 34 244 33C248 32 252 32 256 32C261 32 264 32 268 33C273 34 277 35 282 37C286 39 290 41 294 44C297 47 302 52 304 53C305 55 303 55 304 53C306 52 311 47 314 44C318 41 322 39 326 37C331 35 336 34 340 33C343 32 344 32 348 32C350 32 355 32 358 32C360 32 362 33 364 33C367 34 370 34 372 35C375 36 379 38 382 39C384 41 387 42 390 44C392 46 395 48 397 50C399 53 402 56 404 58C406 61 407 64 409 66C410 69 411 74 412 75C414 75 417 72 420 70C424 69 428 67 432 66C435 65 439 64 442 64C446 64 451 64 454 64C458 65 461 65 464 66C468 67 473 69 478 71C482 73 486 77 490 79C493 82 495 84 497 86C499 89 500 91 502 94C504 96 505 99 507 102C508 106 510 112 511 116C512 119 512 104 512 124C512 144 512 213 512 236C511 258 511 251 510 258C509 266 507 274 506 280C504 287 503 293 501 300C499 306 496 314 493 322C490 329 486 336 483 342C480 349 477 353 474 358C470 364 466 371 462 376C457 382 453 388 449 392C445 397 442 401 436 406C431 410 425 417 418 422C412 427 406 432 398 437C391 442 381 448 374 452C366 456 361 458 354 461C346 464 337 467 328 470C320 472 311 474 304 476C296 477 289 478 282 479C274 480 266 480 258 480C249 480 239 480 230 479C222 478 213 477 204 475C196 473 188 471 180 469C173 466 166 464 158 461C151 458 141 453 134 449C126 445 120 441 114 437C107 432 100 427 94 422C87 416 80 410 74 405C69 399 63 393 58 386C53 380 48 373 43 366C39 360 35 353 31 346C28 340 25 335 22 328C19 322 16 314 13 306C10 298 8 288 6 280C4 273 3 267 2 258C1 250 0 238 0 232C-0 225 -0 223 0 220C0 216 0 215 1 212C2 208 3 203 5 198C7 194 10 189 12 186C14 184 14 183 16 182C18 180 20 177 22 175C25 173 27 172 30 170C32 169 34 167 36 166C39 165 41 164 44 163C46 162 49 162 52 161C54 161 57 160 60 160C62 160 65 160 68 160C72 160 77 161 80 162C84 163 87 164 90 165C92 166 94 168 96 168C97 169 96 180 96 168C96 155 96 110 96 96C96 82 97 87 97 84C98 80 98 78 99 76C100 73 102 69 103 66C105 64 106 61 108 58C110 56 112 54 114 52Z" fill="#fff"/><path d="M137 74C139 71 141 70 142 69C144 68 146 67 148 66C151 65 154 65 156 64C157 64 158 64 160 64C161 64 162 64 164 64C166 65 169 65 172 66C174 67 176 68 178 69C179 70 181 72 183 74C184 75 186 77 187 78C188 80 188 80 189 82C190 85 191 83 192 92C192 100 192 124 192 132C193 139 194 135 194 136C195 138 196 138 197 140C198 141 200 142 202 143C203 143 204 144 206 144C207 144 209 144 210 144C212 144 213 143 214 143C216 142 218 140 220 139C221 138 222 136 223 134C223 133 224 136 224 130C224 122 224 100 224 92C224 85 225 87 226 84C227 82 228 80 229 78C230 77 232 75 233 74C235 72 237 70 238 69C240 68 242 67 244 66C247 65 250 64 252 64C255 64 258 64 260 64C263 65 267 66 270 67C272 68 274 69 276 71C279 73 281 76 283 78C284 81 285 82 286 84C287 87 287 85 288 92C288 100 288 124 288 132C289 139 290 135 290 136C291 138 292 138 293 140C294 141 296 142 298 143C299 143 300 144 302 144C303 144 305 144 306 144C308 144 309 143 310 143C312 142 314 140 316 139C317 138 318 136 319 134C319 133 320 136 320 130C320 122 320 100 320 92C320 85 321 87 322 84C323 82 324 81 325 78C327 76 329 74 330 72C332 71 334 69 336 68C339 67 342 66 344 65C346 64 346 64 348 64C350 64 353 64 356 64C358 64 361 65 364 66C366 67 370 69 372 71C375 73 377 76 379 78C380 81 381 82 382 84C383 87 383 85 384 92C384 100 384 124 384 132C385 139 386 135 386 136C387 138 388 138 389 140C390 141 392 142 394 143C395 143 395 143 396 144C398 144 401 144 402 144C404 144 405 143 406 143C408 142 408 142 410 141C411 140 412 139 413 138C414 136 415 134 416 132C416 128 416 123 417 120C418 116 419 115 420 112C421 110 424 107 426 105C427 103 429 102 430 101C432 100 432 100 434 99C437 98 442 97 444 96C447 96 450 96 452 96C454 96 454 96 456 97C459 98 463 99 466 101C468 103 471 105 473 108C475 110 477 114 478 116C479 119 479 122 480 124C480 126 480 110 480 128C480 147 480 214 480 236C479 257 479 249 478 256C477 264 475 273 473 280C471 288 468 295 467 300C465 306 464 308 462 312C460 317 457 324 454 330C451 335 448 340 445 344C442 349 440 353 436 358C432 362 428 368 423 374C418 379 412 384 408 388C404 393 402 394 398 398C393 401 386 407 380 411C373 415 366 419 360 423C353 426 349 428 342 431C336 433 327 437 320 439C312 441 306 442 300 444C293 445 287 446 280 447C272 448 264 448 256 448C249 448 240 448 232 447C225 446 220 445 212 444C205 442 196 440 188 438C181 436 176 433 170 431C163 428 157 425 150 422C144 418 137 414 130 410C124 405 119 401 114 397C108 392 103 388 98 382C93 377 88 372 83 366C79 361 74 354 70 350C67 344 65 341 62 336C60 332 57 328 54 322C51 316 48 307 45 300C43 294 41 288 39 280C37 273 35 264 34 256C33 249 33 242 32 236C32 229 32 223 32 220C32 216 33 216 33 214C34 213 35 210 36 208C37 207 38 205 39 204C41 202 42 201 44 199C45 198 46 197 48 196C50 195 54 194 56 193C58 192 58 192 60 192C63 192 66 192 68 192C71 192 72 193 74 193C75 194 78 195 80 196C81 197 83 198 84 199C86 201 87 202 89 204C90 205 91 207 92 208C93 210 94 212 95 214C95 216 96 218 96 220C96 222 96 225 96 226C96 228 97 229 97 230C98 232 98 232 99 234C100 235 101 236 102 237C104 238 106 239 108 240C110 240 112 240 114 240C116 240 119 239 120 238C122 236 124 235 125 234C126 232 126 232 127 230C127 229 128 248 128 224C128 202 128 116 128 92C128 70 129 88 129 86C130 85 130 84 131 82C133 79 135 76 137 74Z" fill="currentColor"/></svg><svg class="t" overflow="visible"><g stroke="#fff" stroke-width="6" stroke-linecap="round"><line x1="6.5" y1="2" x2="6.5" y2="100%"/><line x1="2.5" y1="2" x2="10.5" y2="2"/><line x1="2.5" y1="100%" x2="10.5" y2="100%"/></g><g stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="6.5" y1="2" x2="6.5" y2="100%"/><line x1="2.5" y1="2" x2="10.5" y2="2"/><line x1="2.5" y1="100%" x2="10.5" y2="100%"/></g></svg><svg class="x" viewBox="0 0 30 30"><path d="M15 3v24M3 15h24" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/><path d="M15 3v24M3 15h24" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`;
const ROLES=[['text','文案','#d9480f'],['card','排版','#5b5bd6'],['photo','图片','#d6336c'],['list','动效','#0b7a55']];
const E=(t,c)=>{const e=document.createElement(t);if(c)e.className=c;return e},wait=ms=>new Promise(f=>setTimeout(f,ms)),T_=s=>typeof T==='function'?T(s):s;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=u=>{u=clamp(u);return u*u*(3-2*u)};
const off=()=>{try{if(/[?&]crew=off/.test(location.search))return true;return localStorage.getItem(KEY)==='off'}catch(_){return false}};
const kind=e=>e.matches('.wk,.ch-f,.certs>button')?'photo':e.matches('.section-title,.story-side,.ch,.hint,h1,.eyebrow,.lead')?'text':e.matches('.feed>li,.works-more>*,.filters,summary')?'list':'card';
const log=[];

function start(items,show){
 const Z=window.SZ,main=document.getElementById('main'),foot=document.querySelector('.footer'),hero=document.getElementById('fxhero'),small=innerWidth<700,bare=innerWidth<1280;   // 1280 以下左边没有空地，黑洞只在开场和收工时露面
 const set=E('span','crew-set'),again=E('button'),sw=E('button'),dock=E('button','crew-dock'),team=[],Q=new Map();
 dock.innerHTML='<span class="r"><i></i></span><span class="c"></span><span class="r f"><i></i></span>';const core=dock.querySelector('.c');let rings=[];
 let layer,epoch=0,bye=false,raf=0,tw=[],mainTop=0,lastY=scrollY,lastT=0;
 again.type=sw.type=dock.type='button';set.append(again,sw);
 const names=()=>{if(!set.isConnected)foot.append(set);again.textContent=T_('让小鼠标重搭一遍');sw.textContent=T_(off()?'打开小鼠标':'关掉小鼠标');again.hidden=off();dock.title=T_('让小鼠标重搭一遍');dock.setAttribute('aria-label',T_('让小鼠标重搭一遍'));team.forEach(c=>{c.b.textContent=T_(c.say||c.name)})};
 sw.onclick=()=>{const o=off();try{localStorage.setItem(KEY,o?'on':'off')}catch(_){}if(o)replay();else stop();names()};again.onclick=dock.onclick=()=>replay();

 /* ---- 坐标：都用 main 里的文档坐标，内容滚动时鼠标跟着内容走 ---- */
 const measure=()=>{mainTop=main.getBoundingClientRect().top+scrollY};
 const box=e=>{const o=e.classList.contains('fx-r')&&!e.classList.contains('in')?24:0,a=e.getBoundingClientRect(),m=main.getBoundingClientRect();return{x:a.left-m.left,y:a.top-m.top-o,w:a.width,h:a.height}};
 const view=()=>({t:scrollY-mainTop,b:scrollY-mainTop+innerHeight,w:main.clientWidth});

 /* ---- 一个时钟：鼠标和内容在同一帧里更新 ---- */
 function tick(now){raf=0;let on=false;const dt=Math.min(.05,(now-(tick.p||now))/1000||1/60);tick.p=now;
  for(const a of tw.slice()){a.t0??=now;const t=(now-a.t0)/1000;a.f(Math.min(t,a.d));if(t>=a.d){tw.splice(tw.indexOf(a),1);a.ok(true)}on=true}
  for(const c of team){const a=c.a;if(a){a.t0??=now;const t=(now-a.t0)/1000;a.f(Math.min(t,a.d));if(t>=a.d&&c.a===a){c.a=null;a.ok(true)}on=true}if(draw(c,dt))on=true}
  if(on)raf=requestAnimationFrame(tick);else tick.p=0}
 const kick=()=>{if(!raf)raf=requestAnimationFrame(tick)};
 const act=(c,d,f)=>new Promise(ok=>{halt(c);c.a={d,f,ok};kick()}),halt=c=>{const a=c.a;c.a=null;if(a)a.ok(false)};
 const tween=(d,f)=>new Promise(ok=>{tw.push({d,f,ok});kick()});
 /* 名牌用守拙的弹簧参数慢半拍跟上，文字保持水平 */
 function draw(c,dt){const{stiffness:k,damping:z}=Z.TAG_SPRING_DEFAULTS,n=Math.max(1,Math.round(dt*120)),h=dt/n;for(let i=0;i<n;i++){c.vx+=(k*(c.x-c.tx)-z*c.vx)*h;c.vy+=(k*(c.y-c.ty)-z*c.vy)*h;c.tx+=c.vx*h;c.ty+=c.vy*h}
  if(!c.back){const q=Math.min(1,dt*15);c.s+=(1-c.s)*q;c.to+=((c.mute?0:1)-c.to)*q;if(c.on)c.o+=(1-c.o)*q}
  const lx=clamp(c.tx-c.x,-46,46),ly=clamp(c.ty-c.y,-46,46);
  c.e.style.transform=`translate(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px)`;c.e.style.opacity=c.o;c.g.style.transform=`rotate(${c.tilt.toFixed(1)}deg) scale(${(c.s*c.p).toFixed(3)})`;
  c.b.style.transform=`translate(${lx.toFixed(1)}px,${ly.toFixed(1)}px)`;c.b.style.opacity=c.to;
  return Math.abs(c.tx-c.x)+Math.abs(c.ty-c.y)+Math.abs(c.vx)+Math.abs(c.vy)>.6||!c.back&&c.on&&(1-c.s>.01||1-c.o>.01)}
 const tool=(c,k)=>{if(c.e.dataset.k!==k){c.e.dataset.k=k;c.tilt=0}};

 /* ---- 守拙的经典移动：微弧、缓动、按速度倾斜 ---- */
 async function move(c,to,o={}){c.back=!!o.back;if(!c.on){wake(c);if(c.orb&&!await escape(c))return false}c.back=!!o.back;const from={x:c.x,y:c.y},dyn=typeof to==='function'?to:null,b=dyn?dyn():to,dist=Math.hypot(b.x-from.x,b.y-from.y);if(dist<1.5)return true;
  const near=dist<170,cur=o.curve||(c.fresh?'approach':'strike'),ez=Z.CURSOR_CURVES[cur],d=o.d||(near?.15+dist/1400:clamp(.24+dist/2400,.3,Z_MAX[cur])),ctl=Z.makeArcControlPoint(from,b,near?.06:c.i%2?-.16:.16),ref=dist*Z.analyzeCurvePeak(ez).maxDeriv/d;c.fresh=false;
  return act(c,d,t=>{const u=t/d,p=ez.progress(u),q=Z.evalQuadBezier(from,ctl,b,p),v=ez.speed(u)/d;let sx=0,sy=0;if(dyn){const n=dyn();sx=(n.x-b.x)*p;sy=(n.y-b.y)*p}
   c.x=q.x+sx;c.y=q.y+sy;c.tilt=u>=1?0:Z.computeAdaptiveTiltDeg({vx:q.dxdu*v,vy:q.dydu*v,refSpeed:ref,tier:near?'subtle':cur,maxTiltDeg:near?12:null,coordSystem:'canvas2d'});if(o.f)o.f(p)})}
 const Z_MAX={approach:.48,strike:.56,exit:.36};
 const press=c=>act(c,4/30,t=>{c.p=Z.evalClickScale(t)});

 /* ---- 黑洞：小鼠标从里面转着逃出来，没活了再被吸回去。左边有空地（1280 以上）时一直在；窄屏只在开场和收工时露面 ---- */
 const ctr=()=>{const r=core.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2+scrollY-mainTop,k:r.width/22}};
 const gulp=()=>{dock.animate([{scale:1},{scale:1.22,offset:.3},{scale:1}],{duration:320,easing:'ease-out'})};
 const spin=()=>{const n=team.some(c=>c.orb)?5:team.some(c=>c.on)?1.8:1;rings.forEach(a=>{a.playbackRate=n})};
 const peek=ms=>{if(!bare)return;dock.classList.add('on');clearTimeout(dock.z);if(ms)dock.z=setTimeout(()=>dock.classList.remove('on'),ms)};
 function wake(c){const v=view();c.on=true;c.s=1;c.to=1;c.orb=false;tool(c,'arrow');
  if(bare&&!c.first){const w=v.w;c.x=small?w*(.2+.28*c.i):w*(.2+.2*c.i);c.y=v.t-50;c.fresh=true;c.o=1}
  else{c.late=c.first?c.i*.11+.12:0;if(c.first){peek(1700);dock.classList.add('big');clearTimeout(dock.b);dock.b=setTimeout(()=>dock.classList.remove('big'),950)}const h=ctr();c.x=h.x;c.y=h.y;c.s=.05;c.o=c.to=0;c.orb=true;c.fresh=true;c.first=false}
  c.tx=c.x;c.ty=c.y;c.vx=c.vy=0}
 /* 绕着洞口转大半圈，越转越大，甩出来 */
 async function escape(c){c.back=true;spin();if(c.late&&!await act(c,c.late,()=>{const h=ctr();c.tx=c.x=h.x;c.ty=c.y=h.y})){c.orb=c.back=false;return false}gulp();const a0=-2.6-c.i*.5,ok=await act(c,.46,t=>{const p=t/.46,e=p*p*(3-2*p),h=ctr(),r=(4+62*e)*Math.sqrt(h.k),a=a0+3.6*e;c.x=h.x+Math.cos(a)*r*1.15+34*e*e;c.y=h.y+Math.sin(a)*r*.55-46*e*e;c.s=.05+.95*e;c.o=clamp(p*4);c.to=clamp(p*3-2);c.tilt=(1-e)*-300});
  c.orb=false;c.back=false;if(ok)c.tilt=0;spin();return ok}
 /* 被吸回去：先飞到洞边，再一圈圈往里掉，越近越快、越小 */
 async function fall(c,far){c.back=true;const s0=c.s;tool(c,'arrow');
  if(!far){const near=()=>{const h=ctr();return{x:h.x+54,y:h.y-40}};if(!await move(c,near,{back:true,curve:'exit',f:p=>{c.to=clamp(1-p*1.8)}}))return false}
  c.orb=true;spin();const h0=ctr(),dx=c.x-h0.x,dy=(c.y-h0.y)/.6,r0=Math.hypot(dx,dy),a0=Math.atan2(dy,dx),d=far?clamp(.7+r0/1500,.8,1.35):.5,tg=c.to;
  const ok=await act(c,d,t=>{const p=t/d,h=ctr(),r=r0*Math.pow(1-p,1.35)*(1-.25*p),a=a0+(far?7.5:5.5)*Math.pow(p,1.7);c.x=h.x+Math.cos(a)*r;c.y=h.y+Math.sin(a)*r*.6;c.s=Math.max(.04,s0*Math.pow(1-p,.7));c.to=tg*clamp(1-p*3);c.tilt=-420*p*p;c.o=clamp((1-p)*9)});
  c.orb=false;if(ok){c.on=false;c.o=0;c.tilt=0;c.back=false;draw(c,0);gulp()}spin();return ok}
 async function home(c){if(!c.on||c.job)return;tool(c,'arrow');c.mute=false;
  if(bare){c.back=true;if(await act(c,.3,t=>{const p=smooth(t/.3);c.o=1-p;c.s=1-.5*p;c.to=1-p})){c.on=false}return}
  await fall(c)}
 const rest=(c,ms=900)=>{clearTimeout(c.z);c.z=setTimeout(()=>{if(c.job&&!c.job.seen&&!c.job.busy){c.job.c=null;c.job.lazy=true;c.job=null}if(!c.job)home(c)},ms)};

 /* ---- 四种搭法 ---- */
 /* 把文字拆成一行一行的矩形（相对元素左上角） */
 function lines(e,chars){const b=e.getBoundingClientRect(),W=document.createTreeWalker(e,4),R=[],g=document.createRange();let n;
  while(n=W.nextNode()){if(!n.data.trim())continue;const p=n.parentElement;if(p!==e&&p.closest('.fx-r')!==e.closest('.fx-r'))continue;for(let i=0;i<n.data.length;i++){g.setStart(n,i);g.setEnd(n,i+1);const q=g.getClientRects()[0];if(q&&q.width>.5)R.push({x:q.left-b.left,r:q.right-b.left,y:q.top-b.top,b:q.bottom-b.top,e:[q.right-b.left]})}}
  R.sort((a,c)=>a.y-c.y||a.x-c.x);const L=[];for(const q of R){const l=L[L.length-1],m=(q.y+q.b)/2;if(l&&m>l.y&&m<l.b){l.x=Math.min(l.x,q.x);l.r=Math.max(l.r,q.r);l.y=Math.min(l.y,q.y);l.b=Math.max(l.b,q.b);l.e.push(q.r)}else L.push({...q})}
  L.forEach(l=>l.e.sort((a,c)=>a-c));return L}
 const open=(j,hide)=>{const s=j.e.style;if(hide)hide(s);j.e.classList.add('cr');if(j.hero)j.e.dataset.b='';else show(j.e);if(j.g){const g=j.g;j.g=null;tween(.16,t=>{g.style.opacity=1-t/.16}).then(()=>g.remove())}};
 const clear=j=>{const s=j.e.style;s.clipPath=s.translate=s.rotate=s.scale=s.opacity=s.zIndex=s.transformOrigin='';requestAnimationFrame(()=>j.e.classList.remove('cr'))};
 const DO={
  async text(c,j,b){const L=lines(j.e);if(!L.length)return DO.card(c,j,b);const l0=L[0],at={x:b.x+l0.x,y:b.y+(l0.y+l0.b)/2};if(!await move(c,at))return false;
   const big=L.length===1&&L[0].b-L[0].y>28,len=L.map(l=>l.r-l.x),sum=len.reduce((a,x)=>a+x,0),d=big?clamp(sum/1300,.22,.5):clamp(sum/(j.hero?3600:3200),.2,1.05),W_=b.w+60;
   tool(c,'text');c.e.style.setProperty('--ih',clamp((l0.b-l0.y)*.92,16,96)+'px');let first=true;
   if(!await act(c,.07,()=>{}))return false;
   const ok=await act(c,d,t=>{let s=t/d*sum,i=0;while(i<L.length-1&&s>len[i]){s-=len[i];i++}const l=L[i];let x=l.x;if(t>=d)x=l.r;else for(const q of l.e){if(q>l.x+s+.5)break;x=q}
    const cp=`polygon(-60px -60px,${W_}px -60px,${W_}px ${l.y-2}px,${x+1}px ${l.y-2}px,${x+1}px ${l.b+(i===L.length-1?14:3)}px,-60px ${l.b+(i===L.length-1?14:3)}px)`;
    if(first){first=false;open(j,q=>{q.clipPath=cp})}else j.e.style.clipPath=cp;c.x=b.x+x+1;c.y=b.y+(l.y+l.b)/2;c.e.style.setProperty('--ih',clamp((l.b-l.y)*.92,16,96)+'px')});
   if(first)open(j);clear(j);if(!ok)return false;j.done=true;c.e.classList.add('blink');await act(c,.2,()=>{});c.e.classList.remove('blink');tool(c,'arrow');return true},

  async card(c,j,b){if(!await move(c,{x:b.x,y:b.y}))return false;tool(c,'cross');const v=view(),h=clamp(Math.min(v.b-b.y-10,innerHeight*.78),Math.min(b.h,90),b.h),d=clamp(.2+Math.hypot(b.w,h)/2100,.26,.58),ez=Z.CURSOR_CURVES.strike;
   const f=E('div','crew-f'),m=E('em');f.style.cssText=`--c:${c.c};left:${b.x}px;top:${b.y}px`;f.append(...[0,0,0,0].map(()=>E('u')),m);layer.prepend(f);let first=true;
   const ok=await act(c,d,t=>{const p=t>=d?1:ez.progress(t/d),x=b.w*p,y=h*p,cp=`inset(-1px ${(b.w-x).toFixed(1)}px ${(b.h-y).toFixed(1)}px -1px)`;if(first){first=false;open(j,q=>{q.clipPath=cp})}else j.e.style.clipPath=cp;
    f.style.width=x+'px';f.style.height=y+'px';m.textContent=Math.round(x)+' × '+Math.round(y);c.x=b.x+x;c.y=b.y+y});
   if(first)open(j);clear(j);tween(.26,t=>{f.style.opacity=1-t/.26}).then(()=>f.remove());if(!ok)return false;j.done=true;tool(c,'arrow');return true},

  async photo(c,j,b){const C={x:b.x+b.w/2,y:b.y+b.h/2},pin={x:0,y:-(b.h/2-Math.min(34,b.h*.2))},to={x:C.x,y:C.y+pin.y},v=view(),side=C.x>v.w/2?1:-1,s0=.3;
   const from={x:clamp(to.x+side*Math.min(300,b.w*.55+60),40,v.w-70),y:clamp(to.y+Math.min(190,b.h*.42),v.t+90,v.b-70)};
   if(!await move(c,from))return false;tool(c,'grab');const s=j.e.style,put=(hx,hy,a,k)=>{const co=Math.cos(a),si=Math.sin(a),px=pin.x*k,py=pin.y*k,cx=hx-px*co+py*si,cy=hy-px*si-py*co;s.translate=`${(cx-C.x).toFixed(1)}px ${(cy-C.y).toFixed(1)}px`;s.rotate=a.toFixed(4)+'rad';s.scale=k.toFixed(4)};
   open(j,q=>{q.zIndex=5;q.transformOrigin='50% 50%';put(from.x,from.y,0,.02)});let ok=await act(c,.13,t=>{c.p=Z.evalClickScale(t);put(from.x,from.y,0,s0*smooth(t/.13))});
   if(ok){const d=clamp(.4+b.w/2000,.44,.72),g=Z.dragSwing({from,to,pin,duration:d,arc:side*.09,tilt:26,swing:.16,settle:.03});
    ok=await act(c,d,t=>{const q=g.sample(t);put(q.x,q.y,q.body.angle,s0+(1-s0)*smooth(q.progress*1.02));c.x=q.x;c.y=q.y;c.tilt=q.tiltDeg})}
   clear(j);if(!ok)return false;j.done=true;tool(c,'arrow');return true},

  async wall(c,j,b){const v=view();if(!await move(c,small?{x:v.w*.5,y:v.t+150}:{x:v.w*.7,y:v.t+innerHeight*.4}))return false;H.classList.add('crew-wall');j.e.dataset.b='';j.done=true;return press(c)},

  async list(c,j,b){const at={x:Math.max(6,b.x-5),y:b.y+Math.min(b.h*.5,26)};if(!await move(c,at))return false;const ox=at.x-b.x,oy=at.y-b.y,s=j.e.style,f=t=>{const p=smooth(t/.2);s.opacity=clamp(p*1.6);s.scale=.92+.08*p};
   open(j,q=>{q.transformOrigin=`${ox}px ${oy}px`;q.opacity=0});tween(.2,f).then(()=>clear(j));j.done=true;return press(c)}};

 /* ---- 派活：每个小鼠标先干自己的本行，活等久了别人才来帮忙 ---- */
 const fits=(c,k)=>c.r.includes(k==='wall'?'list':k);
 const ready=j=>{const p=j.e.parentElement&&j.e.parentElement.closest('.fx-r');return!p||p.classList.contains('in')&&!(Q.get(p)||{}).busy};
 function pump(){if(!team.length||document.hidden)return;const now=performance.now(),l=[...Q.values()].filter(j=>!j.c&&!j.done&&(j.seen||!j.lazy)&&ready(j)).sort((a,b)=>(b.seen-a.seen)||a.n-b.n);
  for(const j of l){const b=box(j.e);if(!b.w){Q.delete(j.e);if(!j.hero)now_(j);continue}const late=j.seen&&now-j.t>(j.hero?700:420);let c=null,best=1e9;
   for(const t of team){const ow=t.job;if(ow&&(ow.seen||!j.seen||ow.busy))continue;if(!fits(t,j.k)&&!late)continue;const s=(t.on?Math.hypot(t.x-b.x,t.y-b.y):400)+(ow?200:0)+(fits(t,j.k)?0:500);if(s<best){best=s;c=t}}
   if(!c)continue;if(c.job){c.job.c=null;c.job=null}work(c,j)}}
 async function work(c,j){const my=epoch,w=c.w=(c.w||0)+1,gone=()=>my!==epoch||c.w!==w||c.job!==j;clearTimeout(c.z);c.job=j;j.c=c;
  if(!j.seen){const b=box(j.e);await move(c,{x:b.x+(j.k==='photo'?b.w*.6:0),y:b.y+6});if(gone())return;if(!j.seen){rest(c,700);await new Promise(f=>{j.go=f})}if(gone())return;clearTimeout(c.z)}
  j.busy=true;let ok=false;try{const b=box(j.e);log.push({k:j.k,who:c.name,wait:Math.round(performance.now()-j.t)});ok=await DO[j.k](c,j,b)}catch(e){console.warn(e)}
  if(my!==epoch)return;if(!ok&&!j.done)now_(j);Q.delete(j.e);j.busy=false;c.job=null;if(j.end)j.end();pump();if(!c.job)rest(c)}
 /* 直接显示：不带任何动画，也不派鼠标 */
 function now_(j){if(j.g){j.g.remove();j.g=null}j.done=true;const e=j.e;e.classList.add('cr');if(j.hero)e.dataset.b='';else show(e);if(j.c){const c=j.c;j.c=null;if(c.job===j){c.job=null;halt(c);tool(c,'arrow');rest(c)}}clear(j);Q.delete(e);if(!j.logged){j.logged=1;log.push({k:j.k,who:'直接显示'})}if(j.end)j.end()}
 const add=(e,k,x)=>{let j=Q.get(e);if(!j){j={e,k:k||kind(e),n:items.indexOf(e),seen:false,done:false,c:null,t:0,...x};Q.set(e,j)}return j};
 function ghost(j){if(j.g||j.k==='text'||j.hero)return;const b=box(j.e);if(!b.w||b.w<60)return;const g=j.g=E('div','crew-g');g.style.cssText=`left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`;layer.prepend(g)}

 const near=new IntersectionObserver(l=>{let n=0;l.forEach(x=>{if(!x.isIntersecting)return;near.unobserve(x.target);if(x.target.classList.contains('in')||!layer)return;ghost(add(x.target));n++});if(n)pump()},{rootMargin:'0px 0px 14% 0px'});
 let fast=/\//.test(location.hash)?1e9:0;   // 带锚点直达时，落点之前的内容不搭，直接给
 function enter(e){if(!team.length){show(e);return}near.unobserve(e);const j=add(e);if(j.seen||j.done)return;j.seen=true;j.t=performance.now();
  if(performance.now()<fast||e.getBoundingClientRect().bottom<70){now_(j);return}
  ghost(j);if(j.go)j.go();pump();setTimeout(()=>{if(Q.get(e)===j&&!j.c)pump()},440);const late=()=>{if(Q.get(e)!==j||j.busy||j.done)return;if(performance.now()-j.t<6000&&team.some(c=>c.job&&c.job.busy)){pump();setTimeout(late,300)}else now_(j)};setTimeout(late,2600);if(e.matches('.contact'))j.end=()=>setTimeout(finish,250)}
 /* 一下子跨过大半屏，就不演了：眼前和上面的直接给 */
 function onScroll(){const y=scrollY,t=performance.now();if(Math.abs(y-lastY)>innerHeight*.8){fast=t+200;flush()}else Q.forEach(j=>{if(j.seen&&!j.busy&&!j.hero&&j.e.getBoundingClientRect().bottom<60)now_(j)});lastY=y;lastT=t}
 function flush(){epoch++;Q.forEach(j=>{if(j.hero||j.seen||j.busy)now_(j);else{if(j.g){j.g.remove();j.g=null}Q.delete(j.e);near.observe(j.e)}});tw.forEach(a=>{a.f(a.d);a.ok(true)});tw=[];H.classList.add('crew-wall');if(layer)layer.querySelectorAll('.crew-f,.crew-g').forEach(e=>e.remove());team.forEach(c=>{halt(c);c.job=null;c.p=1;tool(c,'arrow');c.e.classList.remove('blink');rest(c,200)});H.classList.add('crew-hd')}

 const hio=new IntersectionObserver(l=>l.forEach(x=>{const j=Q.get(x.target);if(!x.isIntersecting)return;hio.unobserve(x.target);if(j&&!j.seen){j.seen=true;j.t=performance.now();pump();setTimeout(pump,440)}}),{rootMargin:'0px 0px -5% 0px'});
 /* 首屏：标题一个字一个字打出来，校徽拖进来，工具拉出来，按钮点出来 */
 function build(){window.CREW_BUSY=true;const q=s=>[...hero.querySelectorAll(s)];let n=-40;const J=[...q('.fx-wall').map(e=>[e,'wall']),...q('h1 .fx-up').map(e=>[e,'text']),...q('.eyebrow').map(e=>[e,'list']),...q('.fx-logos>div:first-child').map(e=>[e,'photo']),...q('.fx-logos>div:last-child').map(e=>[e,'card']),...q('.lead').map(e=>[e,'text']),...q('.fx-stat').map(e=>[e,'list']),...q('.actions').map(e=>[e,'list'])];
  let left=J.length;J.forEach(([e,k])=>{const j=add(e,k,{hero:true,n:n++});if(k==='wall'||e.getBoundingClientRect().top<innerHeight-20){j.seen=true;j.t=performance.now()}else{j.lazy=true;hio.observe(e)}j.end=()=>{if(--left<=0)H.classList.add('crew-hd')}});pump();setTimeout(pump,440);setTimeout(pump,720)}
 /* 收工：凑到最后一块上面打个招呼，黑洞张开，一个接一个被吸回去 */
 async function finish(){if(bye||!team.length)return;bye=true;const my=epoch,e=document.querySelector('.contact'),b=box(e);if(!b.w)return;
  await Promise.all(team.map(async(c,i)=>{if(c.job)return;c.job={seen:true,busy:true};clearTimeout(c.z);await wait(i*60);if(my!==epoch)return;await move(c,small?{x:b.w*(.25+.25*i),y:b.y-20}:{x:b.x+b.w*.5-130+i*78,y:b.y-34});if(my===epoch)await press(c)}));if(my!==epoch)return;
  team.forEach((c,i)=>{c.say=i===team.length-1?'搭好了':'';c.mute=i!==team.length-1;c.b.classList.toggle('ok',i===team.length-1)});names();kick();await wait(900);if(my!==epoch)return;
  peek();dock.classList.add('big');rings.forEach(a=>{a.playbackRate=5});await wait(420);if(my!==epoch)return shut();
  await Promise.all(team.map(async(c,i)=>{await wait(i*170);if(my!==epoch)return;c.job=null;clearTimeout(c.z);await fall(c,true);c.say='';c.mute=false;c.b.classList.remove('ok')}));shut();setTimeout(names,500)}
 function shut(){dock.classList.remove('big');if(bare)peek(600);spin()}

 function stop(){flush();near.disconnect();team.forEach(c=>clearTimeout(c.z));items.forEach(e=>{if(!e.closest('[hidden]'))show(e)});if(layer)layer.remove();dock.remove();layer=null;team.length=0;tw=[];removeEventListener('scroll',onScroll);H.classList.remove('crew-on')}
 function run(top){if(off()||layer)return;measure();epoch++;bye=false;layer=E('div','crew');layer.setAttribute('aria-hidden','true');main.append(layer);
  const R=small?[[0,['text']],[1,['card']],[2,['photo','list']]]:ROLES.map((x,i)=>[i,[x[0]]]);
  R.forEach(([ri,r],i)=>{const[,name,col]=ROLES[ri],e=E('div','crew-c'),g=E('i'),b=E('b');e.style.setProperty('--c',col);g.innerHTML=ART;e.append(g,b);layer.append(e);e.dataset.k='arrow';
   team.push({e,g,b,r,name,c:col,i,x:0,y:-80,tx:0,ty:-80,vx:0,vy:0,tilt:0,s:1,p:1,o:0,to:1,on:false,first:true,job:null,a:null})});
  dock.className='crew-dock'+(bare?' tmp':'');document.body.append(dock);rings=[...dock.querySelectorAll('.r i')].map(e=>e.animate([{transform:'rotate(0)'},{transform:'rotate(1turn)'}],{duration:9000,iterations:Infinity}));names();items.forEach(e=>{if(!e.classList.contains('in'))near.observe(e)});lastY=scrollY;addEventListener('scroll',onScroll,{passive:true});H.classList.add('crew-on');
  if(H.classList.contains('crew-hero')&&!H.classList.contains('crew-hd')&&scrollY<160)build();else H.classList.add('crew-hd')}
 const re=new IntersectionObserver(l=>l.forEach(x=>{if(x.isIntersecting){re.unobserve(x.target);enter(x.target)}}),{rootMargin:'0px 0px -5% 0px'});
 function replay(){if(layer)stop();scrollTo({top:0,behavior:'instant'});fast=0;items.forEach(e=>{if(e.closest('[hidden]'))return;e.classList.add('cr');e.classList.remove('in');void e.offsetWidth;e.classList.remove('cr');re.observe(e)});
  if(!hero.closest('[hidden]')){hero.querySelectorAll('[data-b]').forEach(e=>delete e.dataset.b);H.classList.add('crew-hero');H.classList.remove('crew-hd','crew-wall')}run()}

 addEventListener('hashchange',()=>{if(!layer)return;fast=/\//.test(location.hash)?performance.now()+900:0;flush();bye=false;measure();lastY=scrollY;team.forEach(c=>{c.say=''});names()});
 addEventListener('load',()=>{if(fast===1e9)setTimeout(()=>{fast=0},500)});
 let rz=innerWidth;addEventListener('resize',()=>{if(layer&&innerWidth!==rz){rz=innerWidth;flush();measure()}});
 document.addEventListener('visibilitychange',()=>{if(layer&&document.hidden)flush()});
 document.addEventListener('langchange',()=>{if(layer)flush();names()});
 names();run();return e=>{try{enter(e)}catch(_){show(e)}};
}
return{start,log};
})();
