(() => {
 'use strict';
 const data=window.okayuMoemonEntryData;
 const svgNS='http://www.w3.org/2000/svg';
 const filters=new Set();
 const active=new Map();
 const overrides=Object.create(null);
 let defs;

 function tintFilter(rgb,mix){
  if(!mix)return 'none';
  const id='okayu-moemon-tint-'+rgb+'-'+mix;
  if(!filters.has(id)){
   if(!defs){
    const svg=document.createElementNS(svgNS,'svg');
    svg.setAttribute('aria-hidden','true');
    svg.style.cssText='position:absolute;width:0;height:0;pointer-events:none';
    defs=document.createElementNS(svgNS,'defs');
    svg.append(defs);
    document.body.append(svg);
   }
   const filter=document.createElementNS(svgNS,'filter');
   filter.id=id;
   filter.setAttribute('color-interpolation-filters','sRGB');
   const matrix=document.createElementNS(svgNS,'feColorMatrix');
   const alpha=mix/16;
   const base=1-alpha;
   const [r,g,b]=[0,5,10].map(shift=>((rgb>>shift)&31)/31*alpha);
   matrix.setAttribute('values',[
    base,0,0,0,r, 0,base,0,0,g, 0,0,base,0,b, 0,0,0,1,0,
   ].join(' '));
   filter.append(matrix);
   defs.append(filter);
   filters.add(id);
  }
  return 'url(#'+id+')';
 }

 function curve(name,front,sprite){
  const form=Dex.species.get(name);
  const species=form.baseSpecies===form.name?form:Dex.species.get(form.baseSpecies);
  const side=front?0:1;
  const id=overrides[sprite.okayuMoemon]?.[side]||overrides[form.id]?.[side]||
   data.assignments[species.num||form.num]?.[side]||(front?'ANIM_V_JUMPS_SMALL':'BACK_ANIM_H_SLIDE');
  return data.curves[data.back[id]||id];
 }

 function animate(el,frames,duration){
  const unit=Math.max(el.offsetWidth,el.offsetHeight)/64;
  const hasTint=frames.some(frame=>frame[6]||frame[7]);
  const keyframes=frames.map(([x,y,sx,sy,turn,rgb,mix,flicker])=>{
   const transform='translate('+x*unit+'px,'+y*unit+'px) rotate('+(-turn*360/65536)+
    'deg) scale('+256/(sx||1)+','+256/(sy||1)+')';
   const frame={transform,transformOrigin:'50% 100%',easing:'steps(1,end)'};
   if(hasTint)frame.filter=flicker?'brightness(.65)':tintFilter(rgb,mix);
   return frame;
  });
  return el.animate(keyframes,{duration,composite:'add'});
 }

 function preview(el,name,appearance,options){
  const controller=new AbortController();
  const {signal}=controller;
  let motion,cry;
  const visible=()=>el.isConnected&&!signal.aborted;
  const show=()=>{
   const art=appearance();
   if(!visible()||!el.naturalWidth||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   // Animated Showdown sprites play on their own. Static art uses the species curve.
   if(art?.okayuStatic?!window.okayuMoemon?.entryEnabled():!new URL(el.currentSrc||el.src).pathname.endsWith('.png'))return;
   const frames=curve(name,true,art||{});
   if(frames)motion=animate(el,frames,(frames.length-1)*1000/60);
  };
  requestAnimationFrame(()=>{
   if(!visible())return;
   if(el.complete&&el.naturalWidth)show();
   else el.addEventListener('load',show,{once:true,signal});
   const sound=window.BattleSound;
   if(!sound||sound.muted||!sound.effectVolume)return;
   const path=Dex.getSpriteData(name,true,options).cryurl;
   if(!path)return;
   const source=window.okayuSpritePreview?.crySource(path)??sound.getSound(path)?.src;
   void Promise.resolve(source).then(url=>{
    if(!url||!visible()||sound.muted||!sound.effectVolume)return;
    cry=new Audio(url);
    cry.volume=sound.effectVolume/100;
    return cry.play();
   }).catch(()=>{});
  });
  return ()=>{
   controller.abort();
   motion?.cancel();
   cry?.pause();
  };
 }

 function queue(shot,pokemon){
  const sprite=shot.sp;
  const el=shot.$el?.[0];
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  if(!sprite?.okayuStatic||!window.okayuMoemon?.entryEnabled()||motion.matches||
   !el?.animate||!shot.scene.animating||$.fx.off)return;
  const frames=curve(pokemon.getSpeciesForme(),shot.isFrontSprite,sprite);
  if(!frames)return;
  const duration=(frames.length-1)*1000/60/Math.max(1,shot.scene.acceleration||1);
  let animation;
  function cleanup(){
   animation?.cancel();
   if(active.get(el)?.animation===animation)active.delete(el);
  }
  shot.$el.animate({okayuMoemonEntry:1},{
   duration,
   start(){
    if(!el.isConnected||shot.sp!==sprite||!window.okayuMoemon.entryEnabled()||motion.matches){
     return;
    }
    animation=animate(el,frames,duration);
    active.set(el,{animation,scene:shot.scene});
   },
   always:cleanup,
  });
 }

 function cancel(scene){
  for(const [el,entry] of active){
   if(scene&&entry.scene!==scene)continue;
   entry.animation.cancel();
   active.delete(el);
  }
 }

 window.okayuMoemonEntry={queue,cancel,preview,overrides};
})();
