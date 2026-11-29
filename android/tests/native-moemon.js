// Requires the bundled Moemon pack and the synthetic Aquamarine doubles fixture.
(async()=>{
 const wait=(ms=130)=>new Promise(resolve=>setTimeout(resolve,ms));
 const check=(value,message)=>{if(!value)throw Error(message);};
 const id='battle-gen9customgame-999992',room=PS.rooms[id],battle=room.battle;
 const pokemon=battle.nearSide.active[0];
 const key='okayu.moemon.variants.v1';
 const previous=localStorage.getItem(key);
 const active=okayuOffline.active;
 const selector=()=>document.querySelector('#okayu-moemon-menu');
 const cards=()=>[...selector().querySelectorAll('.okayu-moemon-card')];
 const input=(action)=>okayuGamepad.input('switch',action);
 const src=(front,shiny)=>{
  const last=pokemon.shiny;
  try{pokemon.shiny=shiny;return Dex.getSpriteData(pokemon,front,{gen:9}).url;}
  finally{pokemon.shiny=last;}
 };
 try{
  okayuMoemon.setPreference('moemonScope','online');
  await okayuMoemon.setPreference('moemonEnabled',true);
  for(let i=0;i<30&&document.querySelector('[data-battle-tool=moemon]').hidden;i++)await wait();
  const urls=[src(true,false),src(true,true),src(false,false),src(false,true)];
  check(urls.every(url=>url.startsWith('blob:'))&&new Set(urls).size===4,'Four views were not resolved');
  check(pokemon.sprite.sp.url===urls[2],'The allied sprite does not use its back view');
  input('moemon');await wait();
  check(selector()?.open&&cards().length===4,'Select did not open all four active Pokémon');
  const positions=cards().map(card=>card.getBoundingClientRect());
  const footer=selector().querySelector('footer').getBoundingClientRect();
  check(positions.every(card=>Math.abs(card.top-positions[0].top)<2&&card.bottom<=footer.top),
   'The doubles roster overlaps its footer or wraps a Pokémon out of view');
  check(selector().querySelector('.okayu-moemon-card img').src===urls[0],'The roster did not use the front view');
  input('confirm');await wait();
  check(cards().length===2&&cards()[0].getAttribute('aria-pressed')==='true','The first design was not selected initially');
  input('back');await wait();
  check(cards().length===4,'B did not return to the active roster');
  input('confirm');await wait();
  input('right');input('confirm');await wait();
  check(!selector()?.open,'Confirm did not close the design chooser');
  const next=src(true,false);
  check(next!==urls[0]&&src(false,false)===pokemon.sprite.sp.url,'Changing designs did not update the battle sprite');
  const chosen=JSON.parse(localStorage.getItem(key)||'{}').manaphy;
  check(chosen&&pokemon.sprite.sp.okayuMoemon===chosen,'The design was not persisted for Manaphy');
  okayuMoemon.setPreference('moemonScope','offline');await wait();
  check(!src(false,false).startsWith('blob:')&&!pokemon.sprite.sp.okayuMoemon,'Offline-only leaked into an online room');
  okayuOffline.active=roomId=>roomId===id||active(roomId);
  okayuMoemon.sync(room);await wait();
  check(src(true,false)===next&&pokemon.sprite.sp.okayuMoemon===chosen,'Offline scope lost the saved design');
  okayuMoemon.setPreference('moemonScope','online');await wait();
  check(!src(false,false).startsWith('blob:'),'Online-only leaked into a local room');
  okayuMoemon.setPreference('moemonScope','both');await wait();
  check(src(true,false)===next,'Both did not include the local room');
  okayuOffline.active=active;
  okayuMoemon.sync(room);
  check(src(true,false)===next,'Both did not include the online room');
  return {fourViews:true,doublesRoster:true,updatedSprite:true,savedDesign:chosen,allScopes:true};
 }finally{
  okayuOffline.active=active;
  okayuMoemon.setPreference('moemonEnabled',false);
  if(previous===null)localStorage.removeItem(key);else localStorage.setItem(key,previous);
  input('reset');
 }
})()
