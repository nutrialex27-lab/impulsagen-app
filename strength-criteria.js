// ImpulsaFit coaching adaptation for a short block inside moderate WB-EMS.
// The repetition ranges, margin and progression rule are not a validated EMS dose.
export const STRENGTH_SOURCES={
 resistance:'https://doi.org/10.1249/MSS.0000000000003897',
 ems:'https://doi.org/10.3389/fphys.2023.1174103'
};
export const STRENGTH_PATTERNS=['rodilla','empuje','cadera','tiron'];
export const STRENGTH_REFERENCE={on:20,off:30,seconds:600};
const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const BASIC_PATTERNS=new Set(STRENGTH_PATTERNS);
const LOADABLE=new Set(['mancuernas','kettlebell','barra','disco','banda','polea','multipower','hexagonal','sala']);

// Only called by an explicit session/block generation, never by restore/export.
// Keep existing unique basics and pins, then complete the missing patterns.
export function completeStrengthBasics(block){
 const result=structuredClone(block),covered=new Set(),spare=[];
 for(const slot of result.slots.filter(slot=>slot.locked))if(BASIC_PATTERNS.has(slot.pattern))covered.add(slot.pattern);
 for(const slot of result.slots.filter(slot=>!slot.locked)){
  if(BASIC_PATTERNS.has(slot.pattern)&&!covered.has(slot.pattern))covered.add(slot.pattern);
  else spare.push(slot);
 }
 let changed=false;
 for(const pattern of STRENGTH_PATTERNS.filter(pattern=>!covered.has(pattern))){
  let slot=spare.shift();
  if(!slot){
   if(result.slots.length>=12)return {error:'Fuerza breve necesita un hueco para cada básico. Desbloquea un ejercicio repetido o elimina un hueco adicional; la sesión se conserva.'};
   let id=`${result.id}-basic-${pattern}`;
   while(result.slots.some(item=>item.id===id))id+='x';
   slot={id,pattern,exerciseId:null,locked:false};result.slots.push(slot);
  }else{slot.pattern=pattern;slot.exerciseId=null;delete slot.family;}
  changed=true;
 }
 return {block:result,changed};
}

export function strengthExerciseSuitable(exercise){
 if(!exercise||!BASIC_PATTERNS.has(exercise.pattern))return false;
 const family=normalize(exercise.family),name=normalize(exercise.name);
 if(exercise.trainingStyle==='crosstraining'||family.startsWith('cross'))return false;
 if(/^(extension|apertura|escapular|facepull|isometrica|isometrico)/.test(family))return false;
 if(/cargada|\bclean\b|swing|thruster|burpee|sprawl|push.?press|salto|jump|complejo|descarga alterna/.test(name))return false;
 if(exercise.flags?.includes('desplazamiento')||exercise.id==='base-40')return false;
 return true;
}
export function strengthExerciseRank(exercise){
 const text=normalize(exercise.name);
 const loadable=exercise.equipment.some(key=>LOADABLE.has(key));
 const supported=['sentado','tumbado','suelo'].includes(exercise.position)
   ||/apoyo|apoyad|banco|pared|maquina|multipower|rack/.test(text);
 const balance=/unilateral|una pierna|a una pierna|patinador/.test(text)&&!supported;
 return Number(!loadable)*2+Number(!supported)+Number(balance);
}

// Plan reps from the actual ON; never claim that a fixed number fits every cycle.
export function strengthPrescription(block,profile,timing){
 if(block.phase!=='strength'||!timing||timing.error)return null;
 const beginner=profile==='principiante',on=timing.on,off=timing.off;
 const min=Math.max(1,Math.floor(on/(beginner?4.5:3)));
 const max=Math.max(min,Math.floor(on/(beginner?3:2.5)));
 const reps=min===max?String(min):`${min}–${max}`;
 const margin=beginner?'≥4':'3–4';
 const lengths=block.sequence==='exercise'?[1]:block.sequence==='pairs'
   ? Array.from({length:Math.ceil(block.slots.length/2)},(_,i)=>Math.min(2,block.slots.length-i*2))
   : [block.slots.length];
 const rests=lengths.map(length=>off+(length-1)*(on+off));
 const restMin=Math.min(...rests),restMax=Math.max(...rests);
 const recovery=restMin===restMax?`${restMin} s`:`${restMin}–${restMax} s`;
 const order=block.sequence==='exercise'?'Completa cada ejercicio':block.slots.length===2?'Alterna 1–2':'Alterna según el orden del bloque';
 const practice=on<10;
 return {
  repsShort:practice?'Control técnico':`${reps} reps/ON`,
  marginShort:`margen físico ${beginner?'al menos 4':'aprox. 3–4'} reps`,
  coachingPdf:`${order} · ${timing.rounds} exposiciones/ejercicio · recuperación local: ${recovery}.`,
  progressionPdf:beginner?'Carga cómoda y técnica estable; progresa con supervisión.':'Carga: +2–5% tras 2 sesiones con técnica y margen. Revisión: 4–6 sesiones.',
  reps:practice?'Práctica técnica':`${reps} reps totales / ON`,
  margin:`Margen físico aprox. ${margin} reps`,
  sets:`${timing.rounds} exposiciones por ejercicio`,
  recovery:`${recovery} entre exposiciones del mismo ejercicio`,
  order,
  execution:practice?'Prioriza el control; sin objetivo de repeticiones.':'Repeticiones controladas; sin acelerar para alcanzar el número. Reparte entre lados si alternas.',
  progression:beginner
   ? 'Mantén la carga mientras aprendes el gesto. Progresa solo con técnica estable y margen; la corriente se ajusta por separado.'
   : 'Tras 2 sesiones completando el rango con técnica y margen, sube 2–5% la carga. Si no hay un incremento pequeño, repite la carga; con banda o peso corporal, ajusta resistencia o ayuda.',
  progressionShort:beginner?'Carga cómoda y técnica estable; progresa con supervisión.':'Tras 2 sesiones con rango, técnica y margen, sube 2–5% la carga; si no hay incremento pequeño, mantenla.',
  continuity:'Mantén los básicos y revisa tras 4–6 sesiones. El generador los conserva; puedes renovarlos cuando lo decidas.',
  summary:`${timing.rounds} exposiciones · ${practice?'control técnico':`${reps} reps / ON`} · margen físico aprox. ${margin} reps`,
  reference:'Pauta orientativa de ImpulsaFit; margen físico separado de la sensación EMS.'
 };
}
