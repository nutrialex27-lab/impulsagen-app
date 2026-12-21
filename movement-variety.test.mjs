import test from 'node:test';
import assert from 'node:assert/strict';
import {SEED,DEFAULT_EQUIPMENT,makeTemplate} from './data.js';
import {generate,validateSession,solveTiming} from './engine.js';
import {movementFamilies} from './exercise-rotation.js';
import {applyEmphasis} from './profiles.js';
import {adaptBeginner} from './beginner.js';

const filters={level:3,equipment:[...DEFAULT_EQUIPMENT],noFloor:false,noOverhead:true,noTravel:true,avoidLast:false,variation:'zone'};
const records=new Map(SEED.map(exercise=>[exercise.id,exercise]));
const random=seed=>()=>((seed=seed*16807%2147483647)-1)/2147483646;
const screenshotIds=['cross-squat-carry','cross-goblet-pulse','cross-row-plank-push','cross-row-rotation'];
function screenshotBlock(){
 const block=makeTemplate('weekly').find(block=>block.phase==='main');
 block.slots.forEach((slot,index)=>{
  const exercise=records.get(screenshotIds[index]);
  slot.exerciseId=exercise.id;slot.pattern=exercise.pattern;
 });
 return block;
}
function assertDistinct(block){
 const seen=new Set();
 for(const slot of block.slots){
  const exercise=records.get(slot.exerciseId);
  for(const family of movementFamilies(exercise)){
   assert.ok(!seen.has(family),`${block.name}: ${exercise.name} repeats ${family}`);
   seen.add(family);
  }
 }
}

test('goblet variants and compound rowing exercises share the actual movement families',()=>{
 const [first,second,third,fourth]=screenshotIds.map(id=>records.get(id));
 assert.ok(movementFamilies(first).includes('sentadilla'));
 assert.ok(movementFamilies(second).includes('sentadilla'));
 assert.ok(movementFamilies(third).includes('remo'));
 assert.ok(movementFamilies(third).includes('flexion'));
 assert.ok(movementFamilies(fourth).includes('remo'));
 // A loaded march is distinct from a clean, and a Bulgarian squat is unilateral.
 assert.ok(!movementFamilies(first).includes('cargada'));
 assert.deepEqual(movementFamilies({name:'Sentadilla búlgara',pattern:'rodilla',family:'bulgara'}),['zancada']);
});
test('the exact screenshot can be renewed repeatedly without duplicate movements',()=>{
 let block=screenshotBlock();const rng=random(84201);
 for(let iteration=0;iteration<200;iteration++){
  const before=structuredClone(block);
  const result=generate([block],SEED,filters,{phase:'main',rng});
  assert.ok(result.blocks,result.error);
  assert.deepEqual(block,before);
  block=result.blocks[0];assertDistinct(block);
  assert.deepEqual(validateSession([block],SEED,filters),[]);
  if(iteration===0)assert.ok(block.slots.every(slot=>records.get(slot.exerciseId).level===3));
  assert.equal(solveTiming(block).total,solveTiming(before).total);
 }
});
test('full-session, block and single-exercise generation all respect held movements',()=>{
 const block=screenshotBlock();
 block.slots[2].locked=true;
 // Keep the compound push-up and row, then replace the other row.
 const result=generate([block],SEED,filters,{blockId:block.id,slotId:block.slots[3].id,rng:random(17)});
 assert.ok(result.blocks,result.error);
 assert.equal(result.blocks[0].slots[2].exerciseId,'cross-row-plank-push');
 assert.ok(!movementFamilies(records.get(result.blocks[0].slots[3].exerciseId)).includes('remo'));
 for(const mode of [{},{blockId:block.id},{phase:'main'}]){
  const generated=generate([block],SEED,filters,{...mode,rng:random(51)});
  assert.ok(generated.blocks,generated.error);assertDistinct(generated.blocks[0]);
  assert.equal(generated.blocks[0].slots[2].exerciseId,'cross-row-plank-push');
 }
});
test('profiles, both templates and supported variation scopes still generate valid sessions',()=>{
 let runs=0;
 for(const template of ['weekly','visual'])for(const emphasis of ['equilibrado','torso','piernas'])for(const variation of ['zone','pattern','block']){
  const settings={...filters,variation};const rng=random(5200+runs);
  let blocks=applyEmphasis(makeTemplate(template),emphasis);
  for(let n=0;n<6;n++){
   const result=generate(blocks,SEED,settings,{rng});
   assert.ok(result.blocks,`${template}/${emphasis}/${variation}: ${result.error}`);
   blocks=result.blocks;
   assert.deepEqual(validateSession(blocks,SEED,settings),[]);
   for(const block of blocks.filter(block=>block.phase==='main'))assertDistinct(block);
   runs++;
  }
 }
 const novice=adaptBeginner(makeTemplate('weekly'),SEED,filters,{emphasis:'equilibrado'});
 assert.ok(novice.blocks,novice.error);
 assert.deepEqual(validateSession(novice.blocks,SEED,novice.filters),[]);
 assertDistinct(novice.blocks.find(block=>block.phase==='main'));
 assert.equal(runs,108);
});
test('a genuinely restricted bank fails atomically when movement variety cannot fit',()=>{
 const block=screenshotBlock();
 const database=screenshotIds.map(id=>structuredClone(records.get(id)));
 // New IDs make the same movement variants available as replacement candidates.
 const alternatives=database.map(exercise=>({...exercise,id:'copy-'+exercise.id}));
 const input=structuredClone(block);
 const result=generate([block],database.concat(alternatives),filters,{rng:random(8)});
 assert.match(result.error,/movimientos distintos/);
 assert.deepEqual(block,input);
});
