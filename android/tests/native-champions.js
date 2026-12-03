(async()=>{
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const until=async(fn,label)=>{
  for(let i=0;i<350;i++){const value=fn();if(value)return value;await wait(45);}
  throw Error(label);
 };
 const assert=(value,label)=>{if(!value)throw Error(label);};
 const shadow=()=>okayuLiveTeam.surface();
 const find=selector=>shadow()?.querySelector(selector);
 const action=(label)=>[...(shadow()?.querySelectorAll('button')||[])].find(button=>label.test(button.textContent.trim()));
 const samples=[
  ['Pikachu @ Light Ball','Static','Thunderbolt'],['Charizard','Blaze','Flamethrower'],
  ['Garchomp','Rough Skin','Earthquake'],['Rotom-Wash','Levitate','Hydro Pump'],
  ['Gengar','Cursed Body','Shadow Ball'],['Incineroar','Intimidate','Flare Blitz'],
 ];
 const team={name:'Okayu Champions QA',format:'gen9championsou',folder:'',packedTeam:Teams.pack(Teams.import(samples.map(
  ([species,ability,move])=>species+'\nAbility: '+ability+'\nEVs: 32 Spe\nTimid Nature\n- '+move
 ).join('\n\n')))};
 const oldApprovals=localStorage.getItem('okayu.team-approvals.v2');
 const read=()=>(find('.training-live-radar .radar-value').getAttribute('points'));
 try {
  PS.teams.push(team);
  PS.join('team-'+team.key);
  (await until(()=>action(/^Editar Pokémon|^Edit Pokémon/),'Custom team screen missing')).click();
  action(/^Estadísticas$|^Stats$/).click();
  (await until(()=>action(/Editar entrenamiento|Edit training/),'Training button missing')).click();
  await until(()=>find('.training-live-radar .radar-value'),'Training radar missing');
  assert(!find('[data-stat^=ivs]'),'Champions exposes an IV field');
  assert(Number(find('[data-stat=evs-5]').max)===32,'Written Speed limit is not 32');
  assert([...shadow().querySelectorAll('.ev-bar')].every(control=>Number(control.max)===32),'Initial slider maximum is not 32');
  assert([...shadow().querySelectorAll('.final-stat')][5].textContent==='156','Champions Speed formula is incorrect');
  const initial=read();
  const hp=find('[data-stat=evs-0]');
  hp.value=99;hp.dispatchEvent(new Event('change',{bubbles:true}));
  assert(hp.value==='32'&&[...shadow().querySelectorAll('.final-stat')][0].textContent==='142','Numeric input did not cap HP or update its stat');
  assert(initial!==read(),'Radar did not update after editing HP');
  const attack=find('[data-stat=evs-1]');
  const attackSlider=shadow().querySelectorAll('.ev-bar')[1];
  assert(attack.max==='2'&&attackSlider.max==='2','Slider and numeric input ignored the remaining budget');
  const afterHP=read();
  attackSlider.value=2;attackSlider.dispatchEvent(new Event('input',{bubbles:true}));
  assert(attack.value==='2'&&find('.budget').textContent.includes('66 / 66')&&afterHP!==read(),'Slider did not synchronize points and radar');
  assert(find('[data-stat=evs-2]').max==='0','A fully invested team still has spare points');
  action(/Aplicar cambios|Apply changes/).click();
  find('[data-open-summary]').click();
  const item=[...shadow().querySelectorAll('.summary-traits .summary-data-row')].find(row=>/Objeto|Item/.test(row.querySelector('dt').textContent));
  assert(item.querySelectorAll('.item-sprite').length===1&&!item.querySelector('.menu-icon'),'Item shows something other than a single real sprite');
  assert(/background/.test(item.querySelector('.item-sprite').style.cssText),'Item graphic is missing');
  assert(find('.summary-totals').textContent.includes('66 / 66')&&!find('.summary-stats thead').textContent.includes('IV'),'Information did not use Champions limits');
  okayuLiveTeam.back();
  okayuLiveTeam.back();
  (await until(()=>find('[data-okayu-validate]'),'Validate button missing')).click();
  assert(!document.querySelector('#okayu-team-rules[open]'),'Validation opened the rules picker');
  const modal=await until(()=>document.querySelector('#okayu-team-validation')?.textContent.match(/El equipo es válido|Team is valid/),'Champions team was not approved');
  return {points:66,speed:156,liveChart:true,realItem:true,validated:modal[0]};
 }finally{
  document.querySelector('#okayu-team-validation[open]')?.close();
  if(team.key&&PS.rooms['team-'+team.key])PS.leave('team-'+team.key);
  if(team.key){PS.teams.delete(team);if(PS.teams.deletedTeams.at(-1)?.[0]===team)PS.teams.deletedTeams.pop();}
  if(oldApprovals===null)localStorage.removeItem('okayu.team-approvals.v2');
  else localStorage.setItem('okayu.team-approvals.v2',oldApprovals);
  PS.focusRoom('');
 }
})()
