import test from 'node:test';
import assert from 'node:assert/strict';
import {SEED,PATTERNS,PHASES,EQUIPMENT,DEFAULT_EQUIPMENT,makeTemplate,CATALOG_VERSION} from './data.js';
import {generate,eligible,alternativeEligible,validateSession,solveTiming} from './engine.js';
import {manualCandidates,upgradeState} from './state.js';
import {withoutSlotFamilies,movementFamilies} from './exercise-rotation.js';
import {PROGRAMMING_VERSION} from './metabolic.js';

const filters={level:3,equipment:[...DEFAULT_EQUIPMENT],noFloor:false,noOverhead:true,noTravel:true,avoidLast:false,variation:'zone'};
const random=seed=>()=>((seed=seed*16807%2147483647)-1)/2147483646;
const records=new Map(SEED.map(e=>[e.id,e]));
function plan(template='weekly'){
 const result=generate(makeTemplate(template),SEED,filters,{rng:random(71205)});
 assert.ok(result.blocks,result.error);return result.blocks;
}
function oneSlot(pattern,id){
 const block=makeTemplate('weekly')[1];
 block.slots=[{...block.slots[0],pattern,exerciseId:id,locked:false}];
 return block;
}

test('one-click changes visit the whole compatible bank before repeating',()=>{
 let block=oneSlot('empuje','cross-push-tap');const rng=random(84201);
 const count=SEED.filter(e=>eligible(e,block,block.slots[0],filters)).length;
 assert.ok(count>=6);
 const sequence=[block.slots[0].exerciseId];
 for(let n=0;n<count*2-1;n++){
  const before=structuredClone(block),old=block.slots[0].exerciseId;
  const result=generate([block],SEED,filters,{slotId:block.slots[0].id,rng});
  assert.ok(result.blocks,result.error);assert.deepEqual(block,before);
  block=result.blocks[0];assert.notEqual(block.slots[0].exerciseId,old);
  assert.ok(eligible(records.get(block.slots[0].exerciseId),block,block.slots[0],filters));
  sequence.push(block.slots[0].exerciseId);
 }
 assert.equal(new Set(sequence.slice(0,count)).size,count);
 assert.deepEqual(sequence.slice(count),sequence.slice(0,count));
});
test('the direct change is freed from a family picked in the previous menu',()=>{
 const block=oneSlot('rodilla','cross-box-lateral');
 block.slots[0].family='crossstep';block.slots[0].locked=true;
 const before=structuredClone(block),current=records.get(block.slots[0].exerciseId);
 const database=SEED.filter(e=>e.family!==current.family||e.id===current.id);
 assert.equal(database.filter(e=>e.family===current.family&&eligible(e,block,block.slots[0],filters)).length,1);
 const result=generate([block],database,filters,{slotId:block.slots[0].id,rng:random(991)});
 assert.ok(result.blocks,result.error);
 const slot=result.blocks[0].slots[0];
 assert.notEqual(slot.exerciseId,current.id);assert.notEqual(records.get(slot.exerciseId).family,current.family);
 assert.equal(slot.locked,true);assert.ok(!Object.hasOwn(slot,'family'));
 assert.deepEqual(block,before);
});
test('block generation directly renews unlocked exercises while keeping pins, filters and movement variety',()=>{
 for(const template of ['weekly','visual']){
  let blocks=plan(template);let main=blocks.find(b=>b.phase==='main');
  main.slots[0].locked=true;const pin=main.slots[0].exerciseId;
  const rng=random(51913);
  for(let n=0;n<12;n++){
   const old=new Map(main.slots.map(s=>[s.id,s.exerciseId]));
   const timing=solveTiming(main),outside=blocks.filter(b=>b.id!==main.id).map(b=>b.slots.map(s=>s.exerciseId));
   const result=generate(blocks,SEED,filters,{blockId:main.id,rng});assert.ok(result.blocks,result.error);
   blocks=result.blocks;main=blocks.find(b=>b.phase==='main');
   assert.equal(main.slots[0].exerciseId,pin);
   for(const slot of main.slots.filter(s=>!s.locked))assert.notEqual(slot.exerciseId,old.get(slot.id));
   const seen=new Set();for(const slot of main.slots)for(const family of movementFamilies(records.get(slot.exerciseId))){assert.ok(!seen.has(family));seen.add(family);}
   assert.deepEqual(validateSession(blocks,SEED,filters),[]);
   assert.deepEqual(solveTiming(main),timing);
   assert.deepEqual(blocks.filter(b=>b.id!==main.id).map(b=>b.slots.map(s=>s.exerciseId)),outside);
  }
 }
});
test('automatic exercise, block and session generation release legacy menu restrictions',()=>{
 for(const mode of ['slot','block','session']){
  const blocks=plan(),main=blocks.find(b=>b.phase==='main');
  for(const block of blocks)for(const slot of block.slots)slot.family=records.get(slot.exerciseId).family;
  const input=structuredClone(blocks),options=mode==='slot'?{slotId:main.slots[0].id}:mode==='block'?{blockId:main.id}:{};
  const result=generate(blocks,SEED,filters,{...options,rng:random(6441)});
  assert.ok(result.blocks,result.error);assert.deepEqual(blocks,input);
  assert.ok(result.blocks.every(b=>b.slots.every(s=>!Object.hasOwn(s,'family'))));
  assert.deepEqual(validateSession(result.blocks,SEED,filters),[]);
 }
});
test('restoring legacy refinements preserves every planned exercise, time and lock',()=>{
 const blocks=plan();
 for(const block of blocks)for(const slot of block.slots)slot.family=records.get(slot.exerciseId).family;
 blocks[1].slots[0].locked=true;
 const current={schema:1,catalogVersion:CATALOG_VERSION,programmingVersion:PROGRAMMING_VERSION,profile:'sin-definir',emphasis:'equilibrado',title:'Cambio directo',notes:'',template:'weekly',blocks,database:structuredClone(SEED),filters:structuredClone(filters),saved:[]};
 current.saved=[{id:'saved',title:'Cambio directo',date:'2026-12-17T13:00:00Z',profile:'sin-definir',emphasis:'equilibrado',template:'weekly',blocks:structuredClone(blocks),filters:structuredClone(filters),exercises:[]}];
 current.drafts={metabolic:{...structuredClone(current),saved:undefined}};
 const before=structuredClone(current),restored=upgradeState(JSON.parse(JSON.stringify(current)));
 for(const plan of [restored,restored.saved[0],restored.drafts.metabolic])assert.deepEqual(plan.blocks,withoutSlotFamilies(blocks));
 assert.deepEqual(restored.database,before.database);assert.deepEqual(current,before);
 assert.deepEqual(validateSession(restored.blocks,restored.database,restored.filters),[]);
});
test('the optional bank chooser keeps its family search without constraining automatic proposals',()=>{
 const blocks=plan(),main=blocks.find(b=>b.phase==='main'),slot=main.slots[0];
 slot.family='old-menu-selection';
 const candidates=manualCandidates(blocks,SEED,filters,{blockId:main.id,slotId:slot.id,pattern:'all',family:'zancada'});
 assert.ok(candidates.length>1);assert.ok(candidates.every(e=>e.family==='zancada'));
 const other=SEED.find(e=>e.pattern===slot.pattern&&e.family!==slot.family&&eligible(e,main,slot,filters));
 assert.ok(alternativeEligible(other,main,slot,filters,'pattern'));
});
test('an exhausted bank preserves the session and reports the missing alternatives directly',()=>{
 const block=oneSlot('rodilla','cross-box-lateral'),before=structuredClone(block);
 const result=generate([block],[records.get('cross-box-lateral')],filters,{slotId:block.slots[0].id,rng:random(1)});
 assert.match(result.error,/Sin alternativas/);assert.doesNotMatch(result.error,/todas las variantes/);
 assert.deepEqual(block,before);
});
