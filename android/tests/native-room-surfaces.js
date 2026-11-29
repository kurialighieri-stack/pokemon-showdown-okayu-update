(async()=>{
 const wait=(ms=340)=>new Promise(r=>setTimeout(r,ms));
 okayuGamepad.input("generic","reset");
 const check=(condition,message)=>{if(!condition)throw Error(message);};
 const get=id=>document.getElementById('room-'+id);
 const routes={ladder:'rank',battles:'battle-list',rooms:'directory',resources:'library','view-tournaments-all':'event','view-friends-all':'social'};
 const visited=[];
 for(const [id,kind] of Object.entries(routes)){
  PS.join(id,{autofocus:true});PS.focusRoom(id);await wait();
  const el=get(id);
  check(el?.dataset.okayuRoomSurface===kind,'Missing surface '+id+' '+el?.dataset.okayuRoomSurface);
  const heading=el.querySelector(':scope > .okayu-room-head');
  check(heading?.getBoundingClientRect().width>0,'Hidden heading '+id);
  const r=heading.getBoundingClientRect(),container=el.getBoundingClientRect();
  check(r.right<=innerWidth+1&&r.bottom<=container.bottom+1,'Clipped heading '+id);
  check(container.width>=innerWidth-2,'Panel is not full width '+id);
  check(r.width>=container.width-20,'Header is not full width '+id);
  const footer=el.querySelector(':scope > .okayu-window-footer');
  check(footer?.getBoundingClientRect().bottom<=container.bottom+1,'Missing bottom bar '+id);
  visited.push([id,el.querySelectorAll('button,a,input,select').length]);
 }
 PS.focusRoom('');await wait();
 const form=get('').querySelector('form.menugroup');
 const format=form.querySelector('[name=format]');
 const ink='rgb(16, 16, 20)';
 const popupRuns=[
  ['formatdropdown',()=>format.click()],
  ['battleoptions',()=>form.querySelector('[data-href=battleoptions]').click()],
  ['users',()=>document.querySelectorAll('.okayu-home-nav button')[6].click()],
  ['volume',()=>PS.join('volume',{autofocus:true})],
  ['options',()=>PS.join('options',{autofocus:true})],
 ];
 for(const [id,open] of popupRuns){
  open();await wait();
  const el=get(id);
  check(el?.dataset.okayuRoomPopup,'Missing popup '+id+' '+PS.popups.join(','));
  const heading=el.querySelector(':scope > .okayu-room-head');
  const r=heading.getBoundingClientRect();
  check(r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1,'Clipped popup header '+id+' '+JSON.stringify(r.toJSON()));
  if(id==='formatdropdown'){
   check(format.getAttribute('aria-expanded')==='true','Format picker open state missing');
   check(getComputedStyle(format).backgroundColor===ink,'Open format pill is not black');
   const selected=el.querySelector('button.option.cur');
   check(!selected||getComputedStyle(selected).backgroundColor===ink,'Selected format is not black');
  }
  if(id==='options'||id==='battleoptions'){
   const select=el.querySelector('select');
   check(parseFloat(getComputedStyle(select).borderRadius)>=99,'Select is not a pill in '+id);
   if(CSS.supports('appearance','base-select')){
    check(getComputedStyle(select,'::picker-icon').display==='none','Duplicate dropdown arrow in '+id);
   }
   const toggle=el.querySelector('input[type=checkbox]');
   check(getComputedStyle(toggle).appearance==='none','Native checkbox skin leaked in '+id);
   check(toggle.getBoundingClientRect().width>toggle.getBoundingClientRect().height,'Switch track shape missing in '+id);
  }
  const footer=el.querySelector(':scope > .okayu-window-footer');
  const bounds=footer?.getBoundingClientRect();
  check(bounds&&bounds.top>=0&&bounds.bottom<=innerHeight+1,'Popup footer outside viewport '+id);
  footer.querySelector('button').click();await wait();
  if(id==='formatdropdown')check(format.getAttribute('aria-expanded')==='false','Format picker open state was not cleared');
  check(!PS.popups.includes(id),'Close failed '+id);
 }
 const plus=window.okayuPlusStorage;
 const writes=[];
 window.okayuPlusStorage={get:keys=>plus.get(keys),set:values=>{writes.push(values);}};
 try{
  document.querySelectorAll('.okayu-home-nav button')[4].click();
  await wait();
  const modal=document.querySelector('#okayu-plus-options[open]');
  check(modal?.querySelectorAll('input,select').length===6,'Showdown+ controls missing');
  const input=modal.querySelector('[name=teraEffect]');
  const original=getComputedStyle(input).backgroundColor;
  modal.querySelector('[name=pauseColors]').focus();
  okayuGamepad.input('switch','dpad-right');
  await wait();
  check(input.hasAttribute('data-okayu-pad-focus'),'Controller skipped the switch');
  okayuGamepad.input('switch','confirm');
  check(getComputedStyle(input).backgroundColor!==original,'Switch did not change appearance');
  check((getComputedStyle(input).backgroundColor===ink)===input.checked,'Switch checked color is incorrect');
  await wait();
  check(writes[0]?.teraEffect===input.checked,'Showdown+ settings did not call storage');
  check(okayuAndroid.back()&&!modal.open,'Showdown+ Back failed');
 }finally{okayuGamepad.input('generic','reset');window.okayuPlusStorage=plus;}
 PS.focusRoom('');await wait();
 return {viewport:[innerWidth,innerHeight],visited,popups:popupRuns.map(([id])=>id)};
})()
