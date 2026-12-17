import {PATTERNS,FAMILY_LABELS,exerciseInBankPhase} from './data.js?v=ciclos-exactos';

// A specific criterion refines an existing pattern. Catalog records and older
// sessions keep their stable pattern IDs; user-created exercise families work too.
const LABELS={
 press:'Press de pecho · horizontal',remo:'Remo · tirón horizontal',jalon:'Jalón · tirón vertical',
 lateral:'Trabajo lateral',apertura:'Aperturas',
 curl:'Curl de bíceps',martillo:'Curl martillo',concentrado:'Curl concentrado',
 curlbarra:'Curl con barra',curlbanda:'Curl con banda',curlpolea:'Curl en polea',
 curldisco:'Curl con disco',curlisometrico:'Curl isométrico',
 extensioncodo:'Extensión de tríceps',extensionpolea:'Tríceps en polea',patada:'Patada de tríceps',
 extensiontumbado:'Tríceps tumbado',presscerrado:'Press cerrado',extensionsobrecabeza:'Tríceps sobre la cabeza',
 frontal:'Elevaciones frontales',escapular:'Control escapular',posterior:'Hombro posterior',
 rotacionexterna:'Rotación externa de hombro',movilidadescapular:'Movilidad escapular',
 curlfemoral:'Curl femoral',curlfemoralbanda:'Curl femoral con banda',curlfitball:'Curl femoral con fitball',
 isometricoisquio:'Isométricos de isquios',abduccion:'Abducción de cadera',abduccionbanda:'Abducción con banda',
 abduccionpolea:'Abducción en polea',abduccionlateral:'Abducción tumbado de lado',clamshell:'Clamshell',
 abduccionsentado:'Abducción sentado',pasobanda:'Pasos con minibanda',abduccionisometrica:'Abducción isométrica',
 gemelo:'Elevaciones de gemelos',gemelounilateral:'Gemelo unilateral',soleo:'Sóleo sentado',
 gemeloisometrico:'Gemelo isométrico',gemeloalterno:'Gemelo alterno',prensa:'Prensa de piernas',
 sentadillamaquina:'Sentadilla en máquina',extensionrodilla:'Extensión de rodilla',
 abduccionmaquina:'Abductores en máquina',aduccionmaquina:'Aductores en máquina',
 pressmaquina:'Press de pecho en máquina',remomaquina:'Remo en máquina',dominadas:'Dominadas asistidas',
 fondos:'Fondos asistidos',curlmaquina:'Bíceps en máquina',tricepsmaquina:'Tríceps en máquina',
 gemelomaquina:'Gemelos en máquina',extensioncruzada:'Bird dog · extensión cruzada',
 marcha:'Marcha en el sitio',talon:'Talones y puntas',paso:'Pasos alternos',
 pallof:'Pallof press',cargaunilateral:'Carga unilateral',apoyounilateral:'Apoyo unilateral',
 deadbug:'Dead bug',plancha:'Planchas',marchacarga:'Marcha con carga',pared:'Apoyos en pared',
 planchalateral:'Plancha lateral',birdog:'Bird dog',birddog:'Bird dog',crunch:'Crunch controlado',
 sentadillatalon:'Sentadilla y gemelos',lateralempuje:'Pasos laterales y empujes',marchabrazos:'Marcha con brazos',
 pasoalcance:'Pasos con alcance',boxeo:'Boxeo',stepbalon:'Step con balón',sentadillaalcance:'Sentadilla con alcance',
 diagonal:'Pasos diagonales',cargafrontalunilateral:'Sostén frontal unilateral',apoyoalterno:'Planchas con apoyos alternos',
 planchamarcha:'Planchas con marcha',deslizamiento:'Deslizamientos de talones',marchasupina:'Marcha tumbado',
 sostenfrontal:'Sostén frontal',presionlateral:'Presión lateral en pared',sostenlateral:'Sostén lateral con carga',
 crunchisometrico:'Crunch isométrico',flexionsentado:'Flexión abdominal sentado',marchacruzada:'Marcha cruzada',
 talonpunta:'Marcha talón-punta',pasov:'Paso en V',pasofrontal:'Pasos al frente',toquelateral:'Toques laterales',
 toquetalon:'Toques de talón',linea:'Pasos sobre línea',marchasentada:'Marcha sentado',stepjack:'Step jack sin salto',
 sentadillaempuje:'Sentadilla con empuje',sentadillaremo:'Sentadilla con remo',lateralbrazos:'Pasos laterales con brazos',
 pasoempuje:'Pasos con empuje',marchacurl:'Marcha con curl',sentadillabalon:'Sentadilla con balón',
 stepempuje:'Step con empuje',bisagraalcance:'Bisagra con alcance',talonesalcance:'Gemelos con alcance',
 pasovbrazos:'Paso en V con brazos',pasebalon:'Pases de balón',transferenciabalon:'Transferencias de balón',
 sentadillacurl:'Sentadilla con curl',lateralbanda:'Pasos laterales con banda',
 tobillo:'Movilidad de tobillo',apoyos:'Transferencias de peso',cadera:'Movilidad de cadera',rodilla:'Movilidad de rodilla',
 codos:'Movilidad de codos',antebrazos:'Movilidad de antebrazos',manos:'Movilidad de manos',
 escapulas:'Movilidad escapular',toracica:'Movilidad torácica',brazos:'Balanceos de brazos',piernas:'Movilidad de piernas',
 isquios:'Estiramiento de isquios',pies:'Movilidad de pies',respiracionlateral:'Respiración lateral',
 abdominalmaquina:'Abdominales en máquina',cinta:'Cinta',bici:'Bicicleta estática',eliptica:'Elíptica',ergometro:'Remo en ergómetro',
 rodarpelota:'Control de balón en pared',crunchbanda:'Crunch con banda',crunchinverso:'Crunch inverso',flexionpie:'Flexión abdominal de pie',
 respiracioncuadrupedia:'Respiración en cuadrupedia',pectoral:'Estiramiento de pectoral',gluteo:'Movilidad de glúteos',
 columna:'Movilidad de columna',flexorcadera:'Estiramiento de flexor de cadera',
 hombros:'Movilidad de hombros',tobillos:'Movilidad de tobillos',munecas:'Movilidad de muñecas',
 respiracionpie:'Respiración de pie',respiracionsentada:'Respiración sentada',respiracionsuelo:'Respiración tumbado'
};
export const familyLabel=family=>LABELS[family]||FAMILY_LABELS[family]||family;
export const criterionValue=slot=>slot.family
 ? `family:${slot.pattern}:${encodeURIComponent(slot.family)}`:slot.pattern;
export function parseCriterion(value){
 if(Object.hasOwn(PATTERNS,value))return {pattern:value};
 if(typeof value!=='string'||!value.startsWith('family:'))return null;
 const [,pattern,...parts]=value.split(':');
 if(!Object.hasOwn(PATTERNS,pattern)||!parts.length)return null;
 try{
  const family=decodeURIComponent(parts.join(':'));
  return family.trim()&&family.length<=100?{pattern,family}:null;
 }catch{return null;}
}
export function matchesSlotFamily(exercise,slot){
 return !slot.family||exercise.pattern===slot.pattern&&exercise.family===slot.family;
}
export function withSlotCriterion(slot,value){
 const criterion=parseCriterion(value);
 if(!criterion)return null;
 const result={...slot,...criterion,exerciseId:null,locked:false};
 if(!criterion.family)delete result.family;
 return result;
}
export const slotCriterionLabel=slot=>slot.family
 ? `${PATTERNS[slot.pattern]} · ${familyLabel(slot.family)}`:PATTERNS[slot.pattern];

export function slotCriteria(block,slot,database,canChoose){
 const families=new Map(),counts=new Map();
 for(const exercise of database){
  if(!exercise.enabled||!exerciseInBankPhase(exercise,block.phase)||!Object.hasOwn(PATTERNS,exercise.pattern))continue;
  if(!canChoose(exercise))continue;
  const key=criterionValue({pattern:exercise.pattern,family:exercise.family});
  families.set(key,{value:key,pattern:exercise.pattern,family:exercise.family,label:familyLabel(exercise.family)});
  counts.set(key,(counts.get(key)||0)+1);
 }
 // An unavailable saved criterion stays visible; changing filters never clears it.
 if(slot.family&&!families.has(criterionValue(slot))){
  families.set(criterionValue(slot),{value:criterionValue(slot),pattern:slot.pattern,family:slot.family,label:familyLabel(slot.family)});
 }
 return Object.entries(PATTERNS).map(([pattern,label])=>{
  const specifics=[...families.values()].filter(item=>item.pattern===pattern)
   .map(item=>({...item,count:counts.get(item.value)||0}))
   .sort((a,b)=>a.label.localeCompare(b.label,'es'));
  const count=specifics.reduce((sum,item)=>sum+item.count,0);
  return {pattern,label,count,options:[{value:pattern,label:`${label} · todas las variantes`,count},...specifics]};
 }).filter(group=>group.count||group.pattern===slot.pattern);
}
