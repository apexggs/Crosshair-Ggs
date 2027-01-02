const {app,ipcMain}=require('electron');
const {spawn,execFile}=require('child_process'),path=require('path');
const EXE=path.join(app.isPackaged?process.resourcesPath:__dirname,'bin','CrosshairAudio.exe');
const list=()=>new Promise(ok=>execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',"[Console]::OutputEncoding=[Text.Encoding]::UTF8;ConvertTo-Json -Compress @(Get-Process|?{$_.MainWindowHandle -ne 0}|%{@{id=$_.Id;name=$_.ProcessName;title=$_.MainWindowTitle;path=$_.Path}})"],{windowsHide:true},(e,out)=>{try{ok(JSON.parse(out))}catch{ok([])}}));
module.exports=page=>{
 let wanted=[],timer;const running=new Map();
 const scan=async()=>{
  const all=wanted.length?await list():[],live=new Map(all.filter(p=>wanted.includes(p.name)).map(p=>[p.id,p.name]));
  for(const [id,c] of running)if(!live.has(id)){c.kill();running.delete(id)}
  for(const [id,name] of live){
   if(running.has(id))continue;
   // 48 kHz, 16-bit, stereo PCM of this process and its children
   const c=spawn(EXE,[String(id)],{windowsHide:true});running.set(id,c);let rest=Buffer.alloc(0);
   c.stdout.on('data',d=>{const b=Buffer.concat([rest,d]),n=b.length&~3;rest=b.subarray(n);if(n&&!page.isDestroyed())page.webContents.send('rec-pcm',name,id,b.subarray(0,n))});
   c.on('error',()=>{});c.on('exit',()=>running.delete(id));
  }
 };
 ipcMain.on('rec-apps',(_,names)=>{wanted=names;clearInterval(timer);if(names.length)timer=setInterval(scan,4000);scan()});
 app.on('will-quit',()=>running.forEach(c=>c.kill()));
 return async()=>Promise.all((await list()).map(async p=>({name:p.name,icon:p.path?await app.getFileIcon(p.path).then(i=>i.toDataURL()).catch(()=>''):''})));
};
