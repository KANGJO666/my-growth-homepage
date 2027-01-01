/* 守拙鼠标动效 Shouzhuo-Cursor-Skill 的动作模块（曲线、倾角、按压、名牌弹簧、抓手拖拽），MIT License，Copyright (c) 2026 守拙Shouzhuo
   https://github.com/Shouzhuo03/Shouzhuo-Cursor-Skill ，许可全文见 THIRD-PARTY.txt。内容未改，只包成普通脚本。 */
window.SZ=(function(){
"use strict";const M={};
/* bezier.js */
(function(){
// 由归一化时间求三次贝塞尔曲线的进度和斜率。
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

function createCubicBezier(x1, y1, x2, y2) {
  const ax = 1 - 3 * x2 + 3 * x1;
  const bx = 3 * x2 - 6 * x1;
  const cx = 3 * x1;
  const ay = 1 - 3 * y2 + 3 * y1;
  const by = 3 * y2 - 6 * y1;
  const cy = 3 * y1;

  const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t) => ((ay * t + by) * t + cy) * t;
  const sampleDX = (t) => (3 * ax * t + 2 * bx) * t + cx;
  const sampleDY = (t) => (3 * ay * t + 2 * by) * t + cy;

  function solveT(u) {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    let t = u;
    for (let i = 0; i < 8; i += 1) {
      const err = sampleX(t) - u;
      if (Math.abs(err) < 1e-7) return t;
      const dx = sampleDX(t);
      if (Math.abs(dx) < 1e-6) break;
      t = Math.min(1, Math.max(0, t - err / dx));
    }
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 32; i += 1) {
      const m = (lo + hi) * 0.5;
      if (sampleX(m) < u) lo = m;
      else hi = m;
    }
    return (lo + hi) * 0.5;
  }

  return {
    progress(u) {
      if (u <= 0) return 0;
      if (u >= 1) return 1;
      return sampleY(solveT(u));
    },
    speed(u) {
      const t = solveT(clamp(u, 0, 1));
      const dx = sampleDX(t);
      const dy = sampleDY(t);
      if (dx < 1e-5) return dy > 0 ? 30 : 0;
      return Math.max(0, dy / dx);
    },
  };
}

Object.assign(M,{createCubicBezier});
})();
const {createCubicBezier}=M;
/* cursor-rig.js */
(function(){
// 守拙鼠标动效 · 轨迹、倾角、点击和跟随名牌

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

const CURSOR_THEMES = {
  shouzhuo: { label: 'Cursor', accentColor: '#2f81f7', outerColor: '#ffffff', tagTextColor: '#ffffff' },
  claude: { label: 'Claude', accentColor: '#d97757', outerColor: '#ffffff', tagTextColor: '#ffffff' },
  github: { label: 'GitHub', accentColor: '#2f81f7', outerColor: '#ffffff', tagTextColor: '#ffffff' },
  deepseek: { label: 'DeepSeek', accentColor: '#4d6bfe', outerColor: '#ffffff', tagTextColor: '#ffffff' },
};

const CURSOR_TILT_TIERS = {
  subtle: 22,    // 日常短距轻移 / 微调 / Hover（18°~25°）
  approach: 28,  // 画外切入定位（22°~30°）
  strike: 48,    // 移向目标（40°~52°）
  exit: 52,      // 点击后利落甩出画外（45°~58°）
};

const TAG_SPRING_DEFAULTS = {
  stiffness: 280,
  damping: 26,
  lookbackSec: 0.6,
  subHz: 120,
};

const CURSOR_CURVES = {
  approach: createCubicBezier(0.18, 0.88, 0.28, 1.0),
  strike: createCubicBezier(0.45, 0.0, 0.22, 1.0),
  exit: createCubicBezier(0.42, 0.0, 1.0, 0.6),
};

/**
 * 计算任意标准曲线的峰值速度归一化时刻 peakU 与最大导数 maxDeriv
 */
function analyzeCurvePeak(curve, samples = 240) {
  let maxDeriv = 0;
  let peakU = 0.34;
  for (let i = 1; i < samples; i += 1) {
    const u0 = (i - 1) / samples;
    const u1 = (i + 1) / samples;
    const d = (curve.progress(u1) - curve.progress(u0)) / (u1 - u0);
    if (d > maxDeriv) {
      maxDeriv = d;
      peakU = i / samples;
    }
  }
  return { peakU, maxDeriv: Math.max(1e-4, maxDeriv) };
}

/**
 * 采样归一化速度曲线（默认 25 点），供音效或剪辑对齐使用。
 */
function sampleCurveVelocity(curve, count = 25) {
  const vals = [];
  let maxV = 0;
  const eps = 0.004;
  for (let i = 0; i < count; i += 1) {
    const u = i / Math.max(1, count - 1);
    const u0 = clamp(u - eps, 0, 1);
    const u1 = clamp(u + eps, 0, 1);
    const v = u1 > u0 ? (curve.progress(u1) - curve.progress(u0)) / (u1 - u0) : 0;
    vals.push(v);
    if (v > maxV) maxV = v;
  }
  return vals.map((v) => Number((maxV > 1e-6 ? v / maxV : 0).toFixed(4)));
}

/**
 * 自动生成两点间的二次贝塞尔微弧控制点
 * @param {{ x: number, y: number }} from
 * @param {{ x: number, y: number }} to
 * @param {number} arcBias 法线方向拱高系数（默认 0.16，正负决定偏向哪一侧）
 */
function makeArcControlPoint(from, to, arcBias = 0.16) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1e-6) return { x: from.x, y: from.y };
  const nx = -dy / dist;
  const ny = dx / dist;
  return {
    x: (from.x + to.x) * 0.5 + nx * dist * arcBias,
    y: (from.y + to.y) * 0.5 + ny * dist * arcBias,
  };
}

/**
 * 求值二次贝塞尔弧线上的位置与切线导数
 */
function evalQuadBezier(p0, ctrl, p1, u) {
  const inv = 1 - u;
  const x = inv * inv * p0.x + 2 * inv * u * ctrl.x + u * u * p1.x;
  const y = inv * inv * p0.y + 2 * inv * u * ctrl.y + u * u * p1.y;
  const dxdu = 2 * inv * (ctrl.x - p0.x) + 2 * u * (p1.x - ctrl.x);
  const dydu = 2 * inv * (ctrl.y - p0.y) + 2 * u * (p1.y - ctrl.y);
  return { x, y, dxdu, dydu };
}

/**
 * 方向自适应 + 动作分级上限的动态倾角计算
 *
 * @param {{
 *   vx: number,
 *   vy: number,
 *   refSpeed: number,
 *   tier?: 'subtle' | 'approach' | 'strike' | 'exit',
 *   maxTiltDeg?: number,
 *   coordSystem?: 'threejs' | 'canvas2d',
 *   speedExponent?: number,
 * }} opts
 * @returns {number} 对应坐标系下的旋转角度（度）
 *   - coordSystem = 'threejs'（Y 向上，逆时针为正）：向左飞为 +deg，向右飞为 -deg
 *   - coordSystem = 'canvas2d'（Y 向下，顺时针为正）：向右飞为 +deg，向左飞为 -deg
 */
function computeAdaptiveTiltDeg({
  vx,
  vy,
  refSpeed,
  tier = 'strike',
  maxTiltDeg = null,
  coordSystem = 'threejs',
  speedExponent = 0.85,
}) {
  const speed = Math.hypot(vx, vy);
  if (speed < 1e-5 || refSpeed <= 1e-5) return 0;

  const cap = maxTiltDeg != null ? maxTiltDeg : (CURSOR_TILT_TIERS[tier] ?? CURSOR_TILT_TIERS.strike);
  const speedNorm = clamp(speed / refSpeed, 0, 1);

  const dirX = Math.tanh(vx / (0.35 * refSpeed));
  const vyDown = coordSystem === 'threejs' ? -vy : vy;
  const dirFallback = (1 - Math.abs(dirX)) * Math.tanh(vyDown / (1.2 * refSpeed)) * 0.25;
  const dirFactor = clamp(dirX + dirFallback, -1, 1);

  const cwDeg = cap * Math.pow(speedNorm, speedExponent) * dirFactor;
  return coordSystem === 'threejs' ? -cwDeg : cwDeg;
}

/**
 * 点击按压回弹缩放（4 帧 @ 30fps = 0.1333s，最低压到 0.82，零过冲）
 */
function evalClickScale(elapsedSec, clickDurSec = 4 / 30) {
  if (elapsedSec <= 0 || elapsedSec >= clickDurSec) return 1;
  const u = clamp(elapsedSec / clickDurSec, 0, 1);
  return 1 - 0.18 * Math.sin(Math.PI * Math.pow(u, 0.75));
}

/**
 * 跟随矩形轻微二阶弹簧惯性滞后求解器（按绝对时间回溯积分，支持反向采样）
 *
 * @param {(tSec: number) => { x: number, y: number }} targetAnchorAt 给定时刻 t 的无滞后目标锚点（光标热点 + 固定偏移）
 * @param {number} tSec 当前采样时间（秒）
 * @param {{
 *   startSec?: number,
 *   stiffness?: number,
 *   damping?: number,
 *   lookbackSec?: number,
 *   subHz?: number,
 * }} opts
 * @returns {{ x: number, y: number, rotationDeg: 0 }}
 */
function evaluateLaggedTagAnchor(targetAnchorAt, tSec, {
  startSec = 0,
  stiffness = TAG_SPRING_DEFAULTS.stiffness,
  damping = TAG_SPRING_DEFAULTS.damping,
  lookbackSec = TAG_SPRING_DEFAULTS.lookbackSec,
  subHz = TAG_SPRING_DEFAULTS.subHz,
} = {}) {
  const tStart = Math.max(startSec, tSec - lookbackSec);
  const span = Math.max(0, tSec - tStart);
  const initPos = targetAnchorAt(tStart);
  if (span < 1e-5) {
    return { x: initPos.x, y: initPos.y, rotationDeg: 0 };
  }

  const eps = 1 / subHz;
  const pNext = targetAnchorAt(tStart + eps);
  let x = initPos.x;
  let y = initPos.y;
  let vx = (pNext.x - initPos.x) / eps;
  let vy = (pNext.y - initPos.y) / eps;

  const steps = Math.max(1, Math.round(span * subHz));
  const dt = span / steps;

  for (let i = 1; i <= steps; i += 1) {
    const t = tStart + i * dt;
    const target = targetAnchorAt(t);
    const ax = stiffness * (target.x - x) - damping * vx;
    const ay = stiffness * (target.y - y) - damping * vy;
    vx += ax * dt;
    vy += ay * dt;
    x += vx * dt;
    y += vy * dt;
  }

  return { x, y, rotationDeg: 0 };
}

/**
 * 按 30fps 帧栅格对齐时间点
 */
function snapToFps(tSec, fps = 30) {
  return Math.round(tSec * fps) / fps;
}

Object.assign(M,{CURSOR_CURVES,evalClickScale,evaluateLaggedTagAnchor,computeAdaptiveTiltDeg,makeArcControlPoint,evalQuadBezier,analyzeCurvePeak,TAG_SPRING_DEFAULTS});
})();
/* drag-swing.mjs */
(function(){
// 抓手倾角用度，物体旋转用弧度。
const clamp=u=>Math.max(0,Math.min(1,u));
const bx=t=>3*(1-t)*t*(.58*(1-t)+.22*t)+t*t*t;
function curve(u) {
  if(u<=0||u>=1) return [clamp(u),0];
  let low=0,high=1;
  for(let i=0;i<32;i++){
    const t=(low+high)*.5;
    if(bx(t)<u) low=t; else high=t;
  }
  const t=(low+high)*.5, q=1-t;
  return [t*t*(3-2*t),2*q*t/(.58*q*q-.72*q*t+.78*t*t)];
}
// 拖拽曲线的进度峰速时刻。
const peakU=bx(Math.sqrt(.58)/(Math.sqrt(.58)+Math.sqrt(.78)));

const smooth=x=>clamp(x)**2*(3-2*clamp(x));
function position(leg,t) {
  const {from,to,start,end}=leg;
  const dx=to.x-from.x, dy=to.y-from.y, duration=end-start;
  const [v,d]=curve((t-start)/duration);
  const bow=2*leg.arc*v*(1-v), bend=2*leg.arc*(1-2*v);
  return {
    x:from.x+dx*v-dy*bow, y:from.y+dy*v+dx*bow,
    vx:(dx-dy*bend)*d/duration, vy:(dy+dx*bend)*d/duration, progress:v,
  };
}

// 抓手跟随接触点，物体的阻尼摆动由水平速度变化驱动。
function bake(legs,arm,tilt,swing,settle) {
  let wrist=0,angle=0,rate=0,body=0,prevV=0;
  const tracks=[];
  for(const [index,leg] of legs.entries()){
    const {start,end}=leg, finish=legs[index+1]?.start??end;
    const dir=Math.sign(leg.to.x-leg.from.x);
    // 停顿较长时，让物体逐渐摆正。
    const rest=finish-end>=0.5-1e-9, place=index===legs.length-1;
    function integrate(a,b,moving){
      const n=Math.min(16384,Math.max(4,Math.ceil((b-a)*240-1e-8)));
      const dt=(b-a)/n, hand=new Float64Array(n+1), angles=new Float64Array(n+1);
      // 分别积分移动和停顿，短停时保留惯性。
      const decay=6.35, freq=6.8, fall=Math.exp(-decay*dt);
      const c=fall*Math.cos(freq*dt), s=fall*Math.sin(freq*dt)/freq;
      const wristFollow=1-Math.exp(-dt/0.032), follow=1-Math.exp(-dt/0.084);
      angles[0]=body;
      for(let j=1;j<=n;j++){
        const t=j===n?b:a+j*dt;
        // 竖直拖动时不引入侧摆。
        const v=moving&&dir?position(leg,t).vx:0;
        wrist+=(v-wrist)*wristFollow;
        const closing=smooth((end-t)/Math.min(0.26,(end-start)*0.24));
        hand[j]=tilt*Math.tanh(wrist*0.042/arm)*closing;
        rate+=(v-prevV)/(0.55*arm);
        prevV=v;
        const next=(c+decay*s)*angle+s*rate;
        rate=(c-decay*s)*rate-(freq*freq+decay*decay)*s*angle;
        angle=next;
        const limit=dir*angle>=0?swing:Math.min(swing,settle);
        const target=limit?limit*Math.tanh(swing*angle/limit):0;
        body+=(target-body)*follow;
        const levelAt=dir?finish:Math.min(start+.55,end);
        const level=!dir||place||rest?smooth((levelAt-t)/Math.min(.16,(end-start)*.2)):1;
        angles[j]=body*level;
      }
      return t=>{
        const f=clamp((t-a)/(b-a))*n, i=Math.min(n-1,Math.floor(f));
        const read=values=>values[i]+(values[i+1]-values[i])*(f-i);
        return [read(hand),read(angles)];
      };
    }
    const move=integrate(start,end,true);
    wrist=0;
    if(!dir)angle=rate=body=0;
    const hold=finish>end?integrate(end,finish,false):null;
    if(rest)angle=rate=body=0;
    tracks.push(t=>hold&&t>=end?hold(t):move(t));
  }
  return tracks;
}

// 一次抓取可以经过多个位置，hold 表示到达下一段之前的停留时间。
function dragSwing({from,to,via=[],at=0,duration=1.52,arc=-.09,pin={x:0,y:-82},tilt=30,swing=.33,settle=.075}){
  const point=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
  if(!point(from)||!point(to)||!point(pin)||!Array.isArray(via)||
     ![at,duration,arc,tilt,swing,settle].every(Number.isFinite)||
     duration<=0||tilt<0||swing<0||settle<0)throw RangeError('检查坐标、时长和幅度');
  const {x:px,y:py}=pin;
  let start=at, origin={x:from.x,y:from.y};
  const legs=[...via,to].map((p,i)=>{
    const hold=i<via.length?p?.hold??0:0;
    const end=start+duration;
    if(!point(p)||!Number.isFinite(hold)||hold<0||!Number.isFinite(end)||end<=start)
      throw RangeError('请检查拖拽途经点和停留时长');
    const target={x:p.x,y:p.y};
    const leg={from:origin,to:target,start,end,peak:start+peakU*duration,arc};
    origin=target;
    start=end+hold;
    return leg;
  });
  const end=legs.at(-1).end;
  const tracks=bake(legs,Math.max(48,Math.hypot(px,py)),tilt,swing,settle);
  function sample(t){
    if(!Number.isFinite(t))throw RangeError('采样时间须为有限数');
    // frame / fps 与分段秒数累加可能差几个浮点尾数。让松手和落点共用同一时刻。
    if(Math.abs(t-end)<Math.min(1e-10,duration/2))t=end;
    const i=Math.max(0,legs.findLastIndex(leg=>leg.start<=t));
    const {x,y,vx,vy,progress}=position(legs[i],t);
    const [tiltDeg,angle]=t<=at||t>=end?[0,0]:tracks[i](t);
    const co=Math.cos(angle),si=Math.sin(angle);
    return {x,y,vx,vy,progress:(i+progress)/legs.length,tiltDeg,
      body:{x:x-px*co+py*si,y:y-px*si-py*co,angle},released:t>=end};
  }
  return {sample,peak:legs[0].peak,end,legs};
}

Object.assign(M,{dragSwing});
})();
return M;
})();
