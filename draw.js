document.head.insertAdjacentHTML('beforeend',`<style>
.orbit{animation:spin 4s linear infinite reverse}.breathe{animation:breathe 2s ease-in-out infinite}.swing{animation:swing 1.2s ease-in-out infinite alternate}.blink{animation:breathe .6s steps(2) infinite}
@keyframes breathe{50%{opacity:.25}}@keyframes swing{from{transform:rotate(-25deg)}to{transform:rotate(25deg)}}
.firing .bounce{animation:bounce .12s ease-out infinite alternate}.firing .twist{animation:spin .25s linear infinite}.firing .expand .arm{animation:expand .2s ease-out infinite alternate}
@keyframes bounce{to{transform:translateY(-6px)}}@keyframes expand{to{transform:translateX(11px)}}
.spin{animation:spin 2s linear infinite}.pulse{animation:pulse 1s ease-in-out infinite}.rainbow{animation:hue 3s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}@keyframes pulse{50%{transform:scale(1.35)}}@keyframes hue{to{filter:hue-rotate(360deg)}}
.firing .kick .arm{animation:kick .1s ease-out infinite alternate}.firing .shake{animation:shake .09s linear infinite}.firing .burst{animation:burst .35s ease-out infinite}
@keyframes kick{to{transform:translateX(6px)}}@keyframes shake{25%{transform:translate(2px,-3px)}75%{transform:translate(-2px,-1px)}}@keyframes burst{30%{transform:scale(1.8)}}
</style>`);
function draw(c,zoom=1,px=200){
 const W=px/zoom,st=`fill="${c.color}" stroke="#000" stroke-width="${c.outline*2}" paint-order="stroke"`;
 let g='';
 if(c.image)g=`<image href="${c.image}" x="${-c.size/2}" y="${-c.size/2}" width="${c.size}" height="${c.size}"/>`;
 else{
  if(c.len)for(const a of c.tee?[0,90,180]:[0,90,180,270])g+=`<g transform="rotate(${a})"><g class="arm"><rect ${st} x="${c.gap}" y="${-c.thick/2}" width="${c.len}" height="${c.thick}"/></g></g>`;
  const line=`fill="none" stroke="${c.color}" stroke-width="${c.thick}"`,r=c.ring;
  if(r)g+=`<circle ${line} r="${r}" ${c.dash?`stroke-dasharray="${c.dash}"`:''}/>`;
  if(c.ring2)g+=`<circle ${line} r="${c.ring2}" opacity=".6"/>`;
  if(c.box)for(const a of [0,90,180,270])g+=`<path ${line} transform="rotate(${a})" d="M${c.box} ${c.box-4}V${c.box}H${c.box-4}"/>`;
  if(c.chev)g+=`<path ${line} d="M${-c.chev} ${c.chev+2}L0 2L${c.chev} ${c.chev+2}"/>`;
  if(c.drop){g+=`<path ${line} d="M0 2V${c.drop*5+3}"/>`;for(let i=1;i<=c.drop;i++){const w=8-i;g+=`<path ${line} d="M${-w} ${i*5+2}H${w}"/>`}}
  if(c.dot)g+=c.square?`<rect ${st} x="${-c.dot/2}" y="${-c.dot/2}" width="${c.dot}" height="${c.dot}"/>`:`<circle ${st} r="${c.dot/2}"/>`;
 }
 return `<svg viewBox="${-W/2} ${-W/2} ${W} ${W}" width="${px}" height="${px}"><g style="${c.glow?`filter:drop-shadow(0 0 2px ${c.color})`:''}" opacity="${c.opacity/100}" transform="translate(${c.x} ${c.y}) scale(${c.scale}) rotate(${c.rot})"><g class="${c.recoil}"><g class="${c.anim}">${g}</g></g></g></svg>`;
}
