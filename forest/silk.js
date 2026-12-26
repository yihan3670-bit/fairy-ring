(() => {
  const nav=document.querySelector('#silk-nav');
  for(const type of ['pointerdown','mousedown','touchstart','click','dblclick']){
    nav.addEventListener(type,event=>event.stopPropagation());
  }
  nav.addEventListener('click',event=>{
    if(!event.target.closest('#silk-toggle,#silk-return'))return;
    window.dispatchEvent(new Event('book-return'));
    location.replace('./');
  },{once:true});
})();
