(async()=>{
 const until=async(read,message)=>{
  const end=performance.now()+32500;
  do{
   const result=read();if(result)return result;
   const error=document.querySelector('.offline-error');if(error)throw Error(error.textContent);
   await new Promise(resolve=>setTimeout(resolve,95));
  }while(performance.now()<end);
  throw Error(message);
 };
 const status=await okayuBridge.request('offline.spriteIndex',null);
 if(status.online)throw Error('This scenario requires Android to have no validated network');
 const oldHistory=localStorage.getItem('okayu.offline.v1');
 let room;
 try{
  document.querySelector('[data-okayu-offline-entry]').click();
  document.querySelectorAll('.offline-card')[1].click();
  document.querySelector('.offline-primary').click();
  room=await until(()=>okayuOffline.active(PS.panel.id)&&PS.panel.request&&PS.panel,'No local battle');
  const dock=document.querySelector('#okayu-replay-dock'),toggle=document.querySelector('#okayu-replay-toggle');
  if(!dock.hidden||!toggle.hidden)throw Error('Replay controls visible during a local battle');
  const audio=await until(()=>{
   const sound=room.battle.scene.bgm?.sound;
   return sound&&!sound.paused&&sound.currentTime>.2&&sound;
  },'Local battle music never started');
  if(!audio.currentSrc.endsWith('/audio/okayu-arena.ogg')||!audio.loop)throw Error('The offline music track is missing');
  PS.send('/forfeit',room.id);
  await until(()=>room.battle.ended&&audio.paused,'Music did not pause on finishing');
  await until(()=>!toggle.hidden&&!dock.hidden,'Replay controls did not appear at the end');
  return {localMusic:true,autoplay:true,pausedOnFinish:true,liveToggleHidden:true,replayAfterFinish:true};
 }finally{
  if(room&&!room.battle?.ended)PS.send('/forfeit',room.id);
  document.querySelector('dialog.okayu-offline[open]')?.close();
  if(oldHistory===null)localStorage.removeItem('okayu.offline.v1');
  else localStorage.setItem('okayu.offline.v1',oldHistory);
  PS.focusRoom('');
 }
})()
