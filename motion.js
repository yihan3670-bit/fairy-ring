import { ringInfluence, advanceRingRotation, storyLineLength, buildStoryRoute, storyStrokeSegment } from './ring-interaction.js';

(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const stage = $('#stage'), shell = $('#stage-shell'), artwork = $('#artwork');
  const autoButton = $('#auto'), soundButton = $('#sound'), motionButton = $('#motion');
  const ring = $('#ring'), ear = $('#ear');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = $('#spores'), ctx = canvas.getContext('2d');
  const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  let reduced = media.matches, auto = false, sound = false, scale = 1, mobile = false;
  let last = 0, dirty = true, ringActive = false, svg, path, pathLength = 0, records = [];
  const music = $('#background-music');
  music.volume = .45;
  let soundRequest = 0;
  let width = innerWidth, height = innerHeight;
  const pointer = { x: 0, y: 0, active: false };
  let ringBounds = null, rotation = { angle: 0, velocity: 0 };
  let autoPosition = 0;
  let pathStart = 0, pathDrawn = 0, pathTarget = 0, pathWaypoints = [];
  let pathRoute;
  const mobileCopy = [...document.querySelectorAll('.mobile-copy')];
  const spores = Array.from({length:36}, () => ({x:Math.random(), y:Math.random(), r:.3+Math.random(), v:.000004+Math.random()*.000009, a:.1+Math.random()*.35}));
  const mobileSlots = {
    1:{x:250,y:480,w:1789}, 3:{x:250,y:4260,w:1270},
    4:{x:160,y:1510,w:800}, 5:{x:490,y:2320,w:1450},
    6:{x:1360,y:5710,w:530}, 7:{x:140,y:1000,w:1759},
    8:{x:180,y:4050,w:1500}, 9:{x:1440,y:3700,w:450},
    10:{x:1480,y:3800,w:270}, 11:{x:1200,y:6310,w:480},
    12:{x:340,y:5660,w:1100}
  };
  const speeds = {1:.045,3:.008,4:-.025,5:.02,6:-.015,7:-.012,8:-.012,9:-.01,10:-.01,11:.012,12:-.008};

  function layout() {
    if (!svg) return;
    const artHeight = mobile ? 7200 : 2262;
    // Keep the asset's root dimensions intact; its internal viewport expands on phones.
    svg.style.overflow = 'visible';
    const clip = svg.querySelector('clipPath rect');
    if (clip) clip.setAttribute('height', String(artHeight));
    for (const r of records) {
      r.hidden = mobile && r.index >= 13;
      r.outer.style.display = r.hidden ? 'none' : '';
      const slot = mobile && mobileSlots[r.index];
      if (slot) {
        const s = slot.w / r.box.width;
        r.position.setAttribute('transform', `translate(${slot.x} ${slot.y}) scale(${s}) translate(${-r.box.x} ${-r.box.y})`);
        r.y = slot.y; r.h = r.box.height * s; r.cx = r.box.x+r.box.width/2; r.cy = r.box.y+r.box.height/2;
      } else {
        r.position.removeAttribute('transform');
        r.y = r.box.y; r.h = r.box.height;
      }
      if (mobile && r.index === 2) {
        r.position.setAttribute('transform', 'scale(1 3.8)');
        r.y = r.box.y*3.8; r.h = r.box.height*3.8;
      }
    }
    // Original SVG width, height and viewBox stay unchanged.
  }
  function resize() {
    scale = innerWidth/2039; mobile = innerWidth <= 700;
    document.documentElement.style.setProperty('--stage-scale', String(scale));
    stage.style.transform = `scale(${scale})`;
    shell.style.height = `${(mobile ? 7200 : 2262)*scale}px`;
    artwork.style.height = `${mobile ? 7200 : 2262}px`;
    width = innerWidth; height = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = width*dpr; canvas.height = height*dpr;
    ctx?.setTransform(dpr,0,0,dpr,0,0); layout(); dirty = true;
  }
  function connectArtwork() {
    try {
      if (records.length) return;
      svg = artwork.contentDocument?.documentElement;
      if (!svg || svg.localName !== 'svg') throw Error('Illustration is unavailable');
      const doc = svg.ownerDocument, rootGroup = svg.querySelector(':scope > g');
      const originals = [...rootGroup.children];
      if (originals.length !== 16) throw Error('Unexpected artwork structure');
      const style = doc.createElementNS('http://www.w3.org/2000/svg','style');
      style.textContent = '.art-reveal{transition:opacity 3.2s cubic-bezier(.2,.6,.25,1);will-change:opacity}.art-reveal[data-layer="13"],.art-reveal[data-layer="14"],.art-reveal[data-layer="15"]{transition-duration:4.2s}.still .art-reveal{transition:none}.art-move{will-change:transform}.still .art-move{will-change:auto}';
      svg.append(style);
      originals.forEach((original,index) => {
        const box = original.getBBox();
        const outer = doc.createElementNS(svg.namespaceURI,'g');
        const position = doc.createElementNS(svg.namespaceURI,'g');
        const move = doc.createElementNS(svg.namespaceURI,'g');
        const turn = doc.createElementNS(svg.namespaceURI,'g');
        outer.dataset.layer = String(index); outer.classList.add('art-reveal');
        move.classList.add('art-move');
        original.before(outer); outer.append(position); position.append(move); move.append(turn); turn.append(original);
        records.push({index,outer,position,move,turn,box,y:box.y,h:box.height,speed:speeds[index]||0});
      });
      path = records[2].turn.querySelector('path'); pathLength = path.getTotalLength();
      pathRoute = buildStoryRoute(length => path.getPointAtLength(length), pathLength, records[7].box.y);
      pathStart = pathRoute.start; pathWaypoints = pathRoute.waypoints;
      const initialStroke = storyStrokeSegment(pathRoute, 0);
      path.style.strokeDasharray = initialStroke.dasharray;
      path.style.strokeDashoffset = String(initialStroke.offset);
      document.body.dataset.artwork = 'ready'; layout(); dirty = true;
    } catch (error) {
      document.body.dataset.artwork = 'static';
      console.warn('The illustration remains available without layered animation.',error.message);
    }
  }
  artwork.addEventListener('load',connectArtwork);
  if (artwork.contentDocument?.documentElement?.localName === 'svg') connectArtwork();

  function stopAuto() { auto=false; autoButton.setAttribute('aria-pressed','false'); autoButton.textContent='Auto scroll'; }
  function applyMotion() {
    document.body.classList.toggle('reduced',reduced);
    motionButton.setAttribute('aria-pressed',String(reduced));
    motionButton.textContent = reduced ? 'Motion reduced' : 'Reduce motion';
    if (reduced) stopAuto(); dirty=true;
  }
  motionButton.addEventListener('click',()=>{reduced=!reduced;applyMotion();});
  media.addEventListener('change',e=>{reduced=e.matches;applyMotion();});
  autoButton.addEventListener('click',()=>{
    if(auto){stopAuto();return;}
    if(reduced){reduced=false;applyMotion();}
    autoPosition=scrollY;auto=true;autoButton.textContent='Pause scroll';autoButton.setAttribute('aria-pressed','true');
  });
  for(const event of ['wheel','touchstart']) window.addEventListener(event,stopAuto,{passive:true});
  window.addEventListener('keydown',e=>{if(['Escape','ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))stopAuto();});
  document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',stopAuto));

  function syncSoundControls() {
    soundButton.setAttribute('aria-pressed',String(sound));
    soundButton.textContent=sound?'Sound on':'Sound off';
    ear.setAttribute('aria-pressed',String(sound));
  }
  async function setSound(next){
    const request = ++soundRequest;
    try{
      sound=next;
      if(next){
        if(music.error)music.load();
        await music.play();
        if(request!==soundRequest){if(!sound)music.pause();return;}
      }else music.pause();
      syncSoundControls();
    }catch(_){
      if(request!==soundRequest)return;
      sound=false;syncSoundControls();soundButton.textContent='Retry sound';
    }
  }
  soundButton.addEventListener('click',()=>setSound(!sound));
  $('.begin').addEventListener('click',()=>setSound(true));
  ear.addEventListener('click',()=>{ringActive=true;setSound(!sound);});
  ring.addEventListener('click',()=>{
    ringActive=!ringActive;ring.setAttribute('aria-pressed',String(ringActive));
    $('.ending-whisper').textContent=ringActive?'A melody, somewhere between the trees.':'Listen closely.';
    if(ringActive&&!sound)setSound(true);dirty=true;
  });
  window.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    pointer.x = event.clientX; pointer.y = event.clientY; pointer.active = true;
  }, {passive:true});
  document.addEventListener('pointerleave', () => { pointer.active = false; });
  window.addEventListener('blur', () => { pointer.active = false; });
  document.addEventListener('visibilitychange',()=>{
    last=0;
    if(document.hidden){stopAuto();music.pause();}
    else{if(sound)music.play().catch(()=>{sound=false;syncSoundControls();});dirty=true;}
  });
  window.addEventListener('pagehide',()=>music.pause());

  function update(){
    const bounds=stage.getBoundingClientRect(),storyY=-bounds.top/scale;
    const max=document.documentElement.scrollHeight-innerHeight,pct=max>0?clamp(scrollY/max):0;
    $('#progress span').style.transform=`scaleX(${pct})`;$('#progress').setAttribute('aria-valuenow',String(Math.round(pct*100)));
    const edge=(innerHeight*.84-bounds.top)/scale;
    svg?.classList.toggle('still',reduced);
    for(const r of records){
      if(r.hidden)continue;
      const show=reduced||r.index<3||r.revealed||r.y<edge;
      if (show) r.revealed = true;
      r.outer.style.opacity=show?'1':'0';
      const dy=reduced?0:clamp((storyY+innerHeight/scale/2-r.y-r.h/2)*r.speed,-32,32);
      r.move.setAttribute('transform',`translate(0 ${dy})`);
    }
    for (const copy of mobileCopy) {
      if (reduced || (mobile && copy.offsetTop < edge)) copy.classList.add('is-visible');
    }
    ringBounds = ring.getBoundingClientRect();
    if (path) {
      pathTarget = Math.max(pathTarget, storyLineLength(pathWaypoints, mobile ? edge / 3.8 : edge));
    }
    dirty=false;
  }
  function drawStoryLine(dt) {
    if (!path || document.hidden) return;
    const target = reduced ? pathLength - pathStart : pathTarget;
    const next = reduced ? target : pathDrawn + (target - pathDrawn) * (1 - Math.exp(-dt / 650));
    if (Math.abs(next - pathDrawn) > .01 || reduced) {
      pathDrawn = next;
      const stroke = storyStrokeSegment(pathRoute, pathDrawn);
      path.style.strokeDasharray = stroke.dasharray;
      path.style.strokeDashoffset = String(stroke.offset);
    }
  }
  function rotateRing(dt) {
    const r = records[8];
    if (!r || document.hidden) return;
    const influence = ring.matches(':focus-visible') ? 1 : ringInfluence(pointer, ringBounds);
    const next = advanceRingRotation(rotation, influence, dt, reduced);
    if (next.angle !== rotation.angle) {
      r.turn.setAttribute('transform', `rotate(${next.angle} ${r.box.x+r.box.width/2} ${r.box.y+r.box.height/2})`);
    }
    rotation = next;
  }
  function draw(dt,time){
    if(!ctx||reduced||document.hidden)return;ctx.clearRect(0,0,width,height);
    for(const s of spores){s.y-=dt*s.v;if(s.y<-.02){s.y=1.02;s.x=Math.random();}
      ctx.fillStyle=`rgba(223,224,210,${s.a})`;ctx.beginPath();ctx.arc(s.x*width+Math.sin(time*.00012+s.x*14)*24,s.y*height,s.r,0,Math.PI*2);ctx.fill();}
  }
  function frame(time){
    const dt=last?Math.min(time-last,50):16;last=time;
    if(auto&&!document.hidden){autoPosition+=dt*.014;window.scrollTo({top:autoPosition,behavior:'instant'});dirty=true;if(scrollY+innerHeight>=document.documentElement.scrollHeight-2)stopAuto();}
    if(dirty)update();drawStoryLine(dt);rotateRing(dt);draw(dt,time);requestAnimationFrame(frame);
  }
  window.addEventListener('resize',resize,{passive:true});window.addEventListener('scroll',()=>{dirty=true;},{passive:true});
  document.body.classList.add('story-ready');
  resize();applyMotion();update();requestAnimationFrame(frame);
})();
