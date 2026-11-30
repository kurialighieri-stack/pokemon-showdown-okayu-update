(async()=>{
 const assert=(condition,message)=>{if(!condition)throw Error(message);};
 const until=async(read,label,timeout=12000)=>{
  const end=performance.now()+timeout;
  do{
   const value=read();if(value)return value;
   const failure=document.querySelector('.offline-error');
   if(failure)throw Error(failure.textContent);
   await new Promise(r=>setTimeout(r,70));
  }while(performance.now()<end);
  throw Error(label);
 };
 const oldHistory=localStorage.getItem('okayu.offline.v1');
 const oldAnimation=PS.prefs.noanim;
 const send=PS.connection?.send;
 const forwarded=[];
 const offline=()=>[...Object.values(PS.rooms)].find(room=>okayuOffline.active(room.id));
 const before=PS.teams.list.length;
 const existing=PS.teams.list.find(team=>team.packedTeam.includes('Manaphy')&&team.packedTeam.includes('Toxapex'));
 const fixture=existing||{key:'okayu-test-aquamarine', name:'Aquamarine', packedTeam:Teams.pack(Teams.import(`Marinado (Manaphy) @ Heavy-Duty Boots
Ability: Hydration
Tera Type: Water
EVs: 144 HP / 252 SpA / 112 Spe
Modest Nature
IVs: 0 Atk
- Tail Glow
- Surf
- Ice Beam
- Substitute

Amortentia (Alomomola) (F) @ Heavy-Duty Boots
Ability: Regenerator
Tera Type: Water
EVs: 252 HP / 252 Def / 4 SpD
Relaxed Nature
IVs: 0 Spe
- Scald
- Wish
- Protect
- Flip Turn

Veracruz (Empoleon) (M) @ Heavy-Duty Boots
Ability: Competitive
Tera Type: Water
EVs: 252 HP / 4 SpA / 252 SpD
Sassy Nature
- Flash Cannon
- Knock Off
- Flip Turn
- Roost

Pink Venom (Toxapex) (F) @ Rocky Helmet
Ability: Regenerator
Shiny: Yes
Tera Type: Poison
EVs: 248 HP / 252 Def / 8 SpA
Bold Nature
IVs: 0 Atk
- Sludge Bomb
- Iron Defense
- Recover
- Toxic

Michellangello (Samurott-Hisui) (M) @ Choice Scarf
Ability: Sharpness
Tera Type: Water
EVs: 252 Atk / 4 SpD / 252 Spe
Jolly Nature
- Ceaseless Edge
- Razor Shell
- Sucker Punch
- Sacred Sword

Rimuru (Gastrodon-East) (M) @ Heavy-Duty Boots
Ability: Sticky Hold
Tera Type: Water
EVs: 252 HP / 4 SpA / 252 SpD
Calm Nature
IVs: 0 Atk
- Earth Power
- Ice Beam
- Stealth Rock
- Recover`))};
 try{
  PS.prefs.noanim=true;
  if(!existing)PS.teams.list.push(fixture);
  if(send)PS.connection.send=function(message){forwarded.push(message);return send.call(this,message);};
  PS.focusRoom('');
  const entry=await until(()=>document.querySelector('[data-okayu-offline-entry]'),'Offline home entry missing');
  entry.focus();
  okayuGamepad.input('switch','confirm');
  await until(()=>document.querySelector('dialog.okayu-offline[open] .offline-card'),'Offline menu did not open via gamepad');
  const body=document.querySelector('.okayu-offline .offline-body');
  assert(body.scrollHeight<=body.clientHeight+2,'Mode cards overflow');
  document.querySelector('.offline-card').click();
  const inputs=[...document.querySelectorAll('.offline-select')];
  inputs[0].value='doubles';
  for(const control of inputs.slice(1,3))control.value=fixture.key;
  const spritesBefore=await okayuBridge.request('offline.spriteIndex',null);
  document.querySelector('.offline-primary').click();
  const room=await until(()=>offline()?.request?.requestType==='team'&&offline(),'Saved-team doubles did not reach preview');
  assert(room.request.side.pokemon.length===6,'Aquamarine lost members');
  assert((room.request.side.pokemon[0].details||'').includes('Manaphy'),'Wrong fielded team');
  for(let i=1;i<=room.request.side.pokemon.length&&!room.choices.isDone()&&room.request.requestType==='team';i++){
   const lead=await until(()=>document.querySelector('.okayu-active-battle .switchmenu [data-cmd="/switch '+i+'"]'),'Lead button missing');
   lead.click();
  }
  await until(()=>room.request?.active?.length===2,'Doubles did not reach move selection');
  await until(()=>document.documentElement.dataset.okayuMenu==='main','Native combat menu did not mount');
  const roomImages=()=>[...document.getElementById('room-'+room.id)?.querySelectorAll('.battle img') || []];
  const spritePath=image=>new URL(image.src).pathname;
  const manaphyPaths=['/sprites/ani/manaphy.gif','/sprites/ani-back/manaphy.gif'];
  const alomomolaPaths=['/sprites/ani/alomomola.gif','/sprites/ani-back/alomomola.gif'];
  const uncached=[...manaphyPaths,...alomomolaPaths].filter(path=>!spritesBefore.idle.includes(path));
  const localImg=await until(()=>roomImages().find(image=>{
   if(!image.naturalWidth)return false;
   return image.src.startsWith('data:image/png')||spritePath(image).startsWith('/sprites/ani');
  }),'Local sprite or image fallback missing');
  let downloaded=[];
  if(spritesBefore.online&&uncached.length){
   const animated=await until(()=>roomImages().find(image=>image.naturalWidth&&uncached.includes(spritePath(image))),
    'A missing sprite was not downloaded during local battle');
   const spritesAfter=await okayuBridge.request('offline.spriteIndex',null);
   downloaded=uncached.filter(path=>spritesAfter.idle.includes(path));
   assert(downloaded.includes(spritePath(animated)),'Downloaded sprite did not reach the shared cache');
   animated.dispatchEvent(new Event('error'));
   assert(animated.src.startsWith('data:image/png'),'Failed animation missed the local icon fallback');
  }
  const fight=document.querySelector('#okayu-combat-menu button');
  fight.focus();
  okayuGamepad.input('xbox','confirm');
  await until(()=>document.documentElement.dataset.okayuMenu==='moves','Controller failed to open moves');
  okayuGamepad.input('xbox','back');
  PS.send('/choose move 3 1 terastallize, move 1 2',room.id);
  await until(()=>room.battle.stepQueue.some(line=>typeof line==='string'&&line.includes('|-terastallize|p1a')),'Local Tera action was not rendered');
  PS.send('/forfeit',room.id);
  await until(()=>document.querySelector('dialog.okayu-offline[open] .offline-outcome'),'Result missing');
  assert(JSON.parse(localStorage.getItem('okayu.offline.v1')).history[0].id===room.id,'Result was not persisted');
  document.querySelectorAll('.offline-footer button')[1].click();
  assert(!PS.rooms[room.id]&&!forwarded.some(packet=>packet.includes(room.id)),'Local room leaked to online transport');
  document.querySelector('.offline-card:nth-child(3)').click();
  const classic=await until(()=>[...document.querySelectorAll('.offline-trainers button')].find(b=>b.textContent.includes('Brock')),'Local trainer catalog missing');
  classic.click();
  assert(document.querySelector('.offline-trainers select').options.length>=2,'Trainer variant options missing');
  return {viewport:[innerWidth,innerHeight],doubles:true,glyphs:true,history:true,trainer:true,localSprite:localImg.naturalWidth,spritesOnline:spritesBefore.online,downloaded};
 } finally {
  const room=offline();
  if(room&&!room.battle?.ended)PS.send('/forfeit',room.id);
  document.querySelector('dialog.okayu-offline[open]')?.close();
  okayuGamepad.input('generic','reset');
  PS.prefs.noanim=oldAnimation;
  if(!existing)PS.teams.list.splice(before,1);
  if(send)PS.connection.send=send;
  if(oldHistory===null)localStorage.removeItem('okayu.offline.v1');
  else localStorage.setItem('okayu.offline.v1',oldHistory);
  PS.focusRoom('');
 }
})()
