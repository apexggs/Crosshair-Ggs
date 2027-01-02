let ouiMode='replay',ouiApps=[],ouiOpen={over:true,apps:true},ouiScan=0;
const OTYPES=[['qwerty','QWERTY Keyboard + Mouse'],['full','QWERTY Keyboard + Mouse (Full)'],['arrows','Arrow Keys + Mouse'],['azerty','AZERTY Keyboard + Mouse']];
const SYSTEM=/^(ApplicationFrameHost|TextInputHost|svchost|explorer|nvcplui|SystemSettings|DCSHelper|ShellExperienceHost|Crosshair Ggs|electron)$/i;
const ouiTabs=()=>`<div class="acts" style="margin:0 0 12px">${[['replay','Instant Replay'],['rec','Recording']].map(([k,t])=>`<button class="${ouiMode===k?'on':''}" data-oui="mode" data-v="${k}">${t}</button>`).join('')}</div>`;
const ouiHead=(k,t,d,extra='')=>`<div class="acts" style="margin:0;justify-content:space-between;flex-wrap:nowrap"><div><b>${t}</b><br><small>${d}</small></div><div style="display:flex;gap:10px;align-items:center">${extra}<button data-oui="open" data-v="${k}">${ouiOpen[k]?'Hide':'Show'}</button></div></div>`;
function overlayTab(){
 queueMicrotask(ouiPreview);
 const p=ouiMode,pos=cfg(p+'Over'),type=cfg(p+'OverType'),on=pos!=='off';
 const corner=k=>`<div class="box" style="display:grid;gap:8px;align-content:end;min-height:150px">${pos===k?`<canvas data-kb="${type}" width="360" height="130" style="width:100%"></canvas>`:''}<div style="display:flex;gap:8px"><select data-oui="type" data-v="${k}" style="flex:1 1 0;width:0;min-width:0;text-overflow:ellipsis"><option value="">None</option>${OTYPES.map(([v,t])=>`<option value="${v}" ${pos===k&&type===v?'selected':''}>${t}</option>`).join('')}</select>${pos===k?`<select data-oui="size" style="width:104px;flex:none">${[['0.75','Small'],['1','Medium'],['1.35','Large']].map(([v,t])=>`<option value="${v}" ${cfg(p+'OverSize')===v?'selected':''}>${t}</option>`).join('')}</select>`:''}</div></div>`;
 return ouiTabs()+`<section class="box">${ouiHead('over','Video Overlays','Keyboard and mouse shown in your videos.',`<small>${on?'ON':'OFF'}</small><button class="switch ${on?'on':''}" data-oui="enable" role="switch" aria-checked="${on}" aria-label="Enable video overlays"><i></i></button>`)}
 ${ouiOpen.over?`<p><small>${on?'Preview of where the overlay sits in your recording.':'Overlay Disabled. Pick an overlay below to turn it on.'}</small></p><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px 60px">${['tl','tr','bl','br'].map(corner).join('')}</div>`:''}</section>`;
}
const ouiPreview=()=>document.querySelectorAll('[data-kb]').forEach(el=>{const t=el.dataset.kb,{w,h}=kbSize(t),u=Math.min(340/w,115/h),c=el.getContext('2d');c.clearRect(0,0,360,130);drawKeys(c,t,(360-u*w)/2,(130-u*h)/2,u,new Set(['W','ArrowUp','M1']))});
function audioTab(){
 const p=ouiMode,mode=cfg(p+'Audio'),saved=cfg(p+'Apps');
 if(Date.now()-ouiScan>4000){ouiScan=Date.now();api.apps().then(a=>{const n=JSON.stringify(a)!==JSON.stringify(ouiApps);ouiApps=Array.isArray(a)?a:[];if(n)render()})}
 const all=new Map(ouiApps.filter(a=>!SYSTEM.test(a.name)).map(a=>[a.name,a.icon]));Object.keys(saved).forEach(n=>all.has(n)||all.set(n,''));
 const rows=[...all].map(([n,icon])=>{const a=saved[n]||{on:false,vol:100};return `<div data-app="${esc(n)}" style="display:grid;grid-template-columns:20px 22px minmax(0,1fr) minmax(120px,260px) 44px;gap:10px;align-items:center;padding:8px 0;border-top:1px solid #1f1f1f"><input type="checkbox" data-oui="app" ${a.on?'checked':''}><span>${icon?`<img src="${esc(icon)}" width="18" height="18">`:''}</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(n)}</span><input type="range" min="0" max="150" value="${a.vol}" data-oui="app"><small>${a.vol}%</small></div>`}).join('');
 return ouiTabs()+`<section class="box">${ouiHead('apps','Audio Processes','Which sound goes into the video.',`<select data-oui="source"><option value="all">All PC sound</option><option value="apps" ${mode==='apps'?'selected':''}>Specific apps</option></select>`)}${ouiOpen.apps&&mode==='apps'?`<div style="margin-top:12px">${rows||'<small>Open apps appear here.</small>'}</div>`:''}</section>`;
}
const ouiSet=o=>{for(const k in o)S[ouiMode+k]=o[k];api.set(S);render()};
document.addEventListener('click',e=>{const t=e.target.closest('button[data-oui]');if(!t)return;const {oui:a,v}=t.dataset;
 if(a==='mode'){ouiMode=v;render()}else if(a==='open'){ouiOpen[v]=!ouiOpen[v];render()}else if(a==='enable')ouiSet({Over:cfg(ouiMode+'Over')==='off'?'bl':'off'})});
document.addEventListener('change',e=>{const t=e.target,a=t.dataset?.oui;if(!a)return;
 if(a==='type')ouiSet(t.value?{Over:t.dataset.v,OverType:t.value}:{Over:'off'});else if(a==='size')ouiSet({OverSize:t.value});else if(a==='source')ouiSet({Audio:t.value});
 else if(a==='app'){const r=t.closest('[data-app]'),[c,v]=r.querySelectorAll('input');ouiSet({Apps:{...cfg(ouiMode+'Apps'),[r.dataset.app]:{on:c.checked,vol:+v.value}}})}});
