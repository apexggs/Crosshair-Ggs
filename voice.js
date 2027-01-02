// Saves a clip by voice, using the speech recogniser built into Windows (works offline).
const {app}=require('electron');
const {spawn}=require('child_process');
const script=phrases=>`$ErrorActionPreference='Stop'
function say($t){[Console]::WriteLine($t);[Console]::Out.Flush()}
try{
 Add-Type -AssemblyName System.Speech
 $info=[System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers()|?{$_.Culture.TwoLetterISOLanguageName -eq 'en'}|select -First 1
 if(!$info){say 'error:no English speech recogniser is installed';exit}
 $e=New-Object System.Speech.Recognition.SpeechRecognitionEngine($info)
 function load($name,$words){
  $c=New-Object System.Speech.Recognition.Choices
  foreach($w in $words){$c.Add([string]$w)}
  $b=New-Object System.Speech.Recognition.GrammarBuilder
  $b.Culture=$info.Culture
  $b.Append($c)
  $g=New-Object System.Speech.Recognition.Grammar($b)
  $g.Name=$name
  $e.LoadGrammar($g)
 }
 load 'clip' @(${quote(phrases)})
 # similar and common words, so ordinary talk is less likely to be taken for a clip phrase
 ${decoys(phrases).length?`load 'other' @(${quote(decoys(phrases))})`:''}
 $e.SetInputToDefaultAudioDevice()
 say 'ready'
 while(Get-Process -Id ${process.pid} -ErrorAction SilentlyContinue){
  $r=$e.Recognize([TimeSpan]::FromSeconds(4))
  if($r){say ('heard:'+[int]($r.Confidence*100)+':'+$r.Text+':'+$r.Grammar.Name)}
 }
}catch{say ('error:'+$_.Exception.Message)}`;

// only letters, numbers, spaces and apostrophes reach the script
const tidy=w=>String(w||'').replace(/[^A-Za-z0-9' ]/g,' ').replace(/\s+/g,' ').trim().slice(0,40).toLowerCase();
// up to five different phrases
const clean=list=>{const l=[...new Set([].concat(list||[]).map(tidy).filter(Boolean))].slice(0,5);return l.length?l:['clip that']};

const quote=list=>list.map(p=>`'${p.replace(/'/g,"''")}'`).join(',');
// single words of the phrases and common short words: hearing one of these never saves a clip
const COMMON='yes,no,okay,go,stop,what,wait,here,there,nice,come on,let us go,hello,thank you,this,that,quick,click,flip,keep,skip'.split(',');
const decoys=phrases=>[...new Set([...phrases.flatMap(p=>p.split(' ')),...COMMON])].filter(w=>!phrases.includes(w));

module.exports=(onHeard,onStatus)=>{
 let ps=null,current='';
 const stop=()=>{ps?.kill();ps=null;current=''};
 app.on('will-quit',stop);
 return (on,words)=>{
  if(process.platform!=='win32')return;
  if(!on){if(ps){stop();onStatus('Voice clip is off.')}return}
  if(!ps)onStatus('Starting the microphone…');
  // every phrase removed: listen for nothing
  if(Array.isArray(words)&&!words.length){stop();return onStatus('Add a phrase first')}
  const phrases=clean(words),key=phrases.join('|');
  if(ps&&key===current)return;
  stop();current=key;
  const child=ps=spawn('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script(phrases),'utf16le').toString('base64')],{windowsHide:true});
  let buf='';
  child.stdout.on('data',d=>{const lines=(buf+d).split('\n');buf=lines.pop();for(const l of lines){
   if(child!==ps)return;
   const t=l.trim();
   if(t==='ready')onStatus(`Listening for ${phrases.map(p=>`“${p}”`).join(', ')}`);
   else if(t.startsWith('error:'))ps=null,onStatus('Voice clip is not working: '+t.slice(6));
   else if(t.startsWith('heard:')){const [,c,said,kind]=t.split(':');onHeard(said,+c,kind==='clip')}
  }});
  child.on('error',e=>onStatus('Voice clip is not working: '+e.message));
  let errors='';child.stderr.on('data',d=>{errors=(errors+d).slice(-300)});
  child.on('exit',code=>{if(child===ps){ps=null;current='';onStatus(`Voice clip stopped (code ${code}). Turn it off and on again.`)}});
 };
};
module.exports.clean=clean;
module.exports.script=script;
