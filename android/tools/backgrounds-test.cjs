const assert = require('node:assert/strict');
const {files,rotation,randomHome} = require('../app/src/main/assets/android/backgrounds.js');

const memory={value:null,getItem(){return this.value},setItem(k,v){this.value=v}};
const choose=rotation(memory);
const ids=Array.from({length:files.length*2},(_,i)=>'battle-gen9randombattle-'+(100+i));
assert.deepEqual(ids.map(choose),[...files,...files]);
assert.equal(choose(ids[0]),files[0]);
const reopen=rotation(memory);
for(let i=0;i<ids.length;i++)assert.equal(reopen(ids[i]),files[i%files.length]);
assert.equal(reopen('battle-gen9doubles-500'),files[0]);

const legacy={value:JSON.stringify({next:2,battles:{[ids[0]]:0,[ids[1]]:1}}),getItem:memory.getItem,setItem:memory.setItem};
const upgraded=rotation(legacy);
assert.equal(upgraded(ids[0]),'battle-stadium.png');
assert.equal(upgraded(ids[1]),'final-stadium.png');
assert.equal(upgraded(ids[2]),'new-save.png');
assert.equal(upgraded(ids[3]),files[3]);

for(const bad of ['not-json','null','{"next":999,"battles":{}}','{"next":0,"battles":[]}']){
 const storage={getItem(){return bad},setItem(){}};
 assert.equal(rotation(storage)(ids[0]),files[0]);
}
const unavailable={getItem(){throw Error('blocked')},setItem(){throw Error('quota')}};
assert.equal(rotation(unavailable)(ids[1]),rotation(unavailable)(ids[1]));
assert.deepEqual(files.map((_,i)=>randomHome(undefined,()=>(i+.5)/files.length)),files);
for(const file of files){
 assert.notEqual(randomHome(file,()=>0),file);
 assert.notEqual(randomHome(file,()=>.999),file);
}
console.log('Background catalog, rotation, upgrade persistence and random Home selection passed.');
