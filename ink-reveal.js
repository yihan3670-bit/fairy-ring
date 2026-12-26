// Organic transition masks; the supplied artwork remains unchanged.
const ns='http://www.w3.org/2000/svg';
const svg=document.createElementNS(ns,'svg');
svg.setAttribute('width','0');svg.setAttribute('height','0');
svg.setAttribute('aria-hidden','true');
svg.style.cssText='position:absolute;pointer-events:none;overflow:hidden';
const defs=document.createElementNS(ns,'defs');svg.append(defs);document.body.append(svg);
function node(tag,attrs){const el=document.createElementNS(ns,tag);for(const [key,value]of Object.entries(attrs))el.setAttribute(key,String(value));return el;}
export function createInkReveal(el,{id,width,height,x,y,radius,seed=4}){
  const filter=node('filter',{id:`${id}-edge`,x:'-30%',y:'-30%',width:'160%',height:'160%','color-interpolation-filters':'sRGB'});
  filter.append(node('feTurbulence',{type:'fractalNoise',baseFrequency:'.012 .016',numOctaves:3,seed,result:'paper'}));
  filter.append(node('feDisplacementMap',{in:'SourceGraphic',in2:'paper',scale:74,xChannelSelector:'R',yChannelSelector:'G'}));
  filter.append(node('feGaussianBlur',{stdDeviation:7}));
  const mask=node('mask',{id,maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse',x:0,y:0,width,height,'mask-type':'alpha'});
  const wet=node('g',{filter:`url(#${id}-edge)`});
  const drops=[{x,y,start:0,size:1},{x:x-46,y:y+38,start:.12,size:.85},{x:x+62,y:y-24,start:.23,size:.73}].map(d=>{
    const circle=node('circle',{cx:d.x,cy:d.y,r:0,fill:'white'});wet.append(circle);return {...d,circle};
  });
  mask.append(wet);defs.append(filter,mask);
  let last=-1;
  return {
    update(progress){
      const p=Math.max(0,Math.min(1,progress));if(p===last)return;last=p;
      if(p>=1){el.style.maskImage='none';return;}
      el.style.maskImage=`url(#${id})`;el.style.maskMode='alpha';
      for(const drop of drops){const local=Math.max(0,(p-drop.start)/(1-drop.start));const spread=local*local*(3-2*local);drop.circle.setAttribute('r',String(radius*spread*drop.size));}
    },
    clear(){last=-1;el.style.removeProperty('mask-image');el.style.removeProperty('mask-mode');}
  };
}
