// Run on an idle client. Inputs are already normalized for the WebView.
(async()=>{
 const assert=(value,message)=>{if(!value)throw Error(message);};
 const wait=(ms=100)=>new Promise(r=>setTimeout(r,ms));
 const action=(key,family='switch')=>okayuGamepad.input(family,key);
 const focus=()=>document.querySelector('[data-okayu-pad-focus]');
 const hint=()=>focus()?.querySelector('.okayu-pad-glyph');
 const old=PS.panel.id;
 try {
  PS.focusRoom('');await wait();
  okayuGamepad.input('generic','reset');
  document.querySelector('.okayu-home-current').focus();
  action('dpad-down');await wait();
  assert(focus()?.closest('.okayu-home-nav'),'Directional action missed Home menu');
  const homeChoices=[...document.querySelectorAll('.okayu-home-nav button')];
  assert(homeChoices.filter(button=>getComputedStyle(button).backgroundColor==='rgb(16, 16, 20)').length===1,'Home has two highlighted buttons');
  for(const [family,symbol] of [['switch','A'],['xbox','A'],['playstation','×'],['generic','✓']]){
   action('profile',family);await wait();
   assert(hint()?.dataset.symbol===symbol,'Wrong confirm icon for '+family);
   assert(getComputedStyle(hint()).maskImage.includes('mask'),'Icon is not rendered through a cutout mask');
  }
  const format=document.querySelector('#room- form button[name=format]');
  format.focus();
  action('confirm');await wait(275);
  assert(PS.popups.includes('formatdropdown'),'Confirm did not open format picker');
  assert(focus()?.closest('#room-formatdropdown'),'Focus escaped format picker');
  action('back');await wait();
  assert(!PS.popups.includes('formatdropdown')&&focus()===format,'Back did not restore format button');

  PS.join('options',{autofocus:true});await wait(250);
  const select=document.querySelector('#room-options select[name=language]');
  select.focus();
  action('confirm');await wait();
  assert(document.querySelector('#okayu-pad-select[open]')&&focus()?.matches('[role=option]'),'Select did not open navigable choices');
  action('dpad-down');await wait();
  assert(focus()?.closest('#okayu-pad-select'),'Directional action escaped select choices');
  const choices=[...document.querySelectorAll('#okayu-pad-select [role=option]')];
  assert(choices.filter(button=>getComputedStyle(button).backgroundColor==='rgb(16, 16, 20)').length===1,'Dropdown has two highlighted options');
  action('back');await wait();
  assert(focus()===select,'Select focus was not restored');
  action('back');await wait();
  assert(!PS.popups.length,'Options did not close');

  document.dispatchEvent(new Event('pointerdown',{bubbles:true}));
  assert(!document.documentElement.dataset.okayuGamepad&&!focus(),'Touch did not clear cues');
  action('dpad-down','playstation');await wait();
  action('reset','generic');
  assert(!document.documentElement.dataset.okayuGamepad&&!focus(),'Disconnect did not clear cues');
  return {families:4,nativeFormatPicker:true,selectPicker:true,focusRestoration:true,touch:true,disconnect:true};
 } finally {
  action('reset','generic');
  while(PS.popups.length)PS.closePopup();
  PS.focusRoom(old);
 }
})()
