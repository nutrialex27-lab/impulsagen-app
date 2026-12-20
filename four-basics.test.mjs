import test from 'node:test';
import assert from 'node:assert/strict';
import {SEED,DEFAULT_EQUIPMENT,makeTemplate,CATALOG_VERSION} from './data.js';
import {generate,validateSession,solveTiming,fitMetabolicDurations} from './engine.js';
import {STRENGTH_PATTERNS,completeStrengthBasics} from './strength-criteria.js';
import {applyEmphasis} from './profiles.js';
import {createBlock,changePhase} from './builder.js';
import {adaptBeginner} from './beginner.js';
import {upgradeState} from './state.js';
import {PROGRAMMING_VERSION} from './metabolic.js';
import {routineSheet} from './routine-pdf.js';
import {registroRoutine} from './registro-export.js';

const filters={level:3,equipment:[...DEFAULT_EQUIPMENT],noFloor:false,noOverhead:true,noTravel:true,avoidLast:false,variation:'zone'};
const rng=seed=>()=>((seed=seed*16807%2147483647)-1)/2147483646;
const strength=blocks=>blocks.find(block=>block.phase==='strength');
function four(block){
 assert.equal(block.slots.length,4);
 assert.deepEqual(block.slots.map(slot=>slot.pattern).sort(),[...STRENGTH_PATTERNS].sort());
 assert.equal(new Set(block.slots.map(slot=>slot.exerciseId)).size,4);
}
function generated(blocks=makeTemplate(),options={},settings=filters){
 const result=generate(blocks,SEED,settings,{rng:rng(65027),...options});
 assert.ok(result.blocks,result.error);return fitMetabolicDurations(result.blocks);
}
function legacy(){
 const blocks=generated(),block=strength(blocks);
 block.slots=block.slots.filter(slot=>['rodilla','empuje'].includes(slot.pattern));
 block.targetSeconds=300;delete block.durationReference;
 return blocks;
}

test('all emphasis and variation settings retain one exercise for each strength basic',()=>{
 for(const emphasis of ['equilibrado','torso','piernas'])for(const variation of ['zone','pattern','block']){
  const settings={...filters,variation};
  let blocks=generated(applyEmphasis(makeTemplate(),emphasis),{},settings);
  for(let n=0;n<12;n++){
   const before=strength(blocks),ids=before.slots.map(slot=>slot.exerciseId);
   blocks=generated(blocks,{blockId:before.id,rng:rng(9000+n)},settings);
   four(strength(blocks));
   strength(blocks).slots.forEach((slot,index)=>assert.notEqual(slot.exerciseId,ids[index]));
   assert.deepEqual(validateSession(blocks,SEED,settings),[]);
  }
 }
});
test('a previous two-exercise block gains the missing basics only on an explicit generation',()=>{
 for(const wholeSession of [true,false]){
  const blocks=legacy(),before=structuredClone(blocks),old=strength(blocks);
  old.slots[0].locked=true;before.find(block=>block.id===old.id).slots[0].locked=true;
  const updated=generated(blocks,wholeSession?{}:{blockId:old.id}),actual=strength(updated);
  four(actual);assert.deepEqual(blocks,before);
  assert.equal(actual.slots[0].exerciseId,old.slots[0].exerciseId);assert.equal(actual.slots[0].locked,true);
  if(wholeSession)assert.equal(actual.slots[1].exerciseId,old.slots[1].exerciseId);
  else assert.deepEqual(updated.filter(block=>block.phase!=='strength'),before.filter(block=>block.phase!=='strength'));
  assert.equal(solveTiming(actual).rounds,3);assert.equal(actual.targetSeconds,600);
 }
});
test('direct exercise changes keep each basic and do not expand unrelated old blocks',()=>{
 let blocks=generated();const id=strength(blocks).id;
 for(const slot of [...strength(blocks).slots]){
  const before=structuredClone(blocks),old=strength(blocks).slots.find(item=>item.id===slot.id);
  blocks=generated(blocks,{blockId:id,slotId:slot.id,scope:'block'});
  four(strength(blocks));
  const current=strength(blocks).slots.find(item=>item.id===slot.id);
  assert.equal(current.pattern,old.pattern);assert.notEqual(current.exerciseId,old.exerciseId);
  assert.deepEqual(blocks.filter(block=>block.id!==id),before.filter(block=>block.id!==id));
 }
 const old=legacy(),main=old.find(block=>block.phase==='main');
 assert.deepEqual(strength(generated(old,{blockId:main.id})),strength(old));
});
test('restoring and exporting a planned two-exercise routine preserves exercises and timing',()=>{
 const plan={schema:1,title:'Rutina planificada',notes:'',template:'visual',profile:'sin-definir',emphasis:'equilibrado',catalogVersion:CATALOG_VERSION,programmingVersion:PROGRAMMING_VERSION,blocks:legacy(),database:structuredClone(SEED),filters:structuredClone(filters),saved:[]};
 plan.saved=[{id:'previous',title:plan.title,date:'2026-12-20T20:00:00Z',template:'visual',profile:'sin-definir',emphasis:'equilibrado',blocks:structuredClone(plan.blocks),filters:structuredClone(filters),exercises:[]}];
 plan.drafts={metabolic:{...structuredClone(plan),saved:undefined}};
 const before=structuredClone(plan),restored=upgradeState(plan);
 assert.deepEqual(restored.blocks,before.blocks);assert.deepEqual(restored.saved[0].blocks,before.saved[0].blocks);assert.deepEqual(restored.drafts.metabolic.blocks,before.drafts.metabolic.blocks);
 const sheet=routineSheet(restored),packet=registroRoutine(restored,'old-planned');
 assert.equal(sheet.blocks[1].exercises.length,2);assert.equal(sheet.blocks[1].duration,'5 min');
 assert.equal(packet.routine.blocks[1].seconds,300);assert.equal(packet.routine.blocks[1].exercises.length,2);
 assert.deepEqual(plan,before);
});
test('new and converted strength blocks complete four basics and restrictive filters fail atomically',()=>{
 const block=createBlock('strength','new-strength');
 four(generated([block])[0]);assert.equal(solveTiming(block).total,600);
 const converted=changePhase(makeTemplate('weekly')[2],'strength');
 four(generated([converted],{blockId:converted.id})[0]);
 const old=legacy(),before=structuredClone(old),restricted=SEED.filter(exercise=>exercise.pattern!=='tiron');
 const result=generate(old,restricted,filters,{blockId:strength(old).id,rng:rng(7)});
 assert.match(result.error,/tiron/);assert.deepEqual(old,before);
 const full={...block,slots:Array.from({length:12},(_,i)=>({id:'pin-'+i,pattern:'empuje',exerciseId:'pin-'+i,locked:true}))};
 assert.match(completeStrengthBasics(full).error,/Desbloquea/);assert.equal(full.slots.length,12);
});
test('beginner generation includes four controlled basics with a lower-volume exact cycle',()=>{
 const result=adaptBeginner(makeTemplate(),SEED,filters);
 assert.ok(result.blocks,result.error);
 const block=strength(fitMetabolicDurations(result.blocks)),timing=solveTiming(block);
 four(block);assert.equal(timing.on,15);assert.equal(timing.off,45);assert.equal(timing.rounds,1);assert.equal(timing.total,240);
 assert.deepEqual(validateSession(result.blocks,SEED,result.filters),[]);
});
