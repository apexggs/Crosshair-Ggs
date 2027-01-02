// The Macro page. Uses the same rows, switches and menus as Settings and Resolution.
let macroMsg='',macroOpen=null;
const MACRO_NUM={hold:[10,60000],gap:[10,60000],timer:[0,3600]};
const macroNew=()=>({id:String(Date.now()),name:'Macro '+((S.macros||[]).length+1),on:true,trigger:null,trigger2:null,keys:[],action:'repeat',start:'held',order:'together',hold:50,gap:50,timer:0});
const macroTrigger=m=>[m.trigger,m.trigger2].filter(Boolean).map(b=>b.label).join(' + ');
const macroText=m=>{
 if(!m.trigger)return 'Set a trigger key to use this macro.';
 if(!m.keys.length)return 'Add at least one key to press.';
 const keys=m.keys.map(k=>k.label).join(m.order==='sequence'&&m.action!=='hold'?' → ':' + ');
 if(m.action==='tap')return `Press ${macroTrigger(m)} → ${keys} is pressed once.`;
 const when=m.start==='toggle'?`Press ${macroTrigger(m)} to start, press it again to stop`:`While you hold ${macroTrigger(m)}`;
 const what=m.action==='hold'?`${keys} stays held down`:`${keys} is pressed for ${m.hold} ms, released for ${m.gap} ms, again and again`;
 return `${when} → ${what}${+m.timer?`, for ${m.timer} s at most`:''}.`;
};
const macroNum=(m,k,unit)=>`<input type="number" data-mf="${m.id}|${k}" min="${MACRO_NUM[k][0]}" max="${MACRO_NUM[k][1]}" step="${k==='timer'?'any':1}" value="${m[k]}" aria-label="${k}"><span class="m">${unit}</span>`;
const macroCap=(m,part,text)=>`<button data-mcap="${m.id}|${part}">${wait===`macro:${m.id}|${part}`?'Press now… (Esc cancels)':text}</button>`;
const macroMenu=(m,k,options)=>dd('m',`${m.id}:${k}`,options,m[k]);
// closed: one line with the name and its switch. Open: the same line with every setting under it
function macroCard(m){
 const open=m.id===macroOpen;
 const head=`<div class="srow mhead" data-mopen="${m.id}"><button class="mchev" data-mopen="${m.id}" aria-expanded="${open}" aria-label="${open?'Close':'Open'} ${esc(m.name)}">${open?'▴':'▾'}</button><div class="stx"><b id="mn${m.id}">${esc(m.name)}</b><small id="mt${m.id}">${esc(macroText(m))}</small></div><div class="sctl"><button class="switch ${m.on?'on':''}" data-mon="${m.id}" role="switch" aria-checked="${!!m.on}" aria-label="Macro on or off"><i></i></button></div></div>`;
 if(!open)return `<div class="card2 mcard">${head}</div>`;
 const chips=m.keys.map((k,i)=>`<button data-mdel="${m.id}|${i}" title="Remove" aria-label="Remove ${esc(k.label)}">${esc(k.label)} ×</button>`).join('');
 const rows=[
  row('pad','Name','What you want to call this macro.',`<input data-mf="${m.id}|name" value="${esc(m.name)}" maxlength="30" aria-label="Macro name">`),
  row('key','Trigger key','One key, or two together: hold the first and press the second.',macroCap(m,'on',esc(macroTrigger(m)||'Not set'))+(m.trigger?`<button data-mclear="${m.id}" title="Clear trigger" aria-label="Clear trigger">×</button>`:'')),
  row('key','Keys to press','Add as many as you want: keyboard keys or mouse buttons.',`<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;max-width:420px">${chips}${macroCap(m,'add','＋ Add key')}</div>`),
  row('spark','What happens','Press once, keep held down, or press and release over and over.',macroMenu(m,'action',[['tap','Press once'],['hold','Keep held down'],['repeat','Press and release, repeat']]))];
 if(m.keys.length>1&&m.action!=='hold')rows.push(row('move','Order','Press the keys at the same moment or one by one.',macroMenu(m,'order',[['together','All together'],['sequence','One after another']])));
 if(m.action!=='tap')rows.push(row('power','How it starts and stops','Hold the trigger, or press it once to start and again to stop.',macroMenu(m,'start',[['held','While trigger is held'],['toggle','Press to start / stop']])));
 if(m.action!=='hold')rows.push(row('reset','Press time','How long each press stays down.',macroNum(m,'hold','ms')));
 if(m.action!=='hold')rows.push(row('reset','Release time','The wait before the next press. 1000 ms = 1 second.',macroNum(m,'gap','ms')));
 if(m.action!=='tap')rows.push(row('eye','Timer','Stops by itself after this time. 0 = no limit.',macroNum(m,'timer','s')));
 rows.push(row('exit','Delete macro','Removes this macro.',`<button class="danger" data-mremove="${m.id}">Delete</button>`));
 return `<div class="card2 mcard open">${head}<div class="mbody">${rows.join('')}</div></div>`;
}
function macroPage(){
 const list=S.macros||[];
 return `<h3 class="sh">Macros</h3><div class="card2">${[
  row('power','Macros',`Turn every macro on or off. ${macroMsg?esc(macroMsg):'Macros do not run while this window is in front.'}`,tg('macroOn')),
  row('key','On / off key','Switch macros on or off from inside a game.',`<button data-bind="macro">${wait==='macro'?'Press now…':esc(S.keys.macro?.label||'Not set')}</button>`)].join('')}</div>
 <div class="acts" style="margin:24px 0 10px"><div><h3>My macros</h3></div><button class="on" data-mnew="1">＋ New macro</button></div>
 ${list.map(macroCard).join('')||'<p class="m">No macros yet. Press “New macro” to make your first one.</p>'}
 <p class="m">Some games and anti-cheat systems ban macros. Check your game’s rules before you use one online.</p>`;
}
const macroById=id=>(S.macros||[]).find(m=>m.id===id);
document.head.insertAdjacentHTML('beforeend',`<style>.mcard{margin-bottom:8px}.mhead{cursor:pointer;padding:10px 18px}.mhead:hover{background:#151515}.mchev{width:34px;height:34px;padding:0;flex:none}.mbody{border-top:1px solid #262626;background:#0b0b0b;animation:mopen .18s ease-out}@keyframes mopen{from{opacity:0;transform:translateY(-6px)}}</style>`);
document.addEventListener('click',e=>{
 const d=e.target.closest('button,.mhead')?.dataset;if(!d)return;
 if(d.mnew){const m=macroNew();macroOpen=m.id;S.macros=[...(S.macros||[]),m];set()}
 else if(d.mopen){macroOpen=macroOpen===d.mopen?null:d.mopen;if(wait.startsWith('macro:')){wait='';api.capture(null)}render()}
 else if(d.mclear){const m=macroById(d.mclear);m.trigger=m.trigger2=null;set()}
 else if(d.mremove){S.macros=S.macros.filter(m=>m.id!==d.mremove);set()}
 else if(d.mon){const m=macroById(d.mon);m.on=!m.on;set()}
 else if(d.mdel){const [id,i]=d.mdel.split('|');macroById(id).keys.splice(+i,1);set()}
 else if(d.mv){const [path,v]=d.mv.split('|'),[id,k]=path.split(':');macroById(id)[k]=v;set()}
 else if(d.mcap){wait='macro:'+d.mcap;render();setTimeout(()=>api.capture(wait),200)}
});
// typing does not redraw the page, so moving to the next box with Tab keeps working
document.addEventListener('change',e=>{
 const f=e.target.dataset.mf;if(!f)return;
 const [id,k]=f.split('|'),m=macroById(id),r=MACRO_NUM[k];if(!m)return;
 m[k]=r?Math.round(Math.max(r[0],Math.min(r[1],+e.target.value||0))*(k==='timer'?10:1))/(k==='timer'?10:1):e.target.value.trim()||m.name;
 e.target.value=m[k];$('#mt'+id).textContent=macroText(m);$('#mn'+id).textContent=m.name;api.set(S);
});
const macroSay=t=>{macroMsg=t==='Ready'?'Ready. They do not run while this window is in front.':t;if(S&&!game&&tab==='Macro'&&!wait)render()};
api.onMacro?.(macroSay);api.macroStatus?.().then(t=>{if(t)macroSay(t)});
