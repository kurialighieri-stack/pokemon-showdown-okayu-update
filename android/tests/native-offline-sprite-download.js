(async()=>{
 const check=(condition,message)=>{if(!condition)throw Error(message);};
 const until=async(read,message)=>{
  const end=performance.now()+16000;
  do{
   const value=read();if(value)return value;
   const error=document.querySelector('.offline-error');if(error)throw Error(error.textContent);
   await new Promise(resolve=>setTimeout(resolve,90));
  }while(performance.now()<end);
  throw Error(message);
 };
 const before=await okayuBridge.request('offline.spriteIndex',null);
 check(before.online,'This test requires a validated internet connection');
 const cached=new Set(before.idle);
 const oldHistory=localStorage.getItem('okayu.offline.v1');
 const oldAnimation=PS.prefs.noanim;
 let room;
 try{
  PS.prefs.noanim=true;
  PS.focusRoom('');
  const entry=await until(()=>document.querySelector('[data-okayu-offline-entry]'),'Offline menu entry is missing');
  entry.click();
  document.querySelectorAll('.offline-card')[1].click();
  const team=PS.teams.list.find(entry=>entry.name==='Aquamarine');
  if(team)document.querySelectorAll('.offline-select')[1].value=team.key;
  document.querySelector('.offline-primary').click();
  room=await until(()=>okayuOffline.active(PS.panel.id)&&PS.panel.request&&PS.panel,'Local battle did not start');
  if(room.request.requestType==='team'){
   const order=room.request.side.pokemon.map((_,index)=>index+1).join('');
   PS.send('/choose team '+order,room.id);
  }
  const pathOf=image=>new URL(image.src).pathname;
  const sprite=await until(()=>[...document.getElementById('room-'+room.id).querySelectorAll('.battle img')].find(image=>{
   if(!image.naturalWidth)return false;
   const path=pathOf(image);
   return path.startsWith('/sprites/ani')&&!cached.has(path);
  }),'No uncached sprite was downloaded during battle');
  const path=pathOf(sprite);
  const after=await okayuBridge.request('offline.spriteIndex',null);
  check(after.idle.includes(path),'The displayed sprite is missing from the shared cache: '+path);
  sprite.dispatchEvent(new Event('error'));
  check(sprite.src.startsWith('data:image/png'),'A failed sprite did not use the local icon');
  PS.send('/forfeit',room.id);
  await until(()=>room.battle.ended,'The local battle did not finish');
  return {downloaded:path,additionalActions:after.actions.filter(url=>!before.actions.includes(url)).length,fallback:true};
 }finally{
  if(room&&!room.battle?.ended)PS.send('/forfeit',room.id);
  document.querySelector('dialog.okayu-offline[open]')?.close();
  PS.prefs.noanim=oldAnimation;
  if(oldHistory===null)localStorage.removeItem('okayu.offline.v1');
  else localStorage.setItem('okayu.offline.v1',oldHistory);
  PS.focusRoom('');
 }
})()
