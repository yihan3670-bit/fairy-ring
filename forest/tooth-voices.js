(() => {

  const voice = document.createElement('audio');
  voice.id = 'story-voice';
  voice.preload = 'auto';
  document.body.append(voice);
  const curtain = document.createElement('div');
  curtain.style.cssText='position:fixed;inset:0;background:black;opacity:0;pointer-events:none;z-index:90;display:grid;place-items:center';
  const home = document.createElement('a');
  home.href='./';
  home.id='ending-home';
  home.setAttribute('aria-label','回到开头');
  for(const character of '回到开头'){
    const glyph=document.createElement('span');
    glyph.textContent=character;
    home.append(glyph);
  }
  home.hidden=true;

  const choices=document.createElement('div');
  choices.style.cssText='display:grid;gap:18px';
  const discussion=document.createElement('a');
  discussion.id='ending-discussion';
  discussion.href='discussion.html';
  discussion.hidden=true;
  discussion.setAttribute('aria-label','进入留言区');
  for(const letter of '进入留言区'){
    const span=document.createElement('span');
    span.textContent=letter;
    discussion.append(span);
  }
  choices.append(home,discussion);
  curtain.append(choices);
  document.body.append(curtain);
  const resume=document.createElement('button');
  resume.hidden=true;
  resume.style.cssText='position:fixed;bottom:7%;left:50%;transform:translateX(-50%);z-index:100;color:white;background:#000b;border:1px solid #fff6;border-radius:2em;padding:10px 22px';
  document.body.append(resume);
  const next=[1,1,1,1], pending=[], issued=new Set();
  let current=null, stage='', pass=false, frame=0, done=false;
  addEventListener('book-return',()=>{
    done=true;
    pending.length=0;
    cancelAnimationFrame(frame);
    voice.pause();
    finalCaption.hidden=true;
    resume.hidden=true;
  },{once:true});
  const gate=document.querySelector('#lake-enter');
  const subtitle=document.querySelector('#lake-caption');
  const finalCaption=document.querySelector('#final-caption');
  const finaleCues=[
    [0,'瞧啊，他们跳得多么欢快。'],[2.85,''],
    [3.12,'在这里，没有黎明，也没有黄昏。'],
    [6.34,'只要乐声不停，'],[7.75,'舞会便永远不会结束。'],[9.95,''],
    [10.41,'哦，对了……'],[11.52,'有件事，我忘记告诉你了。'],[13.56,''],
    [13.94,'在仙灵的世界里，'],[15.50,'一支舞的时间，'],[16.85,'便是人间的百年。'],
    [18.75,'呵呵……'],[19.77,'现在，你还记得回家的路吗？']
  ];
  const cues=[
    [0,'咦？'],[.87,'水面之下，'],[2.22,'怎么还有另一片天空？'],
    [4.04,''],[4.30,'呵呵……'],[5.26,'看来，'],[6.06,'你已经踏进它们的舞池了。'],
    [8.28,''],[8.76,'欢迎来到……'],[9.78,'仙灵的世界。']
  ];
  window.fairyLakeEye=(x,y)=>{
    if(stage!=='lake'||done)return 0;
    gate.style.left=(x*100)+'%';
    gate.style.top=(y*100)+'%';
    if(!issued.has('02'))narrate('02');
    return pass?1:0;
  };
  gate.onclick=()=>{
    if(current||stage!=='lake'||gate.hidden||done)return;
    gate.hidden=true;
    subtitle.hidden=false;
    narrate('03');
  };
  async function play(){
    if(done)return;
    resume.hidden=true;
    try {await voice.play();}
    catch(err){
      if(err.name==='NotAllowedError'){
        resume.textContent='点击聆听';
        resume.hidden=false;
      } else if(err.name!=='AbortError') console.error(err);
    }
  }
  resume.onclick=()=>{if(voice.error)voice.load();play()};
  voice.onerror=()=>{resume.textContent='语音载入失败，点击重试';resume.hidden=false;console.error(voice.src,voice.error)};
  function sync(){
    if(done)return;
    cancelAnimationFrame(frame);
    const t=voice.currentTime;
    if(current==='03'){
      let caption='';
      for(const [at,words] of cues){if(t<at)break;caption=words}
      if(subtitle.textContent!==caption)subtitle.textContent=caption;
    }
    if(current==='04'){
      const words=finaleCues.findLast(([at])=>t>=at)[1];
      if(finalCaption.textContent!==words)finalCaption.textContent=words;
      finalCaption.hidden=!words;
      const x=Math.min(1,Math.max(0,(t-13.7)/4.85));
      curtain.style.opacity=String(x*x*(3-2*x));
      if(x===1)curtain.style.pointerEvents='auto';
    }
    if(!voice.paused)frame=requestAnimationFrame(sync);
  }
  voice.onplaying=sync;
  voice.ontimeupdate=sync;
  function advance(){
    if(current || !pending.length || done)return;
    current=pending.shift();
    voice.dataset.line=current;
    if(current.includes('-')){
      window.playToothLine(current).then(()=>voice.onended()).catch(error=>{
        console.error(error);
        next[Number(current[0])-1]=Number(current[2]);
        current=null;
        delete voice.dataset.line;
        advance();
      });
      return;
    }
    voice.src=current==='02'?'forest/voices/lake-call.wav':'forest/voices/'+current+'.mp3';
    play();
  }
  voice.onended=()=>{
    if(done)return;
    if(current==='02')gate.hidden=false;
    if(current==='03'){
      subtitle.hidden=true;
      subtitle.textContent='';
      setTimeout(()=>{if(!done && stage==='lake')pass=true},420);
    }
    cancelAnimationFrame(frame);
    if(current==='04'){
      finalCaption.hidden=true;
      finalCaption.textContent='';
      done=true;
      curtain.style.opacity='1';
      curtain.style.pointerEvents='auto';
      setTimeout(()=>{discussion.hidden=home.hidden=false;home.focus({preventScroll:true})},1200);
    }
    current=null;
    delete voice.dataset.line;
    advance();
  };
  function narrate(id){
    if(issued.has(id))return;
    issued.add(id);
    pending.push(id);
    advance();
  }
  addEventListener('forest-stage',({detail})=>{
    stage=detail;
  });
  addEventListener('solstice-finale',()=>{
    if(stage==='solstice'&&!done)narrate('04');
  });
  addEventListener('forest-reaction',({detail:{id}})=>{
    if(stage!=='world'||current||done||!Number.isInteger(id)||id<1||id>4)return;
    pending.push(id+'-'+next[id-1]);
    next[id-1]=next[id-1]%3+1;
    advance();
  });
})();
