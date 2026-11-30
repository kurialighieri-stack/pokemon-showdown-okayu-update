/* Keep the native calculation and open it only on an explicit inspection gesture. */
(()=>{
 const holdDelay=500;
 const selector='.okayu-active-battle button.movebutton[data-tooltip]';
 const getMove=target=>target?.closest?.(selector);
 const tooltips=button=>{
  const root=button?.closest('[id^=room-]');
  return window.PS?.rooms[root?.id.slice(5)]?.battle?.scene?.tooltips;
 };
 let gesture,opened;
 function close(){
  if(!window.BattleTooltips?.elem?.hasAttribute('data-okayu-move-info'))return false;
  BattleTooltips.hideTooltip();
  if(opened?.getClientRects().length)opened.focus({preventScroll:true});
  opened=null;
  return true;
 }
 function toggle(button){
  if(close())return true;
  if(!getMove(button))return false;
  const manager=tooltips(button);
  if(!manager)return false;
  manager.showTooltip(button);
  if(BattleTooltips.elem?.hasAttribute('data-okayu-move-info')){
   manager.lockTooltip();
   opened=button;
   return true;
  }
  return false;
 }
 function finish(){if(gesture)clearTimeout(gesture.timer);gesture=null;}
 window.okayuMoveInfo={toggle,close};
 for(const name of ['focus','mouseover','mousedown']){
  document.addEventListener(name,event=>{if(getMove(event.target))event.stopPropagation();},{capture:true,passive:true});
 }
 document.addEventListener('touchstart',event=>{
  const button=getMove(event.target);
  if(!button)return;
  event.preventDefault();
  event.stopPropagation();
  finish();
  if(button.disabled||event.touches.length!==1)return;
  const {identifier,clientX,clientY}=event.changedTouches[0];
  gesture={identifier,clientX,clientY,button,started:event.timeStamp};
  gesture.timer=setTimeout(()=>{
   gesture.held=true;
   if(button.isConnected)toggle(button);
  },holdDelay);
 },{capture:true,passive:false});
 document.addEventListener('touchmove',event=>{
  if(!gesture)return;
  const point=Array.from(event.changedTouches).find(touch=>touch.identifier===gesture.identifier);
  if(point&&Math.hypot(point.clientX-gesture.clientX,point.clientY-gesture.clientY)>12)finish();
 },{capture:true,passive:true});
 document.addEventListener('touchcancel',finish,true);
 document.addEventListener('touchend',event=>{
  const button=getMove(event.target);
  if(!button)return;
  event.preventDefault();
  event.stopPropagation();
  const current=gesture;
  finish();
  if(!current||current.held||current.button!==button)return;
  const point=Array.from(event.changedTouches).find(touch=>touch.identifier===current.identifier);
  if(!point||getMove(document.elementFromPoint(point.clientX,point.clientY))!==button)return;
  if(event.timeStamp-current.started>=holdDelay)toggle(button);
  else button.click();
 },{capture:true,passive:false});
 document.addEventListener('contextmenu',event=>{if(getMove(event.target))event.preventDefault();},true);
 const proto=window.BattleTooltips?.prototype;if(!proto||proto.__okayuMoveInfo)return;proto.__okayuMoveInfo=true;const original=proto.showTooltip;
 const showMove=proto.showMoveTooltip;
 proto.showMoveTooltip=function(){
  const markup=document.createElement('template');
  markup.innerHTML=showMove.apply(this,arguments);
  for(const icon of markup.content.querySelectorAll('img[src]')){
   const path=new URL(icon.getAttribute('src'),location.href).pathname;
   const match=path.match(/^\/sprites\/(types|categories)\/([^/]+)\.png$/);
   if(!match)continue;
   const [,group,name]=match;
   const type=group==='types';
   const local=type?window.okayuMoveEffectiveness?.iconPath(name):
    /^(Physical|Special|Status)$/.test(name)?'/okayu/category-icons/'+name+'.png':null;
   const text=icon.alt;
   if(!local){icon.replaceWith(text);continue;}
   icon.src=local;
   icon.className=type?'okayu-tooltip-type-icon':'okayu-tooltip-category-icon';
   if(icon.closest('h2')){
    const badge=document.createElement('span');
    badge.className='okayu-tooltip-move-badge';
    icon.alt='';
    icon.replaceWith(badge);
    badge.append(icon,text);
   }
  }
  return markup.innerHTML;
 };
 proto.showTooltip=function(element){const result=original.apply(this,arguments),card=BattleTooltips.elem;if(!card||!card.matches('.tooltip-move,.tooltip-zmove,.tooltip-maxmove')||card.dataset.okayuMoveInfo)return result;
  card.dataset.okayuMoveInfo='true';const heading=card.querySelector(':scope>h2');if(!heading)return result;
  const stats=document.createElement('div'),description=document.createElement('div');stats.className='okayu-move-stats';description.className='okayu-move-description';let details=false;
  for(const node of [...card.childNodes]){if(node===heading)continue;if(node.nodeType===1&&node.classList.contains('tooltip-section'))details=true;(details?description:stats).append(node);}
  const pp=element.querySelector('.pp');if(pp){const value=document.createElement('span');value.className='okayu-tooltip-pp';value.textContent=pp.textContent.trim();heading.append(value);}
  const dismiss=document.createElement('button');dismiss.type='button';dismiss.className='okayu-tooltip-close';const tr=window.okayuRoomSurfaces.phrase;dismiss.textContent='← '+tr('Close','Cerrar');dismiss.setAttribute('aria-label',tr('Close move information','Cerrar información del movimiento'));dismiss.onclick=event=>{event.preventDefault();event.stopPropagation();close();};
  card.append(stats,description,dismiss);card.addEventListener('click',event=>event.stopPropagation());return result;
 };
})();
