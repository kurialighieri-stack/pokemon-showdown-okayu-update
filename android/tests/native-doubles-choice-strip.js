// Requires an idle synthetic doubles fixture with the connection intercepted.
(async()=>{
 const wait=()=>new Promise(resolve=>setTimeout(resolve,120));
 const room=PS.rooms['battle-gen9customgame-999992'];
 const root=document.getElementById('room-'+room.id);
 const strip=document.querySelector('#okayu-choice-strip');
 const undo=strip.querySelector('button');
 const assert=(value,message)=>{if(!value)throw Error(message);};
 const firstMove=()=>root.querySelector('.movemenu button');
 const legacyBack=document.getElementById('okayu-context-back');
 assert(strip.hidden,'The strip appeared before a choice');
 document.querySelector('#okayu-combat-menu button').click();
 await wait();
 async function selectFirst(){
  firstMove().click();
  await wait();
  assert(room.choices.choices.length===1,'Expected exactly one committed choice');
  assert(!strip.hidden&&strip.textContent.includes('Marinado')&&strip.textContent.includes('Amortentia'),
   'Missing the first choice or next Pokémon');
  assert(legacyBack.hidden&&getComputedStyle(root.querySelector('.whatdo')).display==='none',
   'Duplicate prompt or undo action');
  const box=strip.getBoundingClientRect();
  const ally=root.querySelector('.phd-row.player pokemon-hp,.innerbattle:not(.phd-on) .statbar.lstatbar');
  const moves=root.querySelector('.movemenu').getBoundingClientRect();
  assert(box.height>0&&box.bottom<=ally.getBoundingClientRect().top&&box.right<=moves.left,
   'Choice strip overlaps the allied HUD or move buttons');
  const button=undo.getBoundingClientRect();
  assert(undo.contains(document.elementFromPoint(button.x+button.width/2,button.y+button.height/2)),
   'Undo cannot be tapped');
 }
 await selectFirst();
 undo.click();
 await wait();
 assert(strip.hidden&&!room.choices.choices.length,'Touch did not undo the first choice');
 await selectFirst();
 firstMove().click();
 await wait();
 assert(!strip.hidden&&room.choices.current.move&&room.choices.choices.length===1,
  'The first choice disappeared while picking a target');
 okayuGamepad.input('switch','back');
 await wait();
 assert(!room.choices.current.move&&room.choices.choices.length===1,'B did not cancel just the target');
 okayuGamepad.input('switch','back');
 await wait();
 assert(strip.hidden&&!room.choices.choices.length,'B did not undo the remaining choice');
 okayuGamepad.input('generic','reset');
 return {aboveAlliedHud:true,noDuplicate:true,touchUndo:true,controllerUndo:true,targetUndo:true};
})()
