(() => {
  const compact=document.documentElement.dataset.quality==='lite';
  const streams=new Set();
  function playStream(sound){
    if(!exited&&!sound.cancelled&&!document.hidden&&sound.audio.paused)
      sound.audio.play().catch(err=>{if(err.name!=='NotAllowedError'&&err.name!=='AbortError')console.error(err)});
  }
  function stream(name){
    const audio=new Audio('forest/audio/'+name+'.mp3');
    audio.loop=true;
    const source=ctx.createMediaElementSource(audio),gain=ctx.createGain();
    source.connect(gain).connect(mix);
    gain.gain.value=0;
    const sound={name,audio,source,gain};
    streams.add(sound);
    audio.addEventListener('playing',()=>{if(!sound.cancelled)fade(gain.gain,level[name],1.6)},{once:true});
    playStream(sound);
    return sound;
  }
  function dispose(sound){
    sound.audio.pause();sound.audio.removeAttribute('src');sound.audio.load();
    sound.source.disconnect();sound.gain.disconnect();streams.delete(sound);
  }
  const ctx=new AudioContext();
  const voice=document.querySelector('#story-voice');
  const mix=ctx.createGain();
  mix.connect(ctx.destination);
  const level={forest:.145,world:.13,dance:.19,grow:.93,boing:.42,wave:1.6,tooth:.48,fire:.205,lily:2.5,snail:.32,drop:.88,sun:.29};
  const spirits=['tooth','fire','lily','snail','drop','sun'];
  const files=new Map();
  let track=null,growth=null,wave=null,bounce=null,spirit=null,stage='',closing=false,exited=false;
  const unlock=()=>{
    if(track?.audio)playStream(track);
    if(!exited && track && !track.source && !files.has(track.name)){
      track=start(track.name,true);
    }
    if(!exited&&!document.hidden&&ctx.state!=='running')ctx.resume().catch(console.error);
  };
  for(const type of ['pointerdown','pointerup','keydown','touchend'])addEventListener(type,unlock,true);
  document.addEventListener('visibilitychange',()=>{
    if(exited)return;
    if(document.hidden){for(const s of streams)s.audio.pause();ctx.suspend()}else unlock();
  });
  function exit(){
    if(exited)return;
    exited=true;
    for(const s of streams)dispose(s);
    ctx.close();
  }
  addEventListener('book-return',exit);
  addEventListener('pagehide',e=>{if(!e.persisted)exit()});
  function load(name){
    if(!files.has(name)){
      const url='forest/audio/'+name+(name==='grow'||name==='wave'||spirits.includes(name)?'.wav':'.mp3');
      const file=fetch(url).then(r=>{
        if(!r.ok)throw Error(url+' '+r.status);
        return r.arrayBuffer();
      }).then(data=>ctx.decodeAudioData(data));
      files.set(name,file);
      file.catch(()=>files.delete(name));
    }
    return files.get(name);
  }
  function fade(param,value,seconds){
    const t=ctx.currentTime;
    param.cancelScheduledValues(t);
    param.setValueAtTime(param.value,t);
    param.linearRampToValueAtTime(value,t+seconds);
  }
  function stop(sound,seconds){
    if(!sound)return;
    sound.cancelled=true;
    if(!sound.source)return;
    fade(sound.gain.gain,0,seconds);
    if(sound.audio){setTimeout(()=>{if(streams.has(sound))dispose(sound)},seconds*1000);return}
    sound.source.stop(ctx.currentTime+seconds);
  }
  function start(name,music=false){
    const sound={name};
    load(name).then(buffer=>{
      if(exited||sound.cancelled)return;
      const source=sound.source=ctx.createBufferSource();
      const gain=sound.gain=ctx.createGain();
      source.buffer=buffer;
      source.connect(gain).connect(music?mix:ctx.destination);
      gain.gain.value=music?0:level[name];
      if(music){
        source.loop=true;
        fade(gain.gain,level[name],1.6);
      }
      source.onended=()=>{
        source.disconnect();gain.disconnect();
        if(sound===growth){growth=null;balance()}
        if(sound===wave){wave=null;balance()}
        if(sound===spirit)spirit=null;
        if(sound===bounce)bounce=null;
      };
      source.start();
    }).catch(console.error);
    return sound;
  }
  function music(name){
    if(track?.name===name)return;
    if(track){stop(track,1.3);files.delete(track.name)}
    track=name?(compact?stream(name):start(name,true)):null;
  }
  const lines=new Map();
  let toothSpeaking=false;
  function prepareLine(id){
    if(!lines.has(id)){
      const promise=fetch('forest/voices/'+id+'.wav').then(response=>{
        if(!response.ok)throw Error(id+' HTTP '+response.status);
        return response.arrayBuffer();
      }).then(data=>ctx.decodeAudioData(data));
      lines.set(id,promise);
      promise.catch(()=>lines.delete(id));
    }
    return lines.get(id);
  }
  function preloadLines(){
    for(let line=1;line<=3;line++){
      for(let plant=1;plant<=4;plant++)prepareLine(plant+'-'+line).catch(console.error);
    }
  }
  window.playToothLine=async id=>{
    unlock();
    const buffer=await prepareLine(id);
    if(exited)return;
    const source=ctx.createBufferSource();
    source.buffer=buffer;
    source.connect(ctx.destination);
    toothSpeaking=true;
    balance();
    await new Promise(resolve=>{
      source.onended=resolve;
      source.start();
    });
    source.disconnect();
    toothSpeaking=false;
    balance();
  };
  function balance(){
    if(exited||closing)return;
    const speaking=toothSpeaking||(!voice.paused&&!voice.ended);
    fade(mix.gain,speaking ? .26 : growth ? .48 : wave ? .61 : 1, (speaking||growth||wave) ? .12 : .85);
  }
  for(const event of ['play','pause','ended'])voice.addEventListener(event,balance);
  voice.addEventListener('timeupdate',()=>{
    if(voice.dataset.line==='04'&&voice.currentTime>=13.7&&!closing){
      closing=true;
      fade(mix.gain,0,Math.max(.01,18.55-voice.currentTime));
    }
  });
  voice.addEventListener('ended',()=>{if(closing)music(null)});
  addEventListener('forest-stage',({detail})=>{
    stage=detail;
    if(['lake','crossing','opening','world'].includes(stage))preloadLines();
    if(stage==='stone')music('forest');
    if(stage==='growing')load('wave').catch(console.error);
    if(stage==='ring'&&growth)stop(growth,.45);
    if(!compact&&stage==='crossing')load('world').catch(console.error);
    if(stage==='opening'||stage==='world')music('world');
    if(stage==='descent'){if(!compact)load('dance').catch(console.error);spirits.forEach(name=>load(name).catch(console.error))}
    if(stage==='tide')music(null);
    if(stage==='solstice')music('dance');
  });
  addEventListener('forest-sound',({detail:name})=>{
    if(exited||closing)return;
    if(name==='grow'&&stage==='growing'&&!growth){growth=start('grow');balance()}
    if(name==='grown')stop(growth,.32);
    if(name==='wave'&&stage==='ring'){
      stop(wave,.06);wave=start('wave');balance();
    }
    if(name==='recede')stop(wave,.35);
    if(stage==='solstice'&&spirits.includes(name)){
      stop(spirit,.085);
      spirit=start(name);
    }
  });
  addEventListener('forest-reaction',({detail})=>{
    if(stage!=='world'||detail.id!==5)return;
    stop(bounce,.035);
    bounce=start('boing');
  });
  const entry=new URLSearchParams(location.search).get('scene');
  const first=entry==='solstice'?'dance':entry==='world'||entry==='other-world'?'world':'forest';
  if(first==='world')preloadLines();
  for(const name of [...(compact?[]:[first]),...(first==='dance'?spirits:['grow','boing'])])load(name).catch(console.error);
})();
