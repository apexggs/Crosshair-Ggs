const {contextBridge,ipcRenderer:r}=require('electron');
const on=c=>f=>r.on(c,(_,d)=>f(d));
contextBridge.exposeInMainWorld('api',{get:()=>r.invoke('get'),set:s=>r.send('set',s),capture:a=>r.send('capture',a),discord:()=>r.send('discord'),win:a=>r.send('win',a),training:v=>r.send('training',v),cursor:(a,d)=>r.invoke('cursor',a,d),login:v=>r.invoke('login',v),on:on('state'),live:on('live')});
