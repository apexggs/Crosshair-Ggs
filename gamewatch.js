// Finds a running game (also when it is in the background) and its logo for Discord.
// Names and logos come from Discord's own public list of detectable games.
const {app}=require('electron');
const {spawn}=require('child_process'),fs=require('fs'),path=require('path');
const URL_='https://discord.com/api/v9/applications/detectable';
const GENERIC=/^(game|launcher|app|client|setup|start|main|play|java|javaw|python|node|electron)\.exe$/;
const SCRIPT=`$ErrorActionPreference='SilentlyContinue'
[Console]::OutputEncoding=[Text.Encoding]::UTF8
Add-Type 'using System;using System.Runtime.InteropServices;public struct R{public int L,T,Rr,B;}public class W{[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();[DllImport("user32.dll")]public static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out R r);[DllImport("user32.dll")]public static extern int GetSystemMetrics(int i);}'
while(Get-Process -Id ${process.pid}){
$h=[W]::GetForegroundWindow();$id=0;[void][W]::GetWindowThreadProcessId($h,[ref]$id);$r=New-Object R;[void][W]::GetWindowRect($h,[ref]$r)
$f=Get-Process -Id $id;$fg=$null
if($f -and $id -ne ${process.pid} -and $f.ProcessName -notmatch '^(explorer|LockApp|SearchHost|SearchApp|ShellExperienceHost|StartMenuExperienceHost|ApplicationFrameHost)$'){$fg=@{name=$f.ProcessName;path=$f.Path;title=$f.MainModule.FileVersionInfo.FileDescription;full=(($r.Rr-$r.L) -ge [W]::GetSystemMetrics(0) -and ($r.B-$r.T) -ge [W]::GetSystemMetrics(1))}}
[Console]::WriteLine((ConvertTo-Json -Compress -Depth 4 @{fg=$fg;procs=@(Get-Process|?{$_.MainWindowHandle -ne 0}|%{@{name=$_.ProcessName;path=$_.Path;mc=($_.ProcessName -eq 'javaw' -and $_.MainWindowTitle -like 'Minecraft*')}})}))
Start-Sleep -Seconds 5}`;

// Steam keeps the id of every installed game in a small file, which also gives its picture
function steamIcon(exe){
 const m=String(exe||'').match(/^(.*\\steamapps)\\common\\([^\\]+)\\/i);if(!m)return '';
 try{for(const f of fs.readdirSync(m[1])){if(!/^appmanifest_\d+\.acf$/i.test(f))continue;
  const t=fs.readFileSync(path.join(m[1],f),'utf8'),dir=t.match(/"installdir"\s+"([^"]*)"/i);
  if(dir&&dir[1].toLowerCase()===m[2].toLowerCase())return `https://cdn.cloudflare.steamstatic.com/steam/apps/${f.match(/\d+/)[0]}/header.jpg`}}catch{}
 return '';
}

function index(list){
 const map=new Map();
 for(const g of list)for(const x of g.executables||[]){
  if(x.os!=='win32'||x.is_launcher)continue;
  const exe=String(x.name).toLowerCase().replace(/^>/,''),base=exe.split('/').pop();
  if(!exe.includes('/')&&GENERIC.test(base))continue;
  if(!map.has(base))map.set(base,[]);
  map.get(base).push({exe,name:g.name,icon:(g.icon_hash||g.icon)?`https://cdn.discordapp.com/app-icons/${g.id}/${g.icon_hash||g.icon}.png?size=512`:''});
 }
 return map;
}
// programs that are sold on Steam or listed, but are not games
const NOT_GAME=/wallpaper.?engine|steamworks|soundpad|lossless.?scaling|obs.?studio|blender|steamvr|crosshair|aseprite|borderless.?gaming|vtube|rivatuner|afterburner|3dmark|source.?filmmaker|krita|godot/i;
// common games, also found when the list could not be downloaded
const KNOWN={'valorant-win64-shipping':'VALORANT',cs2:'Counter-Strike 2','fortniteclient-win64-shipping':'Fortnite',gta5:'Grand Theft Auto V',gta5_enhanced:'Grand Theft Auto V',robloxplayerbeta:'Roblox',r5apex:'Apex Legends',r5apex_dx12:'Apex Legends',rainbowsix:'Rainbow Six Siege','league of legends':'League of Legends',dota2:'Dota 2',rustclient:'Rust',tslgame:'PUBG: BATTLEGROUNDS',overwatch:'Overwatch',cod:'Call of Duty'};
function find(map,procs){
 for(const p of procs){
  if(p.mc)return {name:'Minecraft',icon:''};
  const full=String(p.path||'').replace(/\\/g,'/').toLowerCase(),base=String(p.name).toLowerCase()+'.exe';
  if(full.includes('/windows/'))continue;
  const all=map.get(base)||[];
  // an entry with a folder must match the folder too
  // anti-cheat can hide the path: then the file name alone has to do
  const hit=full?all.find(e=>e.exe.includes('/')&&full.endsWith('/'+e.exe))||all.find(e=>!e.exe.includes('/')):!GENERIC.test(base)&&all[0];
  if(hit&&!NOT_GAME.test(hit.name))return {name:hit.name,icon:hit.icon||steamIcon(p.path)};
  const known=KNOWN[String(p.name).toLowerCase()];
  if(known)return {name:known,icon:steamIcon(p.path)};
  // Steam game that is not in the list: use its folder name, without a logo
  const steam=String(p.path||'').match(/steamapps\\common\\([^\\]+)\\/i);
  if(steam&&!NOT_GAME.test(steam[1]))return {name:steam[1],icon:steamIcon(p.path)};
 }
 return null;
}
module.exports=onChange=>{
 if(process.platform!=='win32')return;
 let map=new Map(),last='null';
 const cache=path.join(app.getPath('userData'),'games.json');
 const read=()=>{try{map=index(JSON.parse(fs.readFileSync(cache)))}catch{}};
 read();
 let old=true;try{old=Date.now()-fs.statSync(cache).mtimeMs>7*864e5}catch{}
 if(old)fetch(URL_).then(r=>r.ok?r.text():Promise.reject(Error('HTTP '+r.status))).then(t=>{JSON.parse(t);fs.writeFileSync(cache,t);read()}).catch(e=>{try{fs.appendFileSync(path.join(app.getPath('userData'),'games.log'),new Date().toISOString()+' game list: '+e.message+'\n')}catch{}});
 const ps=spawn('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(SCRIPT,'utf16le').toString('base64')],{windowsHide:true});
 let buf='';
 ps.stdout.on('data',d=>{const lines=(buf+d).split('\n');buf=lines.pop();for(const l of lines){
  let d;try{d=JSON.parse(l)}catch{continue}
  const g=find(map,[].concat(d.fg||[],d.procs||[])),f=d.fg;
  // the program in front, by its product name (never its window title, which can be private)
  const front=f?{name:String(f.title||f.name).trim().slice(0,60),full:!!f.full}:null;
  const sig=JSON.stringify([g,front]);
  if(sig!==last){last=sig;onChange(g,front)}
 }});
 ps.on('spawn',()=>{try{require('os').setPriority(ps.pid,10)}catch{}});ps.on('error',()=>{});app.on('will-quit',()=>ps.kill());
};
module.exports.index=index;module.exports.find=find;
