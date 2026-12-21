import test from 'node:test';
import assert from 'node:assert/strict';
import {SEED,DEFAULT_EQUIPMENT,makeTemplate,PATTERNS,PHASES,EQUIPMENT,CATALOG_VERSION} from './data.js';
import {EXPANDED_RECORDS,EXPANDED_CATALOG_VERSION} from './expanded-catalog.js';
import {generate,eligible,validateSession,validateBackup,solveTiming,fitMetabolicDurations} from './engine.js';
import {strengthExerciseSuitable} from './strength-criteria.js';
import {upgradeState} from './state.js';
import {PROGRAMMING_VERSION} from './metabolic.js';
import {exerciseVisualReference,VISUAL_CATALOG} from './exercise-visuals.js';

const filters={level:3,equipment:[...DEFAULT_EQUIPMENT],noFloor:false,noOverhead:true,noTravel:true,avoidLast:false,variation:'pattern'};
const random=seed=>()=>((seed=seed*16807%2147483647)-1)/2147483646;
const byId=new Map(SEED.map(exercise=>[exercise.id,exercise]));

test('all six blocks have added records with valid identities, filters and packaged image references',()=>{
 assert.ok(EXPANDED_RECORDS.length>=140);assert.equal(CATALOG_VERSION,EXPANDED_CATALOG_VERSION);
 assert.equal(new Set(EXPANDED_RECORDS.map(exercise=>exercise.id)).size,EXPANDED_RECORDS.length);
 assert.equal(new Set(EXPANDED_RECORDS.map(exercise=>exercise.name)).size,EXPANDED_RECORDS.length);
 for(const phase of Object.keys(PHASES))assert.ok(EXPANDED_RECORDS.filter(exercise=>exercise.phases.includes(phase)).length>=18,phase);
 for(const exercise of EXPANDED_RECORDS){
  assert.ok(byId.has(exercise.id),exercise.name);assert.ok(PATTERNS[exercise.pattern]);
  assert.ok(exercise.cue.length>40);assert.ok(exercise.equipment.every(key=>EQUIPMENT[key]));
  assert.ok(exercise.phases.every(phase=>PHASES[phase]));
  for(const key of exercise.visualKeys)assert.ok(VISUAL_CATALOG[key],`${exercise.name}: ${key}`);
  const reference=exerciseVisualReference(exercise);
  if(reference.kind==='none')assert.ok(reference.note);
  else assert.ok(reference.visuals.length);
  if(exercise.phases.includes('strength'))assert.ok(strengthExerciseSuitable(exercise),exercise.name);
 }
});

test('every compatible option can rotate before repeats across all six blocks',()=>{
 const cases={activation:['locomocion'],strength:['rodilla','cadera','empuje','tiron'],main:['rodilla','cadera','empuje','tiron'],core:['antirotacion','antiextension','antilateral','flexiontronco'],metabolic:['global','locomocion'],recovery:['movilidad','respiracion']};
 for(const [phase,patterns] of Object.entries(cases))for(const pattern of patterns){
  const block=makeTemplate().find(item=>item.phase===phase);
  block.slots=[{...block.slots[0],pattern,exerciseId:null}];
  let pool=SEED.filter(exercise=>eligible(exercise,block,block.slots[0],filters)&&(phase!=='strength'||strengthExerciseSuitable(exercise)));
  if(['main','core','metabolic'].includes(phase)){
   const highest=Math.max(...pool.map(exercise=>exercise.level));pool=pool.filter(exercise=>exercise.level===highest);
  }
  assert.ok(pool.length>=5,`${phase}/${pattern}: ${pool.length}`);
  const rng=random(80341),ids=[];let blocks=[block];
  for(let n=0;n<pool.length*2;n++){
   const result=generate(blocks,SEED,filters,{slotId:block.slots[0].id,rng});assert.ok(result.blocks,`${phase}/${pattern}: ${result.error}`);
   blocks=result.blocks;ids.push(blocks[0].slots[0].exerciseId);
   assert.ok(pool.some(exercise=>exercise.id===ids.at(-1)),`${phase}/${pattern}`);
  }
  assert.equal(new Set(ids.slice(0,pool.length)).size,pool.length,`${phase}/${pattern} stalled before exhausting alternatives`);
  assert.deepEqual(ids.slice(pool.length),ids.slice(0,pool.length),`${phase}/${pattern} did not reuse the least recent choice`);
 }
});

test('a direct change favors a new movement family over another fresh cosmetic variant',()=>{
 const records=['catalog-111','catalog-113','base-27','expanded-warm-band-stagger'].map(id=>byId.get(id));
 const block=makeTemplate()[0];block.slots=[{...block.slots[0],pattern:'hombro',exerciseId:'catalog-111'}];
 const held={...structuredClone(block),id:'held',slots:[{id:'held-row',pattern:'tiron',exerciseId:'base-27',locked:true}]};
 const result=generate([block,held],records,{...filters,variation:'zone'},{blockId:block.id,rng:random(17)});
 assert.ok(result.blocks,result.error);
 assert.equal(result.blocks[0].slots[0].exerciseId,'expanded-warm-band-stagger');
 assert.deepEqual(result.blocks[1],held);
});

test('renewing whole blocks retains pins, filters, outside exercises, timings and movement variety',()=>{
 for(const type of ['weekly','visual']){
  const settings={...filters,variation:'zone'},rng=random(91202);
  let result=generate(makeTemplate(type),SEED,settings,{rng});assert.ok(result.blocks,result.error);
  let blocks=fitMetabolicDurations(result.blocks);
  for(const initial of blocks){
   for(let n=0;n<8;n++){
    const block=blocks.find(item=>item.id===initial.id);
    if(n===0&&block.slots.length>1)block.slots[0].locked=true;
    const before=structuredClone(blocks),old=new Map(block.slots.map(slot=>[slot.id,slot.exerciseId]));
    result=generate(blocks,SEED,settings,{blockId:block.id,rng});assert.ok(result.blocks,result.error);
    blocks=result.blocks;
    blocks.find(item=>item.id===block.id).slots.forEach(slot=>slot.locked?assert.equal(slot.exerciseId,old.get(slot.id)):assert.notEqual(slot.exerciseId,old.get(slot.id)));
    assert.deepEqual(blocks.filter(item=>item.id!==block.id),before.filter(item=>item.id!==block.id));
    assert.deepEqual(solveTiming(blocks.find(item=>item.id===block.id)),solveTiming(block));
    assert.deepEqual(validateSession(blocks,SEED,settings),[]);
   }
  }
 }
});

test('catalog upgrades append all new options while keeping current, saved and draft routines untouched',()=>{
 const database=structuredClone(SEED.filter(exercise=>exercise.catalogVersion<EXPANDED_CATALOG_VERSION));
 const generated=generate(makeTemplate(),database,filters,{rng:random(65023)});assert.ok(generated.blocks,generated.error);
 const plan={schema:1,title:'Sesión previa',notes:'Plan conservado',template:'visual',profile:'sin-definir',emphasis:'equilibrado',catalogVersion:9,programmingVersion:PROGRAMMING_VERSION,blocks:fitMetabolicDurations(generated.blocks),database,filters:structuredClone(filters),saved:[]};
 plan.saved=[{id:'saved-plan',title:plan.title,date:'2026-12-20T20:00:00Z',template:plan.template,profile:plan.profile,emphasis:plan.emphasis,blocks:structuredClone(plan.blocks),filters:structuredClone(filters),exercises:[]}];
 plan.drafts={metabolic:{...structuredClone(plan),saved:undefined}};
 const used=new Set(plan.blocks.flatMap(block=>block.slots.map(slot=>slot.exerciseId)));
 const edited=database.find(exercise=>!used.has(exercise.id));edited.cue='Indicación personalizada del entrenador.';edited.enabled=false;
 const before=structuredClone(plan),upgraded=upgradeState(plan);
 assert.deepEqual(plan,before);assert.equal(upgraded.catalogVersion,EXPANDED_CATALOG_VERSION);
 assert.equal(upgraded.database.length,before.database.length+EXPANDED_RECORDS.length);
 assert.deepEqual(upgraded.database.find(exercise=>exercise.id===edited.id),edited);
 assert.deepEqual(upgraded.blocks,before.blocks);assert.deepEqual(upgraded.saved,before.saved);assert.deepEqual(upgraded.drafts,before.drafts);
 assert.doesNotThrow(()=>validateBackup(upgraded,PATTERNS,PHASES,EQUIPMENT));
});

test('new alternatives honor floor, overhead, travel and material exclusions',()=>{
 const strict={...filters,noFloor:true,noOverhead:true,noTravel:true,equipment:['banco','banda','mancuernas','step','kettlebell']};
 for(const phase of Object.keys(PHASES)){
  const template=makeTemplate().find(block=>block.phase===phase);
  for(const exercise of EXPANDED_RECORDS.filter(exercise=>exercise.phases.includes(phase))){
   const allowed=eligible(exercise,template,{...template.slots[0],pattern:exercise.pattern},strict);
   if(['suelo','tumbado'].includes(exercise.position)||exercise.flags.length||exercise.equipment.some(key=>!strict.equipment.includes(key)))assert.equal(allowed,false,exercise.name);
  }
 }
});
