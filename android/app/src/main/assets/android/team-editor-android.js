(() => {
 'use strict';
 const keys = ['hp','atk','def','spa','spd','spe'];
 const statLabels = {atk:'Ataque',def:'Defensa',spa:'At. Esp.',spd:'Def. Esp.',spe:'Velocidad'};
 const typeLabels = Object.fromEntries([
  'Poison:Veneno','Water:Agua','Fire:Fuego','Normal:Normal','Grass:Planta','Ice:Hielo',
  'Electric:Eléctrico','Psychic:Psíquico','Fighting:Lucha','Ground:Tierra','Flying:Volador',
  'Bug:Bicho','Rock:Roca','Ghost:Fantasma','Dragon:Dragón','Dark:Siniestro','Steel:Acero','Fairy:Hada','Stellar:Astral',
 ].map(pair=>pair.split(':')));
 const originalType = Object.fromEntries(Object.entries(typeLabels).map(([en,es])=>[es,en]));
 const categories = {Physical:'Físico',Special:'Especial',Status:'Estado'};
 const skipped = new WeakSet();
 let active,validation;
 let frame;
 let nextTextRoom;

 function attach(room, editor) {
  const team = room.getTeam();
  const roster = Array(6).fill(null);
  const slots = [];
  const dex = editor.dex;
  const language=Dex.text.getLanguage();
  const spanish=language==='es';
  function tr(english,es=english) {
   if(spanish)return es;
   const bracketed=TL('['+english+']');
   return bracketed===english?TL(english):bracketed;
  }
  const elementName=type=>{
   const canonical=originalType[type]||type;
   return spanish?(typeLabels[canonical]||type):(Dex.text.get({effectType:'Type',name:canonical},language).name||canonical);
  };
  function display(kind,value) {
   if(value==='Sin habilidad')return tr('(no ability)','Sin habilidad');
   if(value==='Sin objeto')return tr('(no item)','Sin objeto');
   if(kind==='nature')return Dex.text.get({effectType:'Nature',name:value},language).name||value;
   if(kind==='tera')return elementName(value);
   const table={species:'species',item:'items',ability:'abilities',move:'moves'}[kind];
   if(!table)return value;
   const data=dex[table].get(value);
   return data.exists?(dex.text.get(data).name||value):value;
  }
  const emptyMove = {name:tr('No move','Sin movimiento'),detail:'— · —',description:tr('Choose a move for this slot.','Elige un movimiento para este espacio.'),value:''};
  let lastPacked = team.packedTeam;
  const entry = (kind,value) => {
   const table = {species:'species',move:'moves',item:'items',ability:'abilities',nature:'natures',tera:'types'}[kind];
   if (!value) return kind==='move'?emptyMove:{name:tr('None','Sin selección'),detail:'',description:tr('Leave this field empty.','Deja este campo vacío.'),value:''};
   const data = kind==='nature' ? BattleNatures[value] : dex[table].get(value);
   let detail = '';
   if(kind==='move') detail = (categories[data.category]||data.category)+' · '+data.pp+' PP';
   if(kind==='species') detail = data.types.map(elementName).join(' / ')+' · #'+data.num;
   if(kind==='nature') detail = data.plus ? '↑ '+statLabels[data.plus]+' · ↓ '+statLabels[data.minus] : 'Neutra';
   const text = ['move','item','ability'].includes(kind) ? dex.text.get(data) : data;
   const moveInfo = kind==='move'&&data.basePower ? tr('Power','Potencia')+' '+data.basePower+' · '+tr('Accuracy','Precisión')+' '+(data.accuracy===true?'—':data.accuracy+'%')+'. ' : '';
   return {name:display(kind,data.name||value), detail, basePower:data.basePower||0, moveClass:data.category, description:moveInfo+(text.shortDesc||text.desc||detail),value:data.name||value,
    id:toID(value),category:kind==='move'?categories[data.category]:null,pp:data.pp,
    maxPP:kind==='move'?(data.noPPBoosts?data.pp:Math.floor(data.pp*8/5)):null,type:kind==='tera'?(typeLabels[data.name]||data.name):typeLabels[data.type]};
  };
  const moveList = set => Array.from({length:Math.max(4,set.moves.length)},(_,i)=>entry('move',set.moves[i]));
  function load(i) {
   const raw = editor.sets[i];
   roster[i] = raw ? {species:raw.species,nickname:raw.name||'',types:dex.species.get(raw.species).types.map(t=>typeLabels[t]||t),shiny:!!raw.shiny} : null;
   const data = raw||{};
   slots[i] = {
    set:{ability:data.ability||'Sin habilidad',item:data.item||'Sin objeto',nature:data.nature||'Serious',tera:data.teraType||dex.species.get(data.species||'').types?.[0]||'Normal',
     level:data.level||editor.defaultLevel,gender:data.gender==='M'?'Masculino':data.gender==='F'?'Femenino':'Aleatorio',
     shiny:!!data.shiny,happiness:data.happiness??255,ball:data.pokeball||'Poké Ball'},
    moves:raw?moveList(raw):Array(4).fill(emptyMove),
    training:{evs:keys.map(k=>data.evs?.[k]??0),ivs:keys.map(k=>data.ivs?.[k]??31)},
   };
  }
  function save() {
   editor.save();
   lastPacked = team.packedTeam;
   room.save();
   room.update(null);
  }
  function classic() {
   skipped.add(room);
   detach();
   room.update(null);
  }
  function apply(slot,kind,value,moveSlot) {
   const current = editor.sets[slot];
   if(kind==='species') {
    const index = current ? slot : editor.sets.length;
    const set = current || {species:'',moves:[]};
    editor.changeSpecies(set,value.value);
    if(!current) editor.sets.push(set);
    if(index!==slot) {
     // The empty slots are interchangeable. Keep the new Pokémon in the packed order.
     load(index);
    }
   } else if(kind==='move') {
    const previous=current.moves.indexOf(value.value);
    if(value.value&&previous>=0&&previous!==moveSlot) current.moves[previous]='';
    current.moves[moveSlot]=value.value;
    current.moves=Array.from(current.moves,move=>move||'');
   } else {
    current[kind==='tera'?'teraType':kind]=value.value||undefined;
   }
   save();
   for(let i=0;i<6;i++)load(i);
   return Math.min(slot,editor.sets.length-1);
  }
  function exportText(scope,slot) {
   return Teams.export(scope==='team'?editor.sets:[editor.sets[slot]],dex);
  }
  function applyText(scope,slot,text) {
   if(team.packedTeam!==lastPacked)return 'El equipo cambió mientras editabas.';
   let imported;
   try {imported=Teams.import(text);} catch {imported=[];}
   if(!imported.length||imported.length>(scope==='team'?6:1)||
      imported.some(set=>!dex.species.get(set.species).exists||set.moves.length>4)) {
    return scope==='team'?'Introduce entre uno y seis Pokémon válidos.':'Introduce exactamente un Pokémon válido.';
   }
   if(scope==='team')editor.sets=imported;
   else editor.sets[slot]=imported[0];
   save();
   for(let i=0;i<6;i++)load(i);
   return '';
  }
  function openTeam(target) {
   nextTextRoom='team-'+target.key;
   PS.join(nextTextRoom);
  }
  function sameFormatTeams() {
   return PS.teams.list.filter(candidate=>candidate.format===team.format&&!candidate.isBox&&
    !(candidate.teamid&&!candidate.uploadedPackedTeam));
  }
  function remove(scope,slot) {
   const message=scope==='team'
    ?tr('Delete this team?','¿Eliminar este equipo?')
    :tr('Remove this Pokémon from the team?','¿Eliminar este Pokémon del equipo?');
   if(!confirm(message))return false;
   if(scope==='team') {
    PS.teams.delete(team);
    PS.teams.save();
    PS.leave(room.id);
    PS.focusRoom('teambuilder');
   } else {
    editor.deleteSet(slot);
    save();
    for(let i=0;i<6;i++)load(i);
   }
   return true;
  }
  for(let i=0;i<6;i++)load(i);
  const host=document.createElement('div');
  host.setAttribute('data-okayu-live-team','');
  Object.assign(host.style,{position:'fixed',inset:'0',zIndex:'19'});
  const shadow=host.attachShadow({mode:'open'});
  const sheet=document.createElement('link');
  sheet.rel='stylesheet';
  sheet.href='/okayu/team-editor-view.css';
  const controls=document.createElement('link');
  controls.rel='stylesheet';
  controls.href='/okayu/menu-controls.css';
  const root=document.createElement('main');
  root.id='preview';
  root.classList.add('live');
  const gamepad=document.createElement('link');
  gamepad.rel='stylesheet';gamepad.href='/okayu/gamepad.css';
  shadow.append(sheet,controls,gamepad,root);
  const adapter = {
   roster,slots,get label(){return team.name+' · '+(team.format||'Equipo');},
   theme:()=>PS.prefs.theme,
   translate:tr,
   ballOptions:value=>window.okayuBalls.options(value,tr),
   display,elementName,
   available:count=>tr('{0} points available','{0} puntos disponibles').replace('{0}',count),
   searchLabel:label=>tr('Search','Buscar')+' · '+label,
   itemIcon:value=>dex.items.get(value).exists?Dex.getItemIcon(dex.items.get(value)):'',

   exit:()=>PS.focusRoom('teambuilder'),
   teamName:()=>team.name,
   exportText,applyText,remove,
   copyMove(scope,slot) {
    if(scope==='team') {
     TeamEditorState.copyTeam(team);
     PS.focusRoom('teambuilder');
     PS.update();
    } else {
     editor.copySet(slot);
     classic();
    }
   },
   hasNeighbor:delta=>!!sameFormatTeams()[sameFormatTeams().indexOf(team)+delta],
   neighbor(delta) {
    const list=sameFormatTeams();
    const target=list[list.indexOf(team)+delta];
    if(target)openTeam(target);
   },
   createTeam() {
    const target={name:tr('New team','Nuevo equipo'),format:team.format,folder:team.folder,packedTeam:'',iconCache:null};
    PS.teams.push(target);
    PS.teams.save();
    openTeam(target);
   },
   rename(name) {team.name=name;save();},
   exportFile(text,scope,slot) {
    const name=scope==='team'?team.name:(editor.sets[slot].name||editor.sets[slot].species);
    return window.okayuBridge.request('documents.export',{text,name:name.replace(/[^\p{L}\p{N} ._-]/gu,'_')+'.txt'});
   },
   validate(trigger,status){
    const send=format=>{
     validation={status,until:Date.now()+20000};
     status.textContent=tr('Validation requested','Validación solicitada');
     room.send('/utm '+team.packedTeam);
     room.send('/vtm '+format);
    };
    if(team.format.length>4){send(team.format);return;}
    trigger.dataset.href='/formatdropdown';
    trigger.dataset.selecttype='teambuilder';
    trigger.onchange=()=>{
     const format=window.BattleFormats?.[toID(trigger.value)]?.id||toID(trigger.value);
     if(format.length>4)send(format);
    };
    PS.join('formatdropdown',{parentElem:trigger,autofocus:true});
   },
   catalog(kind,i,moveSlot) {
    if(kind==='tera')return [...Object.keys(typeLabels)].filter(t=>dex.types.get(t).exists||t==='Stellar').map(t=>{
     return entry(kind,t);
    });
    if(kind==='nature')return Object.keys(BattleNatures).map(n=>entry(kind,n));
    const type=kind==='species'?'pokemon':kind;
    editor.setSearchType(type,i,'',moveSlot);
    const rows=editor.search.results||[];
    const values=[...new Set(rows.filter(([category,id])=>category===type&&id&&!id.startsWith('_')).map(row=>row[1]))];
    const results=values.map(id=>{
     const item=entry(kind,id);
     const warning=editor.search.illegalLabel(id);
     if(warning)item.detail += ' · '+warning;
     return item;
    });
    if(kind==='item'&&dex.gen===9) {
     const species=dex.species.get(editor.sets[i]?.species||'');
     // SV search tables can omit stones that a saved team can use in Offline Open Play.
     const listed=new Set(values);
     const forms=dex.species.get(species.baseSpecies).otherFormes||[];
     for(const form of forms){
      const mega=dex.species.get(form);
      if(!mega.isMega)continue;
      for(const name of mega.requiredItems){
       const stone=dex.items.get(name);
       if(!stone.exists||listed.has(stone.id)||stone.megaStone?.[species.name]!==mega.name)continue;
       const option=entry('item',stone.id);
       option.detail=tr('Offline Open Play','Partida libre offline');
       results.unshift(option);
       listed.add(stone.id);
      }
     }
    }
    if(kind!=='species') results.unshift(entry(kind,''));
    return results;
   },
   apply,
   edit(i,key,value) {
    if(key==='gender')value={Masculino:'M',Femenino:'F',Aleatorio:''}[value];
    editor.sets[i][key]=value||undefined;
    if(value===0)editor.sets[i][key]=0;
    save();
   },
   saveMoves(i,list) {editor.sets[i].moves=list.map(move=>move.value);save();},
   typeLabel:value=>typeLabels[value]||value,
   natureTrend(name,index) {
    const nature=BattleNatures[name];
    return nature?.plus===keys[index]?' ↑':nature?.minus===keys[index]?' ↓':'';
   },
   stats(i,model) {return keys.map((k,j)=>editor.getStat(k,editor.sets[i],model.ivs[j],model.evs[j]));},
   saveTraining(i,model) {
    const set=editor.sets[i];
    set.evs=Object.fromEntries(keys.map((k,j)=>[k,model.evs[j]]));
    set.ivs=Object.fromEntries(keys.map((k,j)=>[k,model.ivs[j]]));
    save();
   },
  };
  const ui=window.mountOkayuTeam(root,adapter);
  document.body.append(host);
  active={room,host,ui,editor,changed:()=>team.packedTeam!==lastPacked||Dex.text.getLanguage()!==language};
  if(nextTextRoom===room.id){nextTextRoom=null;ui.openTeamText();}
 }
 function detach() {
  active?.host.remove();
  active=null;
 }
 function update() {
  frame=0;
  const room=window.PS?.room;
  const editor=room?.editor;
  const team=editor?.team;
  const eligible = room?.id?.startsWith('team-') && editor && team && room.getTeam()===team &&
   !skipped.has(room) && !editor.readonly && !editor.fetching && !team.isBox &&
   editor.gen===9 && editor.formeLegality==='normal' && !editor.isChampions && !editor.isLetsGo &&
   editor.sets.length<=6 && editor.sets.every(set=>set.species&&set.moves.length<=4);
  if(active?.room===room&&eligible&&!active.changed())return;
  detach();
  if(eligible)attach(room,editor);
 }
 function schedule() {if(!frame)frame=requestAnimationFrame(update);}
 window.okayuLiveTeam={
  takeValidationResult(message){
   if(!validation||Date.now()>validation.until||!/(team|equipo|valid)/i.test(message||''))return false;
   validation.status.textContent='';
   validation=null;
   return true;
  },
  surface:()=>active?.host.shadowRoot,back(){if(!active)return false;active.ui.back();return true;}};
 function start() {
  PS.subscribe(schedule);
  new MutationObserver(schedule).observe(document.getElementById('ps-frame')||document.body,{childList:true,subtree:true});
  schedule();
 }
 if(window.PS)start();
 else addEventListener('load',start,{once:true});
})();
