(async()=>{
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 if(Object.values(PS.rooms).some(room=>room.side&&room.battle&&!room.battle.ended))throw Error('Live battle active');
 const choices=[];
 const base=Date.now()*10;
 const ids=okayuBackgrounds.files.map((_,i)=>'battle-gen9customgame-'+(base+i));
 const send=PS.connection.send;
 PS.connection.send=()=>{};
 try {
  for(const id of ids){
   PS.receive('>'+id+'\n'+[
    '|init|battle','|title|Background rotation test','|gametype|singles',
    '|player|p1|Test A|1','|player|p2|Test B|2','|gen|9','|tier|[Gen 9] Custom Game',
    '|start','|switch|p1a: Manaphy|Manaphy, L50|100/100',
    '|switch|p2a: Toxapex|Toxapex, L50|100/100','|turn|1',
   ].join('\n'));
   PS.focusRoom(id);
   await wait(180);
   PS.rooms[id].battle.seekTurn(Infinity);
   const scene=PS.rooms[id].battle.scene;
   const bg=scene.$bg[0];
   okayuBackgrounds.apply(scene);
   if(!bg.dataset.okayuBackground)throw Error('Background not selected');
   const choice=bg.dataset.okayuBackground;
   choices.push(choice);
   scene.updateGen();
   if(bg.dataset.okayuBackground!==choice)throw Error('Replay background changed');
   PS.leave(id);
  }
  if(new Set(choices).size!==okayuBackgrounds.files.length)throw Error('Incomplete rotation: '+choices);
  const images=await Promise.all(okayuBackgrounds.files.map(async name=>{
   const response=await fetch('/plus/bg/'+name);
   if(!response.ok)throw Error('Missing '+name);
   const bitmap=await createImageBitmap(await response.blob());
   const image={name,width:bitmap.width,height:bitmap.height};
   bitmap.close();
   return image;
  }));
  return {rotation:choices,stableOnReplay:true,decodedImages:images};
 } finally {
  for(const id of ids)if(PS.rooms[id])PS.leave(id);
  PS.connection.send=send;
  PS.focusRoom('');
 }
})()
