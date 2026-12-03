(async()=>{
 const until=async(test,label)=>{
  for(let i=0;i<350;i++){
   const value=test();
   if(value)return value;
   await new Promise(resolve=>setTimeout(resolve,40));
  }
  throw Error(label);
 };
 const assert=(ok,label)=>{if(!ok)throw Error(label);};
 const manager=()=>document.querySelector('[data-okayu-team-manager]')?.shadowRoot;
 const editor=()=>okayuLiveTeam.surface();
 const picker=()=>document.querySelector('#okayu-team-rules[open]');
 const result=()=>document.querySelector('#okayu-team-validation[open]');
 const select=async format=>{
  const search=await until(()=>picker()?.querySelector('.offline-rules-search'),'Rules selector missing');
  const all=[...picker().querySelectorAll('.offline-rules-tab')].find(tab=>/Todos los formatos|All formats/.test(tab.textContent));
  all.click();
  search.value=format;
  search.dispatchEvent(new Event('input'));
  const row=picker().querySelector('button[value="'+format+'"]');
  assert(row,'Format missing: '+format);
  row.click();
  picker().querySelector('.offline-primary').click();
 };
 const original=new Set(PS.teams.list);
 const oldApprovals=localStorage.getItem('okayu.team-approvals.v2');
 try{
  PS.join('teambuilder');
  (await until(()=>manager()?.querySelector('.create'),'New Team button missing')).click();
  await until(picker,'New Team did not open the selector');
  assert(PS.teams.list.length===original.size,'Team persisted before choosing rules');
  picker().querySelector('[data-okayu-offline-back]').click();
  assert(PS.teams.list.length===original.size,'Cancelled creation left an empty team');
  (await until(()=>manager()?.querySelector('.create'),'Team list did not return')).click();
  await select('gen9ou');
  const team=await until(()=>PS.teams.list.find(team=>!original.has(team)),'Team was not created');
  assert(team.format==='gen9ou','Team did not save its initial ruleset');
  await until(()=>editor()?.querySelector('[data-okayu-choose-rules]'),'Editor did not open');
  team.packedTeam=Teams.pack(Teams.import('Pikachu\nAbility: Static\nEVs: 1 Spe\n- Volt Switch\n\nCharizard\nAbility: Blaze\nEVs: 1 Spe\n- Flamethrower'));
  PS.teams.save();
  PS.room.update(null);
  await until(()=>editor()?.querySelector('.team-actions .primary'),'Team preview did not refresh');
  editor().querySelector('[data-okayu-validate]').click();
  await until(()=>result()?.querySelector('.offline-primary'),'Gen 9 OU validation did not finish');
  assert(/El equipo es válido|Team is valid/.test(result().textContent),
   'Gen 9 OU validation failed: '+result().textContent);
  assert(JSON.parse(localStorage.getItem('okayu.team-approvals.v2'))[team.key]?.rule.id==='gen9ou',
   'Approval is missing for the saved ruleset');
  result().close();
  await until(()=>!document.getElementById('okayu-team-validation'),'Validation did not close');
  const packed=team.packedTeam;
  editor().querySelector('[data-okayu-choose-rules]').click();
  await select('gen9championsou');
  assert(team.format==='gen9championsou'&&team.packedTeam===packed,'Classifying modified team members or did not save');
  assert(!JSON.parse(localStorage.getItem('okayu.team-approvals.v2'))[team.key],'Ruleset change kept the old approval');
  await until(()=>!document.getElementById('okayu-team-rules'),'Rules dialog did not close');
  editor().querySelector('[data-okayu-choose-rules]').click();
  await select('gen1ou');
  assert(team.format==='gen1ou','Older-generation ruleset was not saved');
  const classic=await until(()=>[...document.querySelectorAll('.teameditor .tabbar button')]
   .find(button=>/^(Validar equipo|Validate team)$/.test(button.textContent)), 'Classic editor lost its validation action');
  classic.click();
  await until(()=>result()?.querySelector('[data-okayu-validation-issue]'),'Gen 1 did not report legal corrections');
  assert(result().textContent.includes('OU'),'Results did not identify the saved category');
  return {creation:true,cancellation:true,classified:true,validated:true,invalidatedApproval:true,classic:true};
 }finally{
  picker()?.close();
  result()?.close();
  for(const team of PS.teams.list.filter(team=>!original.has(team))){
   if(PS.rooms['team-'+team.key])PS.leave('team-'+team.key);
   PS.teams.delete(team);
   if(PS.teams.deletedTeams.at(-1)?.[0]===team)PS.teams.deletedTeams.pop();
  }
  PS.teams.save();
  if(oldApprovals===null)localStorage.removeItem('okayu.team-approvals.v2');
  else localStorage.setItem('okayu.team-approvals.v2',oldApprovals);
  PS.focusRoom('');
 }
})()
