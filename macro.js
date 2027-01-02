// Macros: one key or mouse button (the trigger) presses other keys and buttons.
const {spawn}=require('child_process'),fs=require('fs'),path=require('path');
const KEYS=require('./keys');
const MODS={Shift:160,ShiftRight:161,Ctrl:162,CtrlRight:163,Alt:164,AltRight:165,Meta:91,MetaRight:92,Escape:27};
const EXTENDED=new Set(['CtrlRight','AltRight','Meta','MetaRight','Insert','Delete','Home','End','PageUp','PageDown','ArrowLeft','ArrowUp','ArrowRight','ArrowDown','NumpadDivide','NumpadEnter','NumLock','PrintScreen']);
const vk=n=>MODS[n]??KEYS[n]?.[0];
const supported=n=>vk(n)!==undefined;
const idOf=b=>b.m?'m'+b.m:'k'+b.k;
const clamp=(v,min,max,def)=>Number.isFinite(+v)?Math.max(min,Math.min(max,+v)):def;

// the timing and the rules, kept apart from Windows so they can be tested
const parts=m=>[m.trigger,m.trigger2].filter(Boolean);
function engine(getState,send,allowed,log=()=>{}){
 const running=new Map(),pressed=new Map(),expected=new Map();
 // what was just sent, so the same event coming back from the key hook is not taken for the person's
 const emit=(b,down)=>{const k=(down?'d':'u')+idOf(b);expected.set(k,[...(expected.get(k)||[]),Date.now()]);send(b,down)};
 const isOwn=(id,down)=>{const k=(down?'d':'u')+id,l=(expected.get(k)||[]).filter(t=>Date.now()-t<1000),own=l.length>0;l.shift();expected.set(k,l);return own};
 function start(m){
  const keys=m.keys||[];if(!keys.length)return;
  const r={alive:true,held:new Set()};running.set(m.id,r);log(`start "${m.name}" ${m.action} ${m.start} press=${m.hold} release=${m.gap} timer=${m.timer}`);
  const key=(b,down)=>{if(!r.alive)return;down?r.held.add(b):r.held.delete(b);emit(b,down)};
  const sleep=ms=>new Promise(done=>{r.wake=done;r.timer=setTimeout(done,ms)});
  r.stop=(why='finished')=>{if(!r.alive)return;log(`stop "${m.name}": ${why}`);for(const b of r.held)emit(b,false);r.held.clear();r.alive=false;clearTimeout(r.timer);clearTimeout(r.end);r.wake?.();running.delete(m.id)};
  const hold=clamp(m.hold,10,60000,50),gap=clamp(m.gap,10,60000,50),limit=clamp(m.timer,0,3600,0);
  const groups=m.order==='sequence'&&m.action!=='hold'?keys.map(b=>[b]):[keys];
  if(m.action!=='tap'&&limit)r.end=setTimeout(()=>r.stop('timer ended'),limit*1000);
  if(m.action==='hold'){for(const b of keys)key(b,true);return}
  (async()=>{
   do{for(const g of groups){
     for(const b of g)key(b,true);await sleep(hold);if(!r.alive)return;
     for(const b of g)key(b,false);await sleep(gap);if(!r.alive)return;
   }}while(m.action==='repeat');
   r.stop();
  })();
 }
 // macros whose trigger includes this key, with all of the trigger's keys now down; two keys win over one
 const matching=id=>{const l=(getState().macros||[]).filter(m=>m.on!==false&&m.trigger&&parts(m).some(b=>idOf(b)===id)&&parts(m).every(b=>pressed.has(idOf(b)))),most=Math.max(0,...l.map(m=>parts(m).length));return l.filter(m=>parts(m).length===most)};
 const stop=why=>{for(const r of [...running.values()])r.stop(why)};
 return {stop,running,
  // returns true when the event is one this engine sent
  down(b){
   const id=idOf(b);if(isOwn(id,true))return true;
   // a keyboard key that is held down repeats itself: act on the first press only.
   // A mouse button never repeats, so a new press always counts, even if a release was missed
   const repeat=!b.m&&Date.now()-(pressed.get(id)||0)<1500;pressed.set(id,Date.now());
   if(repeat||!getState().macroOn||!allowed())return false;
   for(const m of matching(id)){const r=running.get(m.id);
    if(!r)start(m);else if(m.action!=='tap'){r.stop('trigger pressed again');if(m.start!=='toggle')start(m)}}
   return false;
  },
  up(b){
   const id=idOf(b);if(isOwn(id,false))return true;
   pressed.delete(id);
   for(const m of getState().macros||[])if(m.action!=='tap'&&m.start!=='toggle'&&parts(m).some(t=>idOf(t)===id))running.get(m.id)?.stop('trigger released');
   return false;
  }};
}

// sends the input with SendInput, using scan codes because many games ignore anything else
const CS=`using System;using System.Collections.Generic;using System.Runtime.InteropServices;
public static class Macro{
 [StructLayout(LayoutKind.Sequential)]public struct MI{public int dx,dy;public uint data,flags,time;public IntPtr extra;}
 [StructLayout(LayoutKind.Sequential)]public struct KI{public ushort vk,scan;public uint flags,time;public IntPtr extra;}
 [StructLayout(LayoutKind.Explicit)]public struct U{[FieldOffset(0)]public MI mi;[FieldOffset(0)]public KI ki;}
 [StructLayout(LayoutKind.Sequential)]public struct INPUT{public uint type;public U u;}
 [DllImport("user32.dll")]static extern uint SendInput(uint n,INPUT[] i,int size);
 [DllImport("user32.dll")]static extern uint MapVirtualKey(uint code,uint type);
 static void Send(INPUT i){SendInput(1,new INPUT[]{i},Marshal.SizeOf(typeof(INPUT)));}
 static void Key(ushort vk,bool ext,bool down){var i=new INPUT();i.type=1;ushort scan=(ushort)MapVirtualKey(vk,0);
  i.u.ki.scan=scan;if(scan==0)i.u.ki.vk=vk;i.u.ki.flags=(uint)((scan!=0?8:0)|(ext?1:0)|(down?0:2));Send(i);}
 static void Mouse(int b,bool down){var i=new INPUT();i.type=0;
  i.u.mi.flags=(uint)(b==1?(down?2:4):b==2?(down?8:16):b==3?(down?32:64):(down?128:256));if(b>3)i.u.mi.data=(uint)(b-3);Send(i);}
 static void Do(string[] p,bool down){if(p[0]=="k")Key(ushort.Parse(p[1]),p[2]=="1",down);else Mouse(int.Parse(p[1]),down);}
 public static void Run(){var held=new Dictionary<string,string[]>();string line;Console.WriteLine("ready");Console.Out.Flush();
  while((line=Console.In.ReadLine())!=null){var p=line.Split(' ');if(p.Length<3)continue;bool down=p[p.Length-1]=="1";var id=p[0]+p[1];
   Do(p,down);if(down)held[id]=p;else held.Remove(id);}
  // the app has closed: let go of anything still held down
  foreach(var p in held.Values)Do(p,false);}
}`;
const line=(b,down)=>(b.m?`m ${b.m}`:`k ${vk(b.n)} ${EXTENDED.has(b.n)?1:0}`)+` ${down?1:0}\n`;

module.exports=(getState,getUI,busy)=>{
 let ps=null,ready=false,status='',sig='';
 const tell=t=>{status=t;const u=getUI();if(u&&!u.isDestroyed())u.webContents.send('macro-status',t)};
 // what started and stopped each macro, and any error from the helper
 const log=t=>{try{const f=path.join(require('electron').app.getPath('userData'),'macro.log');if(fs.existsSync(f)&&fs.statSync(f).size>200000)fs.unlinkSync(f);fs.appendFileSync(f,new Date().toISOString()+' '+t+'\n')}catch{}};
 const core=engine(getState,(b,down)=>ps?.stdin.write(line(b,down)),()=>{const u=getUI();return ready&&!busy()&&!(u&&!u.isDestroyed()&&u.isFocused())},log);
 const close=()=>{core.stop('macros closed');ps?.stdin.end();ps=null;ready=false};
 function open(){
  if(process.platform!=='win32')return tell('Macros work on Windows only.');
  tell('Starting…');
  const script=`$ProgressPreference='SilentlyContinue'\nAdd-Type -TypeDefinition @'\n${CS}\n'@\n[Macro]::Run()`;
  const child=ps=spawn('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{windowsHide:true});
  child.stdout.on('data',d=>{if(child===ps&&String(d).includes('ready')){ready=true;tell('Ready');log('helper ready')}});
  child.stderr.on('data',d=>log('helper error: '+String(d).slice(0,400)));child.stdin.on('error',()=>{});
  const gone=()=>{if(child!==ps)return;ps=null;ready=false;core.stop('helper stopped');log('helper stopped');tell('The macro helper stopped. Turn macros off and on again.')};
  child.on('error',gone);child.on('exit',gone);
 }
 ipcMain().handle('macro-status',()=>status);
 const event=(e,mouse)=>mouse?{m:e.button}:{k:e.keycode};
 return {
  down:(e,mouse)=>core.down(event(e,mouse)),
  up:(e,mouse)=>core.up(event(e,mouse)),
  stop:()=>core.stop('Crosshair Ggs window came to the front'),
  // called after every settings change
  sync(){
   const s=getState(),next=JSON.stringify([!!s.macroOn,s.macros||[]]);if(next===sig)return;sig=next;
   core.stop('settings changed');
   const wanted=!!s.macroOn&&(s.macros||[]).length>0;
   if(wanted&&!ps)open();
   if(!wanted){close();tell('')}
  },
  quit:close};
};
const ipcMain=()=>require('electron').ipcMain;
module.exports.engine=engine;module.exports.supported=supported;module.exports.line=line;module.exports.CS=CS;
