const embedded=parent!==window&&new URLSearchParams(location.search).get('embedded')==='1';
let prepared=false,activation=0;
function storedAudio(){
  try{const state=JSON.parse(sessionStorage.getItem('fairy-ring-intro-sound')||'null');sessionStorage.removeItem('fairy-ring-intro-sound');return state;}catch(_){return null;}
}
function activate(audio){
  if(!prepared)return;
  scrollTo({top:0,behavior:'instant'});
  document.body.dataset.storyRun=String(++activation);document.body.dataset.storyActive='true';
  const music=window.bookMusic;
  if(!embedded && audio?.enabled)music.currentTime=Number(audio.time)||0;
  window.dispatchEvent(new Event('book-audio-start'));
  if(document.documentElement.dataset.edition==='mobile'||navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4){
    import('./forest/split-transfer.js').then(()=>window.ringTransfer.warm()).catch(console.warn);
  }
}
if(embedded)window.startFairyBook=activate;
function ready(){
  if(prepared||document.body.dataset.storyReady!=='true')return;
  prepared=true;document.body.classList.remove('story-booting');
  if(embedded)parent.postMessage({type:'fairy-story-ready'},location.origin);
  else activate(new URLSearchParams(location.search).get('from')==='intro'?storedAudio():null);
}
addEventListener('fairy-story-ready',ready);
addEventListener('message',event=>{
  if(!embedded||event.source!==parent||event.origin!==location.origin)return;
  if(event.data?.type==='fairy-story-pause'){
    document.body.dataset.storyActive='false';
  }
});
ready();
