import {OPENING_CUES,OPENING_ADDITIONS} from './opening-timing.js';

export const SNAIL={width:240,stage:3148,speed:24,maxThrow:1500};
export function clampSnail(x){return Math.max(0,Math.min(SNAIL.stage-SNAIL.width,x));}
export function dragSnail(clientX,startClientX,startX,scale){return clampSnail(startX+(clientX-startClientX)/Math.max(scale,.001));}
export function coastSnail(x,velocity,dt){
  const step=Math.min(Math.max(dt,0),.05);
  return {x:x+velocity*step,velocity:SNAIL.speed+(velocity-SNAIL.speed)*Math.exp(-2.2*step)};
}
export function dragTooth(dx,dy){return {x:220*Math.tanh(dx/220),y:180*Math.tanh(dy/180)};}
export function springTooth(state,dt){
  const step=Math.min(Math.max(dt,0),1/30),next={...state};
  for(const axis of ['x','y']){
    const velocity=axis==='x'?'vx':'vy';
    next[velocity]+=(-180*next[axis]-12*next[velocity])*step;
    next[axis]+=next[velocity]*step;
  }
  return next;
}

export function createOpeningPlayful({stage}){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const controls=[...stage.querySelectorAll('[data-playful]')];
  const status=document.querySelector('#opening-interaction-status');
  const snail=stage.querySelector('.playful-snail');
  const travel=stage.querySelector('.snail-travel');
  const snailBody=snail.querySelector('.snail-body');
  const reactions=new Map();
  const elasticControls=new Map([...stage.querySelectorAll('.playful-tooth,.playful-web')].map(control=>[control,{x:0,y:0,vx:0,vy:0,drag:null,suppressClick:false}]));
  let x=0,velocity=SNAIL.speed,drag=null,last=0,paused=false;
  const usable=control=>control.dataset.ready==='true'&&document.body.dataset.entering!=='true'&&document.body.dataset.inStory!=='true';
  function react(element,frames,duration){
    reactions.get(element)?.cancel();
    const animation=element.animate(frames,{duration:reduced.matches?160:duration,easing:'ease-out'});
    reactions.set(element,animation);
  }
  function paint(){travel.style.transform=`translate(${x}px,0)`;travel.dataset.x=x.toFixed(2);}
  function fernBounce(control){
    control.dataset.bounces=String(Number(control.dataset.bounces||0)+1);
    for(const [i,leaf] of [...control.querySelectorAll('.fern-frond')].entries()){
      const sign=i?-1:1;
      react(leaf,reduced.matches?[{opacity:.7},{opacity:1}]:[
        {transform:'rotate(0deg) scale(1)'},
        {transform:`rotate(${sign*9}deg) scale(1.12,.78)`,offset:.15},
        {transform:`rotate(${-sign*7}deg) scale(.91,1.12)`,offset:.35},
        {transform:`rotate(${sign*4}deg) scale(1.055,.94)`,offset:.55},
        {transform:`rotate(${-sign*2}deg) scale(.98,1.025)`,offset:.75},
        {transform:'rotate(0deg) scale(1)'}
      ],1050+i*100);
    }
    status.textContent='蕨类叶片弹了起来。';
  }
  function toothExpression(control){
    const expressions=['惊讶','生气','晕眩'];
    const count=Number(control.dataset.reactions||0)+1;
    control.dataset.reactions=String(count);
    const skin=control.querySelector('.tooth-skin');
    const state=(count-1+(skin.dataset.initialMood==='surprised'?1:0))%expressions.length;
    control.dataset.expression=expressions[state];
    skin.setAttribute('fill',state===1?skin.dataset.angryFill:skin.dataset.surprisedFill);
    const body=control.querySelector('.tooth-reaction');
    const shapes=[
      ['scale(1)','scale(.78,1.35) rotate(-9deg)','scale(1.24,.8) rotate(7deg)','scale(.94,1.06)','scale(1)'],
      ['scale(1)','scale(1.3,.72) rotate(12deg)','scale(.88,1.18) rotate(-8deg)','scale(1.06,.96)','scale(1)'],
      ['rotate(0deg)','rotate(-20deg) scale(1.15)','rotate(18deg) scale(.94,1.08)','rotate(-11deg)','rotate(0deg)']
    ][state];
    react(body,reduced.matches?[{opacity:.65},{opacity:1}]:shapes.map(transform=>({transform})),820);
    react(control.querySelector('.tooth-stars'),[{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.65},{opacity:0}],1100);
    status.textContent='牙齿变成了'+expressions[state]+'的表情。';
  }
  function paintTooth(control,state){
    control.style.transform=`translate(${state.x}px,${state.y}px)`;
    control.dataset.pullX=state.x.toFixed(2);control.dataset.pullY=state.y.toFixed(2);
    if(control.dataset.playful==='web'){
      control.style.transform+=` rotate(${state.x*.035}deg) scale(${1+Math.abs(state.x)*.0004},${1+Math.abs(state.y)*.0004})`;
      return;
    }
    const thread=control.closest('.pendulum-sway').querySelector('[data-tooth-thread]');
    const length=Number(thread.dataset.toothThread),height=length+state.y;
    thread.style.transform=`rotate(${-Math.atan2(state.x,height)*180/Math.PI}deg) scaleY(${Math.hypot(state.x,height)/length})`;
  }
  for(const [control,state] of elasticControls){
    control.addEventListener('pointerdown',event=>{
      if(event.button!==0||!usable(control))return;
      event.preventDefault();event.stopPropagation();
      state.drag={id:event.pointerId,x:event.clientX,y:event.clientY,startX:state.x,startY:state.y,scale:stage.getBoundingClientRect().width/3148,moved:false};
      state.vx=state.vy=0;state.suppressClick=false;
      control.dataset.dragging='true';control.setPointerCapture(event.pointerId);if(control.dataset.playful!=="web")control.focus({preventScroll:true});
    });
    control.addEventListener('pointermove',event=>{
      const pull=state.drag;if(!pull||pull.id!==event.pointerId)return;
      event.preventDefault();event.stopPropagation();
      const dx=event.clientX-pull.x,dy=event.clientY-pull.y;
      pull.moved ||= Math.hypot(dx,dy)>5;
      Object.assign(state,dragTooth(pull.startX+dx/pull.scale,pull.startY+dy/pull.scale));paintTooth(control,state);
    });
    const releasePull=event=>{
      if(!state.drag||state.drag.id!==event.pointerId)return;
      event.stopPropagation();state.suppressClick=state.drag.moved;state.drag=null;
      control.dataset.dragging='false';
      if(control.hasPointerCapture(event.pointerId))control.releasePointerCapture(event.pointerId);
      if(state.suppressClick)status.textContent=(control.dataset.playful==='web'?'蜘蛛网':'牙齿')+'弹回了原处。';
      if(reduced.matches){state.x=state.y=state.vx=state.vy=0;paintTooth(control,state);}
    };
    control.addEventListener('pointerup',releasePull);control.addEventListener('pointercancel',releasePull);
    control.addEventListener('lostpointercapture',releasePull);
    control.addEventListener('click',event=>{if(state.suppressClick){event.preventDefault();event.stopImmediatePropagation();state.suppressClick=false;}},true);
  }
  for(const control of controls){
    if(control.dataset.playful==='snail')continue;
    const activate=event=>{
      if(!usable(control))return;
      event.preventDefault();event.stopPropagation();
      if(control.dataset.playful==='fern')fernBounce(control);
      else if(control.dataset.playful==='web'){
        control.dataset.bounces=String(Number(control.dataset.bounces||0)+1);
        if(reduced.matches)react(control,[{opacity:.65},{opacity:1}],160);
        else{const state=elasticControls.get(control);state.x+=35;state.y-=24;state.vx=180;state.vy=-140;paintTooth(control,state);}
        status.textContent='蜘蛛网轻轻弹动起来。';
      }else {
        toothExpression(control);
        
      }
    };
    control.addEventListener('click',activate);
    control.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();if(!event.repeat)control.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
  }
  snail.addEventListener('pointerdown',event=>{
    if(event.button!==0||!usable(snail))return;
    event.preventDefault();event.stopPropagation();
    const scale=stage.getBoundingClientRect().width/3148;
    drag={id:event.pointerId,startClientX:event.clientX,startX:x,scale,lastX:event.clientX,lastAt:performance.now(),lastMove:0,velocity:0};
    velocity=0;snail.setPointerCapture(event.pointerId);snail.dataset.dragging='true';
    react(snailBody,[{transform:'scale(1)'},{transform:'scale(1.12,.88)'}],160);
  });
  snail.addEventListener('pointermove',event=>{
    if(!drag||event.pointerId!==drag.id)return;
    event.preventDefault();event.stopPropagation();
    const now=performance.now(),dt=Math.max(.008,(now-drag.lastAt)/1000);
    x=dragSnail(event.clientX,drag.startClientX,drag.startX,drag.scale);
    drag.velocity=Math.max(-SNAIL.maxThrow,Math.min(SNAIL.maxThrow,(event.clientX-drag.lastX)/drag.scale/dt));
    drag.lastX=event.clientX;drag.lastAt=now;drag.lastMove=now;paint();
  });
  function release(event,cancelled=false){
    if(!drag||event.pointerId!==drag.id)return;
    event.stopPropagation();
    velocity=cancelled||performance.now()-drag.lastMove>150?SNAIL.speed:drag.velocity;
    const pointer=drag.id;drag=null;snail.dataset.dragging='false';
    if(snail.hasPointerCapture(pointer))snail.releasePointerCapture(pointer);
    react(snailBody,[{transform:'scale(1.12,.88)'},{transform:'scale(.94,1.08)'},{transform:'scale(1)'}],450);
    status.textContent='蜗牛回到底部，继续向右爬。';
  }
  snail.addEventListener('pointerup',event=>release(event));
  snail.addEventListener('pointercancel',event=>release(event,true));
  snail.addEventListener('lostpointercapture',()=>{if(drag){drag=null;velocity=SNAIL.speed;snail.dataset.dragging='false';}});
  snail.addEventListener('keydown',event=>{
    if(!usable(snail)||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();event.stopPropagation();
    if(event.key==='Home')x=0;
    else if(event.key==='End')x=SNAIL.stage-SNAIL.width;
    else x=clampSnail(x+(event.key==='ArrowRight'?1:-1)*(event.shiftKey?540:180));
    velocity=SNAIL.speed;paint();
  });
  function frame(time){
    const dt=last?(time-last)/1000:0;last=time;
    if(!document.hidden&&!paused)for(const [control,state] of elasticControls){
      if(state.drag||!usable(control))continue;
      if(Math.abs(state.x)+Math.abs(state.y)+Math.abs(state.vx)+Math.abs(state.vy)<.08){
        if(state.x||state.y){state.x=state.y=state.vx=state.vy=0;paintTooth(control,state);}continue;
      }
      Object.assign(state,springTooth(state,dt));paintTooth(control,state);
    }
    if(!document.hidden&&!paused&&!drag&&usable(snail)&&!reduced.matches){
      const next=coastSnail(x,velocity,dt);x=next.x;velocity=next.velocity;
      if(x>SNAIL.stage){x=-SNAIL.width;velocity=SNAIL.speed;}
      if(x<0&&velocity<0){x=0;velocity=SNAIL.speed;}
      paint();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return {
    sync(time){for(const control of controls){
      const cue=OPENING_CUES[control.dataset.cueKey]||OPENING_ADDITIONS[control.dataset.cueKey],ready=time>=cue.at+cue.duration;
      control.dataset.ready=String(ready);control.setAttribute('aria-disabled',String(!ready));control.setAttribute('tabindex',ready?'0':'-1');
    }},
    setPaused(value){paused=value;last=0;},
    reset(){
      if(drag&&snail.hasPointerCapture(drag.id))snail.releasePointerCapture(drag.id);
      drag=null;paused=false;x=0;velocity=SNAIL.speed;last=0;paint();
      for(const animation of reactions.values())animation.cancel();reactions.clear();
      snail.dataset.dragging='false';
      for(const [tooth,state] of elasticControls){
        const pointer=state.drag?.id;
        state.drag=null;state.x=state.y=state.vx=state.vy=0;state.suppressClick=false;
        if(pointer!==undefined&&tooth.hasPointerCapture(pointer))tooth.releasePointerCapture(pointer);
        tooth.dataset.dragging='false';paintTooth(tooth,state);
        if(tooth.dataset.playful==='web'){tooth.dataset.bounces='0';continue;}
        tooth.dataset.reactions='0';tooth.dataset.expression='原样';
        tooth.querySelector('.tooth-skin').setAttribute('fill',tooth.querySelector('.tooth-skin').dataset.baseFill);
      }
      this.sync(0);
    }
  };
}
