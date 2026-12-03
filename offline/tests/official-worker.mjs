import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
globalThis.self=globalThis;
const output=[];
globalThis.postMessage=value=>output.push(value);
const root=resolve(process.argv[2]||new URL('../dist',import.meta.url).pathname);
await import(pathToFileURL(resolve(root,'worker.js')).href);
const catalog=JSON.parse(readFileSync(root+'/smogon-catalog.json')).entries;
const sample=[
 ['Pikachu','Static','Thunderbolt'],['Charizard','Blaze','Flamethrower'],
 ['Garchomp','Rough Skin','Earthquake'],['Rotom-Wash','Levitate','Hydro Pump'],
 ['Gengar','Cursed Body','Shadow Ball'],['Incineroar','Intimidate','Flare Blitz'],
].map(([species,ability,move])=>[species,'','',ability,move,'Timid',',,,,,32','','','','',''].join('|')).join(']');
function validate(entry,packed=sample){
 const n=output.length;
 self.onmessage({data:{type:'validate',packed,game:entry.game,ruleset:entry.id}});
 return output[n];
}
const manual=catalog.filter(x=>!x.generated&&!x.reference);
const errors=manual.map(entry=>[entry.id,validate(entry)?.error]).filter(([,error])=>error);
assert.equal(manual.length,290);
console.log('Validated format calls',manual.length,'Errors',errors);
const champions=catalog.filter(x=>['gen9championsou','gen9championsvgc2026regmd','gen9championsvgc2026regmdbo3'].includes(x.id));
for(const entry of champions){
 assert.deepEqual(validate(entry),{issues:[]});
 assert.match(validate(entry,sample.replace(',,,,,32',',,,,,33')).issues.join('\n'),/more than 32 Stat Points/);
 assert.match(validate(entry,sample.replace(',,,,,32','3,32,,,,32')).issues.join('\n'),/limit of 66/);
}
assert.equal(errors.length,0);
const wait=async(predicate)=>{
 for(let i=0;i<110;i++){const value=predicate();if(value)return value;await new Promise(r=>setTimeout(r,25));}
 throw Error(JSON.stringify(output.slice(-5)));
};
const ruleset=champions.find(x=>x.id.endsWith('regmd')).id;
self.onmessage({data:{type:'start',match:{mode:'custom',game:'doubles',difficulty:'normal',player:{name:'QA',team:sample},opponent:{name:'Rival',team:sample},ruleset}}});
let getRequest=()=>output.filter(x=>x.type==='lines').flatMap(x=>x.text.split('\n')).filter(line=>line.startsWith('|request|')).map(line=>JSON.parse(line.slice(9))).at(-1);
const preview=await wait(()=>getRequest()?.teamPreview&&getRequest());
self.onmessage({data:{type:'choose',request:preview.rqid,choice:'team 1234'}});
const moves=await wait(()=>getRequest()?.active&&getRequest());
assert.equal(moves.active.length,2);
assert.equal(moves.side.pokemon[0].stats.spe,156);
console.log('Champions battle stats:',moves.side.pokemon[0].stats);
self.onmessage({data:{type:'choose',request:moves.rqid,choice:'move 1 1, move 1 2'}});
const advanced=()=>output.some(x=>x.type==='lines'&&x.text.includes('|turn|2'));
const next=await wait(()=>advanced()||getRequest()?.forceSwitch&&getRequest());
if(next!==true){
 const reserves=next.side.pokemon.flatMap((set,index)=>!set.active&&!set.condition.endsWith(' fnt')?[index+1]:[]);
 const choice=next.forceSwitch.map(required=>required?'switch '+reserves.shift():'pass').join(', ');
 self.onmessage({data:{type:'choose',request:next.rqid,choice}});
 await wait(advanced);
}
self.onmessage({data:{type:'forfeit'}});
await wait(()=>output.some(x=>x.type==='result'));
