(()=>{
  const sizes=[3711220,3704839,3779440,3673178,2538733,3126480,3787350,3453227,3011986,3730800,3883383,3706629,3556839,3805319,1744395,1827438,254033];
  const url=i=>'forest/CompactZip1/'+i+'.bin';
  const cache=()=>window.caches?.open('ring-compact-zip1').catch(e=>console.warn('Forest cache',e));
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
  window.ringTransfer={sizes,url,cache,enabled,warm};
})();
