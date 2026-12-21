import test from 'node:test';
import assert from 'node:assert/strict';
import {SEED,DEFAULT_EQUIPMENT,makeTemplate,CATALOG_VERSION,PATTERNS,PHASES,EQUIPMENT} from './data.js';
import {generate,eligible,fitMetabolicDurations,validateBackup} from './engine.js';
import {upgradeState} from './state.js';
import {PROGRAMMING_VERSION} from './metabolic.js';

const filters={level:3,equipment:[...DEFAULT_EQUIPMENT],noFloor:false,noOverhead:true,noTravel:true,avoidLast:false,variation:'pattern'};
const random=seed=>()=>((seed=seed*16807%2147483647)-1)/2147483646;
function single(phase,pattern,id=null){
 const block=makeTemplate().find(b=>b.phase===phase);
 block.slots=[{...block.slots[0],pattern,exerciseId:id}];return block;
}
function change(block,database,rng,settings=filters){
 const result=generate([block],database,settings,{slotId:block.slots[0].id,rng});assert.ok(result.blocks,result.error);return result.blocks[0];
}
function copy(block,database){
 return {schema:1,catalogVersion:CATALOG_VERSION,programmingVersion:PROGRAMMING_VERSION,title:'Recorrido del banco',notes:'',template:'visual',profile:'sin-definir',emphasis:'equilibrado',filters:structuredClone(filters),blocks:fitMetabolicDurations([block]),database:structuredClone(database),saved:[]};
}

test('all 35 compatible central-control exercises appear before an advanced one repeats',()=>{
 let block=single('core','antiextension');const pool=SEED.filter(e=>eligible(e,block,block.slots[0],filters));
 assert.ok(pool.some(e=>e.level===1)&&pool.some(e=>e.level===2)&&pool.some(e=>e.level===3));
 const rng=random(100),ids=[];
 for(let i=0;i<pool.length*3;i++){block=change(block,SEED,rng);ids.push(block.slots[0].exerciseId);}
 assert.equal(SEED.find(e=>e.id===ids[0]).level,3,'advanced remains the first preference');
 for(let turn=0;turn<3;turn++)assert.deepEqual(new Set(ids.slice(turn*pool.length,(turn+1)*pool.length)),new Set(pool.map(e=>e.id)));
 assert.deepEqual(ids.slice(pool.length,pool.length*2),ids.slice(0,pool.length));
});
test('a bank larger than 240 completes its full tour and keeps it through reload and backup',()=>{
 const exemplar=SEED.find(e=>e.id==='base-1');
 const database=Array.from({length:320},(_,i)=>({...structuredClone(exemplar),id:`exercise-${i}`,name:`Marcha alternativa ${i+1}`,family:`marcha${i}`,level:1+i%3,phases:['activation']}));
 let block=single('activation','locomocion');const rng=random(14921),ids=[];
 for(let i=0;i<database.length;i++){
  block=change(block,database,rng);ids.push(block.slots[0].exerciseId);
  if(i===275){
   const plan=copy(block,database),before=structuredClone(plan);
   const saved={...structuredClone(plan),id:'saved-tour',date:'2026-12-21T17:00:00Z',exercises:[]};delete saved.database;delete saved.saved;
   plan.saved=[saved];plan.drafts={metabolic:{...structuredClone(before),database:undefined,saved:undefined}};
   const restored=upgradeState(JSON.parse(JSON.stringify(plan)));
   assert.deepEqual(restored.blocks,plan.blocks);assert.deepEqual(restored.saved[0].blocks,plan.blocks);assert.deepEqual(restored.drafts.metabolic.blocks,plan.blocks);
   assert.ok(restored.blocks[0].recentExerciseIds.length>240);block=restored.blocks[0];
  }
 }
 assert.equal(new Set(ids).size,database.length);
 block=change(block,database,rng);assert.equal(block.slots[0].exerciseId,ids[0]);
 for(let i=1;i<20;i++){block=change(block,database,rng);assert.equal(block.slots[0].exerciseId,ids[i]);}
 const exported=copy(block,database);assert.doesNotThrow(()=>validateBackup(exported,PATTERNS,PHASES,EQUIPMENT));
});
test('new compatible records appear before repeats, including lower complexity',()=>{
 const database=SEED.filter(e=>e.pattern==='antiextension'&&e.level===3);let block=single('core','antiextension');const rng=random(251);
 const compatible=database.filter(e=>eligible(e,block,block.slots[0],filters));
 for(let i=0;i<compatible.length;i++)block=change(block,database,rng);
 const added={...structuredClone(SEED.find(e=>e.id==='base-1')),id:'new-compatible',name:'Control central nuevo',pattern:'antiextension',family:'nuevo',phases:['core'],level:1};
 block=change(block,[...database,added],rng);assert.equal(block.slots[0].exerciseId,added.id);
 const more=[{...added,id:'disabled',enabled:false},{...added,id:'overhead',flags:['overhead']},{...added,id:'missing-equipment',equipment:['sala']}];
 block=change(block,[...database,added,...more],rng);assert.ok(!more.some(e=>e.id===block.slots[0].exerciseId));
});
test('a direct change preserves pins and other slots while skipping their occupied exercises',()=>{
 const database=SEED.filter(e=>e.pattern==='antirotacion'&&eligible(e,single('core','antirotacion'),{pattern:'antirotacion'},filters));
 let block=single('core','antirotacion',database[0].id);
 block.slots[0].locked=true;block.slots.push({id:'held',pattern:'antirotacion',exerciseId:database[1].id,locked:true});
 const held=structuredClone(block.slots[1]),rng=random(742),seen=new Set([database[0].id]);
 for(let i=0;i<database.length-2;i++){
  block=change(block,database,rng);const id=block.slots[0].exerciseId;
  assert.ok(!seen.has(id));seen.add(id);assert.notEqual(id,held.exerciseId);
  assert.deepEqual(block.slots[1],held);assert.equal(block.slots[0].locked,true);
 }
 assert.equal(seen.size,database.length-1);
});
