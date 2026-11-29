(async()=>{
 const room=PS.rooms['battle-gen9customgame-999992'];
 const end=performance.now()+12000;
 while(performance.now()<end){
  const audio=room.battle.scene.bgm?.sound;
  if(audio&&!audio.paused&&audio.currentTime>.15){
   const start=audio.currentTime;
   await new Promise(resolve=>setTimeout(resolve,310));
   if(audio.currentTime>start)return {originalTrack:audio.currentSrc,startedAutomatically:true,time:audio.currentTime};
  }
  await new Promise(resolve=>setTimeout(resolve,150));
 }
 const audio=room.battle.scene.bgm?.sound;
 throw Error('Battle music did not play: '+JSON.stringify({paused:audio?.paused,muted:BattleSound.muted,volume:BattleSound.bgmVolume,error:audio?.error?.message}));
})()
