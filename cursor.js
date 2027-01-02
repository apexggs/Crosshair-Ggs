const {app,ipcMain,dialog,shell}=require('electron');
const fs=require('fs'),path=require('path'),{execFile}=require('child_process');
const NAMES=['Arrow','Help','AppStarting','Wait','Crosshair','IBeam','NWPen','No','SizeNS','SizeWE','SizeNWSE','SizeNESW','SizeAll','UpArrow','Hand','Pin','Person'];
const at=f=>path.join(app.getPath('userData'),f),q=s=>"'"+String(s).replace(/'/g,"''")+"'";
const KEY="'HKCU:\\Control Panel\\Cursors'";
const ps=script=>new Promise((ok,no)=>execFile('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from("$ErrorActionPreference='Stop';$ProgressPreference='SilentlyContinue';"+script,'utf16le').toString('base64')],{windowsHide:true},(e,out)=>e?no(e):ok(out)));
const REFRESH=`;Add-Type -Namespace W -Name U -MemberDefinition '[DllImport("user32.dll")] public static extern bool SystemParametersInfo(uint a,uint b,System.IntPtr c,uint d);';[void][W.U]::SystemParametersInfo(0x57,0,[IntPtr]::Zero,0)`;
const write=map=>ps(Object.entries(map).map(([n,v])=>`Set-ItemProperty -Path ${KEY} -Name ${q(n)} -Value ${q(v)} -Type ExpandString`).join(';')+REFRESH);
async function backup(){
 if(fs.existsSync(at('cursor-backup.json')))return;
 const out=await ps(`$k=Get-Item ${KEY};${[...NAMES,'CursorBaseSize'].map(n=>`'${n}='+$k.GetValue('${n}','','DoNotExpandEnvironmentNames')`).join(';')}`);
 fs.writeFileSync(at('cursor-backup.json'),JSON.stringify(Object.fromEntries(out.trim().split(/\r?\n/).map(l=>[l.slice(0,l.indexOf('=')),l.slice(l.indexOf('=')+1)]))));
}
const resize=n=>ps(`Add-Type -Namespace W -Name S -MemberDefinition '[DllImport("user32.dll")] public static extern bool SystemParametersInfo(uint a,uint b,System.IntPtr c,uint d);';[void][W.S]::SystemParametersInfo(0x2029,0,[IntPtr]${Math.round(n)},1)`);
async function restore(){
 if(!fs.existsSync(at('cursor-backup.json')))return;
 const {CursorBaseSize,...map}=JSON.parse(fs.readFileSync(at('cursor-backup.json')));
 await write(map);await resize(+CursorBaseSize||32);
}
function cur({rgba,size,hx,hy}){
 size=Math.round(size);if(!(size>=16&&size<=256)||rgba.length!==size*size*4)throw Error('Bad image');
 const mask=Math.ceil(size/32)*4*size,b=Buffer.alloc(62+size*size*4+mask),u=v=>Math.min(size-1,Math.max(0,Math.round(v)));
 b.writeUInt16LE(2,2);b.writeUInt16LE(1,4);b[6]=b[7]=size&255;b.writeUInt16LE(u(hx),10);b.writeUInt16LE(u(hy),12);b.writeUInt32LE(b.length-22,14);b.writeUInt32LE(22,18);
 b.writeUInt32LE(40,22);b.writeInt32LE(size,26);b.writeInt32LE(size*2,30);b.writeUInt16LE(1,34);b.writeUInt16LE(32,36);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const s=(y*size+x)*4,d=62+((size-1-y)*size+x)*4;b[d]=rgba[s+2];b[d+1]=rgba[s+1];b[d+2]=rgba[s];b[d+3]=rgba[s+3]}
 return b;
}
async function apply(states){
 const use=NAMES.filter(n=>states.includes(n));
 await backup();await restore();
 // a new file name each time makes Windows reload the image
 const old=fs.readdirSync(app.getPath('userData')).filter(f=>/^cursor-\d+\.cur$/.test(f)),file=at('cursor-'+Date.now()+'.cur');
 fs.copyFileSync(at('cursor.cur'),file);
 if(use.length)await write(Object.fromEntries(use.map(n=>[n,file])));
 if(use.length)await resize(fs.readFileSync(file)[6]||256);
 old.forEach(f=>fs.unlinkSync(at(f)));
 fs.writeFileSync(at('cursor-applied.json'),JSON.stringify(use));
}
module.exports=state=>{
 ipcMain.handle('cursor',async(_,action,d)=>{
  try{
   if(action==='settings'){await shell.openExternal('ms-settings:mousetouchpad');return ''}
   if(process.platform!=='win32')return 'Cursors work on Windows only.';
   if(action==='reset'){await restore();fs.rmSync(at('cursor-applied.json'),{force:true});return 'Default cursors restored.'}
   if(action==='save'){const r=await dialog.showSaveDialog({defaultPath:'crosshair.cur',filters:[{name:'Cursor',extensions:['cur']}]});if(r.canceled)return '';fs.writeFileSync(r.filePath,cur(d));return 'Cursor file saved.'}
   fs.writeFileSync(at('cursor.cur'),cur(d));await apply(d.states);return 'Cursor applied.';
  }catch(e){return 'Could not change the cursor: '+e.message.slice(0,200)}
 });
 if(process.platform==='win32'&&state().cursor?.onLaunch!==false&&fs.existsSync(at('cursor-applied.json')))apply(JSON.parse(fs.readFileSync(at('cursor-applied.json')))).catch(()=>{});
};
