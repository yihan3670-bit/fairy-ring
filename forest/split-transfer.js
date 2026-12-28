(()=>{
  const sizes=[3711406,3704900,3778715,3673239,2536847,3128814,3766949,3819680,3507084,2445465,1587131,1238784],raw=[4194304,4194304,4194304,4194304,4194304,4194304,4194304,4194304,4194304,4194304,4194304,3555512];
  const url=i=>'forest/Split1/'+i+'.bin';
  const cache=()=>window.caches?.open('ring-split1').catch(e=>console.warn('Forest cache',e));
  const enabled=typeof DecompressionStream==='function';
  async function warm(){
    if(!enabled||navigator.connection?.saveData)return;
    const store=await cache();
    if(!store)return;
    for(let i=0;i<sizes.length;i++){
      if(document.hidden||document.body.dataset.storyActive!=='true')return;
      if(await store.match(url(i)))continue;
      const response=await fetch(url(i),{priority:'low'});
      if(response.status!==200)throw Error('Forest '+response.status);
      const blob=await response.blob();
      if(blob.size!==sizes[i])throw Error('Incomplete forest part '+i);
      await store.put(url(i),new Response(blob));
    }
  }
  window.ringTransfer={raw,sizes,url,cache,enabled,warm};
})();
