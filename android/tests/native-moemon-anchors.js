// Run inside the Android WebView with the Aquamarine battle fixture already open.
(async()=>{
 const room=PS.panel.battle?PS.panel:PS.room;
 const battle=room.battle;
 const root=document.getElementById('room-'+room.id);
 const wait=()=>new Promise(resolve=>setTimeout(resolve,160));
 const visible=element=>{
  const box=element?.getBoundingClientRect();
  return box?.width&&box?.height&&getComputedStyle(element).visibility==='visible'?box:null;
 };
 const sides=[battle.nearSide,battle.farSide].map(side=>side.active.filter(Boolean).map(p=>p.sprite));
 if(!sides.every(side=>side.length))throw Error('The battle fixture has no active Pokémon');
 const card=sprite=>sprite.__phdPanel;
 const cards=sides.flat().map(card);
 const dimensions=()=>cards.map(element=>{const box=element.getBoundingClientRect();return [box.top,box.bottom,box.width,box.height];});
 await okayuMoemon.setPreference('moemonEnabled',false);
 await wait();
 const baseline=dimensions();
 await okayuMoemon.setPreference('moemonEnabled',true);
 for(let i=0;i<30&&!sides.flat().every(s=>s.sp?.okayuMoemon&&s.$el[0]?.naturalWidth);i++)await wait();
 await wait();
 const vertical=dimensions();
 const sprites=sides.flat().map(sprite=>visible(sprite.$el[0]));
 const controls=['#okayu-combat-menu','.movemenu','.megaevo-box','.switchmenu','#okayu-choice-strip']
  .map(selector=>visible(document.querySelector(selector))).filter(Boolean);
 const hud=cards.map(visible).filter(Boolean);
 const intersects=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
 const errors=[];
 const coordinates=()=>sides.flat().flatMap(sprite=>[sprite.$el[0],card(sprite)]).map(element=>{
  const {left,top,width,height}=element.getBoundingClientRect();
  return [left,top,width,height];
 });
 const sameCoordinates=reference=>coordinates().every((box,i)=>box.every((value,j)=>Math.abs(value-reference[i][j])<=.2));
 if(document.documentElement.dataset.okayuMenu==='main'){
  const reference=coordinates();
  document.querySelector('#okayu-combat-menu button').click();
  await wait();
  if(document.documentElement.dataset.okayuMenu!=='moves')errors.push('The moves menu did not open');
  if(!sameCoordinates(reference))errors.push('Opening the moves menu changed the battle positions');
  okayuAndroid.open('options');
  await wait();
  if(!sameCoordinates(reference))errors.push('Opening battle options changed the battle positions');
  okayuAndroid.back();
  await wait();
  if(!sameCoordinates(reference))errors.push('Closing battle options changed the battle positions');
  okayuAndroid.back();
  await wait();
  if(!sameCoordinates(reference))errors.push('Returning to the action menu changed the battle positions');
 }
 if(sides.flat().some(s=>!s.sp?.okayuMoemon||Math.abs(s.sp.w/s.$el[0].naturalWidth-1.4)>0.001||Math.abs(s.sp.h/s.$el[0].naturalHeight-1.4)>0.001)){
  errors.push('Every normal Moemon must measure 140% of the visible frame');
 }
 const rail=root.querySelector('.movemenu .megaevo-box');
 const moves=[...root.querySelectorAll('.movemenu button.movebutton')].map(visible).filter(Boolean);
 const mechanics=[...(rail?.querySelectorAll(':scope > label')||[])].map(visible).filter(Boolean);
 if(moves.length&&mechanics.length){
  const top=moves[0].top,bottom=moves.at(-1).bottom;
  const x=moves[0].left;
  if(mechanics.some((box,i)=>box.right>x||x-box.right>8||Math.abs(box.left-mechanics[0].left)>1||
    box.top<top-1||box.bottom>bottom+1||(i&&box.top<mechanics[i-1].bottom))){
   errors.push('Mechanics do not form one column beside the move buttons');
  }
 }
 const choice=visible(document.querySelector('#okayu-choice-strip'));
 if(choice&&(innerWidth-choice.right>8||innerHeight-choice.bottom>4))errors.push('The doubles note left the bottom-right corner');
 if(baseline.some((box,i)=>box.some((value,j)=>Math.abs(value-vertical[i][j])>0.2)))errors.push('HP size or vertical placement changed');
 for(const [index,sprite] of sides[0].entries()){
  const artwork=sprites[index],panel=visible(card(sprite));
  if(!artwork||!panel||Math.abs(artwork.bottom-panel.top)>1.5||
   Math.abs(artwork.left+artwork.width/2-panel.left-panel.width/2)>1.5){
   errors.push('Ally '+index+' is detached from its HP bar');
  }
 }
 for(const [index,sprite] of sides[1].entries()){
  const artwork=sprites[sides[0].length+index];
  const bar=card(sprite)?.shadowRoot?.querySelector('rect[data-fill]')?.previousElementSibling;
  const panel=visible(bar)||visible(card(sprite));
  if(!artwork||!panel||Math.abs(artwork.left+artwork.width/2-panel.left-panel.width/2)>1.5){
   errors.push('Rival '+index+' is horizontally detached from its HP bar');
  }
 }
 for(const [index,box] of sprites.entries()){
  if(!box||box.left< -1||box.right>innerWidth+1||box.top< -1||box.bottom>innerHeight+1){
   errors.push('Sprite '+index+' is clipped');
  }else if([...sprites.slice(index+1),...controls,...hud].filter(Boolean).some(other=>intersects(box,other))){
   errors.push('Sprite '+index+' overlaps a sprite or a battle control');
  }
 }
 return {viewport:[innerWidth,innerHeight],phase:document.documentElement.dataset.okayuMenu,errors,
  baseline,vertical,sprites:sprites.map(box=>box?.toJSON()),controls:controls.map(box=>box.toJSON()),
  hud:hud.map(box=>box.toJSON()),bundled:!!root.querySelector('img[src^="blob:"]')};
})()
