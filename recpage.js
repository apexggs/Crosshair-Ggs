// use the graphics card's encoder whenever any of its modes works; software encoding lags while a game runs
async function pickEncoder(cfg){
 for(const hardwareAcceleration of ['prefer-hardware','no-preference'])for(const latencyMode of cfg.bitrate>8e7?['quality','realtime']:['realtime','quality'])for(const codec of ['avc1.640034','avc1.64002a','avc1.4d0034']){
  const c={...cfg,codec,latencyMode,hardwareAcceleration};
  if((await VideoEncoder.isConfigSupported(c)).supported)return c;
 }
 return {...cfg,codec:'avc1.640034'};
}
const down=new Set(),taps=new Set();rec.key((k,on)=>on?down.add(k):down.delete(k));
function overlay(w,h,pos,size,type){
 const c=new OffscreenCanvas(w,h).getContext('2d'),u=h/36*size,m=u*.5,k=kbSize(type);
 return f=>{c.drawImage(f,0,0,w,h);drawKeys(c,type,pos[1]==='l'?m:w-m-u*k.w,pos[0]==='t'?m:h-m-u*k.h,u,down);return new VideoFrame(c.canvas,{timestamp:f.timestamp})};
}
// sound of the chosen programs only, each with its own volume
function appMix(ctx,out,chosen){
 const gains={},next={};
 const play=(name,id,d)=>{
  const a=chosen[name];if(!a?.on)return;
  if(!gains[name]){gains[name]=ctx.createGain();gains[name].gain.value=a.vol/100;gains[name].connect(out)}
  const s=new Int16Array(d.slice().buffer),b=ctx.createBuffer(2,s.length/2,48000);
  for(let c=0;c<2;c++){const t=b.getChannelData(c);for(let i=0;i<t.length;i++)t[i]=s[i*2+c]/32768}
  const n=ctx.createBufferSource();n.buffer=b;n.connect(gains[name]);
  let at=next[id]||0;if(at<ctx.currentTime||at>ctx.currentTime+.5)at=ctx.currentTime+.05;
  n.start(at);next[id]=at+b.duration;
 };
 taps.add(play);return ()=>taps.delete(play);
}
rec.pcm((...a)=>taps.forEach(f=>f(...a)));
let C,replay=null,recording=null,queue=Promise.resolve();
const MBPS={low:16,medium:32,high:60,ultra:100,max:160};
// draws each frame onto a 16:9 canvas, cutting off the black side bars of 4:3 / 5:4 / 16:10 games
function stretcher(w,h){
 const out=new OffscreenCanvas(w,h).getContext('2d'),probe=new OffscreenCanvas(160,90).getContext('2d',{willReadFrequently:true});let sw=0,n=0;
 return f=>{
  const fw=f.displayWidth,fh=f.displayHeight;
  if(n++%30===0){
   probe.drawImage(f,0,0,160,90);const d=probe.getImageData(0,0,160,90).data;
   const dark=x=>{for(let y=0;y<90;y++){const i=(y*160+x)*4;if(d[i]+d[i+1]+d[i+2]>30)return false}return true};
   let l=0,r=0;while(l<80&&dark(l))l++;while(r<80&&dark(159-r))r++;
   const ratio=fw*(1-(l+r)/160)/fh,c=[4/3,5/4,16/10].find(c=>Math.abs(ratio-c)<.04);
   if(c&&Math.abs(l-r)<=2)sw=Math.round(fh*c);else if(l<2&&r<2)sw=0;
  }
  const cw=Math.min(sw||fw,fw);out.drawImage(f,(fw-cw)/2,0,cw,fh,0,0,w,h);
  return new VideoFrame(out.canvas,{timestamp:f.timestamp});
 };
}
// one capture + encoder; every encoded chunk goes to sink(type,chunk,meta)
async function pipe(res,fps,q,sys,mic,micName,stretch,sink,size,mode){
 const chosen=C[mode+'Audio']==='apps'?C[mode+'Apps']:null;if(chosen)sys=false;let untap;
 const id=await rec.source(),desk={chromeMediaSource:'desktop',chromeMediaSourceId:id};
 const video={mandatory:{...desk,minFrameRate:fps,maxFrameRate:fps,...(res==='native'?{}:{maxHeight:+res,maxWidth:Math.round(res*32/9)})}};
 let stream;
 try{stream=await navigator.mediaDevices.getUserMedia({video,audio:sys?{mandatory:{chromeMediaSource:'desktop'}}:false})}
 catch{stream=await navigator.mediaDevices.getUserMedia({video,audio:false})}
 // mix PC sound and the microphone into one track
 let micStream,ctx,mixed=stream.getAudioTracks()[0];
 if(mic||chosen)try{
  ctx=new AudioContext({sampleRate:48000});await ctx.resume();
  const out=ctx.createMediaStreamDestination();mixed=out.stream.getAudioTracks()[0];
  if(chosen){untap=appMix(ctx,out,chosen);if(stream.getAudioTracks().length)ctx.createMediaStreamSource(stream).connect(out)}
  if(mic){
  const found=(await navigator.mediaDevices.enumerateDevices()).find(d=>d.kind==='audioinput'&&d.label===micName);
  micStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:true,...(found?{deviceId:{exact:found.deviceId}}:{})}});
  for(const s of chosen?[micStream]:[stream,micStream])if(s.getAudioTracks().length)ctx.createMediaStreamSource(s).connect(out);
  }
 }catch(e){rec.note('Audio failed: '+e.message)}
 const p={meta:{},info:{},stream,enc:[],last:Date.now()},readers=[];
 const run=async(track,fn)=>{const rd=new MediaStreamTrackProcessor({track}).readable.getReader();readers.push(rd);for(;;){const {value,done}=await rd.read();if(done)break;shift??=performance.now()*1000-value.timestamp;try{await fn(value)}catch(e){rec.note('Recording error: '+e.message)}value.close()}};
 // every capture starts its own clock, so move all chunks onto one clock that survives a restart
 let shift=null;
 const out=type=>(chunk,meta)=>{if(meta?.decoderConfig)p.meta[type]=meta;
  const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);sink(type,{type:chunk.type,timestamp:Math.round(chunk.timestamp+shift),duration:chunk.duration,data},p)};
 const fail=e=>{rec.note('Encoder error: '+e.message);p.onfail?.()};
 let v,fit,draw,key=-1e12,gap=0,due=0;
 run(stream.getVideoTracks()[0],async f=>{
  p.last=Date.now();
  if(!v){
   // after a restart keep the earlier picture size, so the buffered video stays usable when a game changes resolution
   let h=size?size.height:f.displayHeight&~1,w=size?size.width:(stretch?Math.round(h*16/9):f.displayWidth)&~1;
   if(stretch)fit=stretcher(w,h);
   if(C[mode+'Over']!=='off')draw=overlay(w,h,C[mode+'Over'],+C[mode+'OverSize'],C[mode+'OverType']);
   const make=()=>pickEncoder({width:w,height:h,framerate:fps,bitrateMode:'variable',bitrate:Math.round(MBPS[q]*1e6*w*h/2073600*(.5+fps/120))});
   let cfg=await make();
   // no graphics card encoder: a weak PC cannot keep up above 720p 30 FPS
   if(cfg.hardwareAcceleration!=='prefer-hardware'){gap=1e6/30;if(h>720){w=Math.round(w*720/h)&~1;h=720}fps=Math.min(fps,30);cfg={...await make(),latencyMode:'realtime'};rec.note('Low-end mode: recording at up to 720p 30 FPS to avoid lag.')}
   p.info.video={codec:'avc',width:w,height:h};v=new VideoEncoder({output:out('video'),error:fail});p.enc.push(v);v.configure(cfg)}
  if(gap){if(f.timestamp<due-8000)return;due=Math.max(due+gap,f.timestamp+gap/2)}
  if(v.encodeQueueSize>16)return;
  const k=f.timestamp-key>=1e6;if(k)key=f.timestamp;const g=fit?fit(f):f;const o=draw?draw(g):g;v.encode(o,{keyFrame:k});if(draw)o.close();if(fit)g.close();
 });
 const at=mixed;
 if(at){
  const {sampleRate=48000,channelCount=2}=at.getSettings();
  let codec='mp4a.40.2';const base={sampleRate,numberOfChannels:channelCount,bitrate:192000};
  if(!(await AudioEncoder.isConfigSupported({codec,...base})).supported)codec='opus';
  p.info.audio={codec:codec==='opus'?'opus':'aac',sampleRate,numberOfChannels:channelCount};
  const a=new AudioEncoder({output:out('audio'),error:fail});a.configure({codec,...base});p.enc.push(a);
  run(at,d=>a.encode(d));
 }
 p.stop=async()=>{untap?.();[...stream.getTracks(),...(micStream?.getTracks()||[])].forEach(t=>t.stop());ctx?.close();readers.forEach(r=>r.cancel());for(const e of p.enc)if(e.state==='configured'){await e.flush();e.close()}};
 return p;
}
const muxer=(p,target,fastStart)=>new Mp4Muxer.Muxer({target,fastStart,firstTimestampBehavior:'cross-track-offset',...p.info});
const add=(m,p,type,chunk)=>{
 // some captures give frames without a duration, which the muxer would reject
 m[type==='video'?'addVideoChunkRaw':'addAudioChunkRaw'](chunk.data,chunk.type,chunk.timestamp,chunk.duration??0,p.meta[type])};

const same=(a,b)=>{const x=new Uint8Array(a||[]),y=new Uint8Array(b||[]);return x.length===y.length&&x.every((v,i)=>v===y[i])};
// old = the pipeline being replaced: its buffered video is kept when the format is unchanged
async function startReplay(old){
 const ring={video:[],audio:[]},len=C.replayLen*1e6;let checked=!old;
 const p=await pipe(C.replayRes,+C.replayFps,C.replayQ,C.replaySys,C.replayMic,C.replayMicName,C.replayStretch,(type,c,p)=>{
  if(!checked&&type==='video'){checked=true;const a=old.meta.video?.decoderConfig,b=p.meta.video?.decoderConfig;
   if(a&&b&&a.codedWidth===b.codedWidth&&a.codedHeight===b.codedHeight&&same(a.description,b.description)){ring.video.unshift(...old.ring.video);ring.audio.unshift(...old.ring.audio)}}
  ring[type].push(c);
  const v=ring.video;if(!v.length)return;const from=v[v.length-1].timestamp-len;
  // drop whole 1-second groups so the clip always starts on a keyframe
  for(;;){const i=v.findIndex((x,n)=>n&&x.type==='key');if(i<0||v[i].timestamp>from)break;v.splice(0,i)}
  while(ring.audio.length&&ring.audio[0].timestamp<v[0].timestamp)ring.audio.shift();
  if(recording?.shared)recording.feed(type,c,p);
 },old?.info.video,'replay');
 p.ring=ring;replay=p;p.onfail=restart;
 p.stream.getVideoTracks()[0].onended=restart;
}
async function saveReplay(){
 const p=replay||kept;if(!p||!p.ring.video.length)return rec.note('Instant replay is off or still starting. Turn it on in Settings.');
  const video=[...p.ring.video],audio=[...p.ring.audio],id=await rec.open('Replay');
 const m=muxer(p,new Mp4Muxer.StreamTarget({chunked:true,onData:(d,pos)=>rec.write(id,d,pos)}),false);
 // add in time order, pausing now and then so the live capture keeps running
 const all=[...video.map(c=>['video',c]),...audio.map(c=>['audio',c])].sort((a,b)=>a[1].timestamp-b[1].timestamp);
 for(let i=0;i<all.length;i++){add(m,p,...all[i]);if(i%300===299)await new Promise(r=>setTimeout(r))}
 m.finalize();
 rec.close(id,Math.min(+C.replayLen,Math.max(1,Math.round((video.at(-1).timestamp-video[0].timestamp)/1e6))));
}
async function finish(){
 const r=recording;if(!r)return;recording=null;if(!r.shared)await r.p.stop();if(r.m)r.m.finalize();rec.close(r.id);rec.status(false);
}
// true when recording can reuse the instant replay encoder instead of starting a second one
const shareable=()=>replay&&['Res','Fps','Q','Sys','Mic','MicName','Stretch','Audio','Apps','Over','OverSize','OverType'].every(k=>JSON.stringify(C['rec'+k])===JSON.stringify(C['replay'+k]));
async function toggle(){
 if(recording)return finish();
 if(shareable()&&Date.now()-replay.last>3000)await refresh();
 const r={id:await rec.open('Recording'),m:null,shared:!!shareable()},wait=[];let begun=false;
 r.feed=(type,c,p)=>{
  if(!begun){if(type!=='video'||c.type!=='key')return;begun=true}
  wait.push([type,c]);
  if(!r.m){if(!p.meta.video||(p.info.audio&&!p.meta.audio))return;r.m=muxer(p,new Mp4Muxer.StreamTarget({chunked:true,onData:(d,pos)=>rec.write(r.id,d,pos)}),false)}
  for(const [t,x] of wait.splice(0))add(r.m,p,t,x);
 };
 if(!r.shared){
  if(replay)rec.note('Two encoders are running. Use the same settings for replay and recording to avoid lag.');
  r.p=await pipe(C.recRes,+C.recFps,C.recQ,C.recSys,C.recMic,C.recMicName,C.recStretch,r.feed,undefined,'rec');
 }
 recording=r;rec.status(true);
}
// start the capture again, for example after a game has taken over the screen
let kept=null; // buffered video waiting for the capture to come back
async function refresh(){
 const old=replay||kept;if(!old||!C.replayOn)return;
 if(replay){replay=null;await old.stop().catch(()=>{})}
 kept=old;
 await startReplay(old).then(()=>kept=null).catch(async e=>{if(recording?.shared)await finish();rec.note('Instant replay restarting: '+e.message);setTimeout(restart,5000)});
 if(recording?.shared&&!same(old.meta.video?.decoderConfig?.description,replay?.meta.video?.decoderConfig?.description)){
  // a changed picture size cannot continue in the same file
  if(replay&&(await new Promise(r=>setTimeout(r,1000)),!same(old.meta.video?.decoderConfig?.description,replay.meta.video?.decoderConfig?.description))){await finish();rec.note('The screen changed, so the recording was saved. Press record to continue.')}
 }
}
// run every change one at a time
const later=f=>queue=queue.then(f).catch(e=>rec.note('Capture failed: '+e.message));
let sig='';
const restart=()=>later(async()=>{if(replay||kept)await refresh();else if(C.replayOn)await startReplay().catch(()=>setTimeout(restart,5000))});
// no new frames for a while means the capture froze
setInterval(()=>{if(replay&&!recording&&Date.now()-replay.last>8000){replay.last=Date.now();restart()}},2000);
rec.cfg(c=>later(async()=>{C=c;const s=[c.replayOn,c.replayLen,c.replayRes,c.replayFps,c.replayQ,c.replaySys,c.replayMic,c.replayMicName,c.replayStretch,c.replayAudio,JSON.stringify(c.replayApps),c.replayOver,c.replayOverSize,c.replayOverType].join();
 const on=m=>c[m+'Audio']==='apps'?Object.keys(c[m+'Apps']).filter(n=>c[m+'Apps'][n].on):[];rec.apps([...new Set([...(c.replayOn?on('replay'):[]),...on('rec')])]);if(s===sig)return;sig=s;kept=null;if(recording?.shared)await finish();if(replay){const p=replay;replay=null;await p.stop()}if(c.replayOn)await startReplay().catch(e=>{sig='';throw e})}));
rec.cmd(a=>a==='refresh'?restart():a==='save'?saveReplay().catch(e=>rec.note('Replay failed: '+e.message)):later(toggle));
