import {OPENING_ENTRIES} from './opening-entries.js';
import {OPENING_CUES,OPENING_DURATION} from './opening-timing.js';
import {createStoryPortal} from './story-portal.js?v=sound3';

export function createOpeningNavigation({stage,onLeave,onReturn}){
  const tooltip=document.querySelector('#entry-tooltip');
  const notice=document.querySelector('#entry-notice');
  const enter=document.querySelector('#scroll-enter');
  const entryText=()=>document.body.dataset.audioBlocked==='true'?'下滑进入 · 点击有声进入':'向下滚动，进入故事';
  document.addEventListener('opening-audio-state',()=>{if(!target)enter.lastElementChild.textContent=entryText()});
  const controls=document.querySelector('.test-controls');
  const title=stage.querySelector('.title-art>img');
  const targets=OPENING_ENTRIES.map(entry=>{
    if(entry.selector){
      const button=stage.querySelector(entry.selector);
      button.dataset.entry=entry.id;
      button.setAttribute('aria-label',entry.label);
      return {...entry,button,visible:false};
    }
    const button=document.createElement('button');button.type='button';button.className='opening-entry';
    button.dataset.entry=entry.id;button.setAttribute('aria-label',entry.label);button.disabled=true;
    Object.assign(button.style,{left:entry.x+'px',top:entry.y+'px',width:entry.width+'px',height:entry.height+'px'});
    stage.append(button);return {...entry,button,visible:false};
  });
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let active=null,focused=null,ready=false,target=0,current=0,frame=0,leaving=false,noticeTimer=0,touchY=null;
  const touchLayout=document.documentElement.dataset.edition==='mobile';
  const portal=createStoryPortal({touchLayout,onActivate:()=>onLeave(true),onReturn,onReady(){if(target>0&&!frame&&!leaving)frame=requestAnimationFrame(advance);}});
  const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
  function hideHint(){
    active=null;tooltip.hidden=true;stage.style.setProperty('--mushroom-zoom','1');
    targets.forEach(entry=>{entry.button.removeAttribute('aria-describedby');entry.button.removeAttribute('data-near');});
  }
  function hint(entry,x,y,strength=1){
    if(target>0||leaving||!entry?.visible){hideHint();return;}
    active=entry;tooltip.textContent=entry.label;tooltip.hidden=false;
    const size=tooltip.offsetWidth;
    tooltip.style.left=clamp(x,size/2+12,innerWidth-size/2-12)+'px';
    tooltip.style.top=clamp(y,size+12,Math.max(size+12,innerHeight-105))+'px';
    stage.style.setProperty('--mushroom-zoom',entry.id==='mushrooms'?String(1+.13*strength):'1');
    targets.forEach(item=>item.button.toggleAttribute('data-near',item===entry));
    entry.button.setAttribute('aria-describedby','entry-tooltip');
  }
  function focusHint(entry){
    focused=entry;const rect=entry.button.getBoundingClientRect();
    hint(entry,rect.left+rect.width/2,rect.bottom+25);
  }
  for(const entry of targets){
    entry.button.addEventListener('focus',()=>focusHint(entry));
    entry.button.addEventListener('blur',()=>{focused=null;hideHint();});
    entry.button.addEventListener('click',()=>{
      if(!entry.visible||target>0||leaving)return;
      if(entry.selector && entry.button.getAttribute("aria-disabled")==="true")return;
      focusHint(entry);
      if(entry.id==='eye'){
        if(portal.failed)portal.retry();
        target=1;
        hideHint();
        if(!frame)frame=requestAnimationFrame(advance);
        return;
      }
      if(entry.href){onLeave();location.assign(entry.href);return;}
      notice.textContent=entry.label+' · 即将开启';notice.hidden=false;
      clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{notice.hidden=true;},2600);
    });
  }
  document.addEventListener('pointermove',event=>{
    if(focused&&!focused.button.matches(':focus-visible'))focused=null;
    if(event.pointerType==='touch'||focused)return;
    const playful=event.target.closest('[data-playful]');
    if(controls.contains(event.target)||enter.contains(event.target)||(playful&&playful.dataset.playful!=='tooth')){hideHint();return;}
    const rect=stage.getBoundingClientRect(),scale=rect.width/3148;
    const x=(event.clientX-rect.left)/scale,y=(event.clientY-rect.top)/scale;
    let closest=null,distance=Infinity;
    for(const entry of targets){
      if(!entry.visible)continue;
      const bounds=entry.selector?entry.button.getBoundingClientRect():null;
      const d=bounds?Math.hypot((event.clientX-bounds.left-bounds.width/2)/(bounds.width/2+65*scale),(event.clientY-bounds.top-bounds.height/2)/(bounds.height/2+65*scale)):Math.hypot((x-entry.x-entry.width/2)/(entry.width/2+65),(y-entry.y-entry.height/2)/(entry.height/2+65));
      if(d<1&&d<distance){closest=entry;distance=d;}
    }
    if(closest)hint(closest,event.clientX,event.clientY-24,clamp((1-distance)*2));else hideHint();
  },{passive:true});
  document.addEventListener('pointerleave',()=>{if(!focused)hideHint();});
  function paint(){
    const zoom=reduced.matches?1:1+(touchLayout ? 0.24 :4.8)*current*current;
    const fade=1-clamp((current-.58)/.42);
    document.documentElement.style.setProperty('--story-zoom',String(zoom));
    document.documentElement.style.setProperty('--story-opacity',String(fade));
    document.documentElement.style.setProperty('--entry-progress',String(current));
    title.style.opacity=String(1-clamp(current*3));
    document.body.dataset.entering=String(current>.002||target>0);
    portal.paint(current);
    enter.lastElementChild.textContent=portal.failed?'故事加载失败，点击重试':target>.42&&!portal.ready?'正在准备森林…':entryText();
  }
  function advance(){
    frame=0;const destination=portal.ready?target:Math.min(target,.42);
    current+=(destination-current)*.16;
    if(Math.abs(destination-current)<.001)current=destination;
    paint();
    if(current>=.995&&!leaving){
      leaving=true;portal.commit();return;
    }
    if(current!==destination)frame=requestAnimationFrame(advance);
  }
  function move(delta){
    if(!ready||leaving)return;
    if(delta>0)portal.prepare();target=clamp(target+delta/1000);hideHint();notice.hidden=true;
    if(!frame)frame=requestAnimationFrame(advance);
  }
  // A swipe can reach the book before the finger lifts. Retry on release.
  for(const kind of ['pointerdown','pointerup','touchend','keydown','click']){
    document.addEventListener(kind,event=>{
      if(target>0)portal.gesture(event,target===1);
    },{passive:true});
  }
  function interactive(element){return !!element.closest('button,input,a,.test-controls,[data-playful]');}
  addEventListener('wheel',event=>{
    if(event.ctrlKey||Math.abs(event.deltaX)>Math.abs(event.deltaY)||interactive(event.target)||!ready)return;
    event.preventDefault();move(event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1));
  },{passive:false});
  addEventListener('touchstart',event=>{touchY=interactive(event.target)?null:event.touches[0]?.clientY;},{passive:true});
  addEventListener('touchmove',event=>{
    if(touchY===null||!ready)return;
    const next=event.touches[0]?.clientY;if(next===undefined)return;
    event.preventDefault();move((touchY-next)*2.2);touchY=next;
  },{passive:false});
  addEventListener('keydown',event=>{
    if(event.key==='Escape'&&target>0){target=0;if(!frame)frame=requestAnimationFrame(advance);return;}
    if(interactive(event.target)||!ready)return;
    if(['ArrowDown','PageDown',' '].includes(event.key)){event.preventDefault();move(260);}
    if(['ArrowUp','PageUp'].includes(event.key)){event.preventDefault();move(-260);}
  });
  enter.addEventListener('click',()=>{if(portal.failed)portal.retry();if(ready){portal.prepare();target=1;hideHint();if(!frame)frame=requestAnimationFrame(advance);}});
  return {
    sync(time){
      ready=time>=OPENING_DURATION;enter.hidden=!ready;
      for(const entry of targets){const cue=OPENING_CUES[entry.cue];entry.visible=time>=cue.at+cue.duration;entry.button.disabled=!entry.visible;}
      if(active&&!active.visible)hideHint();
    },
    reset(){
      cancelAnimationFrame(frame);frame=0;current=target=0;ready=false;leaving=false;focused=null;
      portal.reset();
      enter.hidden=true;notice.hidden=true;hideHint();paint();
    }
  };
}
