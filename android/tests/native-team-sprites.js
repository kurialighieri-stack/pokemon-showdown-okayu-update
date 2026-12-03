(async()=>{
 const until=async(read,message)=>{
  for(let i=0;i<300;i++){
   const value=read();
   if(value)return value;
   await new Promise(resolve=>setTimeout(resolve,35));
  }
  throw Error(message);
 };
 const assert=(condition,message)=>{if(!condition)throw Error(message);};
 const key='okayu.moemon.variants.v1';
 const previous=localStorage.getItem(key);
 const team={name:'Favorite sprites QA',format:'gen9ou',folder:'',packedTeam:Teams.pack(Teams.import(
  'First (Manaphy)\n- Surf\n\nSecond (Manaphy)\nShiny: Yes\n- Surf\n\nCharizard\n- Flamethrower\n\nAegislash\n- Shadow Ball')),
 };
 const packed=team.packedTeam;
 const button=()=>okayuLiveTeam.surface()?.querySelector('[data-okayu-team-sprites]');
 const rosterArt=()=>[...okayuLiveTeam.surface().querySelectorAll('.roster img')].map(img=>img.src);
 const dialog=()=>document.querySelector('#okayu-moemon-menu[open]');
 const cards=()=>[...(dialog()?.querySelectorAll('.okayu-moemon-card')||[])];
 const press=action=>okayuGamepad.input('switch',action);
 try{
  okayuMoemon.setPreference('moemonScope','both');
  await okayuMoemon.setPreference('moemonEnabled',false);
  PS.teams.push(team);
  PS.join('team-'+team.key);
  await until(button,'Team sprite button missing');
  assert(button().hidden,'Moemon button did not respect the package setting');
  await okayuMoemon.setPreference('moemonEnabled',true);
  await until(()=>!button()?.hidden&&rosterArt().slice(0,2).every(src=>src.startsWith('blob:')),
   'Moemon previews or sprite button did not appear');
  const previousArt=rosterArt();
  assert(previousArt[0]!==previousArt[1],'Normal and shiny previews are identical');
  press('moemon');
  await until(dialog,'Controller shortcut did not open the team selector');
  assert(cards().length===3,'Repeated species produced more than one card');
  assert(cards()[0].querySelector('strong').textContent==='Manaphy','A species card used a nickname');
  assert(cards()[2].disabled,'A species with one sprite offered a design choice');
  press('confirm');
  await until(()=>cards().length===2,'Manaphy designs did not open');
  const oldDesign=cards().findIndex(card=>card.getAttribute('aria-pressed')==='true');
  press(oldDesign===0?'right':'left');
  press('confirm');
  await until(()=>cards().length===3,'Saving a design did not return to the team list');
  assert(JSON.parse(localStorage.getItem(key)).manaphy,'The design was not saved for the species');
  assert([0,1].every(index=>rosterArt()[index]!==previousArt[index]),'Both copies did not update');
  assert(team.packedTeam===packed,'Selecting a sprite changed the saved team');
  cards()[1].click();
  await until(()=>cards().length>3,'Charizard designs did not open by touch');
  press('back');
  await until(()=>cards().length===3,'Back did not return to the species list');
  press('back');
  await until(()=>!dialog()&&okayuLiveTeam.surface().activeElement===button(),'Focus did not return to the team button');
  return {uniqueSpecies:3,duplicatePreviewsUpdated:true,savedBySpecies:true,controller:true,touch:true};
 }finally{
  okayuMoemon.closeTeam();
  press('reset');
  if(team.key&&PS.rooms['team-'+team.key])PS.leave('team-'+team.key);
  if(team.key){PS.teams.delete(team);if(PS.teams.deletedTeams.at(-1)?.[0]===team)PS.teams.deletedTeams.pop();}
  PS.teams.save();
  if(previous===null)localStorage.removeItem(key);
  else localStorage.setItem(key,previous);
  PS.focusRoom('');
 }
})()
