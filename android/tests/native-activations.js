(async()=>{
 const assert=(value,message)=>{if(!value)throw Error(message);};
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const until=async(read,message)=>{
  for(let attempt=0;attempt<240;attempt++){
   const result=read();
   if(result)return result;
   await wait(30);
  }
  throw Error(message);
 };
 const state={};const effects=[];
 const watch=new MutationObserver(records=>{
  for(const record of records)for(const node of record.addedNodes){
   if(node.dataset?.okayuActivation)effects.push(node);
  }
 });
 assert(!Object.values(PS.rooms).some(room=>room.side&&room.battle&&!room.battle.ended),'Live battle active');
 const before=PS.connection.send;
 const oldPrefs=await okayuPlusStorage.get(['moemonEnabled','moemonBeta','emeraldOnline','emeraldOffline','ballAnimations','teraEffect']);
 const oldNoAnim=PS.prefs.noanim, oldNoGif=PS.prefs.nogif;
 const games=[];
 const native=[];
 const oldNative={};
 for(const kind of ['megaevo','zpower']){
  oldNative[kind]=BattleOtherAnims[kind].anim;
  BattleOtherAnims[kind].anim=function(...args){native.push(kind);return oldNative[kind].apply(this,args);};
 }
 watch.observe(document.body,{childList:true,subtree:true});
 const names=['Mawile','Charizard','Ogerpon','Pikachu'];
 async function roomFor(label,doubles,pack,species=names){
  const id='battle-gen9customgame-'+(992710+games.length);
  games.push(id);
  await okayuMoemon.setPreference('moemonEnabled',pack==='moemon'||pack==='mixed');
  await okayuMoemon.setPreference('moemonBeta',true);
  okayuEmerald.setMode('emeraldOnline',pack==='emerald'?'main':pack==='mixed'?'placeholder':'off');
  const positions=doubles?['p1a','p1b','p2a','p2b']:['p1a','p2a'];
  const roster=species.slice(0,positions.length).map((name,i)=>[
   positions[i]+': Fixture '+(i+1), name+(name==='Ogerpon'?'':', shiny')
  ]);
  PS.receive('>'+id+'\n'+[
   '|init|battle','|title|'+label,'|gametype|'+(doubles?'doubles':'singles'),
   '|player|p1|Test|1','|player|p2|Other|2','|gen|9',
   '|tier|[Gen 9] Custom Game','|start',
   ...roster.map(([ident,details])=>'|switch|'+ident+'|'+details+'|100/100'),'|turn|1',
  ].join('\n'));
  PS.focusRoom(id);
  const battle=await until(()=>PS.rooms[id]?.battle,'Missing battle '+label);
  battle.seekTurn(Infinity);
  battle.play();
  await until(()=>battle.atQueueEnd&&battle.scene.animating&&document.getElementById('room-'+id)?.classList.contains('okayu-active-battle'),'Battle did not settle '+label);
  return {battle,roster,receive(...lines){PS.receive('>'+id+'\n'+lines.join('\n'));}};
 }

 async function action(game,kind,lines,provider){
  const count=effects.length, numNative=native.length;
  game.receive(...lines);
  if(provider)await until(()=>effects.length>count,'Missing '+kind+' for '+provider);
  if(provider&&kind==='tera'){
   const fx=effects[count];
   assert(fx.dataset.okayuTeraEffect==='plus','Showdown+ Tera effect was not used for '+provider);
   const shot=game.battle.getPokemon(lines[0].split('|')[2]).sprite;
   const spriteView=shot.isFrontSprite?'terra.apng':'terra-back.apng';
   await until(()=>fx.src.includes('/terra-transform/'+spriteView)&&fx.complete&&fx.naturalWidth,
    'Showdown+ Tera art did not load for '+provider);
  }
  await until(()=>game.battle.atQueueEnd&&!document.querySelector('[data-okayu-activation]'),'Activation did not finish '+kind);
  if(provider){
   assert(JSON.stringify(effects.slice(count).map(node=>[node.dataset.okayuActivation,node.dataset.okayuProvider]))===JSON.stringify([[kind,provider]]),'Duplicate or wrong '+kind+' '+JSON.stringify(effects.slice(count)));
   assert(numNative===native.length,'Native effect overlapped '+kind);
  }else{
   assert(effects.length===count,'Pixel effect leaked to '+kind);
  }
 }

 PS.connection.send=()=>{};
 okayuBalls.setEnabled(false);
 okayuActivations.setEnabled(true);
 try{
  await okayuPlusStorage.set({teraEffect:true});
  for(const pack of ['moemon','emerald'])for(const doubles of [false,true]){
   const game=await roomFor(pack,doubles,pack);
   const [mega,max,tera,z]=game.roster.map(([ident])=>ident);
   const actor=ident=>game.battle.getPokemon(ident);
   await action(game,'mega',[
    '|detailschange|'+mega+'|Mawile-Mega, shiny',
    '|-mega|'+mega+'|Mawile|Mawilite',
   ],pack);
   assert(actor(mega).sprite.sp.shiny&&actor(mega).getSpeciesForme()==='Mawile-Mega','Mega did not retain shiny form');
   assert(actor(mega).sprite.$el.attr('src')===actor(mega).sprite.sp.url,'Mega image did not swap');
   const before=actor(max).sprite.sp;
   await action(game,'dynamax',['|-start|'+max+'|Dynamax|Gmax'],pack);
   const enlarged=actor(max).sprite.sp;
   assert(enlarged.okayuStaticEnlarged&&Math.max(enlarged.w,enlarged.h)>Math.max(before.w,before.h)*1.5,'Gigamax size missing');
   if(pack==='emerald')assert(enlarged.url.endsWith('charizardgmax.png')&&enlarged.url.includes('-shiny/'),'Emerald Gigamax sprite missing');
   if(pack==='moemon')assert(enlarged.okayuMoemon===before.okayuMoemon,'Moemon Beta Gigamax did not inherit base sprite');
   assert(actor(max).sprite.$el[0].getAnimations().length===0,'Gigamax growth left an extra scaling animation');
   await action(game,'exit dynamax',['|-end|'+max+'|Dynamax|[silent]']);
   assert(actor(max).sprite.sp.w===before.w&&actor(max).sprite.sp.url===before.url,'Silent Gigamax exit did not restore the sprite');
   await action(game,'dynamax',['|-start|'+max+'|Dynamax'],pack);
   await action(game,'exit dynamax',['|-end|'+max+'|Dynamax']);
   assert(actor(max).sprite.sp.w===before.w&&actor(max).sprite.sp.url===before.url,'Dynamax exit did not restore the sprite');
   const teraActor=tera||max;
   await action(game,'tera',['|-terastallize|'+teraActor+'|'+(tera?'Grass':'Fire'),
    ...(tera?['|detailschange|'+tera+'|Ogerpon-Teal-Tera, tera:Grass']:[])],pack);
   if(tera)assert(actor(tera).getSpeciesForme()==='Ogerpon-Teal-Tera','Tera did not apply its forme');
   const teraShot=actor(teraActor).sprite;
   await until(()=>teraShot.$el.attr('src')!==teraShot.sp.url&&teraShot.$el.attr('src').startsWith('blob:'),
    'Showdown+ crystal finish did not apply to '+pack);
   assert(!teraShot.__phdTeraHold,'Showdown+ crystal finish remained on hold');

   const zActor=z||mega;
   await action(game,'z',['|-zpower|'+zActor,'|move|'+zActor+'|Protect|'+zActor+'|[zeffect]'],pack);
   state[pack+(doubles?'Doubles':'Singles')]=true;
  }

  const mixed=await roomFor('Placeholder and Moemon',true,'mixed',['Mawile','Iron Leaves','Terapagos-Terastal','Pikachu']);
  const [moemon,emerald,emeraldTera]=mixed.roster.map(([ident])=>ident);
  await action(mixed,'z',['|-zpower|'+moemon],'moemon');
  await action(mixed,'z',['|-zpower|'+emerald],'emerald');
  await action(mixed,'tera',['|-terastallize|'+emeraldTera+'|Stellar',
   '|detailschange|'+emeraldTera+'|Terapagos-Stellar, shiny, tera:Stellar'],'emerald');
  assert(mixed.battle.getPokemon(emeraldTera).sprite.sp.url.endsWith('terapagosstellar.png'),'Stellar form missing in Placeholder');
  const mixedShot=mixed.battle.getPokemon(emeraldTera).sprite;
  await until(()=>mixedShot.$el.attr('src').startsWith('blob:'),'Showdown+ crystal finish missing on Emerald Placeholder');
  await okayuPlusStorage.set({teraEffect:false});
  await until(()=>mixedShot.$el.attr('src')===mixedShot.sp.url,'Turning off the crystal finish did not restore the static sprite');
  await okayuPlusStorage.set({teraEffect:true});
  await action(mixed,'tera',['|-terastallize|'+moemon+'|Fairy'],'moemon');
  const nearShot=mixed.battle.getPokemon(moemon).sprite;
  assert(!nearShot.isFrontSprite,'The ally did not use the back-facing sprite');
  await until(()=>nearShot.$el.attr('src')!==nearShot.sp.url&&nearShot.$el.attr('src').startsWith('blob:'),
   'Showdown+ crystal finish missing from the back-facing Moemon');
  await action(mixed,'tera',['|-terastallize|'+moemon+'|Fairy']);
  state.placeholder=true;
  const plus=await roomFor('Showdown+',false,'off');
  const [enhanced]=plus.roster[0];
  const plusShot=plus.battle.getPokemon(enhanced).sprite;
  assert(window.__phdPlacementOf?.(plusShot.sp),'The Showdown+ fixture had no placement record');
  const plusCount=native.length;
  plus.receive('|detailschange|'+enhanced+'|Mawile-Mega, shiny','|-mega|'+enhanced+'|Mawile|Mawilite');
  await until(()=>plusShot.__phdMorphHold,'Showdown+ did not play its own Mega effect');
  await until(()=>plus.battle.atQueueEnd,'Showdown+ Mega did not finish');
  assert(native.length===plusCount&&!document.querySelector('.okayu-activation'),'Pixel effect leaked into Showdown+');
  PS.prefs.nogif=true;
  const conventional=await roomFor('Base client',false,'off');
  const [vanilla]=conventional.roster[0];
  const vanillaShot=conventional.battle.getPokemon(vanilla).sprite;
  assert(!window.__phdPlacementOf(vanillaShot.sp),'Base fixture resolved to a Showdown+ sprite');
  const n=native.length;
  await action(conventional,'z',['|-zpower|'+vanilla]);
  await action(conventional,'mega',['|detailschange|'+vanilla+'|Mawile-Mega, shiny','|-mega|'+vanilla+'|Mawile|Mawilite']);
  assert(native.slice(n).includes('zpower')&&native.slice(n).includes('megaevo'),'Original client effects did not run');
  PS.prefs.nogif=oldNoGif;
  state.showdownPlus=true;
  state.base=true;
  PS.prefs.noanim=true;
  const reduced=await roomFor('No animations',false,'emerald');
  const [quick]=reduced.roster[0];
  await action(reduced,'mega',['|detailschange|'+quick+'|Mawile-Mega, shiny','|-mega|'+quick+'|Mawile|Mawilite']);
  assert(reduced.battle.getPokemon(quick).sprite.sp.url.endsWith('mawilemega.png'),'No-motion mode did not swap Mega');
  PS.prefs.noanim=oldNoAnim;
  okayuActivations.setEnabled(false);
  await action(reduced,'z',['|-zpower|'+quick]);
  state.disabled=true;
  okayuActivations.setEnabled(true);
  reduced.receive('|-zpower|'+quick,'|turn|2');
  await until(()=>document.querySelector('[data-okayu-activation=z]'),'No effect to interrupt');
  reduced.battle.isReplay=true;
  reduced.battle.seekTurn(Infinity);
  await until(()=>reduced.battle.atQueueEnd,'Seeking did not reach the end');
  assert(!document.querySelector('.okayu-activation'),'Effect left behind after seeking');
  const count=effects.length;
  reduced.battle.seekTurn(1,true);
  assert(effects.length===count,'Fast-forwarded historical activations rendered');
  state.seeking=true;
  return state;
 }finally{
  watch.disconnect();
  for(const kind in oldNative)BattleOtherAnims[kind].anim=oldNative[kind];
  PS.prefs.noanim=oldNoAnim;
  PS.prefs.nogif=oldNoGif;
  PS.focusRoom('');
  for(const id of games)if(PS.rooms[id])PS.removeRoom(PS.rooms[id]);
  PS.connection.send=before;
  await okayuMoemon.setPreference('moemonEnabled',oldPrefs.moemonEnabled===true);
  await okayuMoemon.setPreference('moemonBeta',oldPrefs.moemonBeta===true);
  okayuEmerald.setMode('emeraldOnline',oldPrefs.emeraldOnline);
  okayuEmerald.setMode('emeraldOffline',oldPrefs.emeraldOffline);
  okayuBalls.setEnabled(oldPrefs.ballAnimations);
  await okayuPlusStorage.set({teraEffect:oldPrefs.teraEffect});
 }
})()
