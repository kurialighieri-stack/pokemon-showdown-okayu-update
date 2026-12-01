(() => {
 'use strict';
 // Particle families follow the Expansion catalogue. Shapes and motion are authored for Okayu.
 const rows=[
  ['Poke','Poké','burst','#ffae9d','spark'],['Great','Super','spiral','#7ebaff','diamond'],
  ['Ultra','Ultra','fan','#ffd659','spark'],['Master','Master','orbit','#da8fff','diamond'],
  ['Premier','Honor','halo','#fff5e5','spark'],['Heal','Sana','burst','#ff9aca','heart'],
  ['Net','Malla','lattice','#92efce','diamond'],['Nest','Nido','fan','#b7e67f','leaf'],
  ['Dive','Buceo','wave','#84daff','ring'],['Dusk','Ocaso','fan','#c483ff','smoke'],
  ['Timer','Turno','clock','#ffe3c3','dash'],['Quick','Veloz','fan','#8df6ff','bolt'],
  ['Repeat','Acopio','echo','#ffc06b','ring'],['Luxury','Lujo','spiral','#ffcc75','spark'],
  ['Level','Nivel','lattice','#f7c063','dash'],['Lure','Cebo','spiral','#86eeeb','ring'],
  ['Moon','Luna','fan','#ffe18a','moon'],['Friend','Amigo','fan','#9ee779','leaf'],
  ['Love','Amor','spiral','#ff91bd','heart'],['Fast','Rapid','spiral','#ffb673','bolt'],
  ['Heavy','Peso','spiral','#a7b9dc','dash'],['Dream','Ensueño','fan','#f6a8e6','smoke'],
  ['Safari','Safari','lattice','#b0e480','leaf'],['Sport','Competi','fan','#ff9983','spark'],
  ['Park','Parque','fan','#f9d991','ring'],['Beast','Ente','fan','#83c0ff','diamond'],
  ['Cherish','Gloria','orbit','#ff7777','spark'],['Strange','Extraña','spiral','#80e9d2','diamond'],
 ];
 // The reference table includes 28 enumerated ball types, including Strange.
 const catalog=rows.map(([name,es,family,color,shape])=>({
  name:name==='Poke'?'Poke Ball':name+' Ball',es:es+' Ball',family,color,shape,
 }));
 const byID=new Map(catalog.flatMap(ball=>[[id(ball.name),ball],[id(ball.es),ball]]));
 const standard=catalog[0];
 const known=new WeakMap();
 const sheet='/sprites/itemicons-sheet.png?v1';
 const off=matchMedia('(prefers-reduced-motion: reduce)');
 const motionEnabled=()=>enabled&&!off.matches;
 let enabled=true;

 function id(text){return String(text??'').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');}
 function resolve(value){return byID.get(id(value))||standard;}
 function options(value,translate){
  const ball=byID.get(id(value));
  const choices=catalog.map(x=>[x.name,translate(x.name,x.es)]);
  if(value&&!ball)choices.unshift([value,value]);
  return {value:ball?.name||value||standard.name,choices};
 }
 function itemIcon(ball){
  const num=Dex.items.get(ball.name).spritenum;
  return num?{x:-(num%16)*24,y:-Math.floor(num/16)*24}:null;
 }
 function ballFor(pokemon){
  if(known.has(pokemon))return known.get(pokemon);
  const side=pokemon.side,battle=side.battle;
  const request=side===battle.mySide&&battle.myPokemon?.find(member=>battle.findCorrespondingPokemon(member)===pokemon);
  const explicit=pokemon.pokeball||request?.pokeball;
  if(explicit){
   const ball=resolve(explicit);
   known.set(pokemon,ball);
   return ball;
  }
  const team=window.okayuOffline?.ballTeam(battle.id,side.sideid);
  const species=Dex.species.get(pokemon.getSpeciesForme()).baseSpecies;
  const matches=team?.filter(member=>id(member.name||member.species)===id(pokemon.name)&&
   Dex.species.get(member.species).baseSpecies===species);
  if(matches?.length===1){
   const ball=resolve(matches[0].pokeball);
   known.set(pokemon,ball);
   return ball;
  }
  return standard;
 }
 function div(parent,style){
  const node=document.createElement('div');
  node.style.cssText=style;
  parent.append(node);
  return node;
 }
 function point(x,y,scale=1,angle=0){
  return 'translate('+x+'px,'+y+'px) rotate('+angle+'deg) scale('+scale+')';
 }
 const shapes={
  spark:'polygon(50% 0%,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0% 50%,38% 38%)',
  diamond:'polygon(50% 0,100% 50%,50% 100%,0 50%)',
  heart:'polygon(0 25%,25% 0,50% 25%,75% 0,100% 25%,100% 50%,50% 100%,0 50%)',
  leaf:'polygon(0 85%,15% 25%,90% 0,100% 30%,70% 80%,30% 100%)',
  bolt:'polygon(55% 0,100% 0,63% 39%,87% 39%,24% 100%,36% 56%,10% 56%)',
  dash:'inset(35% 0)',moon:'polygon(25% 0,65% 0,35% 25%,35% 65%,65% 82%,100% 60%,80% 100%,30% 95%,5% 65%,5% 30%)',
 };
 const families={
  burst:(a,t)=>[a,32*t],
  spiral:(a,t)=>[a+1.6*t,36*t],
  fan:(a,t,i)=>[a,20*t+((i%2)*15*t)],
  orbit:(a,t)=>[a+Math.PI*t,25*Math.sin(t*1.8)],
  halo:(a,t)=>[a,14+19*t],
  lattice:(a,t,i)=>[Math.round(a/(Math.PI/4))*Math.PI/4,22*t+10*t*(i%2)],
  wave:(a,t)=>[a+Math.sin(t*5)*.45,30*t],
  clock:(a,t,i)=>[a+t*2.5,13+6*(i%3)],
  echo:(a,t,i)=>[a,Math.max(0,(t-(i%2)*.24))*40],
 };
 function particles(root,ball,inward,delay,rate){
  const family=families[ball.family];
  for(let i=0;i<8;i++){
   const node=div(root,'position:absolute;width:7px;height:7px;left:-3px;top:-3px');
   if(ball.shape==='ring'){
    node.style.border='2px solid '+ball.color;node.style.borderRadius='50%';
   }else{
    node.style.background=ball.color;
    node.style.clipPath=shapes[ball.shape]||'circle(45%)';
    if(ball.shape==='smoke')node.style.filter='blur(1px)';
   }
   const frames=Array.from({length:6},(_,frame)=>{
    const t=frame/5;
    const [angle,radius]=family(i*Math.PI/4,inward?1-t:t,i);
    return {transform:point(Math.round(Math.cos(angle)*radius),Math.round(Math.sin(angle)*radius),.6+.5*t),
     opacity:Math.sin(t*Math.PI)};
   });
   node.animate(frames,{duration:360/rate,delay:delay+(ball.family==='clock'?i*13/rate:0),fill:'both'});
  }
 }
 function sphere(root,ball){
  const travel=div(root,'position:absolute;left:-12px;top:-12px;width:24px;height:24px');
  const icon=itemIcon(ball);
  const style=icon?
   'background:url('+sheet+') '+icon.x+'px '+icon.y+'px no-repeat;image-rendering:pixelated;':
   'box-sizing:border-box;inset:4px;width:16px;height:16px;border:1px solid #161420;border-radius:50%;background:linear-gradient('+ball.color+' 0 43%,#17131d 43% 58%,#fff 58%);';
  return {
   travel,
   halves:['inset(0 0 50% 0)','inset(50% 0 0 0)'].map(clip=>
    div(travel,'position:absolute;width:24px;height:24px;'+style+'clip-path:'+clip)),
  };
 }
 const openings=new WeakMap();
 const openingPacketWait=new WeakMap();
 function deferSummon(scene,pokemon,slot){
  const group=openings.get(scene);
  if(!group)return false;
  group.push({pokemon,slot});
  return true;
 }
 function opening(battle){
  const scene=battle.scene;
  if(battle.turn!==0||!scene.animating||battle.seeking!==null||
   !['singles','doubles'].includes(battle.gameType))return;
  const first=battle.currentStep;
  const slots=battle.gameType==='doubles'?2:1;
  let end=first;
  while(end<first+slots*2&&battle.stepQueue[end]?.startsWith('|switch|'))end++;
  if(end===first)return;
  if(end-first<slots*2&&end===battle.stepQueue.length&&openingPacketWait.get(battle)!==first){
   openingPacketWait.set(battle,first);
   const packet=$.Deferred();
   setTimeout(()=>packet.resolve(),140);
   return packet.promise();
  }
  const initial=battle.stepQueue.slice(first,end);
  const allies=battle.nearSide.sideid;
  const rivals=battle.farSide.sideid;
  if(!initial.some(line=>line.startsWith('|switch|'+allies))||
     !initial.some(line=>line.startsWith('|switch|'+rivals)))return;

  const group=[];
  openings.set(scene,group);
  try {
   for(;battle.currentStep<end;battle.currentStep++)battle.run(battle.stepQueue[battle.currentStep]);
  } finally {
   openings.delete(scene);
  }
  const interruption=scene.interruptionCount;
  const ready=$.Deferred();
  const playSide=async side=>{
   const members=group.filter(({pokemon})=>pokemon.side===side);
   await Promise.allSettled(members.map(({pokemon})=>window.__okayuPrepareSummon?.(pokemon.sprite)));
   if(scene.interruptionCount!==interruption)return;
   scene.startAnimations();
   let timeOffset=0;
   for(const {pokemon,slot} of members){
    scene.timeOffset=0;
    scene.animSummon(pokemon,slot);
    timeOffset=Math.max(timeOffset,scene.timeOffset);
   }
   scene.timeOffset=timeOffset;
   await scene.finishAnimations();
  };
  // Resolve even when the battle is interrupted. Battle.nextStep checks the scene generation.
  void playSide(battle.farSide).then(()=>playSide(battle.nearSide)).catch(error=>{
   console.error('Poké Ball opening sequence',error);
  }).finally(()=>ready.resolve());
  return ready.promise();
 }

 function play(shot,pokemon,returning){
  const scene=shot.scene;
  const layer=scene.$fx?.[0];
  if(!motionEnabled()||!layer?.animate||!scene.animating||$.fx.off)return false;
  const rate=Math.max(1,scene.acceleration||1);
  const offset=scene.timeOffset||0;
  const sprite=scene.pos({x:shot.x,y:shot.y,z:shot.z,scale:1},shot.sp);
  if(!sprite||!Number.isFinite(sprite.left+sprite.width+sprite.top+sprite.height))return false;
  const choice=ballFor(pokemon);
  const ball=itemIcon(choice)?choice:standard;
  const x=Math.round(sprite.left+sprite.width/2);
  const y=Math.round(sprite.top+sprite.height*.74);
  const root=div(layer,'position:absolute;pointer-events:none;left:'+x+'px;top:'+y+'px');
  root.dataset.okayuBall=id(ball.name);
  root.dataset.okayuBallPhase=returning?'return':'send';
  const {travel,halves}=sphere(root,ball);
  const dx=shot.isFrontSprite?95:-95;
  const open=offset+(returning?0:300/rate);
  const depart=offset+390/rate;
  if(!returning){
   const $travel=$(travel);
   $travel.delay(offset).queue(next=>{
    if(root.isConnected)BattleSound.playEffect('/okayu/ball-throw.wav');
    next();
   });
  }
  if(returning){
   root.animate([{opacity:1}],{delay:offset,duration:1,fill:'forwards'});
   if(offset)root.style.opacity='0';
   travel.animate([
    {transform:point(0,0),opacity:1},{transform:point(dx*.5,-42,1,-110),opacity:1},
    {transform:point(dx,29,.7,-220),opacity:0},
   ],{duration:310/rate,delay:depart,fill:'forwards'});
  }else{
   travel.animate([
    {transform:point(dx,29,.7,240),opacity:0},{transform:point(dx*.55,-44,1,110),opacity:1},
    {transform:point(0,0),opacity:1},
   ],{duration:300/rate,delay:offset,fill:'both'});
   travel.animate([{opacity:1},{opacity:0}],{duration:180/rate,delay:open+120/rate,fill:'forwards'});
  }
  for(const [index,half] of halves.entries()){
   const split=point(index?2:-2,index?3:-5,1,index?12:-20);
   half.animate((returning?[point(0,0),split,point(0,0)]:[point(0,0),split,split]).map(transform=>({transform})),
    {duration:330/rate,delay:open,fill:'forwards'});
  }
  particles(root,ball,returning,open,rate);
  const flash=div(root,'position:absolute;width:28px;height:28px;left:-14px;top:-14px;border-radius:50%;background:'+ball.color);
  flash.animate([{transform:'scale(.2)',opacity:0},{transform:'scale(1)',opacity:.72},{transform:'scale(2.2)',opacity:0}],
   {duration:230/rate,delay:open,fill:'both'});
  // Tie teardown and scene timing to the same queue as the engine's native effects.
  const $root=$(root);
  $root.delay(open).queue(next=>{
   if(root.isConnected)BattleSound.playEffect('/okayu/ball-open.wav');
   next();
  });
  $root.animate({okayuBallClock:1},{
   duration:(returning?700:370)/rate,
   complete(){
    if(!returning&&shot.cryurl&&root.isConnected&&scene.animating)BattleSound.playEffect(shot.cryurl);
   },
   always(){root.remove();},
  });
  scene.waitFor($root);
  return returning?700:670;
 }

 window.okayuBalls={options,play,opening,deferSummon,collecting:scene=>openings.has(scene),motionEnabled,setEnabled(value){enabled=value!==false;}};
 addEventListener('load',()=>{
  void window.okayuPlusStorage?.get(['ballAnimations']).then(saved=>window.okayuBalls.setEnabled(saved.ballAnimations)).catch(()=>{});
 },{once:true});
})();
