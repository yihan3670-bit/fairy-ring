(() => {
  const cue = document.querySelector('#whisper');
  const line = cue.querySelector('span');
  const lights = [...cue.querySelectorAll('i')];
  const spirits = new Set(['tooth','fire','lily','snail','drop']);
  const visited = new Set();
  let stage='', near=false, moving=false, ready=false, overLeft=false, timer;
  function update(delay=0) {
    clearTimeout(timer);
    const walk=stage==='world' && near && !moving && !overLeft;
    const dance=stage==='solstice' && visited.size<5;
    if(!ready || !(walk || dance)){
      cue.classList.remove('visible');
      return;
    }
    line.textContent=walk?'向左拖动蜗牛的左触角，沿溪前行':'轻点五位精灵，唤醒湖心';
    cue.classList.toggle('dance',dance);
    lights.forEach((light,i)=>light.classList.toggle('lit',i<visited.size));
    if(delay)timer=setTimeout(()=>cue.classList.add('visible'),delay);
    else cue.classList.add('visible');
  }
  new MutationObserver(()=>{
    ready=document.querySelector('#loading').hidden;
    update(900);
  }).observe(document.querySelector('#loading'),{attributes:true,attributeFilter:['hidden']});
  addEventListener('forest-stage',({detail})=>{
    if(stage===detail)return;
    stage=detail;
    if(stage==='solstice')visited.clear();
    update(stage==='solstice'?1600:550);
  });
  addEventListener('forest-grip',({detail})=>{
    if(detail.id!==8)return;
    near=detail.x>=0;
    moving=detail.keys===1;
    update(550);
  });
  addEventListener('forest-focus',({detail})=>{
    const hover=detail==='left-feeler' && document.querySelector('canvas').classList.contains('tracking');
    if(stage==='world' && overLeft!==hover){overLeft=hover;update(450)}
  });
  addEventListener('forest-sound',({detail})=>{
    if(stage!=='solstice'||!spirits.has(detail)||visited.has(detail))return;
    visited.add(detail);
    if(visited.size===5){
      lights[4].classList.add('lit');
      clearTimeout(timer);
      timer=setTimeout(()=>update(),420);
    }else update();
  });
  addEventListener('keydown',event=>{
    if(stage!=='solstice'||event.code!=='KeyR'||event.repeat||event.ctrlKey||event.metaKey||event.altKey)return;
    visited.clear();
    update(900);
  });
  addEventListener('solstice-finale',()=>{clearTimeout(timer);cue.classList.remove('visible')});
})();
