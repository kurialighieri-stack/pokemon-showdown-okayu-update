(async()=>{
 const assert=(condition,message)=>{if(!condition)throw Error(message);};
 const until=async(read,message)=>{
  const end=performance.now()+18000;
  do{
   const value=read();if(value)return value;
   const error=document.querySelector('.offline-error');
   if(error)throw Error(error.textContent);
   await new Promise(resolve=>setTimeout(resolve,70));
  }while(performance.now()<end);
  throw Error(message);
 };
 const oldHistory=localStorage.getItem('okayu.offline.v1');
 const oldAnimation=PS.prefs.noanim;
 const active=()=>Object.values(PS.rooms).find(room=>okayuOffline.active(room.id));
 let room;
 try{
  PS.prefs.noanim=true;
  PS.focusRoom('');
  document.querySelector('[data-okayu-offline-entry]').click();
  document.querySelector('.offline-card').click();
  const ruleButton=document.querySelector('[data-offline-rules-button]');
  ruleButton.focus();
  okayuGamepad.input('switch','confirm');
  await until(()=>document.querySelector('.offline-rules-rail'),'Controller did not open the ruleset screen');
  const rail=document.querySelector('.offline-rules-rail');
  const body=rail.parentElement.getBoundingClientRect();
  const pieces=[...rail.parentElement.children].map(child=>child.getBoundingClientRect());
  assert(pieces.every((rect,index)=>rect.top>=body.top&&rect.bottom<=body.bottom+1&&(!index||rect.left>=pieces[index-1].right)),
   'Ruleset columns overlap or extend outside the panel');
  const category=label=>[...rail.querySelectorAll('button')].find(item=>item.textContent.includes(label));
  category('Smogon').click();
  const search=document.querySelector('.offline-rules-search');
  search.value='gen 3 ou';
  search.dispatchEvent(new Event('input'));
  assert([...document.querySelectorAll('.offline-rules-row')].some(row=>row.value==='gen3ou'),'Gen 3 OU is unavailable');
  okayuGamepad.input('switch','back');
  await until(()=>document.activeElement===ruleButton,'Back did not restore focus to the ruleset button');
  ruleButton.click();
  await until(()=>document.querySelector('.offline-rules-row[value=okayufree]'),'Unrestricted ruleset is missing');
  document.querySelector('.offline-rules-row[value=okayufree]').click();
  assert(document.querySelectorAll('.offline-mechanics span').length===4,'Four mechanics are not listed');
  const confirm=document.querySelector('.offline-footer .offline-primary');
  confirm.focus();
  okayuGamepad.input('playstation','confirm');
  await until(()=>document.querySelector('[data-offline-rules-button]')?.textContent.match(/Sin restricciones|Unrestricted/),'Ruleset selection was not applied');
  if(!PS.teams.list.some(team=>team.name==='Aquamarine'))return {viewport:[innerWidth,innerHeight],picker:true};
  const team=PS.teams.list.find(team=>team.name==='Aquamarine');
  for(const select of [...document.querySelectorAll('.offline-select')].slice(1,3))select.value=team.key;
  document.querySelector('.offline-primary').click();
  room=await until(()=>active()?.request?.requestType==='team'&&active(),'Sandbox did not open team preview');
  const manaphy=room.request.side.pokemon.findIndex(member=>member.details.includes('Manaphy'));
  const order=room.request.side.pokemon.map((_,index)=>index+1).filter(index=>index!==manaphy+1);
  const root=document.getElementById('room-'+room.id);
  for(const index of [manaphy+1,...order]){
   if(room.choices.isDone()||room.request.requestType!=='team')break;
   const lead=await until(()=>root.querySelector('.switchmenu [data-cmd="/switch '+index+'"]'),'Lead button missing');
   lead.click();
  }
  await until(()=>room.request?.active?.[0]?.canDynamax&&room.request.active[0].canTerastallize,'Dynamax and Tera were not both available');
  await until(()=>document.documentElement.dataset.okayuMenu==='main','Battle actions missing');
  document.querySelector('#okayu-combat-menu button').click();
  await until(()=>document.querySelectorAll('.okayu-active-battle .megaevo-box label').length>=2,'Mechanic switches are missing');
  PS.send('/choose move 2 dynamax',room.id);
  await until(()=>room.battle.stepQueue.some(line=>typeof line==='string'&&line.includes('|Dynamax')),'Dynamax did not reach the client');
  PS.send('/forfeit',room.id);
  await until(()=>room.battle.ended,'The sandbox did not finish');
  return {viewport:[innerWidth,innerHeight],picker:true,dynamax:true};
 }finally{
  if(room&&!room.battle?.ended)PS.send('/forfeit',room.id);
  document.querySelector('dialog.okayu-offline[open]')?.close();
  okayuGamepad.input('generic','reset');
  PS.prefs.noanim=oldAnimation;
  if(oldHistory===null)localStorage.removeItem('okayu.offline.v1');
  else localStorage.setItem('okayu.offline.v1',oldHistory);
  PS.focusRoom('');
 }
})()
