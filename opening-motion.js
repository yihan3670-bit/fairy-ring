import {OPENING_CUES,OPENING_ADDITIONS,OPENING_DURATION,openingPhase} from './opening-timing.js';
import {createInkReveal} from './ink-reveal.js';
import {createOpeningNavigation} from './opening-navigation.js?v=sound3';
import {createOpeningPlayful} from './opening-playful.js';

const stage=document.querySelector('#opening-stage');
const replay=document.querySelector('#opening-replay');
const pause=document.querySelector('#opening-pause');
const sound=document.querySelector('#opening-sound');
const skip=document.querySelector('#opening-skip');
const music=document.querySelector('#opening-music');
const status=document.querySelector('#opening-status');
const error=document.querySelector('#opening-error');
const progress=document.querySelector('#opening-progress');
const seconds=document.querySelector('#opening-seconds');
progress.max=String(OPENING_DURATION);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
music.volume=.45;
let handedOff=false;
let animations=[],pausedAnimations=[],clock=null,paused=false,loaded=false,musicOn=false,musicRequest=0,frameId=0,hiddenPause=false;
let skipRequested=false;
const touchLayout=document.documentElement.dataset.edition==='mobile';
const inkReveals=touchLayout ? [] : [
  {key:'circle',effect:createInkReveal(document.querySelector('.circle-scene'),{id:'circle-ink',width:1567,height:1307,x:824,y:650,radius:850,seed:8})},
  {key:'web',effect:createInkReveal(document.querySelector('.web-art'),{id:'web-ink',width:1915,height:1897,x:1080,y:850,radius:1800,seed:14})}
];
const playful=createOpeningPlayful({stage});
const navigation=createOpeningNavigation({stage,onLeave(book=false){
  handedOff=true;
  const state={enabled:musicOn,time:music.currentTime};
  try{sessionStorage.setItem('fairy-ring-intro-sound',JSON.stringify(state));}catch(_){}
  if(!book)music.pause();
  return state;
},onReturn(){
  handedOff=false;
  wanted=sessionStorage.getItem('book-sound')!=='off';setMusic(wanted);
}});

function fit(){document.documentElement.style.setProperty('--opening-scale',String(Math.min(innerWidth/3148,innerHeight/1651)));}
addEventListener('resize',fit,{passive:true});fit();

function createAnimation(el,keyframes,options){
  const a=el.animate(keyframes,{fill:'both',...options});animations.push(a);return a;
}
function changePhase(){
  const time=Number(clock?.currentTime||0),phase=openingPhase(time);
  navigation.sync(time);playful.sync(time);
  progress.value=String(Math.min(time,OPENING_DURATION));seconds.textContent=(Math.min(time,OPENING_DURATION)/1000).toFixed(1)+'s';
  for(const {key,effect}of inkReveals){const cue=OPENING_CUES[key];effect.update((time-cue.at)/cue.duration);}
  if(document.body.dataset.phase!==phase){
    document.body.dataset.phase=phase;
    status.textContent=phase==='complete'?'开场已完成':OPENING_CUES[phase].label;
  }
  if(clock&&clock.playState!=='finished')frameId=requestAnimationFrame(changePhase);
}
function showStill(){
  cancelAnimationFrame(frameId);animations.forEach(a=>a.cancel());animations=[];clock=null;
  inkReveals.forEach(({effect})=>effect.clear());
  progress.disabled=true;progress.value=String(OPENING_DURATION);seconds.textContent=(OPENING_DURATION/1000).toFixed(1)+'s';
  document.querySelectorAll('.cue').forEach(el=>{el.style.opacity='1';el.style.transform='none';el.style.filter='none';el.style.clipPath='none';});
  document.querySelector('.spotlight').style.opacity='0';
  document.body.dataset.phase='complete';status.textContent='已显示完整画面';pause.disabled=true;
  navigation.sync(OPENING_DURATION);playful.sync(OPENING_DURATION);
}
function playOpening(){
  
  navigation.reset();playful.reset();
  cancelAnimationFrame(frameId);animations.forEach(a=>a.cancel());animations=[];pausedAnimations=[];paused=false;
  inkReveals.forEach(({effect})=>effect.clear());
  progress.disabled=false;
  pause.textContent='暂停';pause.setAttribute('aria-pressed','false');pause.disabled=false;
  document.querySelectorAll('.cue').forEach(el=>{el.style.removeProperty('opacity');el.style.removeProperty('transform');el.style.removeProperty('filter');el.style.removeProperty('clip-path');});
  if(reduced.matches){showStill();return;}
  clock=createAnimation(document.querySelector('#opening-clock'),[{opacity:1},{opacity:1}],{duration:OPENING_DURATION});
  for(const el of document.querySelectorAll('.cue')){
    const key=el.dataset.cue,cue=OPENING_CUES[key]||OPENING_ADDITIONS[key];let frames;
    if(touchLayout && ['circle','web','title','eye'].includes(key)) frames=[{opacity:0},{opacity:1}];
    else if(key==='hands')frames=[{opacity:0,transform:'translate3d(0,560px,0)'},{opacity:1,transform:'translate3d(0,0,0)'}];
    else if(key==='circle'||key==='web')frames=[{opacity:1},{opacity:1}];
    else if(key==='eye')frames=[{opacity:0,filter:'blur(7px)'},{opacity:1,filter:'blur(0px)'}];
    else if(key==='title')frames=[{opacity:0,transform:'translateY(18px)',filter:'blur(5px)'},{opacity:1,transform:'translateY(0px)',filter:'blur(0px)'}];
    else if(key==='fern')frames=[{opacity:0,transform:'translateY(160px) scale(.86)'},{opacity:1,transform:'translateY(0px) scale(1)'}];
    else if(key==='snail')frames=[{opacity:0},{opacity:1}];

    else frames=[
      {opacity:0,transform:'translateY(-850px) rotate(-1.4deg)'},
      {opacity:1,transform:'translateY(-560px) rotate(-.6deg)',offset:.16},
      {opacity:1,transform:'translateY(20px) rotate(1.1deg)',offset:.72},
      {opacity:1,transform:'translateY(-9px) rotate(-.5deg)',offset:.88},
      {opacity:1,transform:'translateY(0px) rotate(0deg)'}
    ];
    createAnimation(el,frames,{delay:cue.at,duration:cue.duration,easing:key==='hanging'?'cubic-bezier(.2,.65,.3,1)':'cubic-bezier(.22,.65,.28,1)'});
  }
  for(const lid of document.querySelectorAll('.eye-lid'))createAnimation(lid,[
    {transform:'scaleY(0)',offset:0},{transform:'scaleY(0)',offset:.8},
    {transform:'scaleY(1)',offset:.86},{transform:'scaleY(1)',offset:.89},
    {transform:'scaleY(0)',offset:.98},{transform:'scaleY(0)',offset:1}
  ],{delay:OPENING_CUES.eye.at+OPENING_CUES.eye.duration,duration:2000,iterations:Infinity,easing:'ease-in-out'});
  createAnimation(document.querySelector('.rabbit-spin'),[{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{delay:OPENING_CUES.circle.at,duration:70000,iterations:Infinity,easing:'linear'});
  for(const hanging of document.querySelectorAll('.hanging')){
    const amount=Number(hanging.dataset.sway);
    createAnimation(hanging.querySelector('.pendulum-sway'),[
      {transform:'rotate(0deg)'},{transform:`rotate(${amount}deg)`,offset:.25},
      {transform:'rotate(0deg)',offset:.5},{transform:`rotate(${-amount}deg)`,offset:.75},{transform:'rotate(0deg)'}
    ],{delay:OPENING_CUES.hanging.at+OPENING_CUES.hanging.duration-300,duration:4800+amount*350,iterations:Infinity,easing:'ease-in-out'});
  }
  document.body.dataset.phase='hands';status.textContent=OPENING_CUES.hands.label;changePhase();
  if(musicOn){music.currentTime=0;music.play().catch(()=>setMusic(false));}
}
function skipOpening(){
  skipRequested=true;
  if(!loaded){status.textContent='正在准备完整首页';return;}
  cancelAnimationFrame(frameId);
  if(!clock){showStill();}
  else{
    paused=false;pausedAnimations=[];
    for(const animation of animations){
      animation.currentTime=OPENING_DURATION;
      if(Number.isFinite(animation.effect.getComputedTiming().endTime))animation.finish();
      else animation.play();
    }
    pause.textContent='暂停';pause.setAttribute('aria-pressed','false');
    changePhase();
  }
  if(document.activeElement===skip)document.querySelector('#scroll-enter').focus({preventScroll:true});
}
function setPaused(value){
  if(!clock||value===paused)return;paused=value;playful.setPaused(value);
  if(value){pausedAnimations=animations.filter(a=>a.playState==='running');pausedAnimations.forEach(a=>a.pause());}
  else{
    const completed=document.body.dataset.phase==='complete';
    pausedAnimations.forEach(a=>{
      const end=a.effect.getComputedTiming().endTime;
      if(completed&&a===clock)return;
      if(Number.isFinite(end)&&Number(a.currentTime)>=end-1)return;
      a.play();
    });
    pausedAnimations=[];
    if(completed){clock.pause();clock.currentTime=OPENING_DURATION;changePhase();}
  }
  pause.textContent=value?'继续':'暂停';pause.setAttribute('aria-pressed',String(value));
  if(value||handedOff)music.pause();else if(musicOn)music.play().catch(()=>setMusic(false));
}
async function setMusic(value){
  const request=++musicRequest;musicOn=value;
  try{
    if(value&&!paused){if(music.error)music.load();await music.play();if(request!==musicRequest){if(!musicOn)music.pause();return;}}
    else music.pause();
  }catch(error){
    if(request!==musicRequest)return;
    musicOn=error.name==='NotAllowedError' && wanted;
  }
  document.body.dataset.audioBlocked=String(musicOn && music.paused && !paused);
  document.dispatchEvent(new Event('opening-audio-state'));
  sound.textContent=musicOn?'关闭声音':'开启声音';sound.setAttribute('aria-pressed',String(musicOn));
}
async function prepare(){
  replay.disabled=true;error.hidden=true;status.textContent='正在准备画面';
  const masks=touchLayout?[]:['assets/opening/b98a4.svg','assets/opening/b1ff0.svg'].map(src=>{const img=new Image();img.src=src;return img;});
  if(!touchLayout)for(const source of stage.querySelectorAll('image')){const img=new Image();img.src=source.getAttribute('href')||source.getAttribute('xlink:href');masks.push(img);}
  try{
    if(touchLayout){
      loaded=true;
      replay.disabled=false;
      playOpening();
      return;
    }
    const decoded=Promise.all([...document.images,...masks].map(img=>img.decode()));
    playOpening();
    await decoded;
    loaded=true;replay.disabled=false;if(skipRequested)skipOpening();
  }catch(_){cancelAnimationFrame(frameId);animations.forEach(a=>a.cancel());clock=null;loaded=false;document.body.dataset.phase='error';error.hidden=false;replay.disabled=false;status.textContent='画面未能完整加载';}
}
replay.addEventListener('click',()=>loaded?playOpening():prepare());
progress.addEventListener('input',()=>{
  if(!clock)return;
  const time=Number(progress.value);cancelAnimationFrame(frameId);
  animations.forEach(a=>{a.pause();a.currentTime=time;});
  pausedAnimations=animations.filter(a=>time+1<a.effect.getComputedTiming().endTime);
  paused=true;pause.textContent='继续';pause.setAttribute('aria-pressed','true');music.pause();changePhase();
});
pause.addEventListener('click',()=>setPaused(!paused));
let wanted=sessionStorage.getItem('book-sound')!=='off';
function unlockOpening(event){
  if(!wanted || handedOff || paused || !music.paused || sound.contains(event.target))return;
  setMusic(true);
}
for(const event of ['pointerup','touchend','click','keydown']){
  window.addEventListener(event,unlockOpening,true);
}
sound.addEventListener('click',()=>{
  wanted=!wanted;
  sessionStorage.setItem('book-sound',wanted?'on':'off');
  setMusic(wanted);
});
skip?.addEventListener('click',skipOpening);
reduced.addEventListener('change',()=>reduced.matches?showStill():playOpening());
document.addEventListener('visibilitychange',()=>{
  if(handedOff)return;
  if(document.hidden){hiddenPause=!paused;setPaused(true);music.pause();}
  else if(hiddenPause){hiddenPause=false;setPaused(false);}
});
addEventListener('pagehide',()=>music.pause());
addEventListener('pageshow',event=>{
  if(event.persisted && touchLayout && !handedOff){
    handedOff=false;
    navigation.reset();
    skipOpening();
    setMusic(wanted);
  }
});
prepare();
setMusic(wanted);
