import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {SEED,DEFAULT_EQUIPMENT,makeTemplate} from './data.js';
import {generate,fitMetabolicDurations} from './engine.js';
import {exerciseVisualReference as reference,exerciseVisuals,ATLAS_COLUMNS,ATLAS_ROWS,VISUAL_CATALOG,ATLAS_URL} from './exercise-visuals.js';
import {VISUAL_COMBINATIONS} from './visual-combinations.js';
import {routineSheet,renderRoutinePdf} from './routine-pdf.js';
import {PDFDocument} from './pdf-lib.esm.min.js';
const custom=(name,pattern,equipment=[],position='de pie')=>({id:'custom',name,pattern,equipment,position});
const keys=e=>exerciseVisuals(e).map(v=>v.key);
const named=name=>{const e=SEED.find(e=>e.name===name);assert.ok(e,name);return e;};

test('rear heel never turns a fixed split squat into a calf raise or a Bulgarian',()=>{
 for(const equipment of [[],['mancuernas'],['kettlebell']]){
  const exercise=custom('Sentadilla dividida con elevación de talón trasero','rodilla',equipment);
  const r=reference(exercise);
  assert.equal(r.kind,'position');assert.match(r.visuals[0].key,/split-squat-position$/);
  assert.match(r.note,/sin dar un paso/);assert.doesNotMatch(r.visuals[0].key,/calf|bulgarian/);
 }
 assert.deepEqual(keys(named('Sentadilla dividida con pie trasero en step bajo')),['bulgarian-split-squat']);
 assert.equal(reference(named('Sentadilla dividida con pie delantero elevado')).kind,'none');
 assert.deepEqual(keys(named('Bajada lateral de step con toque de talón')),['step-down']);
 assert.deepEqual(keys(named('Subida al step lateral con bajada al mismo lado')),['lateral-step-up']);
});
test('push-up illustrations distinguish knees, hands and feet elevated',()=>{
 assert.deepEqual(keys(named('Flexiones con pies elevados en banco')),['decline-push-up']);
 assert.deepEqual(keys(named('Flexión inclinada en banco')),['incline-push-up']);
 assert.deepEqual(keys(named('Flexión con manos en step alto')),['incline-push-up']);
 const r=reference(named('Flexiones de rodillas con manos próximas'));
 assert.deepEqual(r.visuals.map(v=>v.key),['knee-push-up']);assert.match(r.note,/manos próximas/);
 assert.deepEqual(keys(named('Flexión cerrada en pared')),['wall-push-up']);
 assert.deepEqual(keys(named('Flexión cerrada en banco')),['incline-push-up']);
});
test('bench, floor, incline and static planks keep their real supports',()=>{
 for(const [name,key] of [
  ['Press de pecho en banco','dumbbell-chest-press'],['Press de pecho en suelo','dumbbell-floor-press'],
  ['Press de pecho inclinado con mancuernas','incline-dumbbell-press'],
  ['Plancha inclinada en banco','incline-high-plank'],['Plancha alta de manos','high-plank'],
  ['Plancha alta con rodillas apoyadas','knee-high-plank'],['Plancha de manos en pared','wall-high-plank']
 ])assert.deepEqual(keys(named(name)),[key],name);
 assert.equal(reference(named('Plancha de antebrazos en banco')).kind,'none');
 assert.deepEqual(keys(named('Extensión de tríceps tumbado en suelo')),['floor-press-top']);
 assert.equal(reference(named('Extensión de tríceps tumbado en suelo')).kind,'position');
});
test('rows and arm work never substitute a different support or joint action',()=>{
 assert.deepEqual(keys(named('Remo unilateral con apoyo')),['dumbbell-row']);
 assert.deepEqual(keys(named('Remo con mancuernas apoyando el pecho')),['chest-supported-dumbbell-row']);
 assert.deepEqual(keys(named('Remo con dos mancuernas')),[]);
 assert.deepEqual(keys(named('Remo de pie con banda')),[]);
 assert.deepEqual(keys(named('Remo sentado con banda')),['band-row']);
 assert.deepEqual(keys(named('Remo corto con banda y apertura de manos')),[]);
 assert.deepEqual(keys(named('Extensión de tríceps con cuerda en polea')),['tricep-pushdowns']);
 assert.deepEqual(keys(named('Extensión de cadera en cuadrupedia')),['donkey-kicks']);
 assert.deepEqual(keys(named('Abducción sentado con minibanda')),[]);
 assert.deepEqual(keys(named('Curl femoral unilateral en máquina sentada')),['seated-leg-curl']);
});
test('combination references are audited, describe missing components and ignore stale custom keys',()=>{
 const drag=reference(named('Arrastre lateral de mancuerna en bear plank'));
 assert.deepEqual(drag.visuals.map(v=>v.key),['bear-plank']);assert.match(drag.note,/no es un remo/);
 const split=named('Sentadilla dividida y cambio controlado de base');
 assert.deepEqual(keys(split),['dumbbell-split-squat-position']);
 assert.deepEqual(keys({...split,name:'Flexiones con pies elevados',pattern:'empuje',position:'suelo'}),['decline-push-up']);
 const edited={...named('Sentadilla y cuatro golpes al frente'),name:'Ejercicio personal sin figura',visualKeys:['calf-raises']};
 assert.equal(reference(edited).kind,'none');
 assert.equal(reference(custom('Ejercicio nuevo','empuje')).kind,'none');
 for(const [id,audit] of Object.entries(VISUAL_COMBINATIONS)){
  assert.ok(SEED.some(e=>e.id===id));
  for(const key of audit.keys)assert.ok(VISUAL_CATALOG[key],`${id}: ${key}`);
 }
});
test('all catalog references fit the packaged atlas and unsupported variants explain the absence',async()=>{
 const indices=new Set();
 for(const [key,item] of Object.entries(VISUAL_CATALOG)){
  assert.ok(item.index>=0&&item.index<ATLAS_COLUMNS*ATLAS_ROWS,key);
  assert.ok(!indices.has(item.index),key);indices.add(item.index);
 }
 for(const e of SEED){
  const before=structuredClone(e),r=reference(e);assert.deepEqual(e,before);
  assert.ok(['base','position','steps','none'].includes(r.kind));
  if(r.kind==='none'){assert.equal(r.visuals.length,0);assert.match(r.note,/Sin ilustración/);}
  for(const v of r.visuals)assert.equal(v.index,VISUAL_CATALOG[v.key].index);
 }
 const html=await readFile(new URL('./index.html',import.meta.url),'utf8');
 const css=await readFile(new URL('./styles.css',import.meta.url),'utf8');
 assert.match(html,/app.js\?v=rotacion-completa/);assert.match(html,/styles.css\?v=imagenes-afinadas/);
 assert.match(css,/exercise-atlas.jpg\?v=imagenes-afinadas/);assert.match(ATLAS_URL,/imagenes-afinadas/);
});
test('screen and one-page PDF use the same references without replacing the planned session',async()=>{
 const filters={level:3,equipment:[...DEFAULT_EQUIPMENT],noFloor:false,noOverhead:false,noTravel:false};
 let seed=89421;const rng=()=>((seed=seed*16807%2147483647)-1)/2147483646;
 const result=generate(makeTemplate('visual'),SEED,filters,{rng});assert.ok(result.blocks,result.error);
 const plan={title:'Prueba de imágenes',database:structuredClone(SEED),blocks:fitMetabolicDurations(result.blocks),filters};
 const before=structuredClone(plan),sheet=routineSheet(plan);
 for(const [i,b] of plan.blocks.entries())for(const [j,slot] of b.slots.entries()){
  const e=plan.database.find(e=>e.id===slot.exerciseId),r=reference(e);
  assert.equal(sheet.blocks[i].exercises[j],e.name);
  assert.equal(sheet.blocks[i].visualKinds[j],r.kind);assert.deepEqual(sheet.blocks[i].visuals[j],r.visuals);
 }
 const bytes=await renderRoutinePdf(sheet,{imageBytes:await readFile(new URL('./exercise-atlas.jpg',import.meta.url))});
 assert.equal((await PDFDocument.load(bytes)).getPageCount(),1);assert.deepEqual(plan,before);
});
