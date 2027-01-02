const {app,BrowserWindow,ipcMain,shell,screen,Tray,Menu,nativeImage,globalShortcut,nativeTheme}=require('electron');
const fs=require('fs'),path=require('path'),net=require('net');
const {uIOhook,UiohookKey}=require('uiohook-napi');
const {DISCORD_CLIENT_ID,INVITE}=require('./config');
const KEYS=require('./keys');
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
// write to a second file first, so a shutdown in the middle of saving cannot wipe the settings
const write=()=>{clearTimeout(timer);const json=JSON.stringify(state);
 try{fs.writeFileSync(file+'.tmp',json);fs.renameSync(file+'.tmp',file)}catch{try{fs.writeFileSync(file,json)}catch(e){logKey('could not save settings: '+e.message)}}};
let recenter=()=>{},recorder={sync(){},cmd(){}};
let macros={down(){},up(){},sync(){},stop(){},quit(){},status:()=>''};
let voice=null,voiceScores={},voiceTest=0,voiceStatus='',testTimer;
const tellVoice=t=>{voiceStatus=t;send(win,'voice',t)};
const listen=()=>voice?.(!!(state.voiceOn&&state.replayOn)||Date.now()<voiceTest,state.voiceWords||state.voiceWord);
const save=(fromUI)=>{macros.sync();listen();hotkeys();recenter();recorder.sync();send(over,'state',slim());if(!fromUI)send(win,'state',state);clearTimeout(timer);timer=setTimeout(write,400)};
const setLive=(k,v)=>{if(live[k]!==v){live[k]=v;send(over,'live',live)}};
const names=Object.fromEntries(Object.entries(UiohookKey).map(([n,c])=>[c,n]));
const same=(b,e,mouse)=>b&&(mouse?b.m===e.button:b.k===e.keycode);
// one action per press, even when both the key hook and the Windows hotkey report it
const last={},held=new Map();
const logKey=t=>{try{fs.appendFileSync(path.join(app.getPath('userData'),'recorder.log'),new Date().toISOString()+' '+t+'\n')}catch{}};
const act=(a,from='key hook')=>{const n=Date.now();if(n-(last[a]||0)<600)return;last[a]=n;logKey(a+' from '+from);
 // instant replay stays off until it is turned on in Settings
 if(a==='save'&&!state.replayOn)return logKey('instant replay is off: ignored');
 recorder.cmd(a)};
let hotSig='',poller=null;
// reads the keyboard itself (Raw Input) and also asks Windows for key states, for games that hide keys from hooks and hotkeys
const RAW=`using System;using System.Collections.Generic;using System.Runtime.InteropServices;using System.Windows.Forms;
public class Keys2:NativeWindow{
 [StructLayout(LayoutKind.Sequential)]public struct RID{public ushort Page;public ushort Usage;public uint Flags;public IntPtr Target;}
 [DllImport("user32.dll",SetLastError=true)]static extern bool RegisterRawInputDevices(RID[] d,uint n,uint size);
 [DllImport("user32.dll")]static extern uint GetRawInputData(IntPtr h,uint cmd,IntPtr data,ref uint size,uint header);
 [DllImport("user32.dll")]static extern short GetAsyncKeyState(int k);
 List<string> names=new List<string>();List<int[]> combos=new List<int[]>();List<bool> was=new List<bool>();HashSet<int> held=new HashSet<int>();
 public void Add(string name,int[] keys){names.Add(name);combos.Add(keys);was.Add(false);}
 public bool Start(){CreateHandle(new CreateParams());RID r=new RID();r.Page=1;r.Usage=6;r.Flags=0x100;r.Target=Handle;
  return RegisterRawInputDevices(new RID[]{r},1,(uint)Marshal.SizeOf(typeof(RID)));}
 void Fire(int i,string how){Console.WriteLine(names[i]+":"+how);Console.Out.Flush();}
 protected override void WndProc(ref Message m){
  if(m.Msg==0x00FF){uint size=0,head=(uint)(8+2*IntPtr.Size);GetRawInputData(m.LParam,0x10000003,IntPtr.Zero,ref size,head);
   IntPtr p=Marshal.AllocHGlobal((int)size);
   try{if(GetRawInputData(m.LParam,0x10000003,p,ref size,head)==size&&Marshal.ReadInt32(p)==1){
     bool up=(Marshal.ReadInt16(p,(int)head+2)&1)!=0;int vk=Marshal.ReadInt16(p,(int)head+6);
     if(up)held.Remove(vk);else if(held.Add(vk)){for(int i=0;i<combos.Count;i++){int[] c=combos[i];if(c[c.Length-1]!=vk)continue;
       bool all=true;for(int k=0;k<c.Length-1;k++)if(!held.Contains(c[k]))all=false;if(all)Fire(i,"raw");}}}}
   finally{Marshal.FreeHGlobal(p);}}
  base.WndProc(ref m);}
 public void Poll(){for(int i=0;i<combos.Count;i++){bool down=true;foreach(int k in combos[i])if((GetAsyncKeyState(k)&0x8000)==0)down=false;
   if(down&&!was[i])Fire(i,"poll");was[i]=down;}}
}`;
function poll(list){
 poller?.kill();poller=null;
 if(process.platform!=='win32'||!list.length)return;
 const adds=list.map(([keys,a])=>{const k=keys.split('+'),vk=KEYS[k.pop()][0];
  return `$w.Add('${a}',[int[]](${[...k.map(m=>({Ctrl:17,Alt:18,Shift:16})[m]),vk].join(',')}))`}).join('\n');
 const script=`Add-Type -ReferencedAssemblies System.Windows.Forms -TypeDefinition @'
${RAW}
'@
$w=New-Object Keys2
${adds}
if($w.Start()){[Console]::WriteLine('ready')}else{[Console]::WriteLine('rawfailed')}
$p=Get-Process -Id ${process.pid};$n=0
while($true){[System.Windows.Forms.Application]::DoEvents();$w.Poll()
if(++$n -ge 200){if($p.HasExited){break};$n=0}
Start-Sleep -Milliseconds 15}`;
 poller=require('child_process').spawn('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{windowsHide:true});
 let buf='',errors='';
 poller.stdout.on('data',d=>{const lines=(buf+d).split('\n');buf=lines.pop();for(const l of lines){const [a,how]=l.trim().split(':');
  if(a==='ready'||a==='rawfailed')logKey('key reader '+a);
  else if((a==='save'||a==='toggle')&&!capture)act(a,how==='raw'?'raw input':'key polling')}});
 poller.stderr.on('data',d=>{if(errors.length<600){errors+=d;logKey('key reader error: '+String(d).slice(0,300))}});
 poller.on('error',e=>logKey('key reader: '+e.message));
}
function hotkeys(){
 const list=[['replay','save'],['record','toggle']].map(([k,a])=>{const b=state.keys[k],n=b&&names[b.k];
  if(!n||!KEYS[n])return null;
  return [[b.ctrl&&'Ctrl',b.alt&&'Alt',b.shift&&'Shift',n].filter(Boolean).join('+'),a]}).filter(Boolean);
 const sig=JSON.stringify(list);if(sig===hotSig)return;hotSig=sig;
 globalShortcut.unregisterAll();poll(list);
 for(const [keys,a] of list){
  const k=keys.split('+'),n=k.pop();
  // a key without Ctrl / Alt / Shift is only watched, never taken away from other programs
  if(!k.length&&!/^F\d+$/.test(n))continue;
  let ok=false;try{ok=globalShortcut.register([...k,KEYS[n][1]].join('+'),()=>{if(!capture)act(a,'Windows hotkey')})}catch{}
  if(ok===false)try{fs.appendFileSync(path.join(app.getPath('userData'),'recorder.log'),new Date().toISOString()+' hotkey '+keys+' is taken by another program\n')}catch{}}
}
const show_=(e,m,on)=>recorder.input?.(m?'M'+e.button:names[e.keycode],on);
function down(e,mouse){
 show_(e,mouse,true);
 // keys that a macro sent itself must never start a macro or be saved as a binding
 const own=macros.down(e,mouse);
 if(own&&capture)return;
 if(capture){
  if(capture.startsWith('macro:'))return bindMacro(e,mouse);
  if(!mouse&&/^(Ctrl|Alt|Shift|Meta)/.test(names[e.keycode]))return;
  const mods=[e.ctrlKey&&'Ctrl',e.altKey&&'Alt',e.shiftKey&&'Shift'].filter(Boolean);
  state.keys[capture]=!mouse&&e.keycode===UiohookKey.Escape?null:mouse?{m:e.button,label:'Mouse '+e.button}:{k:e.keycode,ctrl:e.ctrlKey,alt:e.altKey,shift:e.shiftKey,label:[...mods,names[e.keycode]].join(' + ')};
  capture=null;return save();
 }
 // holding a key repeats keydown: act only on the first one
 const id=(mouse?'m'+e.button:'k'+e.keycode),repeat=Date.now()-(held.get(id)||0)<1500;held.set(id,Date.now());
 if(!repeat){
 const hit=b=>same(b,e,mouse)&&(mouse||(!!b.ctrl===e.ctrlKey&&!!b.alt===e.altKey&&!!b.shift===e.shiftKey));
 // replay and record also work while Shift / Ctrl are held for sprint or crouch
 const loose=b=>same(b,e,mouse)&&(mouse||((!b.ctrl||e.ctrlKey)&&(!b.alt||e.altKey)&&(!b.shift||e.shiftKey)));
 const exact=hit(state.keys.replay)||hit(state.keys.record),match=exact?hit:loose;
 if(hit(state.keys.toggle)){state.visible=!state.visible;save()}
 if(!own&&hit(state.keys.macro)){state.macroOn=!state.macroOn;save()}
 if(hit(state.keys.next)){const i=state.list.findIndex(c=>c.id===state.active);state.active=state.list[(i+1)%state.list.length].id;save()}
 if(match(state.keys.replay))act('save');
 if(match(state.keys.record))act('toggle');
 }
 if(same(state.keys.aim,e,mouse))setLive('aim',true);
 if(same(state.keys.fire,e,mouse))setLive('fire',true);
}
const up=(e,mouse)=>{show_(e,mouse,false);if(!macros.up(e,mouse)&&capture?.startsWith('macro:'))bindMacro(e,mouse,true);const seen=held.delete(mouse?'m'+e.button:'k'+e.keycode);
 if(!seen&&!mouse&&!capture)for(const [k,a] of [['replay','save'],['record','toggle']]){const b=state.keys[k];
  if(same(b,e)&&(!b.ctrl||e.ctrlKey)&&(!b.alt||e.altKey)&&(!b.shift||e.shiftKey))act(a)}for(const k of ['aim','fire'])if(same(state.keys[k],e,mouse))setLive(k,false)};
// the next key or button pressed becomes a macro's trigger, or is added to the keys it presses.
// A trigger can be two keys: hold the first and press the second; letting go of the first alone keeps just one
let combo=null;
function bindMacro(e,mouse,released){
 const [id,part]=capture.slice(6).split('|'),m=(state.macros||[]).find(x=>x.id===id),n=names[e.keycode];
 if(!m||(!mouse&&e.keycode===UiohookKey.Escape)){if(released)return;combo=capture=null;return save()}
 // a key the app cannot send is skipped, and it keeps waiting
 if(!mouse&&!require('./macro').supported(n))return;
 if(mouse&&!(e.button>=1&&e.button<=5))return;
 const b=mouse?{m:e.button,label:'Mouse '+e.button}:{k:e.keycode,n,label:n},same=a=>a&&a.m===b.m&&a.k===b.k;
 if(combo&&combo.for!==capture)combo=null;
 if(part==='add'){if(released)return;m.keys=[...(m.keys||[]),b]}
 else if(released){if(!same(combo?.first))return;m.trigger=b;m.trigger2=null}
 else if(!combo){combo={for:capture,first:b};return}
 else if(same(combo.first))return;
 else{m.trigger=combo.first;m.trigger2=b}
 combo=capture=null;save();
}
let pipe=null;
const started=Date.now();
// what the person is doing right now, shown in Discord
let game=null,front=null,awaySince=0,tab='Home',recOn=false,sent='',sentAt=0,later=null;
function doing(){
 const here=!!win&&!win.isDestroyed()&&win.isVisible()&&!win.isMinimized()&&win.isFocused();
 if(here)awaySince=0;else awaySince=awaySince||Date.now();
 // after 10 seconds outside the app, only games are named; other programs are never shown
 if(!here&&Date.now()-awaySince>=10000){
  const what=game?'Playing '+game.name:'Running in the background';
  return what+(recOn?' • Recording':'');
 }
 if(recOn)return 'Recording the screen';
 return {'Aim Train':'In Aim Train',Edit:'Editing a crosshair',Library:'Browsing crosshairs',Files:'Watching clips',Cursor:'Changing the cursor',Resolution:'Changing the resolution',Home:'On the Home page'}[tab]||'In '+tab;
}
function presence(){
 if(!pipe)return;
 let activity;
 if(state.discord!==false){
  const user=state.username?String(state.username).slice(0,24):'',status=doing().slice(0,128);
  const assets={large_image:'logo5',large_text:'Crosshair Ggs'};
  if(game&&game.icon){assets.small_image=game.icon;assets.small_text=game.name.slice(0,128)}
  activity={details:user||status,state:user?status:undefined,timestamps:{start:started},assets,buttons:[{label:'Join Discord',url:INVITE}]};
 }
 const sig=JSON.stringify(activity||null);
 if(sig===sent)return;
 // Discord ignores updates that come too fast, so wait and send the newest one
 clearTimeout(later);const wait=sentAt+4000-Date.now();
 if(wait>0){later=setTimeout(presence,wait);return}
 sent=sig;sentAt=Date.now();
 pipe(1,{cmd:'SET_ACTIVITY',nonce:String(sentAt),args:{pid:process.pid,activity}});
}
function rpc(){
 if(!DISCORD_CLIENT_ID)return;
 const connect=i=>{
  let ok=false;
  const s=net.createConnection('\\\\?\\pipe\\discord-ipc-'+i);
  const out=(op,d)=>{const b=Buffer.from(JSON.stringify(d)),h=Buffer.alloc(8);h.writeInt32LE(op,0);h.writeInt32LE(b.length,4);s.write(Buffer.concat([h,b]))};
  s.on('connect',()=>{ok=true;out(0,{v:1,client_id:DISCORD_CLIENT_ID})});
  s.once('data',()=>{pipe=out;sent='';presence();
   // keep Discord's replies so a rejected status can be diagnosed
   s.on('data',b=>fs.writeFileSync(path.join(app.getPath('userData'),'discord-rpc.log'),b.subarray(8)))});
  s.on('error',()=>{});
  s.on('close',()=>(pipe=null,setTimeout(()=>connect(ok?0:(i+1)%10),ok||i===9?15000:100)));
 };
 connect(0);
}
let maxed=false;
const asAdmin=()=>{
 if(process.platform!=='win32'||!app.isPackaged)return;
 app.releaseSingleInstanceLock();
 require('child_process').execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop';Start-Process -FilePath '"+process.execPath.replace(/'/g,"''")+"' -Verb RunAs"],{windowsHide:true},e=>{if(e)app.requestSingleInstanceLock();else app.quit()});
};
const show=()=>{if(!maxed){maxed=true;win.maximize()}win.show();if(win.isMinimized())win.restore();win.focus()};
const splash=()=>new Promise(done=>{
 const s=new BrowserWindow({width:148,height:148,center:true,frame:false,resizable:false,movable:false,focusable:false,skipTaskbar:true,show:false,backgroundColor:'#000'});
 s.setAlwaysOnTop(true,'screen-saver');
 s.loadFile('splash.html').then(()=>{s.showInactive();s.moveTop();setTimeout(()=>{done();s.destroy()},4800)}).catch(()=>{s.destroy();done()});
});
// keep capture and encoding running smoothly behind a full-screen game
app.commandLine.appendSwitch('ignore-gpu-blocklist');
if(!app.requestSingleInstanceLock())app.quit();
else app.whenReady().then(()=>{
 file=path.join(app.getPath('userData'),'data.json');
 const fresh={v:7,visible:true,active:'1',aimMode:'off',list:[...presets(),...more(),...drops(),...mass(),...extra(),...bonus()],keys:{toggle:{k:UiohookKey.Z,alt:true,shift:true,label:'Alt + Shift + Z'},next:null,replay:{k:UiohookKey.F10,alt:true,ctrl:false,shift:false,label:'Alt + F10'},record:{k:UiohookKey.F9,alt:true,ctrl:false,shift:false,label:'Alt + F9'},macro:{k:UiohookKey.End,label:'End'},aim:{m:2,label:'Mouse 2'},fire:{m:1,label:'Mouse 1'}}};
 try{
  const read=f=>JSON.parse(fs.readFileSync(f));
  let old;try{old=read(file);fs.copyFileSync(file,file+'.bak')}catch{old=read(file+'.bak')}
  state={...fresh,...old,keys:{...fresh.keys,...old.keys}};
  if(old.v===2){state.v=3;state.list.push(...more())}
  if(!old.v){state.v=3;state.keys.aim=old.keys.aim||fresh.keys.aim;if(old.keys.aim)state.aimMode='hide';state.list=state.list.map(c=>({...base,...c}));state.list.push(...presets().filter(p=>!state.list.some(c=>c.id===p.id)),...more());delete state.user}
  if((old.v||1)<4){state.v=4;state.list.push(...drops())}
  if((old.v||1)<5){state.v=5;state.list.push(...mass())}
  if((old.v||1)<6){state.v=6;state.list.push(...extra())}
  if((old.v||1)<7){state.v=7;state.list.push(...bonus())}
 }catch{state=fresh}
 Menu.setApplicationMenu(null);nativeTheme.themeSource='dark';
 const icon=path.join(__dirname,'icon.png'),web={preload:path.join(__dirname,'preload.js')};
 win=new BrowserWindow({width:1150,height:760,minWidth:900,minHeight:600,show:false,frame:false,backgroundColor:'#000',icon,autoHideMenuBar:true,webPreferences:web});
 const b=screen.getPrimaryDisplay().bounds;
 const makeOverlay=()=>{
  over=new BrowserWindow({width:500,height:500,x:b.x+Math.round((b.width-500)/2),y:b.y+Math.round((b.height-500)/2),transparent:true,frame:false,focusable:false,skipTaskbar:true,resizable:false,hasShadow:false,webPreferences:{...web,backgroundThrottling:false}});
  over.setIgnoreMouseEvents(true);over.setAlwaysOnTop(true,'screen-saver');over.loadFile('overlay.html');
  // if something else closes the overlay while the app is running, open it again
  over.once('closed',()=>setTimeout(()=>{if(!quitting){makeOverlay();recenter()}},500));
 };
 makeOverlay();
 let shownOn=0;const pickDisplay=()=>state.screenMode==='primary'?screen.getPrimaryDisplay():screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
 const center=()=>{if(!over||over.isDestroyed())return;const d=pickDisplay(),b=d.bounds;shownOn=d.id;over.setBounds({x:b.x+Math.round((b.width-500)/2)+(state.offX||0),y:b.y+Math.round((b.height-500)/2)+(state.offY||0),width:500,height:500})};recenter=center;
 center();for(const ev of ['display-metrics-changed','display-added','display-removed'])screen.on(ev,center);
 // follow the screen the mouse is on, and stay above games that grab the top layer
 setInterval(()=>{if(over.isDestroyed())return;if(!over.isVisible())over.showInactive();if(pickDisplay().id!==shownOn)center();if(state.keepTop!==false&&!live.train){over.setAlwaysOnTop(true,'screen-saver');over.moveTop()}},1000);
 const ready=new Promise(r=>win.once('ready-to-show',r));
 (state.splash===false||state.startHidden?Promise.resolve():splash()).then(()=>ready).then(()=>{if(state.startHidden)return;win.setAlwaysOnTop(true);show();win.setAlwaysOnTop(false)});
 win.loadFile('index.html');
 win.on('close',e=>{if(!quitting){e.preventDefault();win.hide()}});
 tray=new Tray(nativeImage.createFromPath(icon).resize({width:32,height:32}));
 tray.setToolTip('Crosshair Ggs');
 tray.setContextMenu(Menu.buildFromTemplate([{label:'Open',click:show},{label:'Show / hide crosshair',click:()=>{state.visible=!state.visible;save()}},{label:'Restart as administrator (for game keys)',click:asAdmin},{type:'separator'},{label:'Quit',click:()=>app.quit()}]));
 tray.on('click',show);
 ipcMain.handle('get',()=>state);
 // how sure the recogniser must be: the microphone test tunes this to the person's own voice
 const need=()=>Math.max(35,Math.min(70,state.voiceLevel||45));
 voice=require('./voice')((phrase,sure,isClip)=>{
  logKey(`voice heard “${phrase}” ${sure}% (needs ${need()}%${isClip?'':', not a clip phrase'})`);
  // during a test only report what was heard, without saving
  if(Date.now()<voiceTest){
   if(!isClip)return tellVoice(`Heard something else (“${phrase}”). Say your phrase clearly.`);
   if(sure>=20)voiceScores[phrase]=Math.max(sure,voiceScores[phrase]||0);
   return tellVoice(`Heard “${phrase}” (${sure}% sure). Heard so far: ${Object.keys(voiceScores).length}.`);
  }
  if(!state.voiceOn||!state.replayOn||capture||!isClip)return;
  if(sure<need())return tellVoice(`Heard “${phrase}” but not clearly enough (${sure}%, needs ${need()}%). Not saved.`);
  tellVoice(`Heard “${phrase}” (${sure}%). Saving the clip.`);act('save','voice');
 },tellVoice);
 const endTest=()=>{
  voiceTest=0;const got=Object.values(voiceScores);
  if(got.length){state.voiceLevel=Math.max(35,Math.min(70,Math.min(...got)-10));save();tellVoice(`Tuned to your voice from ${got.length} phrase${got.length>1?'s':''}. Ready.`)}
  else{tellVoice('Nothing heard. Check the Windows default microphone and try again.');listen()}
 };
 ipcMain.on('voice-stop',()=>{if(!voiceTest)return;clearTimeout(testTimer);endTest();listen()});
 ipcMain.handle('voice-status',()=>voiceStatus);
 ipcMain.on('voice-test',()=>{voiceTest=Date.now()+30000;voiceScores={};tellVoice('Starting the microphone. Then say each phrase twice.');listen();
  clearTimeout(testTimer);testTimer=setTimeout(endTest,30500)});
 listen();
 ipcMain.on('set',(_,s)=>{const old=state,renamed=['username','discord'].some(k=>s[k]!==old[k]);const switched=['replayOn','voiceOn','gameMenu'].some(k=>s[k]!==old[k]);state=s;save(true);if(switched)write();if(renamed)presence()});
 ipcMain.on('capture',(_,a)=>capture=a);
 ipcMain.on('win',(_,a)=>{if(a==='min')win.minimize();else if(a==='close')win.close();else if(a==='max'){if(win.isFullScreen())win.setFullScreen(false);else if(win.isMaximized())win.unmaximize();else win.maximize()}else if(a==='quit')app.quit();else if(a==='admin')asAdmin();else if(a==='reset'){state=JSON.parse(JSON.stringify(fresh));write();save();presence()}else win.setFullScreen(!win.isFullScreen())});
 ipcMain.on('tab',(_,t)=>{tab=String(t).slice(0,30);presence()});
 ipcMain.on('rec-status',(_,on)=>{recOn=!!on;presence()});
 let away;for(const ev of ['show','hide','minimize','restore','focus','blur'])win.on(ev,()=>{presence();clearTimeout(away);away=setTimeout(presence,10500)});
 require('./gamewatch')((g,f)=>{if(g&&g.name!==game?.name)recorder.refresh?.();game=g;front=f;presence()});
 ipcMain.on('training',(_,v)=>setLive('train',v));
 ipcMain.on('discord',()=>shell.openExternal(INVITE));
 macros=require('./macro')(()=>state,()=>win,()=>!!capture);
 win.on('focus',()=>macros.stop());
 macros.sync();
 uIOhook.on('keydown',e=>down(e));uIOhook.on('mousedown',e=>down(e,true));
 uIOhook.on('keyup',e=>up(e));uIOhook.on('mouseup',e=>up(e,true));
 uIOhook.start();rpc();
 if(process.platform==='win32')require('child_process').execFile('net',['session'],{windowsHide:true},e=>logKey('started '+(e?'without':'with')+' administrator rights'));
 require('./cursor')(()=>state);
 require('./resolution')(()=>win);
 recorder=require('./recorder')(()=>state,()=>win);
 hotkeys();
 ipcMain.handle('login',(_,v)=>{if(typeof v==='boolean')app.setLoginItemSettings({openAtLogin:v});return app.getLoginItemSettings().openAtLogin});
 app.on('second-instance',show);
});
app.on('before-quit',()=>quitting=true);
app.on('will-quit',()=>{macros.quit();poller?.kill();if(state){write();uIOhook.stop()}});
