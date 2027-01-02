const T3=[['track','Tracking','Follow the ball as it moves left and right.'],['tracking','Advanced Tracking','Follow the ball as it moves left, right, up and down.'],['grid','Gridshot','Three balls on the wall. Pop them fast.'],['flick','Flick','One ball at a time. Snap to it.'],['reflex','Reflex','A ball flashes up. Hit it before it vanishes.']];
const GAMES={Valorant:.07,CS2:.022,Apex:.022,Overwatch:.0066,'Call of Duty':.0066,Fortnite:.005555};
const SPEED0={track:1,tracking:1,reflex:1,grid:0,flick:0};
const list3d=()=>`<section class="box" style="margin-bottom:16px"><h3>3D trainings</h3>${T3.map(([id,n,d],i)=>`<div class="line"><small>0${i+1}</small><div style="margin-right:auto">${n}<br><small>${d}</small></div><button class="on" data-p3="${id}">▶ Play</button></div>`).join('')}</section>`;
document.head.insertAdjacentHTML('beforeend',`<style>#g3{position:fixed;inset:0;z-index:40;background:#050505;color:#fff;user-select:none}#g3 canvas{position:absolute;inset:0}
#g3 .ld,#g3 .pn{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;z-index:3}#g3 .pn{background:#0c0c0cf2;border:1px solid #333;border-radius:18px;padding:26px 34px;min-width:400px}
#g3 .ld img{width:300px}#g3 h2{font:700 30px 'Space Grotesk';margin:8px 0}.bar{width:360px;height:8px;background:#262626;border-radius:4px;margin:24px auto 10px;overflow:hidden}.bar i{display:block;height:100%;width:100%;background:#fff;border-radius:4px;transform:scaleX(0);transform-origin:left}#g3 .pct{margin:0;font-size:13px}
#g3 .xh{position:absolute;left:50%;top:50%;margin:-100px;pointer-events:none;z-index:2}#g3 .hud{position:absolute;top:18px;left:0;right:0;display:flex;justify-content:space-between;padding:0 32px;font:700 28px 'Space Grotesk';z-index:2;pointer-events:none}#g3 .hud small{display:block;font-size:12px;letter-spacing:.1em}
#g3 .pn button{display:block;width:100%;margin:8px 0}#g3 .row{display:flex;gap:8px;justify-content:center;align-items:center;flex-wrap:wrap;margin:8px 0}#g3 .row button{width:auto;margin:0}#g3 .big{font:700 34px 'Space Grotesk';min-width:110px}
#g3 .rh{position:absolute;bottom:22px;left:50%;transform:translateX(-50%);display:flex;gap:10px;align-items:center;padding:8px 16px;border:1px solid #333;border-radius:12px;background:#0c0c0ccc;color:#aaa;z-index:2;pointer-events:none}#g3 .hm{position:absolute;left:50%;top:50%;margin:-20px;width:40px;height:40px;pointer-events:none;z-index:3;opacity:0;fill:none;stroke:#f2f2f2;stroke-width:3;stroke-linecap:round;filter:drop-shadow(0 0 1px #000) drop-shadow(0 0 1px #000);transition:opacity .28s ease-out}#g3 .hm.on{opacity:.8;transition:opacity .09s ease-in}#g3 .hm.hit{stroke:#ff6a5f;animation:hmshake .09s linear infinite}@keyframes hmshake{0%,100%{transform:translate(0,0) scale(1)}25%{transform:translate(1.2px,-1px) scale(1.07)}50%{transform:translate(-1px,1px) scale(.97)}75%{transform:translate(-1.2px,-.8px) scale(1.05)}}
#g3 kbd{background:#fff;color:#000;border-radius:6px;padding:2px 9px;font:700 14px 'JetBrains Mono',monospace}</style>`);
addEventListener('click',e=>{const b=e.target.closest('[data-p3]');if(b)go3d(b.dataset.p3)});
let a3;
function tone(f,v,d=.06){a3||=new AudioContext();const o=a3.createOscillator(),g=a3.createGain(),t=a3.currentTime;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(a3.destination);o.start(t);o.stop(t+d+.02)}
async function go3d(mode){
 stopTrain();
 const name=T3.find(t=>t[0]===mode)[1],sens=S.sens3||={game:'Valorant',val:.5},root=document.createElement('div');root.id='g3';
 sens.speed||={};const spd=()=>sens.speed[mode]??SPEED0[mode];
 root.innerHTML=`<div class="ld"><img src="dragon3d.png" alt=""><div class="bar"><i></i></div><p class="m pct">Loading… 0%</p></div>`;
 document.body.append(root);api.training(true);
 const t0=performance.now(),barI=root.querySelector('.bar i'),pct=root.querySelector('.pct');
 const prog=setInterval(()=>{const p=Math.min(1,(performance.now()-t0)/1800);barI.style.transform=`scaleX(${p})`;pct.textContent='Loading… '+Math.round(p*100)+'%'},30);
 await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,40)));
 const R=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});let ratio=Math.min(devicePixelRatio,2),slow=0,frames=0,shown='';const minRatio=Math.min(ratio,.7);R.setPixelRatio(ratio);R.setSize(innerWidth,innerHeight);R.domElement.style.visibility='hidden';root.prepend(R.domElement);
 const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(80,innerWidth/innerHeight,.1,200);
 sc.background=new THREE.Color(0x0a0c10);cam.rotation.order='YXZ';
 const cv=document.createElement('canvas');cv.width=cv.height=128;const cx=cv.getContext('2d');cx.fillStyle='#15171c';cx.fillRect(0,0,128,128);cx.strokeStyle='#454b57';cx.lineWidth=3;cx.strokeRect(0,0,128,128);
 const mat=(rx,ry)=>{const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);return new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide})};
 const room=new THREE.Mesh(new THREE.BoxGeometry(48,24,60),[mat(15,6),mat(15,6),mat(12,15),mat(12,15),mat(12,6),mat(12,6)]);room.position.set(0,12,-20);sc.add(room);
 // logo sign on the back wall, top left
 const sg=document.createElement('canvas');sg.width=1536;sg.height=320;const sx=sg.getContext('2d'),sTex=new THREE.CanvasTexture(sg),di=new Image();
 Promise.all([new Promise(r=>{di.onload=r;di.onerror=r;di.src='dragon3d.png'}),document.fonts.load('700 100px "Space Grotesk"').catch(()=>{})]).then(()=>{
  const w=di.width?di.width/di.height*200:0;sx.clearRect(0,0,1536,320);if(w)sx.drawImage(di,10,60,w,200);
  sx.fillStyle='#fff';sx.textBaseline='middle';let fs=110;const tx=w+50;do{sx.font=`700 ${fs}px "Space Grotesk",sans-serif`;fs-=4}while(sx.measureText('Crosshair Ggs').width>1520-tx&&fs>30);sx.fillText('Crosshair Ggs',tx,165);sTex.needsUpdate=true});
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(26,5.4),new THREE.MeshBasicMaterial({map:sTex,transparent:true}));sign.position.set(-9,20.6,-49.9);sc.add(sign);
 const geo=new THREE.SphereGeometry(1,24,16),targets=[],rnd=(a,b)=>a+Math.random()*(b-a),isT=mode==='tracking'||mode==='track',lim=isT?20:13;
 const mk=r=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0x3cff6a}));m.scale.setScalar(r);m.userData={v:new THREE.Vector2(),t:0,dir:Math.random()<.5?1:-1,born:0};sc.add(m);targets.push(m);return m};
 const spot=m=>{do m.position.set(rnd(-lim,lim),mode==='track'?8:rnd(3,isT?19:14),mode==='flick'?rnd(-42,-25):-40);while(targets.some(o=>o!==m&&o.visible&&o.position.distanceTo(m.position)<5))};
 for(let i=0;i<(mode==='grid'?3:1);i++)mk(isT?1.7:1.1);
 const ray=new THREE.Raycaster(),mid=new THREE.Vector2(),found=[],pick=()=>{ray.setFromCamera(mid,cam);found.length=0;return ray.intersectObjects(targets,false,found).find(h=>h.object.visible)?.object};
 const K={},pos={x:0,y:5,z:0,vy:0};
 let wasOver=false,tick=0,st='load',yaw=0,pitch=0,held=false,elapsed=0,score=0,hits=0,shots=0,on=0,raf=0,prev=performance.now(),nextAt=0;
 const acc=()=>isT?(elapsed>.3?Math.round(on/elapsed*100)+'%':'—'):(shots?Math.round(hits/shots*100)+'%':'—');
 const life=()=>1.4/(.5+spd());
 const reset=()=>{wasOver=false;hm.classList.remove('on','hit');tick=0;elapsed=score=hits=shots=on=0;yaw=pitch=0;nextAt=rnd(.4,1);Object.assign(pos,{x:0,y:5,z:0,vy:0});cam.position.set(0,5,0);cam.rotation.set(0,0,0);targets.forEach(t=>{spot(t);t.visible=mode!=='reflex'})};
 const hud=document.createElement('div');hud.className='hud';hud.style.display='none';root.append(hud);
 const xh=document.createElement('div');xh.className='xh';xh.innerHTML=draw(cur(),1,200);xh.style.display='none';root.append(xh);
 root.insertAdjacentHTML('beforeend','<svg class="hm" viewBox="-32 -32 64 64" aria-hidden="true"><path d="M-23-23L-12-12M23-23L12-12M-23 23L-12 12M23 23L12 12"/></svg>');
 const hm=root.lastElementChild,mark=(over,hit)=>{hm.classList.toggle('on',!!over);if(over)hm.classList.toggle('hit',!!hit)};
 const rh=document.createElement('div');rh.className='rh';rh.innerHTML='<kbd>R</kbd><span>Press R to restart</span>';rh.style.display='none';root.append(rh);
 const pn=document.createElement('div');pn.className='pn';
 const panel=h=>{pn.innerHTML=h;root.append(pn);pn.style.display=''};
 const sensHtml=btn=>`<h2>${name}</h2><p class="m">Sensitivity · game preset</p><div class="row">${Object.keys(GAMES).map(g=>`<button class="${g===sens.game?'on':''}" data-g="${g}">${g}</button>`).join('')}</div><div class="row"><button data-s="-.05">−</button><b class="big">${sens.val.toFixed(2)}</b><button data-s=".05">+</button></div><p class="m">Target speed (0 = still)</p><div class="row"><button data-v="-.25">−</button><b class="big">${spd().toFixed(2)}×</b><button data-v=".25">+</button></div><p class="m">WASD move · Space jump · R restart</p>${btn}`;
 const showSens=()=>panel(sensHtml(root.dataset.back==='1'?'<button class="on" data-a="back">Back</button>':'<button class="on" data-a="start">START</button>'));
 const paused=()=>panel(`<h2>Paused</h2><button class="on" data-a="resume">Resume</button><button data-a="restart">Restart</button><button data-a="opt">Options</button><button data-a="quit">Quit to menu</button>`);
 // raw mouse input avoids the jumps and delay of the Windows pointer; fall back where it is not offered
 const lock=()=>{const el=R.domElement;el.requestPointerLock({unadjustedMovement:true})?.catch(e=>{if(e.name==='NotSupportedError')el.requestPointerLock()})};
 const go=()=>{hud.style.display='';pn.style.display='none';xh.style.display='';rh.style.display='';st='run';prev=performance.now()};
 const finish=()=>{
  st='done';document.exitPointerLock();held=false;mark();const k=new Date().toDateString();S.log={...S.log,[k]:((S.log||{})[k]||0)+elapsed};
  const id='3D '+name+' · '+opt.time+'s',v=Math.round(score);if((S.best||{})[id]===undefined||v>S.best[id])S.best={...S.best,[id]:v};api.set(S);
  panel(`<h2>Round complete</h2><div class="big">${v}</div><p class="m">${isT?Math.round(on/opt.time*100)+'% on target':'Accuracy '+(shots?Math.round(hits/shots*100):0)+'%'}</p><button class="on" data-a="restart">Play again</button><button data-a="quit">Back</button>`);xh.style.display='none';rh.style.display='none';
 };
 const move=dt=>{
  const f=(K.KeyW?1:0)-(K.KeyS?1:0),r=(K.KeyD?1:0)-(K.KeyA?1:0),l=Math.hypot(f,r)||1;
  pos.x=Math.max(-18,Math.min(18,pos.x+(-Math.sin(yaw)*f+Math.cos(yaw)*r)/l*8*dt));pos.z=Math.max(-12,Math.min(8,pos.z+(-Math.cos(yaw)*f-Math.sin(yaw)*r)/l*8*dt));
  if(K.Space&&pos.y<=5.001)pos.vy=9;pos.vy-=25*dt;pos.y=Math.max(5,pos.y+pos.vy*dt);if(pos.y===5&&pos.vy<0)pos.vy=0;
  cam.position.set(pos.x,pos.y,pos.z);
 };
 const loop=now=>{
  raf=requestAnimationFrame(loop);
  // a weak graphics chip: lower the picture resolution step by step until frames keep up
  if(st==='run'){slow+=Math.min(100,now-prev);if(++frames===60){if(slow/60>20&&ratio>minRatio){ratio=Math.max(minRatio,ratio*.8);R.setPixelRatio(ratio);R.setSize(innerWidth,innerHeight)}slow=frames=0}}
  const dt=Math.min(.05,(now-prev)/1000);prev=now;
  if(st==='run'){
   elapsed+=dt;move(dt);
   if(isT){const t=targets[0],u=t.userData;u.t-=dt;if(u.t<=0){u.t=rnd(.6,1.8);if(mode==='track')u.v.set((Math.random()<.5?-1:1)*rnd(6,10)*spd(),0);else u.v.set(1,0).rotateAround(new THREE.Vector2(),rnd(0,6.28)).multiplyScalar(rnd(6,10)*spd())}
    t.position.x=Math.max(-21,Math.min(21,t.position.x+u.v.x*dt));t.position.y=Math.max(2.5,Math.min(19.5,t.position.y+u.v.y*dt));if(Math.abs(t.position.x)>=21)u.v.x*=-1;if(t.position.y<=2.5||t.position.y>=19.5)u.v.y*=-1;
    const over=pick(),hit=held&&over;if(over&&!wasOver)tone(950,.05,.05);wasOver=!!over;mark(over,hit);if(hit){on+=dt;score+=dt*100;tick-=dt;if(tick<=0){tick=.09;tone(640,.035,.05)}}t.material.color.set(hit?0xffffff:0x3cff6a)}
   else if(mode==='reflex'){const t=targets[0];if(!t.visible&&elapsed>=nextAt){spot(t);t.visible=true;t.userData.born=elapsed}else if(t.visible&&elapsed-t.userData.born>life()){t.visible=false;nextAt=elapsed+rnd(.4,1)}}
   else if(spd()>0)for(const t of targets){const u=t.userData;t.position.x+=u.dir*spd()*4*dt;if(Math.abs(t.position.x)>lim){u.dir*=-1;t.position.x=Math.sign(t.position.x)*lim}}
   if(elapsed>=opt.time)finish();
  }
  const text=`<div><small>SCORE</small>${Math.round(score)}</div><div>${String(Math.max(0,Math.ceil(opt.time-elapsed))).padStart(2,'0')}</div><div style="text-align:right"><small>ACCURACY</small>${acc()}</div>`;
  if(text!==shown)hud.innerHTML=shown=text;
  if(st!=='load')R.render(sc,cam);
 };
 const onLock=()=>{if(document.pointerLockElement===R.domElement){if(st==='ready'||st==='pause'||st==='start')go()}else if(st==='run'){st='pause';held=false;mark();for(const k in K)K[k]=false;root.classList.remove('firing');xh.style.display='none';paused()}};
 const onMove=e=>{if(st!=='run'||document.pointerLockElement!==R.domElement)return;const k=GAMES[sens.game]*sens.val*Math.PI/180;yaw-=e.movementX*k;pitch=Math.max(-1.5,Math.min(1.5,pitch-e.movementY*k));cam.rotation.set(pitch,yaw,0)};
 const onDown=e=>{if(st!=='run'||e.button)return;held=true;root.classList.add('firing');if(isT)return;shots++;const t=pick();
  if(t){hits++;if(mode==='reflex'){score+=50+Math.round(100*(1-(elapsed-t.userData.born)/life()));t.visible=false;nextAt=elapsed+rnd(.4,1)}else{score+=100;spot(t)}tone(700,.06,.08)}else tone(220,.05,.08)};
 const onUp=e=>{if(!e.button){held=false;root.classList.remove('firing')}};
 const onKey=e=>{K[e.code]=e.type==='keydown';if(e.type==='keydown'&&e.code==='KeyR'&&st==='run'){reset();tone(500,.05,.06)}};
 const onSize=()=>{R.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};
 const ev=[['pointerlockchange',onLock],['mousemove',onMove],['mousedown',onDown],['mouseup',onUp],['keydown',onKey],['keyup',onKey]];
 const clean=()=>{clearInterval(prog);stopTrain=()=>{};cancelAnimationFrame(raf);for(const [t,f] of ev)document.removeEventListener(t,f);removeEventListener('resize',onSize);document.exitPointerLock();sc.traverse(o=>{o.geometry?.dispose();for(const m of [].concat(o.material||[])){m.map?.dispose();m.dispose()}});R.dispose();R.forceContextLoss();root.remove();api.training(false)};
 for(const [t,f] of ev)document.addEventListener(t,f);addEventListener('resize',onSize);
 stopTrain=clean;
 root.onclick=e=>{
  const d=e.target.closest('button')?.dataset;if(!d)return;
  if(d.g){sens.game=d.g;api.set(S);showSens()}
  else if(d.s){sens.val=Math.max(.05,Math.round((sens.val+ +d.s)*100)/100);api.set(S);showSens()}
  else if(d.v){sens.speed[mode]=Math.max(0,Math.min(3,Math.round((spd()+ +d.v)*4)/4));api.set(S);showSens()}
  else if(d.a==='start'){reset();st='start';lock()}
  else if(d.a==='resume'||d.a==='back'){root.dataset.back='';st='pause';if(d.a==='back')paused();else lock()}
  else if(d.a==='restart'){reset();st='start';lock()}
  else if(d.a==='opt'){root.dataset.back='1';showSens()}
  else if(d.a==='quit'){clean();render()}
 };
 reset();loop(prev);
 setTimeout(()=>{clearInterval(prog);if(!root.isConnected)return;root.querySelector('.ld').remove();R.domElement.style.visibility='';st='ready';showSens()},Math.max(0,1800-(performance.now()-t0)));
}
