(() => {
 'use strict';
 const prefKey='okayu.moemon.variants.v1';
 const tr=(en,es)=>window.okayuRoomSurfaces.phrase(en,es);
 const preferences={moemonEnabled:false,moemonScope:'both',moemonEntryAnimations:true};
 const urls=new Map();
 let pack,loading,dialog,menuRoom,view,toolbarButton,currentRoom,revision=0;
 const refreshedRooms=new WeakMap();
 let selections={};
 try{
  const saved=JSON.parse(localStorage.getItem(prefKey)||'{}');
  if(saved&&typeof saved==='object'&&!Array.isArray(saved))selections=saved;
 }catch{}

 async function load(){
  return loading??=fetch('/okayu/moemon-pack.json').then(async response=>{
   if(!response.ok)throw Error('Missing bundled Moemon pack');
   pack=decode(await response.json());
   revision++;
   refresh();
  }).catch(error=>{loading=undefined;throw error;});
 }
 function spriteBytes(data){
  if(typeof data!=='string'||data.length>35000)throw Error('Invalid frame');
  const bytes=Uint8Array.from(atob(data),char=>char.charCodeAt(0));
  const view=new DataView(bytes.buffer);
  if(bytes.length<33||view.getUint32(0)!==0x89504e47||view.getUint32(4)!==0x0d0a1a0a||
   view.getUint32(8)!==13||view.getUint32(12)!==0x49484452)throw Error('Invalid PNG');
  const width=view.getUint32(16),height=view.getUint32(20);
  if(!width||width>64||!height||height>64)throw Error('Invalid PNG dimensions');
  return {width,height,image:new Blob([bytes],{type:'image/png'})};
 }
 function decode(manifest){
  if(manifest?.schema!=='okayu-moemon-1'||!manifest.species||Array.isArray(manifest.species))throw Error('Invalid pack');
  const species=Object.create(null);
  let count=0;
  const ids=new Set();
  for(const [id,variants] of Object.entries(manifest.species)){
   if(!/^[a-z0-9]{1,64}$/.test(id)||!Array.isArray(variants)||!variants.length||variants.length>100)throw Error('Invalid species');
   species[id]=[];
   for(const variant of variants){
    if(++count>3500||!/^[a-f0-9]{16}$/.test(variant?.id)||ids.has(variant.id)||
     !Array.isArray(variant.frames)||variant.frames.length!==4||!/^[a-f0-9]{64}$/.test(variant.sha256))throw Error('Invalid variant');
    ids.add(variant.id);
    species[id].push({id:variant.id,frames:variant.frames.map(spriteBytes)});
   }
  }
  if(!count)throw Error('Empty pack');
  return {species,count};
 }

 function roomEnabled(battle){
  if(!battle||!preferences.moemonEnabled||!pack)return false;
  const local=!!window.okayuOffline?.active(battle.id);
  return preferences.moemonScope==='both'||preferences.moemonScope===(local?'offline':'online');
 }
 function info(pokemon){
  const base=Dex.species.get(pokemon.getSpeciesForme());
  const gmax=pokemon.volatiles.dynamax?.[1]&&Dex.species.get(base.name+'-Gmax');
  const species=gmax?.exists?gmax:base;
  return {species,shiny:!!(pokemon.volatiles.transform?pokemon.volatiles.transform[2]:pokemon.shiny),gmax:!!gmax?.exists};
 }
 function variants(id){return pack?.species[id]||[];}
 function current(id){const choices=variants(id);return choices.find(variant=>variant.id===selections[id])||choices[0];}
 function url(design,frame){
  const key=design.id+':'+frame;
  if(!urls.has(key))urls.set(key,URL.createObjectURL(design.frames[frame].image));
  return urls.get(key);
 }
 function sprite(pokemon,front,original,options){
  if(typeof pokemon?.getSpeciesForme!=='function'||!roomEnabled(pokemon.side?.battle))return;
  const {species,shiny,gmax}=info(pokemon);
  const design=current(species.id);
  if(!design)return;
  const frame=(front?0:2)+Number(shiny);
  const {width,height}=design.frames[frame];
  if(width===1&&height===1)return;
  const enlarged=!options?.noScale&&(gmax||(pokemon.volatiles.dynamax&&options?.dynamax!==false));
  const scale=1.4*(enlarged?2:1);
  return {...original,url:url(design,frame),w:width*scale,h:height*scale,y:0,
   pixelated:true,okayuMoemon:design.id,okayuMoemonEnlarged:enlarged};
 }
 function activePokemon(room){
  return [...(room?.battle?.nearSide?.active||[]),...(room?.battle?.farSide?.active||[])]
   .filter(pokemon=>pokemon&&!pokemon.fainted);
 }
 function sync(room){
  currentRoom=room;
  if(!room){
   if(dialog?.open)dialog.close();
   if(toolbarButton)toolbarButton.hidden=true;
   return;
  }
  const list=activePokemon(room);
  const enabled=roomEnabled(room.battle);
  const hasVariants=enabled&&list.some(pokemon=>variants(info(pokemon).species.id).length>1);
  if(toolbarButton&&toolbarButton.hidden===hasVariants)toolbarButton.hidden=!hasVariants;
  if(dialog?.open&&(menuRoom!==room||!hasVariants))dialog.close();
  if(!room.battle.atQueueEnd)return;
  const stale=refreshedRooms.get(room)!==revision;
  for(const pokemon of list){
   const shot=pokemon.sprite;
   if(!shot?.sp||!shot.$el?.length||(!stale&&!enabled&&!shot.sp.okayuMoemon))continue;
   const design=enabled&&current(info(pokemon).species.id);
   if((design?.id||undefined)===shot.sp.okayuMoemon&&!stale)continue;
   if(!design&&!shot.sp.okayuMoemon)continue;
   const updated=Dex.getSpriteData(pokemon,shot.isFrontSprite,{gen:shot.scene.gen,mod:shot.scene.mod});
   if(updated.url===shot.sp.url)continue;
   delete shot.sp.okayuMoemon;
   delete shot.sp.okayuMoemonEnlarged;
   Object.assign(shot.sp,updated);
   // Clear the Showdown+ loading gate inherited from the previous sprite.
   shot.$el.css('visibility','').attr('src',updated.url).toggleClass('pixelated',updated.pixelated);
   shot.animReset();
  }
  refreshedRooms.set(room,revision);
 }
 function refresh(){
  if(!currentRoom)return;
  sync(currentRoom);
  requestAnimationFrame(()=>window.okayuAndroid?.sync());
 }
 function setPreference(key,value){
  if(!(key in preferences))return;
  if(preferences[key]===value){
   if(key==='moemonEnabled'&&value)return load();
   return;
  }
  preferences[key]=value;
  if(key==='moemonEntryAnimations'){
   if(!value)window.okayuMoemonEntry?.cancel();
   return;
  }
  revision++;
  refresh();
  if(preferences.moemonEnabled)return load();
 }
 async function initialize(){
  const saved=await window.okayuPlusStorage?.get(Object.keys(preferences));
  if(!saved)return;
  setPreference('moemonScope',['online','offline','both'].includes(saved.moemonScope)?saved.moemonScope:'both');
  setPreference('moemonEntryAnimations',saved.moemonEntryAnimations!==false);
  await setPreference('moemonEnabled',saved.moemonEnabled===true);
 }
 function imageFor(pokemon,design){
  const img=document.createElement('img');
  img.alt='';
  const {shiny}=info(pokemon);
  img.src=design?url(design,Number(shiny)):Dex.getSpriteData(pokemon,true,{gen:pokemon.side.battle.gen}).url;
  return img;
 }
 function card(pokemon,design,text,subtitle,action){
  const control=document.createElement('button');
  control.type='button';
  control.className='okayu-moemon-card';
  control.disabled=!action;
  if(action)control.onclick=action;
  const name=document.createElement('strong');name.textContent=text;
  const detail=document.createElement('small');detail.textContent=subtitle;
  control.append(imageFor(pokemon,design),name,detail);
  return control;
 }
 function render(pokemon){
  view=pokemon;
  const ui=window.okayuRoomSurfaces;
  const title=pokemon?tr('Choose a design','Elegir diseño'):tr('Moemon designs','Diseños de Moemon');
  const head=document.createElement('header');
  head.className='okayu-room-head';
  head.append(ui.makeTitle(title,pokemon?.name||'','team'));
  const cards=document.createElement('div');
  cards.className='okayu-moemon-cards';
  if(pokemon){
   const id=info(pokemon).species.id;
   for(const [index,design] of variants(id).entries()){
    const selected=design.id===current(id)?.id;
    const control=card(pokemon,design,tr('Design','Diseño')+' '+(index+1),selected?tr('Selected','Elegido'):'',()=>{
     selections[id]=design.id;
     try{localStorage.setItem(prefKey,JSON.stringify(selections));}catch{}
     revision++;
     refresh();
     dialog.close();
    });
    control.setAttribute('aria-pressed',String(selected));
    cards.append(control);
   }
  }else{
   for(const member of activePokemon(menuRoom)){
    const id=info(member).species.id;
    const count=variants(id).length;
    cards.append(card(member,current(id),member.name||info(member).species.name,
     count>1?count+' '+tr('designs','diseños'):tr('No alternate designs','Sin diseños alternativos'),
     count>1?()=>render(member):null));
   }
  }
  cards.style.setProperty('--okayu-moemon-columns',String(Math.max(1,Math.min(cards.children.length,4))));
  const back=ui.button('back',tr('Back','Volver'),()=>goBack());
  const footer=ui.footer(back);
  dialog.setAttribute('aria-label',title);
  dialog.replaceChildren(head,cards,footer);
  if(dialog.open)(cards.querySelector('[aria-pressed=true]')||cards.querySelector('button:enabled')||back).focus();
 }
 function goBack(){
  if(!dialog?.open)return false;
  if(view)render(null);else dialog.close();
  return true;
 }
 function open(){
  if(dialog?.open)return goBack();
  if(!toolbarButton||toolbarButton.hidden||!currentRoom)return false;
  window.BattleTooltips?.hideTooltip();
  menuRoom=currentRoom;
  const modal=document.createElement('dialog');
  dialog=modal;
  dialog.id='okayu-moemon-menu';
  dialog.addEventListener('close',()=>{
   modal.remove();
   if(dialog===modal){dialog=null;view=null;menuRoom=null;}
  },{once:true});
  dialog.addEventListener('cancel',event=>{event.preventDefault();goBack();});
  render(null);
  document.body.append(dialog);
  dialog.showModal();
  return true;
 }
 window.okayuMoemon={sprite,sync,open,back:goBack,setPreference,entryEnabled:()=>preferences.moemonEntryAnimations&&preferences.moemonEnabled,mount(button){toolbarButton=button;button.hidden=true;}};
 addEventListener('load',()=>void initialize().catch(()=>{}),{once:true});
})();
