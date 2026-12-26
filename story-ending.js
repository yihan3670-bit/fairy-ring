const assets=[...document.querySelectorAll('.ending-asset[data-entrance]')];
const observer=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}
},{rootMargin:'0px 0px -6% 0px',threshold:0});
assets.forEach(asset=>observer.observe(asset));

const copies=[...document.querySelectorAll('[data-story-caption],.mobile-copy,.ending-whisper,.ending-note,.ending .return')];
copies.forEach(copy=>copy.classList.add('story-copy-reveal'));
let copyRun=null,starting=false;
const active=()=>document.body.dataset.storyActive==='true';
function revealCopies(){
  if(!active()||starting)return;
  readCues();
  for(const copy of copies){
    const bounds=copy.getBoundingClientRect();
    if(bounds.top<innerHeight*.9&&bounds.bottom>0)copy.classList.add('is-copy-visible');
  }
}
function syncCopyRun(){
  if(!active())return;
  const run=document.body.dataset.storyRun||'0';
  if(run===copyRun){revealCopies();return;}
  copyRun=run;starting=true;
  copies.forEach(copy=>copy.classList.remove('is-copy-visible','is-copy-ready'));
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    copies.forEach(copy=>copy.classList.add('is-copy-ready'));
    starting=false;revealCopies();
  }));
}
const activationObserver=new MutationObserver(syncCopyRun);
activationObserver.observe(document.body,{attributes:true,attributeFilter:['data-story-active','data-story-run']});
let copyFrame=0;
function scheduleCopies(){if(copyFrame)return;copyFrame=requestAnimationFrame(()=>{copyFrame=0;revealCopies();});}
addEventListener('scroll',scheduleCopies,{passive:true});
addEventListener('resize',scheduleCopies,{passive:true});
copies.forEach(copy=>copy.addEventListener('focus',()=>copy.classList.add('is-copy-visible')));


// A cue marks the first reading of each line in this story run.
// No recording is requested until a voice track is supplied.
const cues=[
 ['01-01','群山','hills','很久以前，在不列颠群山环绕的村落里，流传着一个关于蘑菇圈的古老传说。'],
 ['01-02','归鸟','dusk','每当暮色降临，群鸟归巢，森林深处便会响起一阵若有若无的乐声。'],
 ['01-03','树林与脚印','moon','传说，那是精灵与仙子们在月光下举行的舞会。'],
 ['01-04','树林与脚印','moon','它们手牵着手，围成一圈，彻夜起舞。'],
 ['01-05','蘑菇圆框','dawn','待到晨曦初现，舞会散去，草地上便会留下一圈悄然生长的蘑菇。'],
 ['01-06','圆框内手写字','#ring','人们称它为——仙灵圈。'],
 ['01-07','树枝','melody','据说，若有人循着那阵乐声，踏入圈中，便会误入另一个世界。'],
 ['01-08','耳朵','time','在那里，时间有着自己的流向。'],
 ['01-09','绘本尾页','.ending-note','今夜，林间又响起了那支古老的曲子。……'],
 ['01-10','绘本尾页','.ending-whisper','你听见了吗？']
];
const mobileNames=['hills','dusk','moon'];
let cursor=0,cueRun=null;
function readCues(){
  if(!active() || starting)return;
  if(copyRun!==cueRun){cursor=0;cueRun=copyRun}
  const mobile=matchMedia('(max-width:700px)').matches;
  while(cursor<cues.length){
    const [id,frame,key,text]=cues[cursor];
    const i=mobileNames.indexOf(key);
    const el=mobile&&i>=0?document.querySelectorAll('.mobile-copy')[i]:
      document.querySelector(key.startsWith('.')||key.startsWith('#')?key:'.legend.'+key);
    const box=el.getBoundingClientRect();
    const y=box.top+box.height*(key==='#ring' ? .88 : id==='01-04' ? .84 : .15);
    const threshold=cursor===0 ? .72 : .58;
    if(!box.width || (y>innerHeight*threshold && scrollY+innerHeight<document.documentElement.scrollHeight-2))break;
    cursor++;
    dispatchEvent(new CustomEvent('story-line',{detail:{id,frame,text,run:cueRun}}));
  }
  speak();
}

const music=document.querySelector('#background-music');
const voice=document.createElement('audio');
voice.id='book-voice';
document.body.append(voice);
const entry=document.querySelector('.ending .return');
const fullEntry=entry.getAttribute('href');
let leaving=false;
function enter(){
  leaving=false;
  window.top.location.href=entry.href;
}
entry.addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  if(enabled() && (playingId || queue.length)){
    event.preventDefault();
    leaving=true;
    entry.textContent='听完进入森林…';
  }
});
const queue=[];
let playingId='', gap=0, voiceRun=null;
const enabled=()=>active() && !document.hidden && !music.paused;
function stopLine(){
  voice.pause();
  playingId='';
  music.volume=.45;
}
function speak(){
  if(!enabled() || gap)return;
  if(!playingId){
    if(!queue.length)return;
    playingId=queue.shift();
    voice.src='assets/story-voices/'+playingId+'.mp3';
  }
  if(!voice.paused)return;
  music.volume=.14;
  voice.play().catch(error=>{
    if(error.name==='AbortError')return;
    if(error.name==='NotAllowedError'){
      window.dispatchEvent(new CustomEvent('book-voice-blocked',{detail:error}));
      return;
    }
    music.volume=.45;
    console.error('绘本旁白播放失败',playingId,error);
  });
}
voice.onended=()=>{

  stopLine();
  if(leaving&&!queue.length){enter();return}
  gap=setTimeout(()=>{gap=0;speak()},450);
};
function syncVoice(){
  if(!active() || voiceRun!==document.body.dataset.storyRun){
    clearTimeout(gap);gap=0;
    queue.length=0;
    stopLine();
    voiceRun=document.body.dataset.storyRun;
    leaving=false;
    entry.href=fullEntry;
    entry.textContent='进入游戏';
  }
  if(leaving && music.paused && !document.hidden){enter();return}
  if(enabled())speak();
  else {voice.pause();music.volume=.45}
}
window.addEventListener('book-voice-unlock',speak);
music.addEventListener('playing',syncVoice);
music.addEventListener('pause',syncVoice);
document.addEventListener('visibilitychange',syncVoice);
new MutationObserver(syncVoice).observe(document.body,{attributes:true,attributeFilter:['data-story-active','data-story-run']});
// Keep both lines of the same illustration. Batch a scroll jump before starting audio.
const groups=['hills','birds','moon','moon','ring','ring','branch','ear','end','end'];
const group=id=>groups[Number(id.slice(-2))-1];
addEventListener('story-line',({detail:{id}})=>{
  if(queue.length && group(queue[0])!==group(id))queue.length=0;
  if(music.paused && playingId && group(playingId)!==group(id))stopLine();
  queue.push(id);
});
syncVoice();
syncCopyRun();
