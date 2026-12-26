export function createStoryPortal({touchLayout,onActivate,onReturn,onReady}){
  if(touchLayout){
    // Release the opening scene before decoding the full illustrated book.
    return {
      ready:true,failed:false,
      gesture(){},paint(){},reset(){},retry(){},
      commit(){
        onActivate();
        location.assign('story-opening.html?from=intro');
      }
    };
  }
  const frame=document.createElement('iframe');
  frame.id='story-frame';frame.className='story-frame';frame.title='仙灵圈故事';
  frame.setAttribute('aria-hidden','true');frame.setAttribute('allow','autoplay');
  let ready=false,active=false,failed=false,timer;
  const send=(type,audio)=>frame.contentWindow?.postMessage({type,audio},location.origin);
  // Keep the call in the trusted input task. postMessage runs after it.
  function start(){
    if(!ready||active)return;
    active=true;
    frame.contentWindow.startFairyBook(onActivate());
  }
  function gesture(event,entering){
    if(!event.isTrusted||!ready||document.hidden)return;
    if(!active && entering)start();
    else if(active)frame.contentWindow.resumeFairyBook(event);
  }
  function load(){
    ready=false;failed=false;document.body.dataset.storyPrepared='false';
    clearTimeout(timer);timer=setTimeout(()=>{if(!ready){failed=true;onReady();}},25000);
    frame.src='story-opening.html?embedded=1';
  }
  addEventListener('message',event=>{
    if(event.origin!==location.origin||event.source!==frame.contentWindow)return;
    if(event.data?.type==='fairy-story-ready'){
      ready=true;failed=false;clearTimeout(timer);document.body.dataset.storyPrepared='true';onReady();
    }
  });
  frame.addEventListener('error',()=>{failed=true;onReady();});
  document.body.prepend(frame);load();
  return {
    get ready(){return ready;},get failed(){return failed;},
    retry:load,gesture,
    paint(progress){
      if(progress>.46)start();
      const opacity=ready?Math.max(0,Math.min(1,(progress-.46)/.4)):0;
      frame.style.visibility=opacity>0?'visible':'hidden';frame.style.opacity=String(opacity);
      if(progress===0&&active){active=false;send('fairy-story-pause');onReturn?.();}
    },
    commit(){
      document.body.dataset.inStory='true';frame.style.opacity='1';frame.style.visibility='visible';
      frame.style.pointerEvents='auto';frame.setAttribute('aria-hidden','false');frame.focus();
    },
    reset(){
      if(active){send('fairy-story-pause');onReturn?.();}active=false;
      document.body.dataset.inStory='false';frame.style.opacity='0';frame.style.visibility='hidden';
      frame.style.pointerEvents='none';frame.setAttribute('aria-hidden','true');
    }
  };
}
