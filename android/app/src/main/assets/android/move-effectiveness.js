/* Use the native tooltip calculation for the move list and the target picker. */
(()=>{
 const types=new Set(['Normal','Fire','Water','Electric','Grass','Ice','Fighting','Poison','Ground','Flying','Psychic','Bug','Rock','Ghost','Dragon','Dark','Steel','Fairy','Stellar']);
 const nonFoeTargets=new Set(['adjacentAlly','adjacentAllyOrSelf','self','allySide','allyTeam','foeSide','all']);
 function iconPath(type){return types.has(type)?'/okayu/type-icons/'+type+'.png':null;}
 function label(value){
  if(value===null)return '';
  if(value===0)return TL`No effect`;
  if(value<.5)return TL`Mostly ineffective`;
  if(value<1)return TL`Not very effective`;
  if(value>2)return TL`Extremely effective`;
  if(value>1)return TL`Super effective`;
  return TL`Effective`;
 }
 function moveContext(room,index,slot){
  const {battle,request,choices}=room;
  const active=request?.active?.[index];
  const moveData=active?.moves[slot];
  const serverPokemon=request?.side?.pokemon[index];
  if(!moveData||!serverPokemon||!choices)return null;
  const source=battle.nearSide.active[index+Math.floor(battle.mySide.n/2)*battle.pokemonControlled];
  if(!source)return null;
  const {dex,scene:{tooltips}}=battle;
  let move=dex.moves.get(moveData.name);
  const max=choices.current.max||(active.maxMoves&&!active.canDynamax);
  const gmax=max&&active.gigantamax?dex.moves.get(active.gigantamax):undefined;
  if(!max&&choices.current.z){
   const boosted=active.zMoves?.[slot];
   if(!boosted)return null;
   const special=dex.moves.get(boosted.name);
   if(special.exists)move=special;
  }
  const [type,category]=tooltips.getMoveType(move,new ModifiableValue(battle,source,serverPokemon),gmax||!!max);
  if(!move.exists||category==='Status')return null;
  if(max)move=tooltips.getMaxMoveFromType(type,gmax);
  return {move,tooltips,effect:target=>tooltips.getMoveEffectiveness(source,move,type,category,target)};
 }
 function children(node){return Array.isArray(node.props.children)?node.props.children:[node.props.children];}
 function multipliers(values){
  return values.flatMap((value,index)=>{
   const tone=value===null||value===0?'none':value>1?'strong':value<1?'weak':'neutral';
   const number=preact.h('span',{class:'okayu-effect-value','data-tone':tone},value===null?'?':'x'+value);
   return index?['・',number]:[number];
  });
 }

 function install(){
  const proto=window.BattlePanel?.prototype;
  if(!proto||proto.__okayuEffectiveness)return;
  proto.__okayuEffectiveness=true;

  const renderMove=proto.renderMoveButton;
  proto.renderMoveButton=function(props){
   const node=renderMove.apply(this,arguments),room=this.props.room;
   if(!props||!room.side||!room.request||!node?.props)return node;
   const icon=iconPath(props.type);
   if(icon)node.props.children=[...children(node),preact.h('img',{class:'okayu-battle-type-icon',src:icon,alt:''})];
   const index=Number(props.tooltip.split('|')[2]);
   const slot=Number(props.cmd.match(/^\/move (\d+)/)?.[1])-1;
   const context=moveContext(room,index,slot);
   if(!context||nonFoeTargets.has(context.move.target))return node;
   // Match the field and the target picker's visual order, including equal multipliers.
   const foes=room.battle.farSide.active.slice().reverse().filter(p=>p&&!p.fainted);
   const values=foes.map(p=>context.effect(p));
   if(!values.length)return node;
   const description=foes.map((p,i)=>context.tooltips.getNickname(p)+': '+(label(values[i])||'?')).join(' · ');
   node.props.children=[...children(node),preact.h('small',{class:'okayu-move-effect',
    'data-effectiveness':values.map(value=>value??'?').join(','),'aria-label':description,title:description},
    preact.h('span',{class:'okayu-effect-values'},multipliers(values)))];
   return node;
  };

  const renderPokemon=proto.renderPokemonButton;
  proto.renderPokemonButton=function(props){
   const node=renderPokemon.apply(this,arguments),room=this.props.room;
   const choices=room.choices;
   if(!choices?.current.move||!props.pokemon||props.disabled||!props.tooltip.startsWith('activepokemon|'))return node;
   const context=moveContext(room,choices.index(),choices.current.move-1);
   if(!context)return node;
   const value=context.effect(props.pokemon),text=label(value);
   if(!text)return node;
   const [icon,name,...rest]=children(node);
   node.props.children=[icon,preact.h('span',{class:'okayu-target-details'},
    preact.h('span',{class:'okayu-target-name'},name),
    preact.h('small',{class:'okayu-target-effect','data-effectiveness':value},text)),...rest];
   return node;
  };
 }
 window.okayuMoveEffectiveness={install,iconPath};install();
})();
