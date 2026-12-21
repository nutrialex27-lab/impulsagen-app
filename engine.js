import {strengthExerciseSuitable,strengthExerciseRank,STRENGTH_PATTERNS,completeStrengthBasics} from './strength-criteria.js?v=cuatro-basicos';
import {PATTERN_GROUP,exerciseInBankPhase} from './data.js?v=variantes-todos';
import {METABOLIC_TIMINGS} from './metabolic.js?v=cuatro-basicos';
import {NOVICE_TIMINGS} from './novice-presets.js?v=cuatro-basicos';
import {validStimulation} from './stimulation.js?v=ciclos-exactos';
import {wiemsproProgram} from './wiemspro.js?v=ciclos-exactos';
import {GYM_EQUIPMENT} from './gym-catalog.js?v=ciclos-exactos';
import {RECENT_EXERCISE_LIMIT,exerciseRecency,rememberExercise,rotationFamily,movementFamilies,withoutSlotFamilies} from './exercise-rotation.js?v=rotacion-completa';
import {HYPERTROPHY_LIMIT,isHypertrophyPlan,isHypertrophyBlock,isHypertrophyWork,solveHypertrophyTiming,validHypertrophyBlock,hypertrophyExerciseSuitable,plannedEmsSeconds} from './hypertrophy.js?v=cuatro-basicos';
export const VARIATION_MODES={zone:'Misma zona · más variedad',pattern:'Mismo patrón · más específico',block:'Todo el bloque · recomponer'};
export function formatTime(s) { return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; }
export function parseTime(value,{wholeMinutes=false}={}) {
  const s=String(value).trim().replace(',','.');
  if(wholeMinutes&&!/^\d+(?::00)?$/.test(s))return null;
  if(/^\d{1,3}:\d{2}$/.test(s)) {const [m,x]=s.split(':').map(Number);if(x<60&&m*60+x>0&&m*60+x<=7200)return m*60+x;}
  if(/^\d+(\.\d+)?$/.test(s)) {const v=Math.round(Number(s)*60);if(v>0&&v<=7200)return v;}
  return null;
}
export function solveTiming(block) {
  const n=block.slots.length,T=block.targetSeconds;
  if(!n||!Number.isInteger(T)||T<=0)return {error:'Añade ejercicios y una duración válida.'};
  if(isHypertrophyBlock(block))return solveHypertrophyTiming(block);
  const continuous=block.phase==='recovery';
  const program=wiemsproProgram(block);
  const on=continuous?null:program?.on??block.preferredOn;
  const off=continuous?0:program?.off??block.preferredOff;
  if(!continuous&&(!Number.isInteger(on)||on<1||!Number.isInteger(off)||off<1)){
    return {error:'Define el ON y el OFF en segundos enteros.'};
  }
  if(continuous){
    const unit=leastCommonMultiple(60,n);
    const total=Math.min(Math.floor(7200/unit)*unit,Math.max(unit,Math.floor(T/unit+.5)*unit));
    return {rounds:1,cycles:n,on:total/n,off:0,buffer:0,total,work:total,score:0};
  }
  const roundSeconds=n*(on+off);
  const roundStep=60/greatestCommonDivisor(60,roundSeconds);
  const maximum=Math.floor(Math.min(100,7200/roundSeconds)/roundStep)*roundStep;
  if(maximum<roundStep)return {error:'El ciclo y los ejercicios no caben en un bloque de hasta 120 minutos. Reduce ejercicios o el ON/OFF.'};
  let rounds;
  if(block.roundMode==='manual'){
    rounds=block.rounds;
    if(!Number.isInteger(rounds)||rounds<1||rounds>100||rounds%roundStep!==0||rounds>maximum){
      return {error:`Usa un múltiplo de ${roundStep} vueltas para completar minutos enteros con este ON/OFF y estos ejercicios.`};
    }
  }else{
    const approximate=T/roundSeconds/roundStep;
    const lower=Math.floor(approximate)*roundStep;
    rounds=[lower,lower+roundStep]
      .filter(value=>value>=roundStep&&value<=maximum)
      .sort((a,b)=>Math.abs(a*roundSeconds-T)-Math.abs(b*roundSeconds-T)||a-b)[0]??maximum;
  }
  const cycles=n*rounds,total=cycles*(on+off);
  return {rounds,cycles,on,off,buffer:0,total,work:cycles*on,score:Math.abs(total-T)};
}
function greatestCommonDivisor(a,b){
  while(b){const remainder=a%b;a=b;b=remainder;}
  return a;
}
const leastCommonMultiple=(a,b)=>a/greatestCommonDivisor(a,b)*b;

export function fitMetabolicDurations(blocks){
  return blocks.map(block=>{
    if(isHypertrophyBlock(block))return block;
    const timing=solveTiming(block);
    if(timing.error||timing.total===block.targetSeconds)return block;
    return {...block,durationReference:block.durationReference??block.targetSeconds,targetSeconds:timing.total};
  });
}

export function roundBlockDurations(blocks,{skip=()=>false,group=()=>0}={}){
  // Keep complementary fractions within the same time budget when both minute choices fit.
  const differences=new Map();
  return blocks.map(block=>{
    const seconds=block.targetSeconds;
    if(seconds%60===0||skip(block))return block;
    const key=group(block),difference=differences.get(key)??0;
    const lower=Math.floor(seconds/60)*60,target=seconds-difference;
    const candidate=[lower,lower+60]
      .filter(value=>value>=60&&value<=7200)
      .sort((a,b)=>Math.abs(a-target)-Math.abs(b-target))
      .map(targetSeconds=>({...block,targetSeconds}))
      .find(option=>!solveTiming(option).error);
    if(!candidate)return block;
    differences.set(key,difference+candidate.targetSeconds-seconds);
    return candidate;
  });
}
export function beginnerSuitable(exercise){
  return exercise.level===1&&!exercise.flags.some(f=>['overhead','desplazamiento'].includes(f))&&!exercise.equipment.some(m=>['barra','hexagonal','rack','multipower','landmine','trx','fitball'].includes(m))&&!['talonpunta','pasov','pasovbrazos','diagonal','linea','marchacarga'].includes(exercise.family);
}
export function eligible(exercise,block,slot,filters) {
  const hypertrophy=isHypertrophyBlock(block);
  const hasMaterial=key=>{
    if(hypertrophy&&GYM_EQUIPMENT.includes(key))return filters.equipment.includes('sala');
    return key!=='sala'&&filters.equipment.includes(key);
  };
  return exercise.enabled && exercise.pattern===slot.pattern && exercise.phases.includes(block.phase) && exercise.level<=filters.level && (!filters.beginner||beginnerSuitable(exercise)) && exercise.equipment.every(hasMaterial) && (!filters.noFloor||!['suelo','tumbado'].includes(exercise.position)) && (!filters.noOverhead||!exercise.flags.includes('overhead')) && (!filters.noTravel||!exercise.flags.includes('desplazamiento')) && hypertrophyExerciseSuitable(exercise,block);
}
export function alternativeEligible(exercise,block,slot,filters,scope='pattern') {
  if(!exerciseInBankPhase(exercise,block.phase))return false;
  if(isHypertrophyWork(block)&&exercise.pattern!==slot.pattern)return false;
  if(!eligible(exercise,block,{...slot,pattern:exercise.pattern},filters))return false;
  if(scope==='block')return true;
  if(scope==='zone')return PATTERN_GROUP[exercise.pattern]===PATTERN_GROUP[slot.pattern];
  return exercise.pattern===slot.pattern;
}
export const strengthBasic=strengthExerciseSuitable;
export function generate(blocks,database,filters,{blockId=null,blockIds=null,slotId=null,phase=null,avoidIds=[],rng=Math.random,scope=null}={}) {
  const result=withoutSlotFamilies(structuredClone(blocks)),occupied=new Set(),tasks=[],errors=[],records=new Map(database.map(e=>[e.id,e]));
  if(!slotId)for(const [index,block] of result.entries()){
    if(block.phase!=='strength'||blockId&&block.id!==blockId||blockIds&&!blockIds.includes(block.id)||phase&&phase!=='strength')continue;
    const prepared=completeStrengthBasics(block);
    if(prepared.error)return prepared;
    if(prepared.changed){
      const completed=prepared.block;
      if(filters.beginner&&completed.timingPolicy==='beginner'&&!completed.timingLocked&&completed.roundMode!=='manual'){
        completed.preferredOn=NOVICE_TIMINGS.strength.on;completed.preferredOff=NOVICE_TIMINGS.strength.off;
      }
      const timing=solveTiming(completed);
      if(timing.error)return {error:`${block.name}: ${timing.error} La sesión se conserva.`};
      completed.targetSeconds=timing.total;completed.durationReference=timing.total;
      result[index]=completed;
    }
  }
  const familyUsed=new Map(),essentialUsed=new Map(),groupUsed=new Map(),groupGoals=new Map();
  const blockMovements=new Map(),blockPatterns=new Map(),blockFamilies=new Map();
  const movements=new Map(database.map(exercise=>[exercise.id,movementFamilies(exercise)]));
  const essentials=new Set(['rodilla','cadera','empuje','tiron']);
  // Strength keeps its four individual patterns, including direct replacements.
  // A scoped edit never changes other blocks to preserve their old patterns.
  const explicitStrength=phase==='strength'||blocks.some(b=>b.phase==='strength'&&(blockId===b.id||b.slots.some(s=>s.id===slotId)));
  const required=new Set(explicitStrength?[]:blocks.filter(b=>['strength','main'].includes(b.phase)).flatMap(b=>b.slots.map(s=>s.pattern)).filter(p=>essentials.has(p)));
  const key=(b,group)=>`${b.id}:${group}`;
  const increment=(map,k,n)=>map.set(k,(map.get(k)||0)+n);
  const track=(e,b,n)=>{
    increment(familyUsed,rotationFamily(e),n);
    increment(groupUsed,key(b,PATTERN_GROUP[e.pattern]),n);
    increment(blockPatterns,key(b,e.pattern),n);
    increment(blockFamilies,key(b,rotationFamily(e)),n);
    for(const family of movements.get(e.id))increment(blockMovements,key(b,family),n);
    if(['strength','main'].includes(b.phase))increment(essentialUsed,e.pattern,n);
  };
  for(const b of result)for(const s of b.slots) {
    const e=records.get(s.exerciseId);
    const compatible=e&&eligible(e,b,s,filters);
    const stableStrength=b.phase==='strength'&&compatible&&strengthBasic(e)&&!blockId&&!slotId&&phase!=='strength';
    const inScope=(!blockId||b.id===blockId)&&(!blockIds||blockIds.includes(b.id))&&(!slotId||s.id===slotId)&&(!phase||b.phase===phase);
    const target=inScope&&(!s.locked||slotId===s.id)&&!stableStrength;
    let mode=scope||(b.variation&&b.variation!=='inherit'?b.variation:filters.variation)||'pattern';
    if(b.phase==='strength'&&STRENGTH_PATTERNS.includes(s.pattern))mode='pattern';
    const keepGroup=mode==='block'&&(!slotId||b.phase==='strength');
    if(keepGroup)increment(groupGoals,key(b,PATTERN_GROUP[s.pattern]),1);
    if(target)tasks.push({b,s,mode,keepGroup,originalPattern:s.pattern,previousId:s.exerciseId});
    else if(s.exerciseId) {
      if(inScope&&!compatible)errors.push('Un ejercicio conservado no cumple los filtros. Cámbialo desde su bloque, elige otra ficha o revisa los criterios.');
      if(occupied.has(s.exerciseId))errors.push('Hay ejercicios repetidos entre los que quieres conservar.');
      occupied.add(s.exerciseId);
      if(e)track(e,b,1);
    }
  }
  if(errors.length)return {error:errors[0]};
  if(!tasks.length)return {error:'No hay ejercicios desbloqueados para cambiar.'};
  const oldIds=new Set(tasks.map(t=>t.previousId).filter(Boolean)),avoid=new Set(avoidIds);
  const oldFamilies=new Set([...oldIds].map(id=>records.get(id)).filter(Boolean).map(rotationFamily));
  const recencyByBlock=new Map(result.map(block=>[block.id,exerciseRecency(block,records)]));
  for(const t of tasks) {
    const recent=recencyByBlock.get(t.b.id);
    t.options=database.filter(e=>alternativeEligible(e,t.b,t.s,filters,t.mode)&&(t.b.phase!=='strength'||strengthBasic(e))&&!oldIds.has(e.id)&&!avoid.has(e.id)&&!occupied.has(e.id)).map(e=>{
      const family=rotationFamily(e);
      return {e,family,noise:rng(),recentExercise:recent.exercises.get(e.id),recentFamily:recent.families.get(family)};
    });
    if(!t.options.length)return {error:`Sin alternativas para «${t.b.name} · ${t.s.pattern}». Añade ejercicios compatibles, amplía el material o revisa los filtros.`};
    t.advancedLevel=t.b.phase==='main'&&filters.level===3&&!isHypertrophyBlock(t.b)
      ? Math.max(...t.options.map(({e})=>e.level)):null;
  }
  // Solve the shared-movement constraints before unrelated warm-up/core choices.
  tasks.sort((a,b)=>Number(b.b.phase==='main')-Number(a.b.phase==='main')||a.options.length-b.options.length);
  let steps=0;
  const canUse=(t,e)=>!occupied.has(e.id)
    &&(!t.keepGroup||(groupUsed.get(key(t.b,PATTERN_GROUP[e.pattern]))||0)<(groupGoals.get(key(t.b,PATTERN_GROUP[e.pattern]))||0))
    &&(t.b.phase!=='main'||isHypertrophyBlock(t.b)||movements.get(e.id).every(family=>!(blockMovements.get(key(t.b,family))>0)));
  const missing=()=>[...required].filter(p=>!(essentialUsed.get(p)>0));
  const recentWeight=index=>index===undefined?0:(RECENT_EXERCISE_LIMIT-index)/RECENT_EXERCISE_LIMIT;
  function search(index,advancedOnly) {
    if(index===tasks.length)return !missing().length;
    if(++steps>100000)return false;
    const remaining=tasks.slice(index);
    const available=(t,e)=>canUse(t,e)&&(!advancedOnly||t.advancedLevel===null||e.level===t.advancedLevel);
    const needed=missing(),primary=remaining.filter(t=>['strength','main'].includes(t.b.phase));
    // Reserve enough slots for the required basics before exploring variants
    // of an unrelated pattern. Otherwise fresh choices can cause a large,
    // impossible search through equivalent exercises.
    if(needed.length>primary.length)return false;
    // A valid main block needs a different movement family for every open slot.
    // Matching detects restricted pools before exploring equivalent variants.
    const main=remaining.filter(t=>t.b.phase==='main'&&!isHypertrophyBlock(t.b));
    const choices=main.map(t=>[...new Set(t.options.filter(({e})=>available(t,e)).map(({e})=>key(t.b,rotationFamily(e))))]);
    for(const [group,goal] of groupGoals){
      const needed=goal-(groupUsed.get(group)||0);
      if(needed<=0||!main.some(t=>t.keepGroup&&group.startsWith(`${t.b.id}:`)))continue;
      const families=new Set(main.flatMap(t=>t.options.filter(({e})=>available(t,e)&&key(t.b,PATTERN_GROUP[e.pattern])===group).map(({e})=>rotationFamily(e))));
      if(families.size<needed)return false;
    }
    const owners=new Map();
    const match=(index,seen)=>choices[index].some(family=>{
      if(seen.has(family))return false;
      seen.add(family);
      if(owners.has(family)&&!match(owners.get(family),seen))return false;
      owners.set(family,index);return true;
    });
    if(choices.some((_,index)=>!match(index,new Set())))return false;
    if(needed.some(p=>!primary.some(t=>t.options.some(({e})=>e.pattern===p&&available(t,e)))))return false;
    const t=tasks[index];
    const supported=exercise=>exercise.position==='sentado'||/apoyo|pared|banco/.test(exercise.name.toLocaleLowerCase('es'));
    const score=({e,family,noise,recentExercise,recentFamily})=>{
      const variety=(familyUsed.get(family)||0)*5+Number(oldFamilies.has(family))*4
        +recentWeight(recentFamily)*5+recentWeight(recentExercise)*4;
      const samePattern=t.mode!=='pattern'&&e.pattern===t.originalPattern;
      const essential=required.has(e.pattern)&&!essentialUsed.get(e.pattern)&&['strength','main'].includes(t.b.phase);
      return variety+Number(samePattern)+noise-Number(filters.beginner&&supported(e))-Number(essential)*10;
    };
    const preferComplexity=t.b.phase==='metabolic'||filters.level===3&&!filters.beginner&&['main','core'].includes(t.b.phase);
    const preferSala=isHypertrophyBlock(t.b)&&filters.equipment.includes('sala');
    const isMachine=exercise=>exercise.equipment.some(key=>GYM_EQUIPMENT.includes(key));
    const options=t.options.filter(({e})=>available(t,e)).sort((a,b)=>{
      const levelOrder=preferComplexity?b.e.level-a.e.level:0;
      const strengthOrder=t.b.phase==='strength'?strengthExerciseRank(a.e)-strengthExerciseRank(b.e):0;
      const localFamilyOrder=(blockFamilies.get(key(t.b,a.family))||0)-(blockFamilies.get(key(t.b,b.family))||0);
      const salaOrder=preferSala?Number(isMachine(b.e))-Number(isMachine(a.e)):0;
      const repeatOrder=Number(a.recentExercise!==undefined)-Number(b.recentExercise!==undefined);
      const recentOrder=a.recentExercise!==undefined&&b.recentExercise!==undefined?b.recentExercise-a.recentExercise:0;
      const previousFamilyOrder=Number(oldFamilies.has(a.family))-Number(oldFamilies.has(b.family));
      const crossOrder=filters.level===3&&['main','core','metabolic'].includes(t.b.phase)?Number(b.e.trainingStyle==='crosstraining')-Number(a.e.trainingStyle==='crosstraining'):0;
      const usedFamilyOrder=(familyUsed.get(a.family)||0)-(familyUsed.get(b.family)||0);
      const patternOrder=t.b.phase==='main'&&!isHypertrophyBlock(t.b)
        ? (blockPatterns.get(key(t.b,a.e.pattern))||0)-(blockPatterns.get(key(t.b,b.e.pattern))||0):0;
      // Preferences decide between equally fresh choices. They must not trap
      // rotation in two supported basics while dozens of eligible ones wait.
      return repeatOrder||recentOrder||patternOrder||localFamilyOrder||levelOrder||previousFamilyOrder||salaOrder||usedFamilyOrder||strengthOrder||crossOrder||score(a)-score(b);
    });
    for(const {e} of options) {
      occupied.add(e.id);track(e,t.b,1);t.s.exerciseId=e.id;t.s.pattern=e.pattern;
      if(search(index+1,advancedOnly))return true;
      occupied.delete(e.id);track(e,t.b,-1);t.s.pattern=t.originalPattern;
    }
    return false;
  }
  // Start with advanced compounds when a block has no history. After that,
  // novelty and least-recent use apply across every compatible complexity.
  const hasAdvanced=tasks.some(task=>task.advancedLevel!==null)
    &&tasks.every(task=>!recencyByBlock.get(task.b.id).exercises.size);
  let solved=search(0,hasAdvanced);
  if(!solved&&hasAdvanced){steps=0;solved=search(0,false);}
  if(!solved)return {error:'No hay suficientes alternativas para combinar movimientos distintos con estos filtros. Revisa el material o los criterios; tu sesión se conserva.'};
  for(const {b,previousId} of tasks)rememberExercise(b,previousId,records);
  return {blocks:result};
}
export function validateSession(blocks,database,filters,{allowPendingTiming=false}={}) {
  const errors=[],seen=new Set();
  if(plannedEmsSeconds(blocks)>HYPERTROPHY_LIMIT)errors.push('La fase de hipertrofia con EMS supera los 20 minutos previstos. Ajusta la duración de sus bloques.');
  for(const b of blocks) {
    const timing=solveTiming(b);if(timing.error&&!(allowPendingTiming&&b.timingPolicy==='pending'))errors.push(`${b.name}: ${timing.error}`);
    for(const s of b.slots) {
      const e=database.find(e=>e.id===s.exerciseId);
      if(!e)errors.push(`${b.name}: hay un hueco sin ejercicio.`);
      else {if(!eligible(e,b,s,filters))errors.push(`${b.name}: «${e.name}» no cumple los filtros actuales.`);if(seen.has(e.id))errors.push(`«${e.name}» está repetido.`);seen.add(e.id);}
    }
  }
  return [...new Set(errors)];
}
export function validateBackup(data,patterns,phases,equipment) {
  if(data?.schema!==1||!Array.isArray(data.database)||!Array.isArray(data.blocks)||!data.filters||!Array.isArray(data.saved))throw Error('La copia no tiene el formato de ImpulsaFit.');
  if(data.database.length>3000||data.blocks.length<1||data.blocks.length>16||data.saved.length>200)throw Error('La copia supera los límites de esta versión.');
  const validProgramming=s=>(s.profile===undefined||['sin-definir','hombre','mujer','principiante'].includes(s.profile))&&(s.emphasis===undefined||['equilibrado','torso','piernas'].includes(s.emphasis))&&(s.programmingVersion===undefined||Number.isInteger(s.programmingVersion)&&s.programmingVersion>=1&&s.programmingVersion<=20);
  if(!validProgramming(data)||(data.catalogVersion!==undefined&&(!Number.isInteger(data.catalogVersion)||data.catalogVersion<1||data.catalogVersion>20)))throw Error('El perfil o la versión del banco no es válido.');
  const str=(v,max=2000)=>typeof v==='string'&&v.length<=max;
  const validFilters=f=>f&&Number.isInteger(f.level)&&f.level>=1&&f.level<=3&&Array.isArray(f.equipment)&&f.equipment.every(x=>Object.hasOwn(equipment,x))&&['noFloor','noOverhead','noTravel','avoidLast'].every(x=>typeof f[x]==='boolean')&&(f.variation===undefined||Object.hasOwn(VARIATION_MODES,f.variation))&&(f.beginner===undefined||typeof f.beginner==='boolean')&&(f.varyTiming===undefined||typeof f.varyTiming==='boolean');
  if(!validFilters(data.filters))throw Error('Filtros no válidos.');
  const validateExercises=list=>{const ids=new Set();for(const e of list){
    if(!e||!str(e.id,100)||ids.has(e.id)||!str(e.name,140)||!e.name.trim()||!Object.hasOwn(patterns,e.pattern)||!str(e.family,100)||!Array.isArray(e.phases)||!e.phases.length||!e.phases.every(x=>Object.hasOwn(phases,x))||!Number.isInteger(e.level)||e.level<1||e.level>3||!Array.isArray(e.equipment)||!e.equipment.every(x=>Object.hasOwn(equipment,x))||!['de pie','sentado','suelo','tumbado'].includes(e.position)||!Array.isArray(e.flags)||!e.flags.every(x=>['overhead','desplazamiento'].includes(x))||!str(e.cue)||!str(e.regression)||typeof e.enabled!=='boolean')throw Error('Hay un ejercicio no válido en la copia.');
    if(e.components!==undefined&&(!Array.isArray(e.components)||!e.components.length||e.components.length>5||!e.components.every(p=>Object.hasOwn(patterns,p))))throw Error('Hay componentes de movimiento no válidos en la copia.');
    ids.add(e.id);
  }};
  validateExercises(data.database);
  const validBlocks=blocks=>{
    if(!Array.isArray(blocks)||!blocks.length||blocks.length>16)return false;
    const bid=new Set(),sid=new Set();
    for(const b of blocks){
      const onValid=b.timingPolicy==='pending'&&b.preferredOn===null||Number.isFinite(b.preferredOn)&&b.preferredOn>=1&&b.preferredOn<=600;
      const offValid=b.timingPolicy==='pending'&&b.preferredOff===null||Number.isFinite(b.preferredOff)&&b.preferredOff>=0&&b.preferredOff<=600;
      const channelsValid=b.channels===undefined||b.channels&&['torso','piernas','manual','pending','auto','beginner'].includes(b.channels.source)&&Array.isArray(b.channels.values)&&b.channels.values.length===10&&b.channels.values.every(v=>v===null||Number.isInteger(v)&&v>=0&&v<=100)&&b.channels.values[9]===0;
      if(b.emsProgram!==undefined&&!wiemsproProgram(b))return false;
      if(b.durationReference!==undefined&&(!Number.isInteger(b.durationReference)||b.durationReference<1||b.durationReference>7200))return false;
      if(b.recentExerciseIds!==undefined&&(!Array.isArray(b.recentExerciseIds)||b.recentExerciseIds.length>RECENT_EXERCISE_LIMIT||!b.recentExerciseIds.every(id=>str(id,100))))return false;
      if(!str(b.id,100)||bid.has(b.id)||!str(b.name,140)||!b.name.trim()||!Object.hasOwn(phases,b.phase)||!Number.isInteger(b.targetSeconds)||b.targetSeconds<1||b.targetSeconds>7200||!onValid||!offValid||!channelsValid||!validStimulation(b.stimulation)||(b.timingPolicy!==undefined&&!['metabolic','custom','pending','beginner','hypertrophy','no-ems'].includes(b.timingPolicy))||(b.timingLocked!==undefined&&typeof b.timingLocked!=='boolean')||(b.sequence!==undefined&&!['circuit','pairs','exercise'].includes(b.sequence))||!['manual','auto'].includes(b.roundMode)||!Number.isInteger(b.rounds)||b.rounds<1||b.rounds>100||!str(b.notes)||!Array.isArray(b.slots)||!b.slots.length||b.slots.length>12||(b.variation!==undefined&&b.variation!=='inherit'&&!Object.hasOwn(VARIATION_MODES,b.variation)))return false;
      bid.add(b.id);for(const s of b.slots){if(!str(s.id,100)||sid.has(s.id)||!Object.hasOwn(patterns,s.pattern)||typeof s.locked!=='boolean'||(s.family!==undefined&&(!str(s.family,100)||!s.family.trim()))||(s.exerciseId!==null&&!str(s.exerciseId,100)))return false;sid.add(s.id);}
      if(isHypertrophyBlock(b)&&!validHypertrophyBlock(b))return false;
    }
    return true;
  };
  const validPlan=plan=>validBlocks(plan.blocks)&&(
    isHypertrophyPlan(plan)
      ? plan.profile!=='principiante'&&plan.blocks.some(isHypertrophyWork)&&plan.blocks.every(b=>isHypertrophyBlock(b)&&!b.emsProgram)
      : !plan.blocks.some(isHypertrophyBlock)&&(plan.profile!=='principiante'||plan.blocks.every(b=>!b.emsProgram))
  );
  if(!validPlan(data))throw Error('La plantilla no es válida.');
  if(data.drafts!==undefined){
    if(!data.drafts||typeof data.drafts!=='object'||Array.isArray(data.drafts))throw Error('Los borradores no son válidos.');
    for(const [key,draft] of Object.entries(data.drafts)){
      if(!draft||key!==(isHypertrophyPlan(draft)?'hypertrophy':'metabolic')||!validPlan(draft)||!validFilters(draft.filters)||!validProgramming(draft)||!str(draft.title,140)||!str(draft.notes))throw Error('Un borrador no es válido.');
    }
  }
  for(const s of data.saved){if(!str(s.id,100)||!str(s.title,140)||!str(s.date,100)||Number.isNaN(Date.parse(s.date))||!validPlan(s)||!validFilters(s.filters)||!validProgramming(s)||!Array.isArray(s.exercises)||s.exercises.length>200||(s.notes!==undefined&&!str(s.notes)))throw Error('Una sesión guardada no es válida.');validateExercises(s.exercises);}
  return data;
}
