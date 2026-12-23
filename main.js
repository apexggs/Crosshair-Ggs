const {app,BrowserWindow,ipcMain,shell,screen,Tray,Menu,nativeImage}=require('electron');
const fs=require('fs'),path=require('path'),net=require('net');
const {uIOhook,UiohookKey}=require('uiohook-napi');
const {DISCORD_CLIENT_ID,INVITE}=require('./config');
let win,over,tray,state,capture=null,file,timer,quitting=false;
const live={aim:false,fire:false};
const base={name:'Red dot',color:'#ff2a1a',len:0,thick:2,gap:3,rot:0,dot:6,square:false,outline:1,opacity:100,scale:1,x:0,y:0,image:'',size:48,anim:'',recoil:''};
const P=(id,o)=>({...base,id,...o});
const presets=()=>[P('1',{}),P('2',{name:'Green cross',color:'#38ff6a',len:7,dot:0}),P('3',{name:'Cyan tactical',color:'#22e5ff',len:5,gap:4,dot:3}),
 P('a1',{name:'Spinner',color:'#22e5ff',len:7,gap:5,dot:3,anim:'spin'}),P('a2',{name:'Heartbeat',color:'#ff4fd8',len:5,anim:'pulse'}),P('a3',{name:'Rainbow',color:'#ff3030',len:7,anim:'rainbow'}),
 P('r1',{name:'Rifle kick',color:'#38ff6a',len:7,dot:2,recoil:'kick'}),P('r2',{name:'SMG shake',color:'#ffe600',len:5,dot:3,recoil:'shake'}),P('r3',{name:'Shotgun burst',color:'#ffffff',len:6,gap:7,rot:45,recoil:'burst'})];
const more=()=>{
 const C=['#ff2a1a','#38ff6a','#22e5ff','#ffe600','#ff4fd8','#ffffff','#a66bff','#ff8a1e'],out=[];
 const add=(cat,names,o)=>names.split(',').forEach((name,i)=>out.push(P('g'+cat+i,{name,cat,len:0,dot:2,thick:1.5,color:C[(i+out.length)%8],...o[i]})));
 add('Classic','Needle,Stubby,Wide gap,Pin dot,Block,Sniper X,Micro,Heavy',[{len:9,thick:1,dot:0},{len:3,thick:3},{len:6,gap:8},{dot:3},{dot:6,square:true},{len:12,rot:45,thick:1,gap:2},{len:2,gap:2,dot:0},{len:6,thick:4,dot:0}]);
 add('Tactical','Halo,Radar,Bracket,Chevron,Scope,Compass,Lockbox,Delta,Sentry,Vector',[{ring:11},{ring:13,dash:'2 3',len:4,gap:11},{box:11},{chev:6,len:7,gap:6},{ring:15,thick:1,len:15,gap:3},{ring:9,len:5,gap:7},{box:9,ring:4,dot:1},{chev:8},{ring:12,dash:'14 5',dot:3},{len:6,gap:5,rot:45,box:12}]);
 add('Neon','Nova,Pulsar,Plasma,Comet,Aura,Flare',[{ring:8,glow:1},{len:8,glow:1},{dot:8,glow:1},{chev:7,ring:14,glow:1},{box:12,dot:4,glow:1},{len:10,rot:45,ring:6,glow:1}]);
 add('Animated','Vortex,Orbiter,Breather,Pendulum,Beacon,Gyro,Portal,Star spin',[{ring:12,dash:'10 9',anim:'spin'},{ring:10,dash:'3 5',anim:'orbit'},{ring:9,len:5,gap:10,anim:'breathe'},{chev:8,anim:'swing'},{dot:5,ring:11,anim:'blink',glow:1},{box:10,anim:'spin'},{ring:14,dash:'22 7',anim:'orbit',glow:1},{len:10,rot:45,anim:'spin'}]);
 add('Recoil','AR climb,LMG spread,Pistol snap,DMR jolt,Auto twist,Pump ring,Burst box,Marksman',[{len:7,recoil:'bounce'},{len:6,recoil:'expand'},{len:4,recoil:'kick'},{chev:7,recoil:'bounce'},{len:7,recoil:'twist'},{ring:10,recoil:'burst'},{box:9,recoil:'burst'},{ring:12,len:6,gap:9,recoil:'shake'}]);
 return out;
};
const drops=()=>[['Drop 3',{drop:3,color:'#38ff6a'}],['Drop 4',{drop:4,color:'#ff2a1a'}],['Ranger',{drop:5,color:'#22e5ff',len:7,gap:4}],['Hunter ring',{drop:3,color:'#ffe600',ring:11}],['Marksman drop',{drop:4,color:'#ffffff',chev:6}],['Longshot',{drop:6,color:'#ff8a1e',dot:1}]].map(([name,o],i)=>P('d'+i,{name,cat:'Bullet drop',len:0,dot:2,thick:1,...o}));
const mass=()=>{
 const C=['#ffffff','#ff2a1a','#38ff6a','#22e5ff','#ffe600','#ff4fd8','#a66bff','#ff8a1e'],out=[];
 ['Classic','Tactical','Neon','Animated','Recoil','Bullet drop'].forEach((cat,k)=>{for(let i=0;i<52;i++){
  const o={cat,name:cat+' '+(i+1),color:C[(i+k)%8],len:3+i%7,gap:2+(i*3)%8,thick:1+i%3*.5,dot:i%4?0:3,rot:i%13===12?45:0};
  if(cat==='Tactical')Object.assign(o,{ring:i%3?8+i%9:0,box:i%3?0:8+i%7,chev:i%5===4?6:0,dash:i%4===1?'3 4':''});
  if(cat==='Neon')Object.assign(o,{glow:1,ring:i%2?7+i%8:0});
  if(cat==='Animated')Object.assign(o,{anim:['spin','orbit','pulse','breathe','swing','blink','rainbow'][i%7],ring:i%3===0?11:0});
  if(cat==='Recoil')Object.assign(o,{recoil:['kick','shake','burst','bounce','expand','twist'][i%6],ring:i%8===7?10:0});
  if(cat==='Bullet drop')Object.assign(o,{drop:2+i%5,len:i%2?0:3+i%6,chev:i%9===8?5:0,dot:2});
  out.push(P('m'+k+'_'+i,o));
 }});
 return out;
};
const extra=()=>{
 const C=['#00ffb3','#ff3b6b','#3da5ff','#c8ff00','#ff77e9','#ffffff','#ffb300','#8c7bff'],out=[];
 ['Classic','Tactical','Neon','Animated','Recoil','Bullet drop'].forEach((cat,k)=>{for(let i=0;i<36;i++){
  const s=i%6,o={cat,name:cat+' Pro '+(i+1),color:C[(i+k*3)%8],len:[5,0,8,4,10,6][s],gap:2+(i*5)%9,thick:1+(i%4)*.5,dot:s===1?4+i%5:i%3?0:2,tee:s===2?1:0,ring:s===3?7+i%8:0,ring2:s===3?14+i%3:0,box:s===4?9+i%6:0,chev:s===5?5+i%4:0,rot:i%9===8?45:0};
  if(cat==='Neon')o.glow=1;
  if(cat==='Animated')o.anim=['spin','orbit','pulse','breathe','swing','blink','rainbow'][(i*3)%7];
  if(cat==='Recoil')o.recoil=['kick','shake','burst','bounce','expand','twist'][(i+2)%6];
  if(cat==='Bullet drop')o.drop=2+i%5;
  out.push(P('e'+k+'_'+i,o));
 }});
 return out;
};
const bonus=()=>{
 const C=['#ff5252','#69ff97','#4dd2ff','#fff176','#ff8ad8','#ffffff','#b794ff','#ffa94d','#2effd5','#d4ff3f'],out=[];
 ['Classic','Tactical','Neon','Animated','Recoil','Bullet drop'].forEach((cat,k)=>{for(let i=0;i<50;i++){
  const o={cat,name:cat+' Elite '+(i+1),color:C[(i*3+k)%10],len:3+(i*5)%10,gap:2+i%7,thick:1+(i%5)*.5,dot:i%3===1?2+i%4:0,tee:i%11===5?1:0,rot:i%10===7?45:0};
  if(cat==='Tactical')Object.assign(o,{ring:i%2?9+i%10:0,box:i%2?0:10+i%6,chev:i%6===3?5+i%3:0});
  if(cat==='Neon')Object.assign(o,{glow:1,ring:i%3?6+i%11:0,ring2:i%5===2?16:0});
  if(cat==='Animated')Object.assign(o,{anim:['spin','orbit','pulse','breathe','swing','blink','rainbow'][(i*5)%7],ring:i%2?8+i%7:0,dash:i%4===1?'8 5':''});
  if(cat==='Recoil')Object.assign(o,{recoil:['kick','shake','burst','bounce','expand','twist'][(i+4)%6],box:i%7===3?11:0});
  if(cat==='Bullet drop')Object.assign(o,{drop:2+i%5,len:i%3?0:4+i%5,ring:i%8===2?10:0,dot:2});
  out.push(P('b'+k+'_'+i,o));
 }});
 return out;
};
const slim=()=>({gscale:state.gscale||1,visible:state.visible,aimMode:state.aimMode,active:state.active,list:state.list.filter(c=>c.id===state.active)});
const send=(w,c,d)=>{if(w&&!w.isDestroyed())w.webContents.send(c,d)};
const write=()=>{clearTimeout(timer);fs.writeFileSync(file,JSON.stringify(state))};
let recenter=()=>{};
const save=(fromUI)=>{recenter();send(over,'state',slim());if(!fromUI)send(win,'state',state);clearTimeout(timer);timer=setTimeout(write,400)};
const setLive=(k,v)=>{if(live[k]!==v){live[k]=v;send(over,'live',live)}};
const names=Object.fromEntries(Object.entries(UiohookKey).map(([n,c])=>[c,n]));
const same=(b,e,mouse)=>b&&(mouse?b.m===e.button:b.k===e.keycode);
function down(e,mouse){
 if(capture){
  if(!mouse&&/^(Ctrl|Alt|Shift|Meta)/.test(names[e.keycode]))return;
  const mods=[e.ctrlKey&&'Ctrl',e.altKey&&'Alt',e.shiftKey&&'Shift'].filter(Boolean);
  state.keys[capture]=!mouse&&e.keycode===UiohookKey.Escape?null:mouse?{m:e.button,label:'Mouse '+e.button}:{k:e.keycode,ctrl:e.ctrlKey,alt:e.altKey,shift:e.shiftKey,label:[...mods,names[e.keycode]].join(' + ')};
  capture=null;return save();
 }
 const hit=b=>same(b,e,mouse)&&(mouse||(!!b.ctrl===e.ctrlKey&&!!b.alt===e.altKey&&!!b.shift===e.shiftKey));
 if(hit(state.keys.toggle)){state.visible=!state.visible;save()}
 if(hit(state.keys.next)){const i=state.list.findIndex(c=>c.id===state.active);state.active=state.list[(i+1)%state.list.length].id;save()}
 if(same(state.keys.aim,e,mouse))setLive('aim',true);
 if(same(state.keys.fire,e,mouse))setLive('fire',true);
}
const up=(e,mouse)=>{for(const k of ['aim','fire'])if(same(state.keys[k],e,mouse))setLive(k,false)};
let pipe=null;
const started=Date.now();
function presence(){
 if(!pipe)return;
 if(state.discord===false){pipe(1,{cmd:'SET_ACTIVITY',nonce:String(Date.now()),args:{pid:process.pid}});return}
 const activity={details:state.username?String(state.username).slice(0,24):undefined,timestamps:{start:started},assets:{large_image:'logo5',large_text:'Crosshair Ggs'},buttons:[{label:'Join Discord',url:INVITE}]};
 pipe(1,{cmd:'SET_ACTIVITY',nonce:String(Date.now()),args:{pid:process.pid,activity}});
}
function rpc(){
 if(!DISCORD_CLIENT_ID)return;
 const connect=i=>{
  let ok=false;
  const s=net.createConnection('\\\\?\\pipe\\discord-ipc-'+i);
  const out=(op,d)=>{const b=Buffer.from(JSON.stringify(d)),h=Buffer.alloc(8);h.writeInt32LE(op,0);h.writeInt32LE(b.length,4);s.write(Buffer.concat([h,b]))};
  s.on('connect',()=>{ok=true;out(0,{v:1,client_id:DISCORD_CLIENT_ID})});
  s.once('data',()=>{pipe=out;presence();
   // keep Discord's replies so a rejected status can be diagnosed
   s.on('data',b=>fs.writeFileSync(path.join(app.getPath('userData'),'discord-rpc.log'),b.subarray(8)))});
  s.on('error',()=>{});
  s.on('close',()=>(pipe=null,setTimeout(()=>connect(ok?0:(i+1)%10),ok||i===9?15000:100)));
 };
 connect(0);
}
const show=()=>{win.show();if(win.isMinimized())win.restore();win.focus()};
const splash=()=>new Promise(done=>{
 const s=new BrowserWindow({width:148,height:148,center:true,frame:false,resizable:false,movable:false,focusable:false,skipTaskbar:true,show:false,backgroundColor:'#000'});
 s.setAlwaysOnTop(true,'screen-saver');
 s.loadFile('splash.html').then(()=>{s.showInactive();s.moveTop();setTimeout(()=>{done();s.destroy()},4800)}).catch(()=>{s.destroy();done()});
});
if(!app.requestSingleInstanceLock())app.quit();
else app.whenReady().then(()=>{
 file=path.join(app.getPath('userData'),'data.json');
 const fresh={v:7,visible:true,active:'1',aimMode:'off',list:[...presets(),...more(),...drops(),...mass(),...extra(),...bonus()],keys:{toggle:{k:UiohookKey.Z,alt:true,shift:true,label:'Alt + Shift + Z'},next:null,aim:{m:2,label:'Mouse 2'},fire:{m:1,label:'Mouse 1'}}};
 try{
  const old=JSON.parse(fs.readFileSync(file));
  state={...fresh,...old,keys:{...fresh.keys,...old.keys}};
  if(old.v===2){state.v=3;state.list.push(...more())}
  if(!old.v){state.v=3;state.keys.aim=old.keys.aim||fresh.keys.aim;if(old.keys.aim)state.aimMode='hide';state.list=state.list.map(c=>({...base,...c}));state.list.push(...presets().filter(p=>!state.list.some(c=>c.id===p.id)),...more());delete state.user}
  if((old.v||1)<4){state.v=4;state.list.push(...drops())}
  if((old.v||1)<5){state.v=5;state.list.push(...mass())}
  if((old.v||1)<6){state.v=6;state.list.push(...extra())}
  if((old.v||1)<7){state.v=7;state.list.push(...bonus())}
 }catch{state=fresh}
 Menu.setApplicationMenu(null);
 const icon=path.join(__dirname,'icon.png'),web={preload:path.join(__dirname,'preload.js')};
 win=new BrowserWindow({width:1150,height:760,minWidth:900,minHeight:600,show:false,backgroundColor:'#000',icon,autoHideMenuBar:true,webPreferences:web});
 const b=screen.getPrimaryDisplay().bounds;
 over=new BrowserWindow({width:500,height:500,x:b.x+Math.round((b.width-500)/2),y:b.y+Math.round((b.height-500)/2),transparent:true,frame:false,focusable:false,skipTaskbar:true,resizable:false,hasShadow:false,webPreferences:{...web,backgroundThrottling:false}});
 over.setIgnoreMouseEvents(true);
 let shownOn=0;const pickDisplay=()=>state.screenMode==='primary'?screen.getPrimaryDisplay():screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
 const center=()=>{const d=pickDisplay(),b=d.bounds;shownOn=d.id;over.setBounds({x:b.x+Math.round((b.width-500)/2)+(state.offX||0),y:b.y+Math.round((b.height-500)/2)+(state.offY||0),width:500,height:500})};recenter=center;
 center();for(const ev of ['display-metrics-changed','display-added','display-removed'])screen.on(ev,center);over.setAlwaysOnTop(true,'screen-saver');
 // follow the screen the mouse is on, and stay above games that grab the top layer
 setInterval(()=>{if(over.isDestroyed())return;if(pickDisplay().id!==shownOn)center();if(state.keepTop!==false){over.setAlwaysOnTop(true,'screen-saver');over.moveTop()}},1000);
 const ready=new Promise(r=>win.once('ready-to-show',r));
 (state.splash===false||state.startHidden?Promise.resolve():splash()).then(()=>ready).then(()=>{if(state.startHidden)return;win.setAlwaysOnTop(true);show();if(state.fullscreen!==false)win.setFullScreen(true);win.setAlwaysOnTop(false)});
 win.loadFile('index.html');over.loadFile('overlay.html');
 win.on('close',e=>{if(!quitting){e.preventDefault();win.hide()}});
 tray=new Tray(nativeImage.createFromPath(icon).resize({width:32,height:32}));
 tray.setToolTip('Crosshair Ggs');
 tray.setContextMenu(Menu.buildFromTemplate([{label:'Open',click:show},{label:'Show / hide crosshair',click:()=>{state.visible=!state.visible;save()}},{type:'separator'},{label:'Quit',click:()=>app.quit()}]));
 tray.on('click',show);
 ipcMain.handle('get',()=>state);
 ipcMain.on('set',(_,s)=>{const old=state,renamed=['username','discord'].some(k=>s[k]!==old[k]);state=s;save(true);if(renamed)presence()});
 ipcMain.on('capture',(_,a)=>capture=a);
 ipcMain.on('win',(_,a)=>{if(a==='min')win.minimize();else if(a==='close')win.close();else if(a==='quit')app.quit();else if(a==='reset'){state=JSON.parse(JSON.stringify(fresh));write();save();presence()}else win.setFullScreen(!win.isFullScreen())});
 ipcMain.on('training',(_,v)=>setLive('train',v));
 ipcMain.on('discord',()=>shell.openExternal(INVITE));
 uIOhook.on('keydown',e=>down(e));uIOhook.on('mousedown',e=>down(e,true));
 uIOhook.on('keyup',e=>up(e));uIOhook.on('mouseup',e=>up(e,true));
 uIOhook.start();rpc();
 require('./cursor')(()=>state);
 ipcMain.handle('login',(_,v)=>{if(typeof v==='boolean')app.setLoginItemSettings({openAtLogin:v});return app.getLoginItemSettings().openAtLogin});
 app.on('second-instance',show);
});
app.on('before-quit',()=>quitting=true);
app.on('will-quit',()=>{if(state){write();uIOhook.stop()}});
