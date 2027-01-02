const {app,BrowserWindow,screen,desktopCapturer}=require('electron');
const {spawn}=require('child_process');
const SKIP=/^(explorer|chrome|msedge|firefox|brave|opera|vlc|code|obs64|discord|steam|steamwebhelper|epicgameslauncher|riotclient.*|crosshair ggs|electron|searchhost|lockapp|applicationframehost)$/i;
const GAME=/^(valorant.*|cs2|fortniteclient.*|r5apex.*|cod.*hq|cod|gta5.*|robloxplayerbeta|minecraft.*|hd-player|tslgame|rainbowsix.*|overwatch|league of legends|dota2|rustclient|bloodstrike)$/i;
// prints the foreground window once a second
const WATCH=`$ErrorActionPreference='SilentlyContinue'
Add-Type 'using System;using System.Runtime.InteropServices;public class W{public struct R{public int L,T,Rt,B;}[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();[DllImport("user32.dll")]public static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out R r);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern int GetSystemMetrics(int i);}'
[void][W]::SetProcessDPIAware()
[Console]::OutputEncoding=[Text.Encoding]::UTF8
while(Get-Process -Id ${process.pid}){$h=[W]::GetForegroundWindow();$i=0;[void][W]::GetWindowThreadProcessId($h,[ref]$i);if($i -ne $last -or !$p.MainWindowTitle){$p=Get-Process -Id $i;$last=$i};$r=New-Object W+R;[void][W]::GetWindowRect($h,[ref]$r)
$j=(@{id=$i;name=$p.ProcessName;title=$p.MainWindowTitle;path=$p.Path;full=(($r.Rt-$r.L) -ge [W]::GetSystemMetrics(0)) -and (($r.B-$r.T) -ge [W]::GetSystemMetrics(1))}|ConvertTo-Json -Compress);if($j -ne $prev){[Console]::WriteLine($j);$prev=$j};Start-Sleep -Milliseconds 1500}`;
module.exports=state=>{
 let timer,seenPopup=false;const seen=new Set();
 const win=new BrowserWindow({width:400,height:280,show:false,transparent:true,frame:false,focusable:false,skipTaskbar:true,resizable:false,hasShadow:false,webPreferences:{backgroundThrottling:false}});
 win.setIgnoreMouseEvents(true);win.setContentProtection(true);// keep popups out of the clips
 const loaded=win.loadFile('toast.html');
 const show=(data,ms=3500)=>loaded.then(async()=>{
  const a=screen.getPrimaryDisplay().workArea;win.setPosition(a.x,a.y);
  // the window goes up first, so the sound is not heard before the card is visible
  win.setAlwaysOnTop(true,'screen-saver');win.showInactive();win.moveTop();
  await win.webContents.executeJavaScript(`show(${JSON.stringify(data)})`,true);
  clearTimeout(timer);timer=setTimeout(()=>win.hide(),ms);
 });
 const ready=async g=>{
  if(state().gameMenu===false||!state().replayOn)return;
  const k=state().keys,len=+(state().replayLen||30);
  let icon=g.path?await app.getFileIcon(g.path,{size:'large'}).then(i=>i.isEmpty()?'':i.toDataURL()).catch(()=>''):'';
  // anti-cheat can hide the exe path, so fall back to the window's own icon, then the app logo
  if(!icon)icon=await desktopCapturer.getSources({types:['window'],thumbnailSize:{width:0,height:0},fetchWindowIcons:true}).then(l=>{const i=l.find(s=>s.name===g.title)?.appIcon;return i&&!i.isEmpty()?i.toDataURL():''}).catch(()=>'');
  if(!state().replayOn)return;
  seenPopup=true;show({text:'Ready to clip',game:(g.title||g.name).slice(0,28),gicon:icon||'dragon.png',rows:[[k.replay?.label||'Not set',`Clip the last ${len<60?len+' seconds':len/60+' min'}`],[k.record?.label||'Not set','Start/stop recording']]},6000);
 };
 let ps=null;
 const watch=()=>{
  const child=ps=spawn('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(WATCH,'utf16le').toString('base64')],{windowsHide:true});
  let buf='';
  child.stdout.on('data',d=>{const lines=(buf+d).split('\n');buf=lines.pop();for(const l of lines){
   let g;try{g=JSON.parse(l)}catch{continue}
   if(child!==ps)return;
   if(!g.name||seen.has(g.id)||SKIP.test(g.name))continue;
   if(GAME.test(g.name)||/blood ?strike|minecraft/i.test(g.title||'')||/steamapps\\common|\\Riot Games\\|\\Epic Games\\/i.test(g.path||'')||(g.full&&!/\\Windows\\/i.test(g.path||''))){seen.add(g.id);setTimeout(()=>ready(g),500)}
  }});
  child.on('spawn',()=>{try{require('os').setPriority(child.pid,10)}catch{}});child.on('error',()=>{});
 };
 app.on('will-quit',()=>ps?.kill());
 show.sync=()=>{
  if(process.platform!=='win32')return;
  const wanted=!!state().replayOn&&state().gameMenu!==false;
  if(wanted&&!ps)watch();
  if(!wanted){ps?.kill();ps=null;if(seenPopup&&!win.isDestroyed()){seenPopup=false;clearTimeout(timer);win.hide()}}
 };
 return show;
};
