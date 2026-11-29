(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms)),assert=(v,m)=>{if(!v)throw Error(m);};if(document.documentElement.dataset.okayuPanel==='calc')okayuAndroid.back();okayuAndroid.open('calc');await wait(600);const host=document.querySelector('[data-showdex-module="calcdex"]'),tables=[...host.querySelectorAll('[class*="PokeCalc-module-tablesContainer"]')];let cells=0;for(const t of tables){const moves=t.querySelector('[class*="PokeMoves-module-container"]'),stats=t.querySelector('[class*="PokeStats-module-container"]'),m=moves.getBoundingClientRect(),s=stats.getBoundingClientRect();assert(s.top>=m.bottom+10,'Stats not below moves');for(const e of stats.children){const r=e.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(e);const text=range.getBoundingClientRect();if(!text.width)continue;assert(text.left>=r.left-2&&text.right<=r.right+2,'Stats text overflows cell: '+e.textContent);cells++;}}const header=document.getElementById('okayu-battle-window');
assert(!header.hidden&&header.getBoundingClientRect().bottom<=host.getBoundingClientRect().top+1,'Header overlaps calculator');
const nav=header.querySelectorAll('nav button');
assert(nav.length===3,'Missing calculator section links');
for(const [index,selector] of [[2,'[data-pro-calc=player]:last-of-type'],[1,'[data-pro-calc=field]']]){
 nav[index].click();await wait(100);
 const target=index===2?host.querySelectorAll('[data-pro-calc=player]')[1]:host.querySelector(selector);
 assert(target.getBoundingClientRect().top>=host.getBoundingClientRect().top-3&&target.getBoundingClientRect().top<host.getBoundingClientRect().bottom,'Section jump did not reveal '+selector);
}
const exit=document.getElementById('okayu-utility-back');exit.click();await wait(80);assert(!document.documentElement.dataset.okayuPanel,'Calc close failed');return {tables:tables.length,statsCells:cells,textContained:true,stacked:true,close:true};})()
