const {execFileSync}=require('node:child_process');
(async()=>{const port=process.env.CDP_PORT||9222,pages=await(await fetch('http://127.0.0.1:'+port+'/json')).json(),page=pages.find(p=>p.type==='page'),socket=new WebSocket(page.webSocketDebuggerUrl);await new Promise(r=>socket.addEventListener('open',r,{once:true}));let seq=0;const pending=new Map();socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}});const send=(method,params)=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});const run=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
try {
const start=await run(`(async()=>{await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));BattleTooltips.hideTooltip();const b=document.querySelector('.movemenu button'),r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,scale:devicePixelRatio*visualViewport.scale,hit:document.elementFromPoint(x,y)?.closest('button')?.dataset.cmd,before:PS.rooms['battle-gen9customgame-999992'].choices.choices.slice()};})()`);
async function tap(hold) {
 if(process.env.ANDROID_SERIAL){
  const {screenX,screenY}=JSON.parse(page.description);
  const x=String(Math.round(screenX+start.x*start.scale));
  const y=String(Math.round(screenY+start.y*start.scale));
  execFileSync(process.env.ADB||'adb',['-s',process.env.ANDROID_SERIAL,'shell','input','swipe',x,y,x,y,String(hold)]);
  return;
 }
 await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:start.x,y:start.y}]});
 await new Promise(resolve=>setTimeout(resolve,hold));
 await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}

await tap(750);
const inspected=await run(`({locked:BattleTooltips.isLocked,choices:PS.rooms['battle-gen9customgame-999992'].choices.choices.slice(),tooltip:!!BattleTooltips.elem})`);
if(!inspected.locked||!inspected.tooltip||JSON.stringify(start.before)!==JSON.stringify(inspected.choices)){
 throw Error('Long press did not open information without selecting the move: '+JSON.stringify({start,inspected}));
}
if(!await run(`(()=>{document.querySelector('.okayu-tooltip-close').click();return !BattleTooltips.elem})()`)){
 throw Error('The close button did not dismiss the tooltip');
}
await tap(60);
const selected=await run(`({choices:PS.rooms['battle-gen9customgame-999992'].choices.choices.slice(),tooltip:!!BattleTooltips.elem})`);
if(selected.tooltip||selected.choices.length!==start.before.length+1)throw Error('Tap did not select exactly one move: '+JSON.stringify(selected));
console.log(JSON.stringify({inspected:true,closed:true,selected:true}));
}finally{socket.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
