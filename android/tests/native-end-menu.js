(async()=>{
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const room=PS.rooms['battle-gen9customgame-999992'];
 room.battle.ended=true;room.update();await wait(220);
 const root=document.querySelector('.okayu-active-battle'),dock=document.querySelector('#okayu-replay-dock');
 if(document.documentElement.dataset.okayuMenu!=='ended'||dock.hidden)throw Error('Playback dock did not appear when the battle ended');
 if(!dock.querySelector('[data-replay-command="/play"]')||!dock.querySelector('[data-replay-command="/ffto +1"]'))throw Error('Replay commands missing');
 const actions=[...root.querySelectorAll('.battle-controls button,.battle-controls a.button')].filter(b=>b.getClientRects().length);
 if(!actions.some(button=>button.dataset.cmd==='/close'))throw Error('Native end action missing');
 const rect=dock.getBoundingClientRect(),end=root.querySelector('.battle-controls').getBoundingClientRect();
 if(rect.left<end.right&&rect.right>end.left&&rect.top<end.bottom&&rect.bottom>end.top)throw Error('Playback dock overlaps the end actions');
 document.getElementById('okayu-replay-toggle').click();
 if(!dock.hidden)throw Error('Touch did not hide the end replay dock');
 okayuGamepad.input('playstation','previousPokemon');
 if(dock.hidden)throw Error('L2 did not restore the end replay dock');
 return {ended:true,playback:true,nativeEndActions:actions.length};
})()
