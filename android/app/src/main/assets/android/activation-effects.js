(() => {
 'use strict';

 const preference='pixelActivationAnimations';
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const contexts=new WeakMap(), pairedMega=new WeakMap(), pairedTera=new WeakMap(), playing=new Map();
 const svgNS='http://www.w3.org/2000/svg';
 const effects={
  mega:{duration:1130,reveal:690,colors:['#b96bff','#ffe679','#fb8fff']},
  dynamax:{duration:990,reveal:675,colors:['#e43b78','#ae337c','#ff818d']},
  tera:{duration:1270,reveal:755,colors:['#81efff','#fd91ef','#fff1a6']},
  z:{duration:1050,reveal:625,colors:['#68c8ff','#ff647b','#88ef86','#ffe26a']},
 };
 let enabled=true, focused;

 function pixelArt(sp){
  return !!(sp?.okayuMoemon||sp?.okayuEmerald);
 }

 function eligible(scene,pokemon){
  return scene.animating&&scene.battle.seeking===null&&pokemon?.isActive()&&pixelArt(pokemon.sprite?.sp);
 }

 function canAnimate(scene){
  return (!scene.battle.id||focused===undefined||focused===scene.battle.id)&&enabled&&!reducedMotion.matches&&!window.PS?.prefs?.noanim&&!$.fx.off;
 }

 function transform(battle,pokemon,useSpeciesAnim,isPermanent,kind,type){
  const scene=battle.scene;
  if(!eligible(scene,pokemon)){
   scene.animTransform(pokemon,useSpeciesAnim,isPermanent);
   return;
  }
  contexts.set(scene,{pokemon,kind,type});
  try{scene.animTransform(pokemon,useSpeciesAnim,isPermanent);}
  finally{contexts.delete(scene);}
 }

 function teraForme(details){
  const forme=Dex.species.get(details.split(',')[0]);
  return forme.id==='terapagosstellar'||(forme.baseSpecies==='Ogerpon'&&forme.id.endsWith('tera'));
 }

 function details(battle,pokemon,args,next){
  if(next?.[0]==='-mega'&&next[1]===args[1]){
   pairedMega.set(pokemon,{step:battle.currentStep+1});
   transform(battle,pokemon,true,true,'mega');
   return;
  }
  const pending=pairedTera.get(pokemon);
  if(pending?.step===battle.currentStep&&teraForme(args[2])){
   pairedTera.delete(pokemon);
   transform(battle,pokemon,true,true,pending.played?'instant':'tera',pending.type);
   return;
  }
  // A streaming update may have ended just before the activation confirmation.
  const forme=Dex.species.get(args[2].split(',')[0]);
  if(!battle.stepQueue[battle.currentStep+1]&&forme.isMega&&eligible(battle.scene,pokemon)){
   pairedMega.set(pokemon,{step:battle.currentStep+1,source:pokemon.sprite.sp});
   transform(battle,pokemon,true,true,'instant');
   return;
  }
  battle.scene.animTransform(pokemon,true,true);
 }

 function tera(battle,pokemon,permanent,type,alreadyActive){
  if(eligible(battle.scene,pokemon)){
   if(alreadyActive){
    transform(battle,pokemon,true,permanent,'instant');
    return;
   }
   const next=battle.stepQueue[battle.currentStep+1];
   if(next?.startsWith('|detailschange|')){
    const {args}=BattleTextParser.parseBattleLine(next);
    if(battle.getPokemon(args[1])===pokemon&&teraForme(args[2])){
     pairedTera.set(pokemon,{step:battle.currentStep+1,type});
     return;
    }
   }else if(!next&&['Ogerpon','Terapagos'].includes(Dex.species.get(pokemon.getSpeciesForme()).baseSpecies)){
    pairedTera.set(pokemon,{step:battle.currentStep+1,type,played:true});
   }
  }
  transform(battle,pokemon,true,permanent,'tera',type);
 }

 function standalone(scene,pokemon,kind){
  if(!scene.animating||scene.battle.seeking!==null||!pokemon?.isActive())return false;
  const paired=kind==='mega'&&pairedMega.get(pokemon);
  const confirmation=paired?.step===scene.battle.currentStep;
  if(confirmation){
   pairedMega.delete(pokemon);
   if(!paired.source)return true;
  }
  const source=confirmation?paired.source:pokemon?.sprite?.sp;
  if(!pixelArt(source))return false;
  if(!canAnimate(scene))return true;
  return !!play(pokemon.sprite,{kind},source);
 }

 function box(shot,sp){
  const {x,y,z}=shot;
  return shot.scene.pos({x,y,z,opacity:1},sp);
 }

 function spriteBox(shot,sp){
  const style=shot.$el?.[0]?.style;
  const drawn=Object.fromEntries(['left','top','width','height'].map(key=>[key,parseFloat(style?.[key])]));
  return drawn.width&&drawn.height ? drawn : box(shot,sp);
 }

 function playPlusTera(shot,oldsp,reveal){
  const scene=shot.scene, layer=scene.$fx?.[0], oldEl=shot.$el?.[0];
  if(!layer?.isConnected||!oldEl?.isConnected||typeof oldEl.animate!=='function')return false;
  const from=spriteBox(shot,oldsp);
  if(!Number.isFinite(from.left+from.top+from.width+from.height)||!from.width||!from.height)return false;
  const fx=window.__okayuPlusTera?.(shot,from);
  if(!fx)return false;

  const root=document.createElement('img');
  root.alt='';
  root.dataset.okayuActivation='tera';
  root.dataset.okayuProvider=oldsp.okayuMoemon?'moemon':'emerald';
  root.dataset.okayuTeraEffect='plus';
  Object.assign(root.style,{position:'absolute',pointerEvents:'none',visibility:'hidden'});
  for(const [key,value] of Object.entries(fx.frame))root.style[key]=value+'px';

  let shrink, grow, audio, $clock, revealed=false, closed=false;
  const offset=scene.timeOffset||0;
  const contracted={scale:'0',transformOrigin:'center bottom',opacity:0};
  const full={scale:'1',transformOrigin:'center bottom',opacity:1};
  const swap=(animate=false)=>{
   if(revealed)return;
   revealed=true;
   shrink?.cancel();
   try{
    if(oldEl.isConnected){
     reveal();
     if(animate&&shot.$el?.[0]?.isConnected)grow=shot.$el[0].animate([contracted,full],{duration:fx.grow,fill:'both'});
    }
   }finally{
    shot.__phdTeraHold=false;
   }
  };
  const close=()=>{
   if(closed)return;
   closed=true;
   playing.get(scene)?.delete(close);
   if(!playing.get(scene)?.size)playing.delete(scene);
   swap();
   grow?.cancel();
   try{audio?.stop();}catch{}
   root.remove();
   $clock?.stop(true,false);
  };
  shot.__phdTeraHold=true;
  shrink=oldEl.animate([full,contracted],{fill:'forwards',delay:offset+fx.shrinkAt,duration:fx.shrink});
  root.addEventListener('error',close,{once:true});
  layer.append(root);
  if(!playing.has(scene))playing.set(scene,new Set());
  playing.get(scene).add(close);
  $clock=$(root).delay(offset).queue(next=>{
   root.src=fx.url+'#'+Date.now();
   root.style.visibility='visible';
   void fx.playSound().then(source=>{
    if(closed){try{source?.stop();}catch{}}
    else audio=source;
   }).catch(()=>{});
   next();
  }).delay(fx.reveal).queue(next=>{
   try{swap(true);}finally{next();}
  }).delay(Math.max(fx.grow,fx.duration-fx.reveal)).queue(next=>{
   close();
   next();
  });
  scene.waitFor($clock);
  return true;
 }

 function html(parent,cls){
  const el=document.createElement('i');
  el.className='okayu-activation-'+cls;
  parent.append(el);
  return el;
 }

 function graphic(parent,polygons){
  const el=document.createElementNS(svgNS,'svg');
  el.setAttribute('viewBox','0 0 100 100');
  for(const [points,fill] of polygons){
   const facet=document.createElementNS(svgNS,'polygon');
   facet.setAttribute('points',points);
   facet.setAttribute('fill',fill);
   el.append(facet);
  }
  parent.append(el);
 }

 function play(shot,{kind,type},oldsp,reveal){
  const scene=shot.scene, layer=scene.$fx?.[0], oldEl=shot.$el?.[0];
  if(!layer?.isConnected||!oldEl?.isConnected||typeof layer.animate!=='function')return false;
  const spec=effects[kind];
  let root, $clock, audio;
  const animations=[];
  const rate=Math.max(1,scene.acceleration||1);
  const offset=scene.timeOffset||0;
  const updateAt=spec.reveal/rate, duration=spec.duration/rate;
  let growth;
  let revealed=false;
  const swap=()=>{
   if(revealed)return;
   revealed=true;
   growth?.cancel();
   if(reveal&&oldEl.isConnected)reveal();
  };
  const close=(finish=true)=>{
   playing.get(scene)?.delete(close);
   if(!playing.get(scene)?.size)playing.delete(scene);
   for(const animation of animations)animation.cancel();
   if(finish)swap();
   audio?.pause();
   root?.remove();
   $clock?.stop(true,false);
  };
  try{
   const from=spriteBox(shot,oldsp);
   if(!Number.isFinite(from.left+from.width+from.top+from.height)||!from.width||!from.height)return false;
   const tint=kind==='tera'&&window.okayuThemes?.elemental?.[window.TL?.(type)]||spec.colors[0];
   const colors=[tint,...spec.colors.slice(1)];
   root=document.createElement('div');
   root.className='okayu-activation';
   root.dataset.okayuActivation=kind;
   root.dataset.okayuProvider=oldsp.okayuMoemon?'moemon':'emerald';
   root.style.setProperty('--activation-tint',tint);
   Object.assign(root.style,{
    left:from.left+from.width/2+'px',top:from.top+from.height*.58+'px',
    width:Math.min(190,Math.max(74,Math.max(from.width,from.height)*1.55))+'px',
   });
   layer.append(root);
   const animate=(el,frames,start,len,easing='ease-out')=>{
    const animation=el.animate(frames,{delay:offset+start/rate,duration:len/rate,easing,fill:'both'});
    animations.push(animation);
    return animation;
   };
   if(kind==='z'){
    const streaks=html(root,'streaks');
    animate(streaks,[{opacity:0,transform:'translateY(16%) scale(.84)'},
     {opacity:.72,offset:.48},{opacity:0,transform:'translateY(-17%) scale(1.09)'}],0,spec.duration);
   }
   const aura=html(root,'aura');
   animate(aura,[{opacity:0,scale:'.36'},{opacity:'.82',scale:'.95',offset:.62},{opacity:0,scale:'1.32'}],
    0,spec.duration);
   const orbit=html(root,'orbit');
   animate(orbit,[{opacity:0,transform:'rotate(-28deg) scale(.28,.22)'},{opacity:.76,offset:.68},
    {opacity:0,transform:'rotate(38deg) scale(1.12,.70)'}],75,spec.duration-75);
   const stamp=html(root,'stamp');
   const white='#fff5df';
   if(kind==='tera'){
    graphic(stamp,[['50,3 91,29 83,73 50,96 16,72 9,29',tint],
     ['50,3 50,58 9,29',white],['50,3 91,29 50,58',colors[1]],['50,58 91,29 83,73 50,96',colors[2]]]);
   }else if(kind==='mega'){
    graphic(stamp,[['50,4 91,48 50,96 9,48',colors[0]],['50,16 76,47 50,78 23,47',colors[1]],
     ['64,27 43,48 61,53 38,74 46,53 32,48',white]]);
   }else if(kind==='z'){
    graphic(stamp,[['50,2 98,50 50,98 2,50',colors[0]],['50,12 88,50 50,88 12,50',colors[3]],
     ['33,30 74,30 45,61 69,61 61,72 25,72 53,42 25,42',white]]);
   }else{
    stamp.classList.add('okayu-activation-cloud');
    graphic(stamp,[['3,58 20,41 40,45 48,26 67,30 86,44 98,62 73,72 36,73',colors[1]],
     ['7,56 37,49 48,53 59,35 84,45 97,61 73,64 50,60 25,68',colors[0]]]);
    if(shot.sp?.url!==oldsp.url||shot.sp?.w!==oldsp.w||shot.sp?.h!==oldsp.h){
     window.okayuBattlePerspective?.prepareSprite(shot);
     const to=box(shot,shot.sp);
     if(to.width&&to.height){
      const dx=to.left+to.width/2-from.left-from.width/2;
      const dy=to.top+to.height-from.top-from.height;
      growth=animate(oldEl,[{transform:'none',transformOrigin:'center bottom'},
       {transform:'translate('+dx+'px,'+dy+'px) scale('+to.width/from.width+','+to.height/from.height+')',
        transformOrigin:'center bottom'}],90,spec.reveal-90,'ease-in-out');
     }
    }
   }
   animate(stamp,[{opacity:0,transform:'translateY(12px) scale(.35) rotate(-12deg)'},
    {opacity:1,transform:'translateY(0) scale(1)',offset:.52},{opacity:0,transform:'translateY(-9px) scale(.85)'}],
    kind==='z'?spec.reveal-90:spec.reveal-255,kind==='z'?430:485);
   for(let i=0;i<12;i++){
    const mote=html(root,'mote');
    mote.style.color=colors[i%colors.length];
    const angle=i*Math.PI/6, x=Math.cos(angle)*from.width*.90, y=Math.sin(angle)*from.height*.82;
    const point=(x,y,s)=>'translate('+x+'px,'+y+'px) rotate(45deg) scale('+s+')';
    const rises=kind==='dynamax'||kind==='z';
    const shard=kind==='tera'&&i>=6;
    const start=shard?spec.reveal-45:i*27+35;
    const source=rises?[x*.65,from.height*.34]:shard?[0,0]:[x,y];
    const end=rises?[x*.25,-from.height*.72]:shard?[x*1.32,y*1.24]:[0,0];
    animate(mote,[
     {opacity:0,transform:point(...source,.3)},
     {opacity:.88,offset:.28},
     {opacity:0,transform:point(...end,.75)},
    ],start,rises?570:380);
   }
   const flash=html(root,'flash');
   animate(flash,[{opacity:0,scale:'.2'},{opacity:.75,scale:'.76',offset:.38},{opacity:0,scale:'1.18'}],
    spec.reveal-100,300);

   if(!playing.has(scene))playing.set(scene,new Set());
   playing.get(scene).add(close);
   $clock=$(root).delay(offset).queue(next=>{
    const sound=window.BattleSound;
    if(root.isConnected&&canAnimate(scene)&&!sound?.muted&&sound?.effectVolume){
     try{
      audio=new Audio('/okayu/activation-'+kind+'.wav');
      audio.volume=sound.effectVolume/100;
      audio.playbackRate=Math.min(4,rate);
      void audio.play().catch(()=>{});
     }catch{}
    }
    next();
   }).delay(updateAt).queue(next=>{
    try{swap();}finally{next();}
   }).delay(duration-updateAt).queue(next=>{
    close(false);
    next();
   });
   scene.waitFor($clock);
   return true;
  }catch{
   close(false);
   return false;
  }
 }

 function selected(scene,pokemon,oldsp){
  return contexts.get(scene)?.pokemon===pokemon&&pixelArt(oldsp);
 }

 function restore(battle,pokemon){
  if(eligible(battle.scene,pokemon))transform(battle,pokemon,false,false,'instant');
 }

 function replace(shot,pokemon,oldsp,swap){
  const context=contexts.get(shot.scene);
  if(context?.pokemon!==pokemon||!pixelArt(oldsp))return false;
  if(context.kind==='instant'||!canAnimate(shot.scene)){
   swap();
   return true;
  }
  return (context.kind==='tera'&&playPlusTera(shot,oldsp,swap))||play(shot,context,oldsp,swap);
 }

 function stop(scene){
  for(const close of playing.get(scene)||[])close();
 }

 function interrupt(scene){
  if(!playing.has(scene))return;
  scene.interruptionCount++;
  stop(scene);
 }

 function setEnabled(value){
  enabled=value!==false;
  if(!enabled)for(const scene of playing.keys())stop(scene);
 }

 reducedMotion.addEventListener('change',()=>{
  if(reducedMotion.matches)for(const scene of playing.keys())stop(scene);
 });
 function focus(id){
  if(focused===id)return;
  focused=id;
  for(const scene of playing.keys()){
   if(scene.battle.id&&scene.battle.id!==id)stop(scene);
  }
 }
 window.okayuActivations={details,tera,transform,standalone,selected,replace,restore,stop,interrupt,focus,setEnabled};
 addEventListener('load',()=>{
  void window.okayuPlusStorage?.get([preference]).then(saved=>setEnabled(saved[preference])).catch(()=>{});
 },{once:true});
})();
