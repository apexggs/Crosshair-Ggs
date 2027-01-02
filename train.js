const guns={Pistol:{delay:250,auto:false,size:46,kick:8},Rifle:{delay:110,auto:true,size:46,kick:7},SMG:{delay:70,auto:true,size:54,kick:4},Sniper:{delay:900,auto:false,size:30,kick:28}};
const modes={Gridshot:'Three targets. Hit as many as you can.',Flick:'One target that moves if you are slow.',Tracking:'Hold fire and stay on the moving target.',Reaction:'Click as soon as the screen turns green.'};
const opt={mode:'Gridshot',gun:'Pistol',aim:'Hipfire',time:30};
let stopTrain=()=>{};
const chips=(k,list,n)=>`<h3 style="margin-top:14px">${n}</h3><div class="acts" style="margin:0">${list.map(v=>`<button class="${opt[k]==v?'on':''}" data-opt="${k}:${v}">${v}${k==='time'?' s':''}</button>`).join('')}</div>`;
const lines=()=>['Gridshot','Flick','Tracking'].map((m,i)=>`<div class="line"><small>0${i+1}</small><div style="margin-right:auto">${m}<br><small>${modes[m]}</small></div><button class="on" data-play="${m}" aria-label="Start ${m}">▶</button></div>`).join('');
const trainPage=()=>list3d()+`<div class="top"><section class="box">${chips('mode',Object.keys(modes),'Mode')}<p class="m">${modes[opt.mode]}</p>${chips('gun',Object.keys(guns),'Gun')}${chips('aim',['Hipfire','ADS'],'Aim type')}<p class="m">ADS: hold right click to zoom.</p>${chips('time',[30,60,120],'Duration')}<div class="acts"><div></div><button class="on" data-play="${opt.mode}">Start training</button></div></section><section class="box"><h3>Last 7 days</h3>${week()}<h3 style="margin-top:20px">Best scores</h3>${Object.entries(S.best||{}).map(([k,v])=>`<div class="line"><span>${k}</span><b>${v}</b></div>`).join('')||'<p class="m">Finish a round to set your first score.</p>'}</section></div>`;
function play(mode){
 stopTrain();opt.mode=mode;
 const g=guns[opt.gun],A=document.createElement('div');A.id='arena';
 A.innerHTML=`<div class="world"><img src="dragon.png" alt="" style="position:absolute;left:25%;top:28%;width:50%;opacity:.07"></div><div class="aim">${draw({...cur(),recoil:''},1,200)}</div><div class="hud"></div><button class="quit">Stop (Esc)</button>`;
 document.body.append(A);api.training(true);
 const world=A.firstChild,aim=world.nextSibling,hud=aim.nextSibling,start=Date.now();
 let mx=innerWidth/2,my=innerHeight/2,r=0,held=false,last=0,shots=0,hits=0,score=0,frames=0,on=0,go=0,next=start+1500,times=[],raf=0,prev=performance.now(),zoom=null,text='';
 const targets=[];
 const place=t=>{t.x=innerWidth*(.2+Math.random()*.6);t.y=innerHeight*(.2+Math.random()*.6);t.born=Date.now();t.el.style.cssText=`width:${g.size}px;height:${g.size}px;left:${t.x}px;top:${t.y}px`};
 if(mode!=='Reaction')for(let i=0;i<(mode==='Gridshot'?3:1);i++){const t={el:document.createElement('i'),vx:5,vy:3};t.el.className='tg';world.append(t.el);targets.push(t);place(t)}
 // worked out from the positions, so the page does not have to be measured on every frame
 const under=()=>targets.find(t=>{const h=g.size/2;let x=t.x+h,y=t.y+h,s=h;if(zoom){x=zoom.x+(x-zoom.x)*1.5;y=zoom.y+(y-zoom.y)*1.5;s*=1.5}return Math.hypot(mx-x,my-r-y)<=s});
 const follow=()=>aim.style.transform=`translate3d(${mx-100}px,${my-r-100}px,0)`;follow();
 const shoot=()=>{if(Date.now()-last<g.delay)return;last=Date.now();shots++;const t=under();if(t){hits++;score+=100;if(mode!=='Tracking')place(t)}r=Math.min(60,r+g.kick);beep(t?700:220,.06)};
 A.onmousemove=e=>{mx=e.clientX;my=e.clientY;follow()};
 A.onmousedown=e=>{
  if(e.target.className==='quit')return end(false);
  if(e.button===2){if(opt.aim==='ADS'){world.style.transformOrigin=`${mx}px ${my}px`;world.style.transform='scale(1.5)';zoom={x:mx,y:my}}return}
  if(mode==='Reaction'){if(go){times.push(Date.now()-go);go=0;next=Date.now()+1000+Math.random()*2000;A.style.background='';if(times.length===5)end(true)}return}
  held=true;shoot();
 };
 A.onmouseup=e=>{if(e.button===2){world.style.transform='';zoom=null}else held=false};
 A.oncontextmenu=e=>e.preventDefault();
 const say=t=>{if(t!==text)hud.textContent=text=t};
 const tick=now=>{
  raf=requestAnimationFrame(tick);
  // k = how many 60 Hz steps this frame covers, so speed is the same on every screen
  const k=Math.min(3,(now-prev)/(1000/60));prev=now;
  const left=opt.time-(Date.now()-start)/1000;
  r*=Math.pow(.85,k);follow();
  if(mode==='Reaction'){if(!go&&Date.now()>next){go=Date.now();A.style.background='#0d5c22'}say(`Round ${times.length+1} of 5`);return}
  if(held&&g.auto)shoot();
  for(const t of targets){
   if(mode==='Flick'&&Date.now()-t.born>1500)place(t);
   if(mode==='Tracking'){t.x+=t.vx*k;t.y+=t.vy*k;if(t.x<80)t.vx=Math.abs(t.vx);else if(t.x>innerWidth-120)t.vx=-Math.abs(t.vx);if(t.y<80)t.vy=Math.abs(t.vy);else if(t.y>innerHeight-120)t.vy=-Math.abs(t.vy);t.el.style.left=t.x+'px';t.el.style.top=t.y+'px'}
  }
  if(mode==='Tracking'){frames+=k;if(held&&under())on+=k}
  say(`${Math.max(0,Math.ceil(left))} s  ·  ${opt.gun}  ·  Score ${mode==='Tracking'?Math.round(on):score}`);
  if(left<=0)end(true);
 };
 raf=requestAnimationFrame(tick);
 game=true;
 const key=e=>{if(e.key==='Escape')end(false)};
 addEventListener('keydown',key);
 stopTrain=()=>{cancelAnimationFrame(raf);game=0;removeEventListener('keydown',key);A.remove();api.training(false);stopTrain=()=>{}};
 function end(done){
  const k=new Date().toDateString();S.log={...S.log,[k]:((S.log||{})[k]||0)+(Date.now()-start)/1000};
  let msg='';
  if(done){
   const id=`${mode} · ${opt.gun}${mode==='Reaction'?'':` · ${opt.time}s`}`,best=(S.best||{})[id];
   const v=mode==='Reaction'?Math.round(times.reduce((a,b)=>a+b)/5):mode==='Tracking'?Math.round(on/frames*100):score;
   const better=best===undefined||(mode==='Reaction'?v<best:v>best);
   if(better)S.best={...S.best,[id]:v};
   msg=mode==='Reaction'?`Average ${v} ms`:mode==='Tracking'?`${v}% on target`:`Score ${v} · Accuracy ${shots?Math.round(hits/shots*100):0}%`;
  }
  api.set(S);stopTrain();render();
  if(done)modal(`<h3>Round complete</h3><h1>${msg}</h1>`);
 }
}
