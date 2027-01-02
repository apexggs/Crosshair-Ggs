// one drawing of the keyboard and mouse, used by the recorder and by the settings preview
const KB={qwerty:['Escape 1 2 3 4 5','Tab Q W E R T','CapsLock A S D F G','Shift Z X C V B','Ctrl Alt Space'],
 full:['Escape 1 2 3 4 5 6 7 8 9 0','Tab Q W E R T Y U I O P','CapsLock A S D F G H J K L','Shift Z X C V B N M','Ctrl Alt Space'],
 arrows:['ArrowUp','ArrowLeft ArrowDown ArrowRight'],
 azerty:['Escape 1 2 3 4 5','Tab A Z E R T','CapsLock Q S D F G','Shift W X C V B','Ctrl Alt Space']};
const KBL={Escape:'Esc',CapsLock:'⇪',Shift:'⇧',Tab:'⇥',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:''};
const KBW=k=>k==='Space'?3.4:['Tab','CapsLock','Shift'].includes(k)?1.5:1;
const kbSize=t=>({w:Math.max(...KB[t].map(r=>r.split(' ').reduce((a,k)=>a+KBW(k),0)))+2.9,h:KB[t].length});
function drawKeys(c,t,x0,y0,u,down){
 c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=Math.max(1,u*.05);c.font=`${u*.4}px sans-serif`;c.textAlign='center';c.textBaseline='middle';
 const shape=(on,x,y,w,h,r)=>{c.fillStyle=on?'#2f5bd7':'rgba(0,0,0,.55)';c.beginPath();c.roundRect(x,y,w,h,r);c.fill();c.stroke()};
 KB[t].forEach((r,j)=>{let x=x0+(t==='arrows'&&!j?u:0);for(const k of r.split(' ')){const w=u*KBW(k);shape(down.has(k),x,y0+j*u,w-u*.1,u*.9,u*.16);c.fillStyle='#fff';c.fillText(KBL[k]??k,x+w/2-u*.05,y0+j*u+u*.45);x+=w}});
 const {w,h}=kbSize(t),mw=u*2.2,mh=Math.min(u*3.6,Math.max(u*h,u*3)),mx=x0+u*w-mw,my=y0+(u*h-mh)/2,top=mw*.6;
 shape(false,mx,my,mw,mh,mw/2);
 shape(down.has('M1'),mx,my,mw/2,mh*.44,[mw/2,0,0,0]);shape(down.has('M2'),mx+mw/2,my,mw/2,mh*.44,[0,mw/2,0,0]);
 shape(down.has('M3'),mx+mw/2-u*.14,my+mh*.12,u*.28,mh*.2,u*.14);
}
