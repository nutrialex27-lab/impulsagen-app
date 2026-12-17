import test from 'node:test';
import assert from 'node:assert/strict';
import {SEED,PATTERNS,PHASES,EQUIPMENT,DEFAULT_EQUIPMENT,makeTemplate,CATALOG_VERSION} from './data.js';
import {criterionValue,parseCriterion,withSlotCriterion,slotCriteria,matchesSlotFamily} from './slot-criteria.js';
import {generate,eligible,alternativeEligible,validateSession,validateBackup,solveTiming} from './engine.js';
import {manualCandidates,upgradeState} from './state.js';
import {applyEmphasis} from './profiles.js';
import {changePhase} from './builder.js';
import {adaptBeginner} from './beginner.js';
import {PROGRAMMING_VERSION} from './metabolic.js';

const filters={level:3,equipment:[...DEFAULT_EQUIPMENT],noFloor:false,noOverhead:true,noTravel:true,avoidLast:false,variation:'zone'};
const random=seed=>()=>((seed=seed*16807%2147483647)-1)/2147483646;
const records=new Map(SEED.map(e=>[e.id,e]));
function plan(){
 const result=generate(makeTemplate('weekly'),SEED,filters,{rng:random(71205)});
 assert.ok(result.blocks,result.error);return result.blocks;
}
function groups(block,slot,settings=filters){
 return slotCriteria(block,slot,SEED,e=>eligible(e,block,{pattern:e.pattern},settings));
}
function refined(blocks){
 const block=blocks.find(b=>b.phase==='main'),slot=block.slots.find(s=>s.pattern==='rodilla');
 const value=criterionValue({pattern:'rodilla',family:'zancada'});
 Object.assign(slot,withSlotCriterion(slot,value));
 return {block,slot,value};
}

test('specific slot criteria expose the actual compatible families and accurate exercise counts',()=>{
 const block=makeTemplate('weekly')[1],slot=block.slots[0],choices=groups(block,slot);
 const specific=choices.flatMap(group=>group.options.filter(option=>option.family));
 assert.ok(specific.length>=90);
 for(const option of specific){
  const criterion=parseCriterion(option.value);
  assert.equal(option.count,SEED.filter(e=>eligible(e,block,criterion,filters)).length);
  assert.ok(option.count>0);
 }
 for(const family of ['bulgara','hipthrust','pressinclinado','remo','crossclean','crosscarry'])assert.ok(specific.some(option=>option.family===family),family);
 for(const group of choices)assert.equal(group.count,group.options.filter(option=>option.family).reduce((sum,option)=>sum+option.count,0));
});
test('filters exclude unavailable choices and retain an unavailable saved criterion visibly',()=>{
 const block=makeTemplate('weekly')[1];
 const slot={...block.slots[0],pattern:'empuje',family:'vertical'};
 const choices=groups(block,slot,{...filters,level:1,noFloor:true,equipment:[]});
 const saved=choices.flatMap(group=>group.options).find(option=>option.value===criterionValue(slot));
 assert.equal(saved.count,0);
 assert.ok(!choices.flatMap(group=>group.options).some(option=>option.family==='hipthrust'));
 assert.equal(slot.family,'vertical');
});
test('specific criteria round-trip custom families and generic patterns release the refinement',()=>{
 const original={id:'custom',pattern:'rodilla',exerciseId:'old',locked:true,family:'sentadilla'};
 const custom={pattern:'empuje',family:'press: tempo / 50%'};
 assert.deepEqual(parseCriterion(criterionValue(custom)),custom);
 const specific=withSlotCriterion(original,criterionValue(custom));
 assert.equal(specific.family,custom.family);assert.equal(specific.exerciseId,null);assert.equal(specific.locked,false);
 const generic=withSlotCriterion(specific,'empuje');assert.ok(!Object.hasOwn(generic,'family'));
 assert.equal(original.exerciseId,'old');
 for(const bad of ['family:unknown:test','family:empuje:','family:empuje:%ZZ','unknown'])assert.equal(parseCriterion(bad),null);
 assert.ok(matchesSlotFamily({pattern:'empuje',family:'press'},generic));
 assert.ok(!matchesSlotFamily({pattern:'empuje',family:'press'},specific));
});
test('individual, block and session generation preserve a selected family under every variation scope',()=>{
 for(const variation of ['zone','pattern','block'])for(const scope of ['slot','block','session']){
  let blocks=plan();let {block,slot}=refined(blocks);const rng=random(84721),settings={...filters,variation};
  const total=solveTiming(block).total;
  for(let n=0;n<6;n++){
   const before=structuredClone(blocks),options=scope==='slot'?{slotId:slot.id}:scope==='block'?{blockId:block.id}:{};
   const result=generate(blocks,SEED,settings,{...options,rng});assert.ok(result.blocks,result.error);
   assert.deepEqual(blocks,before);blocks=result.blocks;block=blocks.find(b=>b.phase==='main');slot=block.slots.find(s=>s.family==='zancada');
   assert.equal(slot.pattern,'rodilla');assert.equal(records.get(slot.exerciseId).family,'zancada');
   assert.deepEqual(validateSession(blocks,SEED,settings),[]);
   assert.equal(solveTiming(block).total,total);
  }
 }
});
test('manual selection can browse the chosen family and explicitly explore other families',()=>{
 const blocks=plan(),{block,slot}=refined(blocks);
 const chosen=manualCandidates(blocks,SEED,filters,{blockId:block.id,slotId:slot.id,pattern:slot.pattern,family:slot.family});
 assert.ok(chosen.length>1);assert.ok(chosen.every(e=>e.family===slot.family));
 const broad=manualCandidates(blocks,SEED,filters,{blockId:block.id,slotId:slot.id,pattern:'all'});
 assert.ok(broad.length>chosen.length);assert.ok(broad.some(e=>e.family!==slot.family));
 const other=SEED.find(e=>e.pattern==='cadera'&&e.family==='bisagra');
 assert.ok(!alternativeEligible(other,block,slot,filters,'block'));
});
test('saved, draft and restored sessions retain families while malformed refinements are rejected',()=>{
 const blocks=plan();refined(blocks);
 const current={schema:1,catalogVersion:CATALOG_VERSION,programmingVersion:PROGRAMMING_VERSION,profile:'sin-definir',emphasis:'equilibrado',title:'Criterios',notes:'',template:'weekly',blocks,database:structuredClone(SEED),filters:structuredClone(filters),saved:[]};
 current.saved=[{id:'saved',title:'Criterios',date:'2026-12-17T13:00:00Z',profile:'sin-definir',emphasis:'equilibrado',template:'weekly',blocks:structuredClone(blocks),filters:structuredClone(filters),exercises:[]}];
 current.drafts={metabolic:{...structuredClone(current),saved:undefined}};
 const restored=upgradeState(JSON.parse(JSON.stringify(current)));
 for(const plan of [restored,restored.saved[0],restored.drafts.metabolic])assert.equal(plan.blocks[1].slots.find(s=>s.family)?.family,'zancada');
 for(const family of [4,{},'', ' '.repeat(2),'x'.repeat(101)]){
  const bad=structuredClone(current);bad.blocks[1].slots[0].family=family;
  assert.throws(()=>validateBackup(bad,PATTERNS,PHASES,EQUIPMENT));
 }
 const legacy=structuredClone(current);for(const block of legacy.blocks)for(const slot of block.slots)delete slot.family;
 assert.doesNotThrow(()=>validateBackup(legacy,PATTERNS,PHASES,EQUIPMENT));
});
test('explicit refinements survive emphasis, and changing phase or entering beginner releases incompatible ones',()=>{
 const blocks=plan(),{block,slot}=refined(blocks);
 const emphasized=applyEmphasis(blocks,'torso');
 assert.equal(emphasized.find(b=>b.id===block.id).slots.find(s=>s.id===slot.id).family,'zancada');
 const changed=changePhase(block,'core');assert.ok(changed.slots.every(s=>!s.family));
 const advanced=structuredClone(blocks),target=advanced.find(b=>b.phase==='main').slots[0];
 Object.assign(target,withSlotCriterion(target,criterionValue({pattern:'rodilla',family:'bulgara'})));
 const beginner=adaptBeginner(advanced,SEED,filters);
 assert.ok(beginner.blocks,beginner.error);assert.deepEqual(validateSession(beginner.blocks,SEED,beginner.filters),[]);
 assert.ok(!beginner.blocks.flatMap(b=>b.slots).some(s=>s.family==='bulgara'));
});
