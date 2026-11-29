// Requires an idle synthetic doubles fixture and an intercepted connection.
(async()=>{
 const assert=(v,m)=>{if(!v)throw Error(m);};
 const wait=(ms=140)=>new Promise(r=>setTimeout(r,ms));
 const input=(action,family='playstation')=>okayuGamepad.input(family,action);
 const id='battle-gen9customgame-999992',room=PS.rooms[id],battle=room.battle;
 const active=()=>document.querySelector('[data-okayu-pad-focus]');
 const sent=[],oldSend=PS.connection.send;
 PS.connection.send=message=>sent.push(message);
 const buttons=document.querySelectorAll('#okayu-combat-menu button');
 try{
  const footer=document.getElementById('okayu-battle-footer');
  assert(footer.hidden,'A footer covered the battle stage');
  assert(document.querySelector('#okayu-replay-toggle').hidden&&document.querySelector('#okayu-replay-dock').hidden,
   'Replay controls appeared while playing a live battle');
  buttons[0].focus();
  input('dpad-down');await wait();
  const toolbar=document.querySelector('#okayu-toolbar');
  assert(toolbar.contains(active()),'D-pad did not enter the top toolbar');
  const first=active();
  input('nextSection');await wait();
  assert(toolbar.contains(active())&&active()!==first,'Shoulder did not stay within top toolbar');
  input('down');await wait();
  assert(active()===buttons[0],'Stick did not return to the right-hand list');
  input('down');await wait();
  assert(active()===buttons[1],'Stick did not move between action pills');
  assert(getComputedStyle(active()).color==='rgb(255, 255, 255)','Combat focus text is not white');
  assert(active().dataset.okayuPadFocus!==undefined,'Combat focus is not marked');
  input('confirm');await wait();
  assert(document.documentElement.dataset.okayuMenu==='pokemon','Confirm did not open team chooser');
  input('back');await wait();
  assert(document.documentElement.dataset.okayuMenu==='main','Back did not return from team chooser');
  assert(active()===buttons[1],'Focus did not return to Pokémon');
  buttons[2].focus();
  input('confirm');await wait(700);
  assert(document.documentElement.dataset.okayuPanel==='calc','Confirm did not open Calcdex');
  const calc=document.querySelector('[data-showdex-module=calcdex]');
  assert(!footer.hidden&&Math.abs(footer.getBoundingClientRect().bottom-innerHeight)<2,'Calcdex exit bar is not at the bottom');
  assert(calc.getBoundingClientRect().bottom<=footer.getBoundingClientRect().top+1,'Calcdex overlaps the exit bar');
  assert(active()?.closest('#okayu-battle-window,[data-showdex-module=calcdex]'),'Focus escaped calculator');
  input('nextSection');await wait();
  assert(active()?.closest('.okayu-calc-links'),'Calcdex shoulder did not reach section');
  input('back');await wait();
  assert(document.documentElement.dataset.okayuPanel===undefined,'Calculator did not close');
  assert(room.battle===battle&&footer.hidden,'Battle was replaced or its footer remained');
  buttons[0].click();await wait();
  const move=document.querySelector('.okayu-active-battle .movebutton');
  move.focus();await wait();
  assert(!BattleTooltips.elem,'Focus unexpectedly displayed move information');
  input('inspectMove');await wait();
  assert(BattleTooltips.isLocked&&BattleTooltips.elem?.hasAttribute('data-okayu-move-info'),'X equivalent did not open move information');
  input('inspectMove');await wait();
  assert(!BattleTooltips.elem&&active()===move,'X equivalent did not close move information and restore focus');
  input('previousPokemon');await wait();
  assert(document.querySelector('.megaevo-box input[name=tera]')?.checked,'Left trigger did not activate Tera');
  const moveRequest=room.request.active[0];
  const initial={canMegaEvo:moveRequest.canMegaEvo,canDynamax:moveRequest.canDynamax,maxMoves:moveRequest.maxMoves,zMoves:moveRequest.zMoves};
  const mechanic=name=>document.querySelector('.megaevo-box input[name='+name+']');
  const glyph=name=>mechanic(name)?.closest('label').querySelector('.okayu-pad-glyph')?.dataset.symbol;
  const icon=name=>getComputedStyle(mechanic(name).closest('label'),'::before');
  assert(icon('tera').backgroundPositionY==='100%','The active Tera icon did not switch to color');
  try{
   moveRequest.canMegaEvo=true;
   moveRequest.canDynamax=true;
   moveRequest.maxMoves=moveRequest.moves.map(move=>({...move,name:move.move}));
   room.update();await wait();
   assert(icon('max').backgroundPositionY==='0%'&&icon('mega').backgroundPositionY==='0%',
    'Inactive mechanics icons did not start in grayscale');
   input('nextPokemon','switch');await wait();
   assert(mechanic('max')?.checked&&!mechanic('mega')?.checked,'ZR did not activate only Dynamax');
   assert(icon('max').backgroundPositionY==='100%'&&icon('mega').backgroundPositionY==='0%',
    'Only the selected mechanic should display color');
   assert(glyph('max')==='ZR'&&glyph('mega')==='Y','Switch mechanics have incorrect hints');
   input('nextPokemon','switch');await wait();
   assert(!mechanic('max')?.checked,'ZR did not deactivate Dynamax');
   moveRequest.canDynamax=false;moveRequest.maxMoves=initial.maxMoves;room.update();await wait();
   input('nextPokemon','xbox');await wait();
   assert(!mechanic('mega')?.checked,'RT activated Mega Evolution when Dynamax was unavailable');
   input('validate','xbox');await wait();
   assert(mechanic('mega')?.checked&&glyph('mega')==='Y','Y did not activate Mega Evolution');
   assert(icon('mega').backgroundImage.includes('/mechanic-icons/mega.png'),'Mega Evolution uses the wrong icon');
   input('validate','xbox');await wait();
   moveRequest.canMegaEvo=false;moveRequest.zMoves=[{name:'Gigavolt Havoc',id:'gigavolthavoc',target:'normal'},null,null,null];
   room.update();await wait();
   input('validate');await wait();
   assert(mechanic('z')?.checked&&glyph('z')==='△','Triangle did not activate a Z-Move or show its hint');
   assert(icon('z').backgroundPositionY==='100%'&&icon('z').backgroundImage.includes('/mechanic-icons/zmove.png'),
    'The Z-Move icon did not enter its active frame');
   mechanic('z').closest('label').click();await wait();
   assert(!mechanic('z')?.checked&&icon('z').backgroundPositionY==='0%','Tapping the icon did not turn it off');
  }finally{Object.assign(moveRequest,initial);room.update();}

  input('inspectAlly');input('inspectOpponent');await wait();
  const ally=document.querySelector('[data-inspect-side=ally]'),opponent=document.querySelector('[data-inspect-side=opponent]');
  assert(!ally.hidden&&!opponent.hidden,'Stick clicks did not open both sides');
  assert(ally.querySelectorAll('.okayu-inspect-card').length===2&&opponent.querySelectorAll('.okayu-inspect-card').length===2,
   'Doubles inspector did not show both active Pokémon per side');
  assert(ally.getBoundingClientRect().right<opponent.getBoundingClientRect().left,'Doubles inspectors overlap');
  assert(ally.querySelector('.okayu-inspect-item')?.style.background.includes('/sprites/itemicons-sheet.png'),'The real held item icon is missing');
  assert([...ally.querySelectorAll('img')].every(img=>img.naturalWidth>0),'An elemental icon failed to load');
  input('inspectOpponent');input('inspectAlly');await wait();
  assert(ally.hidden&&opponent.hidden,'Stick clicks did not toggle the inspectors closed');
  assert(!sent.some(x=>/\/choose|\/forfeit|\/timer/.test(x)),'Controller navigation sent a battle command');
  return {combat:true,calculator:true,focusRestore:true,mechanicShortcuts:true,safe:true};
 }finally{
  PS.connection.send=oldSend;
  input('reset','generic');
 }
})()
