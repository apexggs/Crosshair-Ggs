const STATES=[['Arrow','Normal Select'],['Help','Help Select'],['AppStarting','Working In Background'],['Wait','Busy'],['Crosshair','Precision Select'],['IBeam','Text Select'],['NWPen','Handwriting'],['No','Unavailable'],['SizeNS','Vertical Resize'],['SizeWE','Horizontal Resize'],['SizeNWSE','Diagonal Resize 1'],['SizeNESW','Diagonal Resize 2'],['SizeAll','Move'],['UpArrow','Alternate Select'],['Hand','Link Select'],['Pin','Location Select'],['Person','Person Select']];
let curMsg='';
const art=(d,c)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 32 32"><g fill="${c}" stroke="${c==='#111111'?'#fff':'#000'}" stroke-width="1.5" stroke-linejoin="round">${d}</g></svg>`);
const P=d=>`<path d="${d}"/>`,HOLE=d=>`<path fill-rule="evenodd" d="${d}"/>`;
// [shape, hotspot]
const SHAPES=[[P('M2 2v24l6-6 4 10 5-2-4-10h9z'),.06],[P('M2 2l9 27 4-11 11-4z'),.06],[P('M2 2l26 11-11 4-4 11z'),.06],[P('M2 2h20l-6 6 13 13-8 8L8 16l-6 6z'),.06],[P('M2 2l12 28 3-13 13-3z'),.06],[P('M2 2l26 9-12 5-5 12z')+'<circle cx="25" cy="25" r="4"/>',.06],
['<circle cx="16" cy="16" r="6"/>',.5],[HOLE('M16 4a12 12 0 1 0 .1 0zm0 5a7 7 0 1 1-.1 0z'),.5],[P('M14 2h4v12h12v4H18v12h-4V18H2v-4h12z'),.5],[HOLE('M16 3l13 13-13 13L3 16zm0 7l-6 6 6 6 6-6z'),.5],[P('M16 2l4 10h10l-8 7 3 11-9-6-9 6 3-11-8-7h10z'),.5],[P('M13 2h6v8h-6zM13 22h6v8h-6zM2 13h8v6H2zM22 13h8v6h-8z')+'<circle cx="16" cy="16" r="3"/>',.5]];
const COLORS=['#ffffff','#111111','#ff2a1a','#ff8a1e','#ffe600','#38ff6a','#22e5ff','#3d7bff','#a66bff','#ff4fd8'];
const PRESETS=COLORS.flatMap(c=>SHAPES.map(([d,h])=>({src:art(d,c),h})));
const CU=()=>S.cursor||={img:'',size:32,hx:.5,hy:.5,zoom:1,ox:0,oy:0,states:STATES.map(s=>s[0]),onLaunch:true};
const fromCross=()=>{const c=S.list.find(c=>c.id===S.active);return c.image||'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(draw(c,4,256).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '))};
const cslide=(k,n,min,max,step)=>`<label><span>${n}<output>${CU()[k]}</output></span><input type="range" data-c="${k}" min="${min}" max="${max}" step="${step}" value="${CU()[k]}"></label>`;
function cursorPage(){
 const c=CU(),all=c.states.length===STATES.length;
 return `<div class="cur"><section class="box states"><h3>Pointer states</h3><button data-cs="all" class="${all?'on':''}">All Cursors</button>${STATES.map(([k,n])=>`<button data-cs="${k}" class="${c.states.includes(k)?'sel':''}">${n}</button>`).join('')}</section>
<section class="box"><canvas id="cv" width="360" height="360"></canvas>${cslide('size','Cursor size',16,256,1)+cslide('zoom','Zoom',.1,5,.1)+cslide('ox','Move left / right',-100,100,1)+cslide('oy','Move up / down',-100,100,1)}<p class="m">Click or drag on the picture to move the click point, then press Apply.</p><p class="m" id="hpv"></p>
<div class="acts"><button data-act="cphoto">Upload photo</button><button data-act="ccross">Use active crosshair</button></div><div class="presets">${PRESETS.map((p,i)=>`<button data-preset="${i}" aria-label="Cursor ${i+1}"><img src="${p.src}" alt=""></button>`).join('')}</div></section>
<section class="box"><h3>Hotspot</h3><div class="quick">${[0,.5,1].flatMap(y=>[0,.5,1].map(x=>`<button data-hp="${x},${y}" aria-label="Hotspot ${x},${y}" class="${Math.abs(c.hx-hpx(x))<1e-6&&Math.abs(c.hy-hpx(y))<1e-6?'on':''}"></button>`)).join('')}</div>
<p class="m">Fine tune the click point</p><div class="quick">${[['',''],['0,-1','↑'],['',''],['-1,0','←'],['',''],['1,0','→'],['',''],['0,1','↓'],['','']].map(([n,t])=>n?`<button data-nudge="${n}" aria-label="Move click point ${t}">${t}</button>`:'<span></span>').join('')}</div>
<label><input type="checkbox" data-launch ${c.onLaunch?'checked':''}> Set custom cursor on app launch</label>
<button data-do="reset">Reset default</button><button data-do="save">Save as .cur file</button><button class="on" data-do="apply">Apply cursor settings</button><button data-do="settings">Open Windows mouse settings</button><p class="m" id="cmsg">${curMsg}</p></section></div>`;
}
// Windows cursor images start at 32px, so smaller sizes are padded
const hpx=f=>{const {n,off}=frame();return(off+f*(CU().size-1))/(n-1)};
const frame=()=>{const c=CU(),n=Math.max(32,c.size);return{n,off:(n-c.size)/2}};
// halve large pictures in steps so they stay sharp when made small
function shrink(img,w,h){let s=img,sw=img.width||w,sh=img.height||h;
 while(sw>w*2&&sh>h*2){const t=document.createElement('canvas');t.width=Math.round(sw/2);t.height=Math.round(sh/2);const x=t.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(s,0,0,t.width,t.height);s=t;sw=t.width;sh=t.height}return s}
function raster(done){
 const c=CU(),i=new Image();
 i.onload=()=>{const {n,off}=frame(),z=c.size,v=document.createElement('canvas');v.width=v.height=n;const x=v.getContext('2d'),w=i.width||256,h=i.height||256,k=z/Math.max(w,h)*c.zoom;
  x.imageSmoothingQuality='high';x.drawImage(shrink(i,w*k,h*k),off+(z-w*k)/2+c.ox/100*z,off+(z-h*k)/2+c.oy/100*z,w*k,h*k);done(v)};
 i.src=c.img||fromCross();
}
function paint(){raster(v=>{const e=$('#cv');if(!e)return;const x=e.getContext('2d'),c=CU(),{n,off}=frame(),at=f=>(f*(n-1)+.5)/n*360;x.clearRect(0,0,360,360);x.imageSmoothingQuality='high';x.drawImage(v,0,0,360,360);
 const px=at(c.hx),py=at(c.hy);for(const [w,col] of [[4,'#000'],[2,'#ff8a1e']]){x.lineWidth=w;x.strokeStyle=col;x.beginPath();x.arc(px,py,7,0,7);x.moveTo(px-14,py);x.lineTo(px+14,py);x.moveTo(px,py-14);x.lineTo(px,py+14);x.stroke()}
 $('#hpv').textContent=`Click point: ${Math.round(c.hx*(n-1))}, ${Math.round(c.hy*(n-1))}`})}
document.addEventListener('pointerdown',e=>{
 if(e.target.id!=='cv')return;const cv=e.target;cv.setPointerCapture(e.pointerId);
 const move=ev=>{const r=cv.getBoundingClientRect(),{n,off}=frame(),f=(v)=>Math.min(1,Math.max(0,(v*n-.5)/(n-1)));Object.assign(CU(),{hx:f((ev.clientX-r.left)/r.width),hy:f((ev.clientY-r.top)/r.height)});paint()};
 move(e);cv.onpointermove=move;cv.onpointerup=()=>{cv.onpointermove=cv.onpointerup=null;set()};
});
function loadPhoto(file){
 const url=URL.createObjectURL(file),i=new Image();
 i.onerror=()=>modal('<p>That photo could not be opened.</p>');
 i.onload=()=>{const k=Math.min(1,512/Math.max(i.width,i.height)),v=document.createElement('canvas');v.width=Math.round(i.width*k);v.height=Math.round(i.height*k);const x=v.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(shrink(i,v.width,v.height),0,0,v.width,v.height);
  URL.revokeObjectURL(url);Object.assign(CU(),{img:v.toDataURL('image/png'),size:Math.max(CU().size,64),zoom:1,ox:0,oy:0});set()};
 i.src=url;
}
function cursorDo(what){
 const send=d=>api.cursor(what,d).then(m=>{curMsg=m;const e=$('#cmsg');if(e)e.textContent=m});
 if(what==='reset'||what==='settings')return send();
 if(what==='apply'){CU();api.set(S)}
 raster(v=>{const c=CU(),{n,off}=frame();send({size:n,rgba:v.getContext('2d').getImageData(0,0,n,n).data,hx:c.hx*(n-1),hy:c.hy*(n-1),states:c.states})});
}
function cursorClick(d){
 const c=CU();
 if(d.cs)c.states=d.cs==='all'?(c.states.length===STATES.length?[]:STATES.map(s=>s[0])):c.states.includes(d.cs)?c.states.filter(k=>k!==d.cs):[...c.states,d.cs];
 else if(d.hp)[c.hx,c.hy]=d.hp.split(',').map(Number).map(hpx);
 else if(d.nudge){const [dx,dy]=d.nudge.split(',').map(Number),n=Math.max(1,frame().n-1),cl=v=>Math.min(1,Math.max(0,v));c.hx=cl(c.hx+dx/n);c.hy=cl(c.hy+dy/n)}
 else if(d.preset){const p=PRESETS[d.preset];Object.assign(c,{img:p.src,hx:hpx(p.h),hy:hpx(p.h),zoom:1,ox:0,oy:0})}
 else if(d.do)return cursorDo(d.do);
 set();
}
