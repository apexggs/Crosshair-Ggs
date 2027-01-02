const {app,ipcMain,screen}=require('electron');
const {execFile,execFileSync}=require('child_process');
const CS=`using System;using System.Runtime.InteropServices;using System.Collections.Generic;
public static class Disp{
 [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)]public struct DEVMODE{
  [MarshalAs(UnmanagedType.ByValTStr,SizeConst=32)]public string name;public ushort spec,driver,size,extra;public uint fields;public int x,y;public uint orientation,fixedOutput;
  public short color,duplex,yres,tt,collate;[MarshalAs(UnmanagedType.ByValTStr,SizeConst=32)]public string form;public ushort logPixels;public uint bpp,w,h,flags,hz,a,b,c,d,e,f,g,i;}
 [DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern bool EnumDisplaySettings(string dev,int n,ref DEVMODE m);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern int ChangeDisplaySettingsEx(string dev,ref DEVMODE m,IntPtr h,uint flags,IntPtr p);
 [DllImport("user32.dll",CharSet=CharSet.Unicode,EntryPoint="ChangeDisplaySettingsEx")]static extern int Restore(string dev,IntPtr m,IntPtr h,uint flags,IntPtr p);
 static DEVMODE New(){var m=new DEVMODE();m.size=(ushort)Marshal.SizeOf(typeof(DEVMODE));return m;}
 public static string Info(){var m=New();EnumDisplaySettings(null,-1,ref m);var cur=string.Format("{0},{1},{2}",m.w,m.h,m.hz);var all=new List<string>();
  for(int n=0;EnumDisplaySettings(null,n,ref m);n++){var s=string.Format("{0},{1},{2}",m.w,m.h,m.hz);if(m.bpp==32&&!all.Contains(s))all.Add(s);}
  return cur+"|"+string.Join(";",all.ToArray());}
 public static int Set(uint w,uint h,uint hz,uint fix){var m=New();EnumDisplaySettings(null,-1,ref m);m.w=w;m.h=h;m.hz=hz;m.fixedOutput=fix;m.fields=0x80000|0x100000|0x400000|0x20000000;
  int r=ChangeDisplaySettingsEx(null,ref m,IntPtr.Zero,0,IntPtr.Zero);if(r==0)return 0;
  m.fields&=~0x20000000u;r=ChangeDisplaySettingsEx(null,ref m,IntPtr.Zero,0,IntPtr.Zero);return r==0?1:r;}
 public static void Reset(){Restore(null,IntPtr.Zero,IntPtr.Zero,0,IntPtr.Zero);}
}`;
const args=cmd=>['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(`$ProgressPreference='SilentlyContinue';Add-Type -TypeDefinition @'\n${CS}\n'@\n${cmd}`,'utf16le').toString('base64')];
const ps=cmd=>new Promise((ok,no)=>execFile('powershell.exe',args(cmd),{windowsHide:true},(e,out)=>e?no(e):ok(out.trim())));
let timer,changed=false;
const off=async()=>{clearTimeout(timer);await ps('[Disp]::Reset()');changed=false};
module.exports=getUI=>{
 ipcMain.handle('res',async(_,a,d)=>{
  try{
   if(process.platform!=='win32')return {msg:'Windows only.'};
   if(a==='info'){const [cur,all]=(await ps('[Disp]::Info()')).split('|'),m=s=>{const [w,h,hz]=s.split(',').map(Number);return {w,h,hz}};return {cur:m(cur),modes:all.split(';').map(m),on:changed}}
   if(a==='keep'){clearTimeout(timer);return {}}
   if(a==='off'){await off();return {}}
   const [w,h,hz,fix]=[d.w,d.h,d.hz,d.fix].map(v=>Math.round(+v)||0);
   const r=+await ps(`[Disp]::Set(${w},${h},${hz},${fix})`);
   if(r!==0&&r!==1)return {msg:`Windows does not offer ${w}×${h} at ${hz} Hz. Create it once in your graphics driver’s control panel, then apply it here.`};
   changed=true;clearTimeout(timer);
   // go back by itself if the new mode is not confirmed (black screen safety)
   timer=setTimeout(()=>off().then(()=>{const u=getUI();if(u&&!u.isDestroyed())u.webContents.send('res-changed')}),15000);
   return {ok:true,msg:r===1?'Resolution changed, but the driver ignored the scaling choice. Set it in your graphics control panel.':''};
  }catch(e){return {msg:'Could not change the display: '+e.message.slice(0,150)}}
 });
 for(const ev of ['display-metrics-changed'])screen.on(ev,()=>{const u=getUI();if(u&&!u.isDestroyed())u.webContents.send('res-changed')});
 app.on('will-quit',()=>{if(changed)try{execFileSync('powershell.exe',args('[Disp]::Reset()'),{windowsHide:true})}catch{}});
};
