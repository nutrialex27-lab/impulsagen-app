import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {SEED,DEFAULT_EQUIPMENT,makeTemplate} from './data.js';
import {generate,validateSession,solveTiming,fitMetabolicDurations} from './engine.js';
import {strengthExerciseSuitable,strengthExerciseRank,strengthPrescription} from './strength-criteria.js';
import {varyMetabolicTiming} from './metabolic.js';
import {varySessionProgramming} from './session-variation.js';
import {routineSheet,renderRoutinePdf} from './routine-pdf.js';
import {PDFDocument} from './pdf-lib.esm.min.js';

const filters={level:3,equipment:[...DEFAULT_EQUIPMENT],noFloor:false,noOverhead:true,noTravel:true,avoidLast:false,variation:'zone'};
const records=new Map(SEED.map(e=>[e.id,e]));
const random=seed=>()=>((seed=seed*16807%2147483647)-1)/2147483646;
function plan(){const result=generate(makeTemplate('visual'),SEED,filters,{rng:random(81171)});assert.ok(result.blocks,result.error);return fitMetabolicDurations(result.blocks);}

test('brief strength selects controlled basics and excludes ballistic combinations and isolation',()=>{
 for(const id of ['base-13','base-23','strength-bench-neutral','base-28','strength-pushup-feet-high'])assert.ok(strengthExerciseSuitable(records.get(id)),id);
 for(const id of ['cross-clean-kb','cross-clean-db','cross-deadlift-row-db','cross-reverse-lunge-rack','cross-cossack-goblet','catalog-022','base-40'])assert.equal(strengthExerciseSuitable(records.get(id)),false,id);
 assert.equal(strengthExerciseSuitable({pattern:'biceps',name:'Curl con barra',family:'curl'}),false);
});
test('high complexity does not override supported, loadable strength selection',()=>{
 const supported=records.get('base-28'),advanced=records.get('strength-pendlay');
 assert.ok(strengthExerciseRank(supported)<strengthExerciseRank(advanced));
 const block=makeTemplate('visual').find(b=>b.phase==='strength');block.slots=[{...block.slots[0],pattern:'tiron'}];
 const result=generate([block],[supported,advanced],filters,{slotId:block.slots[0].id,rng:random(1)});
 assert.ok(result.blocks,result.error);assert.equal(result.blocks[0].slots[0].exerciseId,supported.id);
});
test('whole-session generation retains eligible basics and explicit strength renewal replaces them',()=>{
 let blocks=plan();const strength=blocks.find(b=>b.phase==='strength'),ids=strength.slots.map(s=>s.exerciseId),rng=random(92170);
 assert.ok(strength.slots.every(s=>strengthExerciseSuitable(records.get(s.exerciseId))));
 for(let n=0;n<12;n++){
  const generated=generate(blocks,SEED,filters,{rng});assert.ok(generated.blocks,generated.error);blocks=generated.blocks;
  assert.deepEqual(blocks.find(b=>b.phase==='strength').slots.map(s=>s.exerciseId),ids);
  assert.deepEqual(validateSession(blocks,SEED,filters),[]);
 }
 const refreshed=generate(blocks,SEED,filters,{blockId:strength.id,rng});assert.ok(refreshed.blocks,refreshed.error);
 refreshed.blocks.find(b=>b.phase==='strength').slots.forEach((s,i)=>{assert.notEqual(s.exerciseId,ids[i]);assert.ok(strengthExerciseSuitable(records.get(s.exerciseId)));});
});
test('older unlocked combinations can be replaced while manual locks and other blocks are preserved',()=>{
 const blocks=plan(),strength=blocks.find(b=>b.phase==='strength');
 strength.slots[0].pattern='cadera';strength.slots[0].exerciseId='cross-clean-kb';
 strength.slots[1].locked=true;const pin=strength.slots[1].exerciseId,input=structuredClone(blocks);
 const renewed=generate(blocks,SEED,filters,{blockId:strength.id,rng:random(80)});
 assert.ok(renewed.blocks,renewed.error);assert.deepEqual(blocks,input);
 const actual=renewed.blocks.find(b=>b.phase==='strength');
 assert.notEqual(actual.slots[0].exerciseId,'cross-clean-kb');assert.ok(strengthExerciseSuitable(records.get(actual.slots[0].exerciseId)));
 assert.equal(actual.slots[1].exerciseId,pin);assert.equal(actual.slots[1].locked,true);
 assert.deepEqual(renewed.blocks.filter(b=>b.phase!=='strength'),input.filter(b=>b.phase!=='strength'));
});
test('automatic strength programming holds 20/30 and complete cycles while the other blocks vary',()=>{
 let blocks=plan(),rng=random(22771);const cycles=new Map();
 for(let n=0;n<20;n++){
  blocks=varySessionProgramming(blocks,{profile:'sin-definir',rng});
  for(const block of blocks){
   const t=solveTiming(block);assert.equal(t.error,undefined);assert.equal(t.total,block.targetSeconds);assert.equal(t.total%60,0);
   if(!cycles.has(block.phase))cycles.set(block.phase,new Set());cycles.get(block.phase).add(`${t.on}/${t.off}`);
   if(block.phase==='strength'){assert.equal(t.on,20);assert.equal(t.off,30);assert.equal(t.rounds,3);assert.equal(t.total,600);}
  }
 }
 assert.deepEqual([...cycles.get('strength')],['20/30']);
 for(const phase of ['activation','main','core','metabolic'])assert.ok(cycles.get(phase).size>=4,phase);
 const old=structuredClone(blocks.find(b=>b.phase==='strength'));old.preferredOn=15;old.preferredOff=45;old.targetSeconds=240;old.durationReference=300;
 const normalized=varyMetabolicTiming([old],[old],{forceAll:true,solve:solveTiming,rng}).blocks[0];
 assert.equal(normalized.preferredOn,20);assert.equal(normalized.preferredOff,30);assert.equal(normalized.targetSeconds,600);
});
test('fixed, custom and beginner timings stay under the trainer control',()=>{
 const base=plan().find(b=>b.phase==='strength');
 for(const addition of [{timingLocked:true},{timingPolicy:'custom'},{roundMode:'manual',rounds:2}]){
  const block={...base,preferredOn:15,preferredOff:45,targetSeconds:240,...addition};
  assert.deepEqual(varyMetabolicTiming([block],[block],{forceAll:true,solve:solveTiming}).blocks,[block]);
 }
 const beginner={...base,timingPolicy:'beginner',preferredOn:15,preferredOff:30,targetSeconds:180};
 assert.deepEqual(varyMetabolicTiming([beginner],[beginner],{beginner:true,forceAll:true,solve:solveTiming}).blocks,[beginner]);
});
test('prescriptions use actual ON, rounds and local recovery instead of a fixed claim',()=>{
 const block=plan().find(b=>b.phase==='strength'),timing=solveTiming(block);
 const guide=strengthPrescription(block,'sin-definir',timing);
 assert.equal(guide.reps,'6–8 reps totales / ON');assert.equal(guide.sets,'3 exposiciones por ejercicio');
 assert.equal(guide.recovery,'180 s entre exposiciones del mismo ejercicio');assert.match(guide.margin,/3–4/);assert.match(guide.progression,/2 sesiones/);assert.match(guide.progression,/2–5%/);
 const novice=strengthPrescription(block,'principiante',timing);assert.equal(novice.reps,'4–6 reps totales / ON');assert.match(novice.margin,/≥4/);
 const custom={...block,preferredOn:30,preferredOff:40};const t=solveTiming(custom),different=strengthPrescription(custom,'sin-definir',t);
 assert.equal(different.reps,'10–12 reps totales / ON');assert.equal(different.recovery,'250 s entre exposiciones del mismo ejercicio');
 assert.equal(strengthPrescription({...block,sequence:'pairs'},'sin-definir',timing).recovery,'80 s entre exposiciones del mismo ejercicio');
 assert.equal(strengthPrescription({...block,sequence:'exercise'},'sin-definir',timing).recovery,'30 s entre exposiciones del mismo ejercicio');
 assert.equal(strengthPrescription({...block,phase:'main'},'sin-definir',timing),null);
});
test('the compact PDF includes the same strength prescription and remains one page',async()=>{
 const blocks=plan(),before=structuredClone(blocks);
 const sheet=routineSheet({title:'Fuerza controlada',profile:'sin-definir',emphasis:'equilibrado',template:'visual',blocks,database:SEED});
 const block=sheet.blocks.find(b=>b.heading.includes('Fuerza breve'));
 assert.match(block.effort,/6–8 reps/);assert.match(block.coaching,/180 s/);assert.match(block.progression,/2–5%/);assert.equal(block.duration,'10 min');
 const bytes=await renderRoutinePdf(sheet,{imageBytes:await readFile(new URL('./exercise-atlas.jpg',import.meta.url))});
 assert.equal((await PDFDocument.load(bytes)).getPageCount(),1);assert.deepEqual(blocks,before);
});
