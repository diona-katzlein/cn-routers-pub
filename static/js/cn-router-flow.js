/* CN-Routers | Spin + Brush Shoot. No dependencies or network requests.
   <cn-router-flow id="traffic"></cn-router-flow>
   document.getElementById('traffic').shoot('deepseek', true);
*/
(() => {
'use strict';
if(customElements.get('cn-router-flow'))return;
const css="*{box-sizing:border-box}body{margin:0;background:#090a10;color:#f6f6ff;font:16px I,Arial,sans-serif;--border:1px solid #282935;--sub:#a1a2b9}header{border-bottom:var(--border);background:#0e0e16}main,.bar{width:min(90%,1240px);margin:auto}.bar,.row,button,.badge,nav,.brand,.name,.head{display:flex;align-items:center;gap:10px}.bar{height:76px;gap:5%}.brand{font-size:21px;font-weight:bold;letter-spacing:-.9px;white-space:nowrap}nav{height:100%;gap:25px}button,select,input,textarea{color:inherit;font:14px I,sans-serif;border-radius:9px;border:var(--border);background:#181922;padding:11px 15px}button,select{cursor:pointer}button:hover,select:hover{background:#262639}nav button{background:none;height:100%;border:0;border-radius:0;color:var(--sub);padding:0 3px;position:relative}nav .on{color:#c4adff}nav .on:after{content:'';position:absolute;bottom:0;left:0;right:0;height:3px;background:#a481ff;box-shadow:0 -3px 16px #8753ff}svg{flex-shrink:0}.end{margin-left:auto}.avatar,.hub,.logo{display:grid;place-items:center}.avatar{border-radius:50%;width:37px;height:37px;background:linear-gradient(135deg,#5a4393,#31234e);border:1px solid #755cae;font-size:14px}.badge{font-size:13px;color:#a4abc3}.badge:before{content:'';width:7px;height:7px;background:#46deaf;box-shadow:0 0 10px #21f6ad77;border-radius:50%}.head{margin:37px 0 25px;justify-content:space-between}h1,h2,h3,p{margin:0}h1{font-size:30px;letter-spacing:-1.2px}h2{font-size:18px;letter-spacing:-.5px}p,small,.muted{color:var(--sub);font-size:14px;line-height:1.55}p{margin-top:7px}.purple{background:linear-gradient(115deg,#8857fb,#6c43dd);border-color:#996cff;box-shadow:inset 0 1px #ffffff22}.purple:hover{background:#8659ec}.select{position:relative;display:flex;align-items:center}.select svg{position:absolute;pointer-events:none;left:14px}.select svg:last-child{left:auto;right:12px}select{appearance:none;padding:12px 38px}.panel,dialog{background:#11121b;border:var(--border);border-radius:17px;padding:25px}.flow{position:relative;display:flex;align-items:center;background:radial-gradient(ellipse at 35% 49%,#41267c60,transparent 55%),linear-gradient(105deg,#1f1835,#121322 70%);border-color:#37304e;overflow:hidden;padding:25px 3%}.flow:before{content:'';position:absolute;inset:0; background:radial-gradient(#9985ed35 .9px, transparent 1px) center/15px 15px;mask-image:linear-gradient(90deg,transparent,#000 35%,black 72%,transparent)}.stat,.routes{position:relative}.stat{width:27%}.stat .row{color:#c5c1dd;font-size:15px}.big{font-size:clamp(32px,3.2vw,48px);letter-spacing:-2px;font-weight:bold;margin:10px 0}.trend{color:#5ee1b7;font-size:13px;display:flex;gap:8px;align-items:center}.trend b{background:#173535;padding:4px 7px;border-radius:6px}.trend small{font-size:13px}.auto{display:inline-flex;align-items:center;gap:9px;color:#ccbaff;border:1px solid #594684;border-radius:30px;background:#322655;padding:8px 13px;margin-top:30px;font-size:13px}.routes{display:flex;align-items:center;flex:1}.hub{position:absolute;left:0;transform:translateX(-50%);width:69px;height:69px;background:linear-gradient(145deg,#a27aff,#5125c7);border:1px solid #d4bfff;border-radius:20px;box-shadow:0 0 0 7px #955aff20,0 0 47px #8948ff}.ribbons{flex:1;height:244px;width:0}.targets{width:48%;display:grid;gap:16px}.target{height:49px;display:flex;align-items:center;gap:12px;font-size:14px}.logo{width:38px;height:38px;background:#20212e;border:1px solid #38394a;border-radius:11px;flex:none}.target .logo{margin-left:-1px}.target span:last-child{width:48px;text-align:right;color:#bbbcd1}.grid{display:grid;grid-template-columns:1.45fr 1fr;gap:20px;margin-top:20px}.panel{min-width:0}.between{justify-content:space-between}.tabs{display:flex;background:#0b0c13;padding:4px;border-radius:9px}.tabs button{padding:7px 12px;background:none;border:none;color:#aaaabf;font-size:13px}.tabs .active{background:#2b2542;color:#c5adff;border-radius:6px}.metric{font-size:27px;letter-spacing:-1px;font-weight:bold;margin:18px 0 4px}.chart{height:200px;position:relative}.chart svg{width:100%;height:100%;overflow:visible}.cost{display:flex;gap:4px;height:9px;margin:21px 0 17px}.cost i{border-radius:4px}.line{border-top:var(--border);padding:12px 0;display:flex;align-items:center;gap:9px;font-size:14px}.line:last-child{padding-bottom:0}.line i{width:9px;height:9px;border-radius:3px}.line small{width:50px;text-align:right}.line .end{font-variant-numeric:tabular-nums}footer{margin:24px auto;text-align:center;color:#838499;font-size:13px}.cards{display:grid;grid-template-columns:repeat(2,1fr);gap:18px}.cards button{margin-top:24px}dialog{width:min(480px,94%);color:white}dialog::backdrop{background:#03030abf;backdrop-filter:blur(6px)}dialog select,textarea{width:100%;padding:12px;margin:9px 0 19px}textarea{resize:vertical}label{display:block;margin-top:15px;font-size:14px}.tip{position:absolute;top:8px;pointer-events:none;border:var(--border);background:#222335;border-radius:8px;font-size:13px;padding:9px}.result{margin-top:16px;font-size:14px;line-height:1.6;color:#c7b4ff}button:focus-visible,select:focus-visible{outline:2px solid #ad89ff}\n@media(max-width:1050px){.targets{width:58%}.stat{width:30%}.grid{grid-template-columns:1.2fr 1fr}.bar{gap:3%}nav{gap:13px}.trend{flex-wrap:wrap}.panel{padding:20px}.hub{width:56px;height:56px}.target{gap:7px}}\n@media(max-width:850px){.bar{flex-wrap:wrap;height:auto;padding-top:16px}nav{order:3;width:100%;justify-content:space-between;height:52px;margin-top:10px}.grid{grid-template-columns:1fr}.flow{display:block}.stat{width:100%}.auto{position:absolute;right:0;top:0;margin:0}.routes{margin:20px 0 0 29px}.targets{width:55%}.head{flex-wrap:wrap;margin:24px 0 18px}.head .row{margin-top:7px}.big{margin:5px 0}.cards{grid-template-columns:1fr}}\n@media(max-width:580px){main,.bar{width:93%}.badge{font-size:12px}nav button{font-size:13px;gap:5px}nav{gap:3px}.head .row{width:100%;justify-content:space-between}.head button{padding:12px}.panel{padding:16px}.flow{padding:19px 14px}.target{font-size:12px;gap:5px}.targets{width:78%}.target span:last-child{width:33px}.target .logo{width:30px;height:32px}.target svg{width:20px}.routes{margin-left:17px}.hub{width:39px;height:39px;border-radius:12px}.hub svg{width:26px}.auto{font-size:12px;padding:6px 9px}.tabs button{padding:7px 8px}h2{font-size:16px}.head p{font-size:13px}.stat .row{font-size:14px}h1{font-size:26px}.trend small{font-size:12px}.target .end{font-size:12px}.line{font-size:13px}}\n@media(max-width:390px){nav svg,.target .end,.auto svg{display:none}.target span:last-child{margin-left:auto}.targets{width:72%}.head button,select{font-size:13px}.head button{padding:12px 8px}.badge{display:none}.avatar{margin-left:auto}.tabs button{font-size:12px;padding:7px 5px}}\n.flow .hub{z-index:1;animation:breathe 3s ease-in-out infinite}\n@keyframes breathe{50%{box-shadow:0 0 0 10px #b293ff26,0 0 58px 6px #8948ffcc, inset 0 0 16px #d9c5ff66}}\n.flow .auto{cursor:pointer;display:inline-flex}\n.flow .auto:hover{background:#483774}\n.routes .logo{position:relative}\n.routes .logo::after{position:absolute;right:-6px;top:-5px;border-radius:50%;font:bold 13px/18px I;text-align:center;width:18px;color:#10141e}\n.routes .arrived .logo{box-shadow:0 0 18px var(--hit);border-color:var(--hit);color:var(--hit)!important}\n.routes .arrived .logo::after{content:'✓';background:var(--hit)}\n.routes .failed .logo::after{content:'!'}\n.routes .arrived{--hit:#53f4bd}\n.routes .failed{--hit:#ff657e}\n.routes .logo{transition:box-shadow .3s,border-color .3s}\n.particle{fill:none;stroke-linecap:round;stroke-dasharray:.25 99.75;animation:travel var(--speed) linear infinite;animation-delay:var(--offset);}\n.trail{stroke-dasharray:4 96;opacity:.4}\n@keyframes travel{0%{stroke-dashoffset:5;stroke-opacity:0}17%,91%{stroke-opacity:1}100%{stroke-dashoffset:-99;stroke-opacity:0}}\n.flow .idle .hub{animation-duration:7s}\n.idle .ambient{opacity:.35}\n.idle .particle{animation-duration:11s}\n.idle .ambient:not(.first){display:none}\n.signal{fill:none;stroke-linecap:round;stroke-dasharray:5 105;animation:deliver 1.35s ease-out forwards}\n@keyframes deliver{from{stroke-dashoffset:5}to{stroke-dashoffset:-100}}\n@media(prefers-reduced-motion:reduce){.flow .hub,.particle,.signal{animation:none}.ambient,.signal{display:none}.routes .logo{transition:none}}\n\n.flow button.hub{cursor:pointer;padding:0;gap:0;overflow:visible;isolation:isolate}\n.flow button.hub:hover{background:linear-gradient(145deg,#a27aff,#5125c7);border-color:white;filter:brightness(1.14)}\n.flow .hub::before,.flow .hub::after{content:\"\";position:absolute;inset:-13%;border-radius:50%;pointer-events:none;opacity:0}\n.flow .hub::before{background:conic-gradient(transparent 8%,#bdb1ff 36%,white 42%,transparent 43% 65%,#e3cfff 94%,transparent 95%);mask:radial-gradient(closest-side,transparent 89%,black 95%,transparent 100%)}\n.flow .hub::after{border:2px solid #d8c7ff}\n@keyframes spinMark{0%{transform:rotate(0)}16%{transform:rotate(-22deg) scale(.86)}72%{transform:rotate(366deg) scale(1.17);filter:drop-shadow(0 0 5px white)}100%{transform:rotate(360deg)}}\n@keyframes spinRing{0%{transform:rotate(-100deg) scale(.6);opacity:0}35%,78%{opacity:1}100%{transform:rotate(415deg) scale(1.22);opacity:0}}\n@keyframes release{0%{transform:scale(.68);opacity:.95}100%{transform:scale(1.7);opacity:0}}\n@media(prefers-reduced-motion:no-preference){\n.flow .casting>span{animation:spinMark .84s cubic-bezier(.52,.02,.32,1) both}\n.flow .casting::before{animation:spinRing .82s ease-in-out both}\n.flow .casting::after{animation:release .58s .72s ease-out}\n}\n\n:host{display:block;color:#f6f6ff;font:16px system-ui,sans-serif;--border:1px solid #37304e;--sub:#aaaac0;container-type:inline-size}\n.flow{margin:0}.targets{gap:0}.target{height:49px}.ribbons{height:245px}\n@container(max-width:900px){.flow{display:block}.stat{width:100%}.routes{margin:18px 0 0 30px}.auto{position:absolute;right:0;top:0;margin:0}.targets{width:59%}.big{font-size:32px}}\n@container(max-width:570px){.targets{width:75%}.target{gap:6px;font-size:12px}.target .logo{width:28px;height:29px}.target svg{width:18px}.hub{width:38px;height:38px;border-radius:12px}.hub svg{width:26px}.target span:last-child{width:38px}.routes{margin-left:18px}.flow{padding:15px}.auto{font-size:12px;padding:7px}}\n@container(max-width:420px){.target .end,.auto svg{display:none}.target span:last-child{margin-left:auto}.auto{top:30px}.stat .row{font-size:14px}}\n";
const tiers=['deepseek','qwen-kimi','uncensored','router','lainnya'];
const paths=[
'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
'M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5',
'M3 12h4l4-9 4 18 3-9h4',
'M4 4h16v16H4zM8 2v4M16 2v4M4 9h16',
'M6 9l6 6 6-6','M8 5l11 7-11 7z','M12 2 4 14h7l-1 8 10-13h-8z','M4 4l16 16M4 20 20 4','M3 18V6m6 12V9m6 9V3m6 15v-5']
function icon(i,w=18){return '<svg width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/></svg>'}
const models=['DeepSeek','Qwen / Kimi','Uncensored','Router','Lainnya'],colors=['#a181ff','#51bcff','#ec8ec6','#35d7c4','#ffb459'],days=['24 jam terakhir','7 hari terakhir','30 hari terakhir'],pages=['Live Logs','Web Chat','Providers & Pool','Aliases','API Keys'],fmt=n=>n.toLocaleString('id-ID'),money=n=>'US$ '+n.toLocaleString('id-ID',{minimumFractionDigits:2,maximumFractionDigits:2})
paths.push('M3 4h18v13H9l-6 4z','M3 3h18v7H3zM3 14h18v7H3zM6 6h1M6 17h1','M3 4h9l9 9-8 8-10-10zM7 8h1','M14 13a6 6 0 1 0-3-3L2 19v3h4v-3h3v-3z','M12 4v16M4 12h16','M8 5v14M16 5v14','M3 6h18M3 12h18M3 18h18','M12 2l9 4v6q0 6-9 10-9-4-9-10V6zM8 10l4 3 4-3M12 13v4')
const mark=w=>'<span style="color:'+(w==36?'#a888ff':'white')+';display:flex">'+icon(16,w)+'</span>',logo=i=>`<div class=logo style="color:${colors[i]}">${icon([6,1,16,2,0][i],21)}</div>`
function particles(i,share,color){
 const count=Math.ceil(share/13), speed=3.9-share*.035
 return Array.from({length:count},(_,j)=>{
 const delay=-speed*((j/count+i*.273+.15)%1)
 return `<g class="ambient ${j===0?'first':''}" style="--speed:${speed}s;--offset:${delay}s">
 <use href="#route${i}" class="particle trail" stroke="${color}" stroke-width="5"/>
 <use href="#route${i}" class="particle" stroke="#fff" stroke-width="3.5"/></g>`
 }).join('')
}

class RouterFlow extends HTMLElement {
 constructor(){
  super();
  this.attachShadow({mode:'open'});
  this.counts=[0,0,0,0,0];
  this.last={k:0,err:false,name:models[0]};
 }
 connectedCallback(){
  const $=s=>this.shadowRoot.querySelector(s);
  let paused=false,idleTimer,sequence=0;
  const demo=this.hasAttribute('demo');
  if(demo && !this.counts.some(Boolean))this.counts=[53949,35966,23121,10276,5138];
function dispatchPulse(r,replay=false){
 const routes=$('.routes'),svg=$('.ribbons'),hub=routes.querySelector('.hub'),row=routes.querySelectorAll('.target')[r.k]
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 if(replay&&hub.classList.contains('casting'))return
 if(!paused){
  routes.classList.remove('idle')
  clearTimeout(idleTimer)
  idleTimer=setTimeout(()=>routes.classList.add('idle'),7000)
 }
 if(routes.cancelShot)routes.cancelShot()
 routes.querySelectorAll('.arrived').forEach(el=>{el.classList.remove('arrived','failed');el.removeAttribute('title')})
 let frame,expiry,brush
 routes.cancelShot=()=>{cancelAnimationFrame(frame);clearTimeout(expiry);brush?.remove();hub.classList.remove('casting')}
 function finish(){
  brush?.remove()
  hub.classList.remove('casting')
  if(!routes.isConnected)return
  row.classList.add('arrived')
  row.classList.toggle('failed',r.err)
  row.title=r.err?'Gagal · '+r.name:'OK · '+r.name
  expiry=setTimeout(()=>{row.classList.remove('arrived','failed');row.removeAttribute('title')},2000)
 }
 if(reduced){finish();return}
 hub.classList.add('casting')
 const ns='http://www.w3.org/2000/svg',ink=r.err?'#ff536a':colors[r.k],y=24.5+49*r.k
 brush=document.createElementNS(ns,'g')
 brush.setAttribute('aria-hidden','true')
 const strokes=[[0,24,.18,ink,0,42],[0,13,.68,ink,0,36],[0,7,.9,'#eeeaff',0,25],[0,3,1,'#fff',0,18]]
 for(let i=1;i<=22;i++)strokes.push([(i%2?1:-1)*(2+i*.48),.55+(i%4)*.31,.5+(i%5)*.1,i%3?ink:'white',i*7%19,9+(i*17%29)])
 const strands=strokes.map(([off,size,opacity,color,lag,len])=>{
  const path=document.createElementNS(ns,'path')
  const d='M0 '+(122+off)+' C170 '+(122+off*1.7)+' 204 '+(y+off*1.4)+' 400 '+y
  for(const [k,v] of Object.entries({d,pathLength:100,fill:'none',stroke:color,opacity,'stroke-width':size,'stroke-linecap':'round','stroke-dasharray':len+' 180'}))path.setAttribute(k,v)
  brush.append(path)
  return {path,len,lag}
 })
 const start=performance.now()
 function draw(now){
  if(!routes.isConnected)return
  const t=Math.max(0,(now-start-740)/910)
  if(t>=1){finish();return}
  if(t>0){
   const front=100*(1-Math.pow(1-t,1.5))
   for(const {path,len,lag} of strands)path.setAttribute('stroke-dashoffset',len-front+lag*(1-t))
   brush.setAttribute('opacity',Math.min(1,(1-t)*6))
   if(!brush.isConnected)svg.append(brush)
  }
  frame=requestAnimationFrame(draw)
 }
 frame=requestAnimationFrame(draw)
}

  this.shadowRoot.innerHTML='<style>'+css+'</style><section class="panel flow"><div class=stat><div class=row>'+icon(2,21)+'Total permintaan</div><div class=big></div><small></small><button type="button" class="auto"></button></div><div class="routes idle"><button type="button" class=hub title="Putar ulang animasi CN-Routers" aria-label="Putar ulang animasi CN-Routers">'+mark(42)+'</button><svg class=ribbons viewBox="0 0 400 245" preserveAspectRatio="none" aria-hidden="true"></svg><div class=targets>'+models.map((n,i)=>'<div class=target>'+logo(i)+n+'<span class=end></span><span></span></div>').join('')+'</div></section>';
  const rows=this.shadowRoot.querySelectorAll('.target');
  let previous='',busy=false,pending=null,delay;
  const refresh=()=>{
   const total=this.counts.reduce((a,b)=>a+b,0);
   $('.big').textContent=fmt(total);
   $('small').textContent=demo?'Simulasi · CN-Routers':'CN-Routers';
   const shares=this.counts.map((n,i)=>{
    const pct=total?Math.round(n*100/total):0;
    rows[i].querySelector('.end').textContent=fmt(n);
    rows[i].lastElementChild.textContent=pct+'%';
    return pct;
   });
   if(previous===shares.join() || busy)return;
   previous=shares.join();
   $('.ribbons').innerHTML=shares.map((s,i)=>{
let y=24.5+i*49,h=6+s*.42,d='M0 122 C170 122 204 '+y+' 400 '+y,c=colors[i]
const hc = Math.min(h, 7);
return '<defs><linearGradient id="g'+i+'"><stop stop-color="#955fff"/><stop offset="1" stop-color="'+c+'"/></linearGradient><path id="route'+i+'" d="'+d+'" pathLength="100"/></defs>'+[ [hc+8,.06],[hc,.36],[hc*.64,.34],[1.7,1]].map(([w,o])=>'<path d="'+d+'" fill="none" stroke="url(#g'+i+')" stroke-width="'+w+'" opacity="'+o+'"/>').join('')+particles(i,s,c)+'<circle cx="396" cy="'+y+'" r="4" fill="'+c+'"/>'

   }).join('');
  };
  const play=r=>{
   if(paused)return;
   if(busy){pending=r;return}
   refresh();
   busy=true;
   dispatchPulse(r);
   delay=setTimeout(()=>{
    busy=false;
    refresh();
    if(pending){const next=pending;pending=null;play(next)}
   },2050);
  };
  const toggle=$('.auto');
  const label=()=>{toggle.textContent=paused?'Lanjutkan':demo?'Jeda demo':'Jeda animasi'};
  label();
  toggle.onclick=()=>{
   paused=!paused;
   label();
   if(paused){
    clearTimeout(delay);clearTimeout(idleTimer);
    busy=false;pending=null;
    $('.routes').cancelShot?.();
    $('.routes').classList.add('idle');
    rows.forEach(row=>{row.classList.remove('arrived','failed');row.removeAttribute('title')});
   }else if(demo)play(this.last);
  };
  $('.hub').onclick=()=>{if(!busy)dispatchPulse(this.last,true)};
  this.refresh=refresh;
  this.playShot=play;
  refresh();
  let interval;
  if(demo){
   play(this.last);
   interval=setInterval(()=>{
    if(!paused)this.shoot(tiers[(++sequence)%5],sequence%4!==3);
   },5000);
  }
  this.cleanup=()=>{
   clearInterval(interval);clearTimeout(idleTimer);clearTimeout(delay);
   $('.routes').cancelShot?.();
   this.refresh=this.playShot=null;
  };
 }
 disconnectedCallback(){this.cleanup?.()}
 // Supply a snapshot in the order shown by the widget.
 setCounts(counts){
  if(!Array.isArray(counts)||counts.length!==5||!Array.from(counts).every(n=>Number.isSafeInteger(n)&&n>=0))
   throw new TypeError('Masukkan lima bilangan bulat nonnegatif');
  this.counts=counts.slice();
  this.refresh?.();
 }
 // One completed request. Set count=false if the supplied totals already include it.
 shoot(tier,ok=true,count=true){
  const id=String(tier).toLowerCase().trim().replace(/\s*\/\s*/g,'-');
  let k=tiers.indexOf(id);
  if(id==='qwen'||id==='kimi')k=1;
  if(k<0)k=4;
  if(typeof ok!=='boolean')throw new TypeError('ok harus boolean');
  if(count)this.counts[k]++;
  this.last={k,err:!ok,name:models[k]};
  this.refresh?.();
  this.playShot?.(this.last);
 }
}
customElements.define('cn-router-flow',RouterFlow);
})();
