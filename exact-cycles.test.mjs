import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {SEED,DEFAULT_EQUIPMENT,makeTemplate,CATALOG_VERSION} from './data.js';
import {generate,solveTiming,validateSession,fitMetabolicDurations,validateBackup} from './engine.js';
import {varySessionProgramming} from './session-variation.js';
import {METABOLIC_TIMINGS} from './metabolic-presets.js';
import {PROGRAMMING_VERSION} from './metabolic.js';
import {upgradeState} from './state.js';
import {routineSheet,renderRoutinePdf} from './routine-pdf.js';
import {registroRoutine} from './registro-export.js';
import {exerciseVisualReference,VISUAL_CATALOG} from './exercise-visuals.js';
import {PDFDocument} from './pdf-lib.esm.min.js';
import {rotationFamily} from './exercise-rotation.js';

const filters={level:3,equipment:[...DEFAULT_EQUIPMENT],noFloor:false,noOverhead:true,noTravel:true,avoidLast:false,variation:'zone'};
const seeded=()=>{let seed=61893;return ()=>((seed=seed*16807%2147483647)-1)/2147483646;};
function plan(type='weekly'){
 const generated=generate(makeTemplate(type),SEED,filters,{rng:seeded()});
 assert.ok(generated.blocks,generated.error);
 const blocks=fitMetabolicDurations(generated.blocks);
 return {schema:1,title:'Sesión de comprobación',notes:'',template:type,profile:'hombre',emphasis:'torso',
   programmingVersion:PROGRAMMING_VERSION,catalogVersion:CATALOG_VERSION,blocks,database:structuredClone(SEED),filters:structuredClone(filters),saved:[]};
}
function exact(block){
 const timing=solveTiming(block);
 assert.equal(timing.error,undefined);
 assert.equal(timing.buffer,0);
 assert.equal(timing.total%60,0);
 assert.equal(timing.total,block.slots.length*timing.rounds*(timing.on+timing.off));
 assert.ok(timing.total<=7200);
 return timing;
}

test('all supported exercise counts preserve ON/OFF and close complete whole-minute cycles',()=>{
 for(const phase of ['activation','strength','main','core','metabolic']){
  const base=makeTemplate().find(b=>b.phase===phase);
  for(let n=1;n<=12;n++)for(const [on,off] of METABOLIC_TIMINGS[phase].variants)for(const seconds of [60,180,300,720,1500,7200]){
   const block={...base,preferredOn:on,preferredOff:off,targetSeconds:seconds,slots:Array.from({length:n},()=>({}))};
   const t=exact(block);
   assert.equal(t.on,on);assert.equal(t.off,off);
  }
 }
});
test('manual rounds remain exact and incompatible counts give an actionable error',()=>{
 const block={...makeTemplate()[0],preferredOn:30,preferredOff:15,roundMode:'manual',rounds:4};
 assert.equal(exact(block).total,540);
 assert.match(solveTiming({...block,rounds:2}).error,/múltiplo de 4/);
});
test('five-block legacy drafts restore Full body before Core and preserve exercise choices',()=>{
 const before=plan();before.programmingVersion=5;before.catalogVersion=8;
 [before.blocks[1],before.blocks[2]]=[before.blocks[2],before.blocks[1]];
 before.drafts={metabolic:structuredClone(before)};
 const ids=new Map(before.blocks.map(b=>[b.id,b.slots.map(s=>s.exerciseId)]));
 const upgraded=upgradeState(before);
 assert.deepEqual(upgraded.blocks.map(b=>b.phase),['activation','main','core','metabolic','recovery']);
 assert.deepEqual(upgraded.drafts.metabolic.blocks.map(b=>b.phase),['activation','main','core','metabolic','recovery']);
 for(const b of upgraded.blocks)assert.deepEqual(b.slots.map(s=>s.exerciseId),ids.get(b.id));
 const six=plan('visual');six.programmingVersion=5;six.blocks.reverse();
 assert.deepEqual(upgradeState(six).blocks.map(b=>b.id),six.blocks.map(b=>b.id));
});
test('repeated generation varies cycles and exercises, honors advanced filters, and stays exact',()=>{
 const rng=seeded();
 for(const type of ['weekly','visual']){
  const current=plan(type),cycles=new Map(),coverage=new Map();
  for(let iteration=0;iteration<30;iteration++){
   const generated=generate(current.blocks,current.database,current.filters,{rng});
   assert.ok(generated.blocks,generated.error);
   current.blocks=varySessionProgramming(generated.blocks,{profile:current.profile,rng});
   assert.deepEqual(validateSession(current.blocks,current.database,current.filters),[]);
   for(const block of current.blocks){
    const t=exact(block);assert.equal(t.total,block.targetSeconds);
    if(block.phase==='recovery')continue;
    if(!cycles.has(block.phase))cycles.set(block.phase,new Set());
    cycles.get(block.phase).add(`${t.on}/${t.off}`);
    if(['main','core','metabolic'].includes(block.phase)){
     const exercises=block.slots.map(s=>current.database.find(e=>e.id===s.exerciseId));
     assert.ok(exercises.every(e=>e.level===3));
     if(!coverage.has(block.phase))coverage.set(block.phase,{ids:new Set(),cross:false,slots:block.slots.length});
     const reached=coverage.get(block.phase);
     exercises.forEach(exercise=>reached.ids.add(exercise.id));
     reached.cross ||= exercises.some(e=>e.trainingStyle==='crosstraining');
     if(block.phase==='metabolic')assert.equal(new Set(exercises.map(rotationFamily)).size,exercises.length);
    }
   }
  }
  for(const [phase,values] of cycles){if(phase==='strength')assert.deepEqual([...values],['20/30']);else assert.ok(values.size>=4,`${phase}: ${[...values]}`);}
  for(const [phase,reached] of coverage){assert.ok(reached.cross,`${phase}: crosstraining remains in the rotation`);assert.ok(reached.ids.size>reached.slots,`${phase}: alternatives rotate`);}
 }
});
test('fixed ON/OFF survives global generation and a chosen Wiemspro program keeps its cycle',()=>{
 const current=plan(),rng=seeded(),main=current.blocks.find(b=>b.phase==='main');
 main.timingLocked=true;const original=[main.preferredOn,main.preferredOff];
 const metabolic=current.blocks.find(b=>b.phase==='metabolic');metabolic.emsProgram='hiit-1';
 const blocks=varySessionProgramming(current.blocks,{profile:'hombre',rng});
 const kept=blocks.find(b=>b.id===main.id);
 assert.deepEqual([kept.preferredOn,kept.preferredOff],original);
 const timed=exact(blocks.find(b=>b.id===metabolic.id));assert.equal(timed.on,20);assert.equal(timed.off,10);
});
test('the PDF and Registro packet retain the same current exercises, order and solved times',async()=>{
 for(const type of ['weekly','visual']){
  const current=plan(type),before=structuredClone(current);
  const sheet=routineSheet(current),packet=registroRoutine(current,'test-exact');
  assert.deepEqual(current,before);
  sheet.blocks.forEach((b,index)=>{
   const source=current.blocks[index],timing=solveTiming(source),exported=packet.routine.blocks[index];
   assert.equal(b.duration,`${timing.total/60} min`);assert.equal(exported.seconds,timing.total);
   assert.equal(exported.on,timing.on);assert.equal(exported.off,timing.off);
   assert.deepEqual(b.exercises,exported.exercises.map(e=>e.name));
   assert.match(b.intervals,new RegExp(`OFF ${timing.off} s`));
  });
  const bytes=await renderRoutinePdf(sheet,{imageBytes:await readFile(new URL('./exercise-atlas.jpg',import.meta.url))});
  const pdf=await PDFDocument.load(bytes);
  assert.equal(pdf.getPageCount(),1);
  assert.ok(pdf.getPage(0).getWidth()>pdf.getPage(0).getHeight());
  assert.equal(pdf.getTitle(),current.title);
 }
});
test('all advanced visual references resolve to the packaged atlas',()=>{
 const cross=SEED.filter(e=>e.trainingStyle==='crosstraining');assert.ok(cross.length>=59);
 for(const e of cross){
  const reference=exerciseVisualReference(e);
  if(reference.kind==='none')assert.ok(reference.note);
  else for(const visual of reference.visuals)assert.ok(VISUAL_CATALOG[visual.key],`${e.name} ${visual.key}`);
 }
});
