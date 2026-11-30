// Run after opening the Aquamarine doubles fixture in the Android WebView.
(async()=>{
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const id='battle-gen9customgame-999992',room=PS.rooms[id];
 const assert=(condition,message)=>{if(!condition)throw Error(message);};
 PS.focusRoom(id);
 if(document.documentElement.dataset.okayuPanel)okayuAndroid.back();
 if(BattleTooltips.elem)BattleTooltips.hideTooltip();
 if(document.documentElement.dataset.okayuMenu!=='main')okayuAndroid.back();
 await wait(100);
 document.querySelector('#okayu-combat-menu button').click();
 await wait(120);
 const root=document.getElementById('room-'+id);
 const attack=name=>[...root.querySelectorAll('.movemenu button')].find(b=>b.dataset.tooltip?.split('|')[1]===name);
 const effect=name=>attack(name)?.querySelector('.okayu-move-effect');
 const before=JSON.stringify(room.choices.choices);
 assert(attack('Tail Glow')&&!effect('Tail Glow'),'Status move displayed damage multipliers');

 // Replace the left rival with Dragonite and the right rival with a neutral Ice target.
 PS.receive('>'+id+'\n|switch|p2a: Pikachu|Pikachu, L50|100/100\n|switch|p2b: Dragonite|Dragonite, L50|100/100');
 room.battle.seekTurn(Infinity);
 room.update();
 await wait(300);
 const ice=effect('Ice Beam');
 assert(ice?.textContent==='x4・x1','Incorrect Ice Beam multipliers or field order: '+ice?.textContent);
 const tones=[...ice.querySelectorAll('.okayu-effect-value')].map(el=>el.dataset.tone).join(',');
 assert(tones==='strong,neutral','Incorrect color categories: '+tones);
 assert(ice.getAttribute('aria-label').includes('Dragonite'),'Accessible summary lacks target name');
 assert(JSON.stringify(room.choices.choices)===before,'Rendering changed the pending choices');
 attack('Ice Beam').click();
 await wait(180);
 const targetButtons=[...root.querySelectorAll('.switchmenu button[data-tooltip^="activepokemon|"]')];
 const labels=targetButtons.map(b=>[b.querySelector('.okayu-target-name')?.textContent,b.querySelector('.okayu-target-effect')?.dataset.effectiveness]);
 assert(labels[0]?.join(':')==='Dragonite:4'&&labels[1]?.join(':')==='Pikachu:1','Wrong effectiveness labels: '+JSON.stringify(labels));
 assert(!labels[2]?.[1]&&labels[3]?.[1]==='0.5','Disabled user or selectable ally mislabeled');
 const clips=targetButtons.filter(b=>b.querySelector('.okayu-target-effect')).some(b=>{
  const pill=b.getBoundingClientRect(),text=b.querySelector('.okayu-target-effect').getBoundingClientRect();
  return text.bottom>pill.bottom||text.right>pill.right;
 });
 assert(!clips,'Effectiveness text extends past the target pill');
 return {viewport:[innerWidth,innerHeight],multipliers:ice.textContent,labels};
})()
