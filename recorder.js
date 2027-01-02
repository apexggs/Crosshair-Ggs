const {app,BrowserWindow,ipcMain,desktopCapturer,screen,shell,dialog}=require('electron');
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const DEF={replayAudio:'all',replayApps:{},replayOver:'off',replayOverType:'qwerty',recOverType:'qwerty',replayOverSize:'1',recAudio:'all',recApps:{},recOver:'off',recOverSize:'1',replayOn:false,replayLen:'30',replayRes:'1080',replayFps:'60',replayQ:'high',recRes:'1080',recFps:'60',recQ:'high',replaySys:true,replayMic:false,replayMicName:'',recSys:true,recMic:false,recMicName:'',recDir:'',replayStretch:false,recStretch:false};
module.exports=(state,getUI)=>{
 const apps=require('./appaudio');
 const popup=require('./popup')(state);
 let page,ready=false,recording=false,quitAfter=false,sent='',next=0;const open=new Map();
 const cfg=()=>Object.fromEntries(Object.keys(DEF).map(k=>[k,state()[k]??DEF[k]]));
 const dir=()=>{const d=cfg().recDir||path.join(app.getPath('videos'),'Crosshair Ggs');fs.mkdirSync(d,{recursive:true});return d};
 // kept so that a key that "does nothing" in a game can be traced afterwards
 const log=t=>{try{fs.appendFileSync(path.join(app.getPath('userData'),'recorder.log'),new Date().toISOString()+' '+t+'\n')}catch{}};
 const note=(text,icon='',sound=false)=>(log(text),popup({text,icon,sound:sound&&state().clipSound!==false}));
 const ui=(c,d)=>{const w=getUI();if(w&&!w.isDestroyed())w.webContents.send(c,d)};
 const alive=()=>ready&&!page.isDestroyed();
 const cmd=c=>{log('key: '+c+(alive()?'':' (recorder not ready)'));if(alive())page.webContents.send('rec-cmd',c)};
 const sync=()=>{popup.sync();const s=JSON.stringify(cfg());if(alive()&&s!==sent){sent=s;page.webContents.send('rec-cfg',cfg())}};
 page=new BrowserWindow({show:false,webPreferences:{preload:path.join(__dirname,'recpreload.js'),backgroundThrottling:false}});
 const list=apps(page);ipcMain.handle('rec-list',list);
 page.loadFile('recorder.html').then(()=>{ready=true;sync()});
 ipcMain.handle('rec-source',async()=>{const id=String(screen.getPrimaryDisplay().id),all=await desktopCapturer.getSources({types:['screen'],thumbnailSize:{width:0,height:0}});return (all.find(s=>s.display_id===id)||all[0]).id});
 ipcMain.handle('rec-open',(_,kind)=>{const t=new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,19).replace('T',' ').replace(/:/g,'-');const base=path.join(dir(),`Crosshair Ggs ${kind} ${t}`);let file=base+'.mp4';for(let n=2;fs.existsSync(file);n++)file=`${base} (${n}).mp4`;open.set(++next,{fd:fs.openSync(file,'w'),file,kind});return next});
 ipcMain.on('rec-write',(_,id,data,pos)=>{const f=open.get(id);if(f)try{fs.writeSync(f.fd,data,0,data.length,pos)}catch(e){note('Could not write the video: '+e.message)}});
 ipcMain.on('rec-close',(_,id,secs)=>{const f=open.get(id);if(!f)return;fs.closeSync(f.fd);open.delete(id);if(f.kind==='Replay')note('Saved the last '+(secs<60?secs+'s':Math.floor(secs/60)+'m'+(secs%60?' '+secs%60+'s':'')),'✂',true);else note('Recording saved','■',true);ui('rec-files')});
 ipcMain.on('rec-status',(_,on)=>{recording=on;ui('rec-status',on);if(on)note('Recording started','●',true);if(!on&&quitAfter)app.quit()});
 ipcMain.on('rec-note',(_,t)=>note(t));
 ipcMain.handle('rec',async(_,a,name)=>{
  if(a==='toggle'||a==='save')return cmd(a);
  if(a==='status')return {recording,dir:dir()};
  if(a==='folder')return shell.openPath(dir());
  if(a==='pick'){const r=await dialog.showOpenDialog({properties:['openDirectory','createDirectory']});return r.canceled?'':r.filePaths[0]}
  const d=dir();
  if(a==='list')return fs.readdirSync(d).filter(n=>n.endsWith('.mp4')).map(n=>{const s=fs.statSync(path.join(d,n));return {name:n,size:s.size,time:s.mtimeMs,url:pathToFileURL(path.join(d,n)).href}}).sort((a,b)=>b.time-a.time);
  const file=path.join(d,path.basename(String(name)));
  if(a==='play')return shell.openPath(file);
  if(a==='show')return shell.showItemInFolder(file);
  if(a==='delete')return shell.trashItem(file);
 });
 // finish an active recording before quitting, or the MP4 is unplayable
 app.on('before-quit',e=>{if(recording&&!quitAfter){e.preventDefault();quitAfter=true;cmd('toggle')}});
 let soon;const refresh=()=>{clearTimeout(soon);soon=setTimeout(()=>cmd('refresh'),8000)};
 screen.on('display-metrics-changed',refresh);
 const input=(k,on)=>{const c=cfg();if(alive()&&(c.replayOver!=='off'||c.recOver!=='off'))page.webContents.send('rec-key',k,on)};
 return {sync,cmd,refresh,input};
};
