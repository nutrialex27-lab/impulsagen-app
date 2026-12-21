import {ATLAS_COLUMNS,ATLAS_ROWS,VISUAL_CATALOG} from './exercise-atlas.js?v=imagenes-afinadas';
import {VISUAL_COMBINATIONS} from './visual-combinations.js?v=imagenes-afinadas';
export {ATLAS_COLUMNS,ATLAS_ROWS,VISUAL_CATALOG};
export const ATLAS_URL=new URL('./exercise-atlas.jpg?v=imagenes-afinadas',import.meta.url).href;
export const IMAGE_SOURCE='https://github.com/hitmanrepo/open-exercise-illustrations';
const normal=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const SCOPE={base:'Gesto base',position:'Posición',steps:'Gestos de la combinación',none:'Indicaciones'};
const pick=(key,kind='base',note='')=>({key,kind,note});
const parts=(keys,note='')=>keys.map((key,i)=>pick(key,'steps',i===0?note:''));
const noSpecific='Sin ilustración de esta variante; sigue sus indicaciones.';
const LABELS={
 'knee-push-up':'Flexión con rodillas apoyadas','incline-push-up':'Flexión con manos elevadas','decline-push-up':'Flexión con pies elevados','diamond-push-up':'Flexión con manos próximas','wide-push-up':'Flexión con manos separadas','push-up':'Flexión en suelo','wall-push-up':'Flexión en pared',
 'dumbbell-chest-press':'Press de pecho en banco','dumbbell-floor-press':'Press de pecho en suelo','incline-dumbbell-press':'Press inclinado con mancuernas','barbell-split-squat':'Sentadilla dividida con barra','bulgarian-split-squat':'Sentadilla búlgara',
 'dumbbell-row':'Remo unilateral con apoyo','chest-supported-dumbbell-row':'Remo con pecho apoyado','bent-over-row':'Remo inclinado con barra','band-row':'Remo sentado con banda','band-pallof-press':'Pallof de pie con banda','pallof-press':'Pallof de pie con polea',
 'kettlebell-sumo-deadlift':'Peso muerto sumo con kettlebell','glute-bridge':'Puente en suelo','glute-bridge-march':'Puente con marcha','bodyweight-hip-thrust':'Hip thrust sin carga','dumbbell-hip-thrust':'Hip thrust con mancuerna',
 'step-ups':'Subida al step','lateral-step-up':'Subida lateral al step','step-down':'Bajada de step','calf-raises':'Elevación de talones','marching-in-place':'Marcha en el sitio',
 'band-chest-press':'Empuje de pie con banda','dumbbell-shoulder-press':'Press de hombro sentado','band-tricep-pushdown':'Extensión de codo con banda','tricep-pushdowns':'Extensión de codo en polea alta','machine-triceps-extension':'Extensión de tríceps en máquina',
 'bodyweight-squat':'Sentadilla sin carga','kettlebell-goblet-squat':'Sentadilla en copa con kettlebell','goblet-squat':'Sentadilla en copa con mancuerna','dumbbell-squat':'Sentadilla con mancuernas a los lados','dumbbell-thruster':'Sentadilla y press con mancuernas',
 'seated-knee-tuck':'Recogida de rodillas sentado','shadow-boxing':'Boxeo de sombra','squat-thrust':'Paso atrás a plancha y regreso','knee-plank':'Plancha de antebrazos con rodillas','plank':'Plancha de antebrazos','bear-plank':'Apoyo de oso',
 'band-lateral-walk':'Paso lateral con minibanda','standing-hip-abduction':'Abducción de pie','side-lying-leg-raise':'Abducción tumbado de lado','clamshells':'Almeja','shoulder-blade-squeezes':'Retracción escapular',
 'standing-hamstring-curl':'Flexión de rodilla de pie','seated-leg-curl':'Curl femoral sentado en máquina','leg-curl':'Curl femoral tumbado en máquina','standing-knee-drive':'Elevación de rodilla de pie',
 'medicine-ball-chest-pass':'Pase de balón desde el pecho','medicine-ball-slam':'Slam de balón','cat-cow':'Movilidad de columna a cuatro apoyos','figure-four-stretch':'Estiramiento de cadera en cuatro','ankle-rocks':'Avance de rodilla sobre el pie','arm-circles':'Círculos de brazos'
};

// A specific movement and setup must match. A broad muscle group or a word
// such as "talón", "banco" or "apoyo" is never enough to pick an image.
function movement(e){
 const n=normal(e.name),f=normal(e.family),m=new Set(e.equipment||[]),has=key=>m.has(key);
 if(/multipower/.test(n))m.add('multipower');
 if(/hexagonal/.test(n))m.add('hexagonal');
 let p=e.pattern;
 const seated=/\bsentad[oa]\b/.test(n)||e.position==='sentado';
 const floor=['suelo','tumbado'].includes(e.position)||/tumbad[oa]|en suelo|en supino/.test(n);
 const low=/semiarrodill|de rodillas/.test(n);
 if(p==='triceps'&&/flexion|press cerrado/.test(n))p='empuje';
 if(p==='hombro'&&/press de hombro/.test(n))p='empuje';
 if(p==='respiracion')return null;
 if(p==='movilidad'){
  if(/muneca|pulgar|dedos|cuello|cabeza|antebrazo/.test(n)&&!/pectoral|pecho/.test(n))return null;
  if(/tobillo.*(?:sobre muslo|apoyado)|cadera.*(?:tobillo|sobre muslo)/.test(n))return seated?null:pick('figure-four-stretch');
  if(/flexor de cadera/.test(n))return pick('kneeling-hip-flexor-stretch','base','Estiramiento en apoyo de una rodilla; ajusta el apoyo indicado.');
  if(/cuatro apoyos|cuadruped|columna/.test(n))return /balanceo/.test(n)?pick('quadruped-position','position','Lleva la cadera atrás y vuelve desde este apoyo.'):pick('cat-cow');
  if(/gemelo.*pared|pantorrilla/.test(n))return pick('wall-calf-stretch');
  if(/avance de rodilla|tobillo.*pared/.test(n))return pick('ankle-rocks','base','La figura muestra el avance del tobillo; mantén el apoyo de la ficha.');
  if(/tobillo/.test(n))return seated?null:pick('ankle-circles');
  if(/toracic|giro.*pecho/.test(n))return seated?pick('seated-spinal-twist'):null;
  if(/rodilla al pecho/.test(n))return pick('knees-to-chest');
  if(/flexion y extension.*rodilla|extension.*rodilla/.test(n))return seated?pick('seated-knee-extension'):null;
  if(/flexion.*rodilla/.test(n))return pick('standing-hamstring-curl');
  if(/isquio/.test(n))return pick(seated?'seated-hamstring-stretch':'standing-hamstring-stretch');
  if(/pectoral|pecho/.test(n))return /pared/.test(n)?pick('doorway-chest-stretch'):null;
  if(/retraccion|protraccion|escapul/.test(n))return /desliz/.test(n)?(seated?null:pick('wall-slides')):seated?null:pick('shoulder-blade-squeezes');
  if(/hombro/.test(n))return /elevacion|descenso|sentado/.test(n)?null:pick('arm-circles','base','La figura muestra círculos amplios de brazos; usa el recorrido suave de la ficha.');
  if(/separacion.*pierna|abduccion|apertura de cadera de pie/.test(n))return pick('standing-hip-abduction');
  if(/bisagra/.test(n))return pick('bodyweight-good-mornings');
  return null;
 }
 if(p==='rodilla'){
  if(/^(?:bajada|descenso)|step.down/.test(n)&&/step|escalon/.test(n))return pick('step-down');
  if(/dividida|split|zancada estatica|posicion de zancada/.test(n)&&!/bulgara|pie trasero (?:en|elevad)/.test(n)){
   if(/delantero.*(?:elevad|step)|estatica elevada|dividida elevada/.test(n))return null;
   if(/transferencia/.test(n))return pick('split-squat-position','position','Transfiere el peso con ambos pies fijos; no des una zancada.');
   return has('barra')?pick('barbell-split-squat'):has('multipower')?pick('smith-machine-lunge'):pick(has('kettlebell')?'goblet-split-squat-position':has('mancuernas')?'dumbbell-split-squat-position':'split-squat-position','position','Pies separados delante y detrás, talón trasero elevado; flexiona ambas rodillas sin dar un paso.');
  }
  if(/bulgara|pie trasero (?:en|elevad)/.test(n)||f==='bulgara')return has('multipower')?null:pick('bulgarian-split-squat');
  if(/zancad/.test(n))return pick(/\blateral\b/.test(n)?'lateral-lunge':has('barra')?(/atras/.test(n)?'barbell-reverse-lunge':'barbell-lunge'):has('mancuernas')?(/atras/.test(n)?'dumbbell-reverse-lunge':'dumbbell-lunge'):has('kettlebell')?'kettlebell-goblet-lunge':'reverse-lunge');
  if(/step|subida|escalon/.test(n)&&!/^sentadilla/.test(n))return pick(/\blateral\b/.test(n)?'lateral-step-up':has('mancuernas')?'dumbbell-step-up':has('barra')?'barbell-step-up':'step-ups');
  if(/prensa/.test(n))return pick(/una pierna|unilateral/.test(n)?'single-leg-leg-press':/sentad[oa]\b/.test(n)?'seated-leg-press':'leg-press');
  if(/extension.*rodilla/.test(n))return has('sala')?pick('leg-extension'):has('banda')?null:pick('seated-knee-extension');
  if(/hack/.test(n))return pick('hack-squat');
  if(/pendular/.test(n))return pick('pendulum-squat');
  if(/patinador/.test(n))return null;
  if(/isometrica.*pared|sentadilla.*pared/.test(n))return pick('wall-sit');
  if(/una pierna.*banco|unilateral.*banco/.test(n))return null;
  if(/pistol|una pierna|unilateral/.test(n))return pick('pistol-squat');
  if(/sentadilla.*\blateral\b|cossack/.test(n))return pick('cossack-squat');
  if(has('trx'))return pick('suspension-assisted-squat');
  if(has('multipower'))return pick('smith-machine-squat');
  if(has('hexagonal'))return null;
  if(/sumo/.test(n))return pick('sumo-squat');
  if(/sentarse|sentadilla.*(?:banco|cajon)/.test(n))return pick('box-squat');
  if(has('barra'))return pick(/frontal/.test(n)?'front-squat':'squat');
  if(/sentadilla/.test(n))return pick(has('kettlebell')?'kettlebell-goblet-squat':has('mancuernas')?(/rack|frontal/.test(n)?'dumbbell-thruster-bottom':/copa|pecho|goblet/.test(n)?'goblet-squat':'dumbbell-squat'):has('banda')?'band-squat':'bodyweight-squat',/rack|frontal/.test(n)&&has('mancuernas')?'position':'base');
  return null;
 }
 if(p==='cadera'){
  if(/hip thrust/.test(n)||f==='hipthrust')return has('sala')?null:pick(has('multipower')?'smith-machine-hip-thrust':has('barra')?'hip-thrusts':has('mancuernas')?'dumbbell-hip-thrust':'bodyweight-hip-thrust');
  if(/puente|glute bridge/.test(n))return pick(/retirada.*pie|descarga.*pie/.test(n)?'glute-bridge-march':/unilateral|una pierna/.test(n)?'single-leg-glute-bridge':has('barra')?'barbell-glute-bridge':has('banda')?'banded-glute-bridge':'glute-bridge');
  if(/pull.through/.test(n))return has('polea')?pick('cable-pull-through'):null;
  if(/aduccion/.test(n))return has('sala')?pick('hip-adduction-machine'):null;
  if(/extension.*cadera/.test(n))return pick(has('sala')?'machine-glute-kickback':has('polea')?'cable-kickback':floor?'donkey-kicks':has('banda')?'band-glute-kickback':null);
  if(/swing/.test(n))return pick('kettlebell-swing');
  if(/cargada|clean/.test(n))return has('kettlebell')?pick('kettlebell-clean'):pick('dumbbell-front-rack-carry','position','Posición de recepción; sigue la secuencia de cargada de la ficha.');
  if(/buenos dias/.test(n))return has('multipower')?null:pick(has('barra')?'good-morning':'bodyweight-good-mornings');
  if(/peso muerto.*maleta/.test(n))return pick('suitcase-carry','position','Posición final de la carga a un lado; realiza la elevación de la ficha.');
  if(has('hexagonal'))return pick('trap-bar-deadlift');
  if(has('multipower'))return pick('smith-machine-romanian-deadlift');
  if(/rumano|bisagra|peso muerto/.test(n)){
   if(/unilateral|una pierna/.test(n))return has('mancuernas')?pick('single-leg-romanian-deadlift'):null;
   if(/sumo/.test(n))return pick(has('kettlebell')?'kettlebell-sumo-deadlift':'sumo-deadlift');
   if(has('barra'))return pick(/soportes|elevad/.test(n)&&!/rumano/.test(n)?'rack-pull':/rumano|bisagra/.test(n)?'romanian-deadlift':'deadlift');
   if(has('kettlebell'))return pick(/rumano|bisagra|escalonado/.test(n)?'kettlebell-romanian-deadlift':'kettlebell-deadlift');
   if(has('mancuernas'))return pick(/rumano|bisagra/.test(n)?'dumbbell-romanian-deadlift':'dumbbell-deadlift');
   return pick(has('banda')?'band-deadlift':'bodyweight-good-mornings');
  }
  return null;
 }
 if(p==='empuje'){
  if(/flexion|push.up/.test(n)){
   if(/pared/.test(n))return pick('wall-push-up');
   if(/rodillas/.test(n))return pick('knee-push-up','base',/manos proximas|cerrad/.test(n)?'Variante: manos próximas; la imagen muestra la base de rodillas.':'');
   if(/pies elevad|declinad/.test(n)||f==='flexiondeclinada')return pick('decline-push-up');
   if(/inclinad|manos elevad|manos.*(?:banco|step)|en banco|barra fija/.test(n))return pick('incline-push-up');
   return pick(/manos proximas|cerrad|diamante/.test(n)?'diamond-push-up':/manos.*(?:separad|ampli)|agarre amplio/.test(n)?'wide-push-up':'push-up');
  }
  if(/fondos/.test(n))return pick(has('banco')?'bench-dip':'dips');
  if(/apertura/.test(n))return pick(has('sala')?'pec-deck':has('polea')?'cable-crossover':/inclinad/.test(n)?'incline-dumbbell-fly':'dumbbell-fly');
  if(/thruster/.test(n))return pick(has('barra')?'thruster':'dumbbell-thruster');
  if(/hombro|vertical|militar|push press/.test(n)||['vertical','pressvertical'].includes(f))return pick(has('multipower')?'smith-machine-overhead-press':has('sala')?'shoulder-press-machine':has('banda')?'band-overhead-press':has('kettlebell')?'kettlebell-press':has('barra')?'overhead-press':/push press/.test(n)?'dumbbell-push-press':seated?'dumbbell-shoulder-press':'standing-dumbbell-press-top',!seated&&has('mancuernas')&&!/push press/.test(n)?'position':'base');
  if(/press|empuje/.test(n)){
   if(has('sala'))return pick(/inclinad/.test(n)?'plate-loaded-incline-chest-press':'chest-press-machine');
   if(has('multipower'))return pick(/inclinad/.test(n)?'smith-machine-incline-press':'smith-machine-bench-press');
   if(has('banda'))return seated||low?null:pick('band-chest-press');
   if(has('polea'))return seated?null:pick('standing-cable-chest-press');
   if(has('barra'))return pick(/suelo/.test(n)?'barbell-floor-press':/inclinad/.test(n)?'incline-bench-press':/cerrad/.test(n)?'close-grip-bench-press':'bench-press');
   if(has('mancuernas'))return pick(/suelo/.test(n)||e.position==='suelo'?'dumbbell-floor-press':/inclinad/.test(n)?'incline-dumbbell-press':'dumbbell-chest-press');
  }
  return null;
 }
 if(p==='tiron'){
  if(/remo renegado|remo.*plancha/.test(n))return pick('renegade-row');
  if(/remo.*oso/.test(n))return pick('bear-plank','position','Rema desde este apoyo sin estirar las piernas.');
  if(/face pull/.test(n)||f==='facepull')return has('banda')?null:pick('face-pulls');
  if(/apertura.*banda/.test(n))return pick('band-pull-apart');
  if(/^apertura|pajaro/.test(n))return seated?null:pick('rear-delt-fly');
  if(/dominada/.test(n))return pick(/supin/.test(n)?'chin-up':'pull-up');
  if(/jalon/.test(n))return /libre|sin carga/.test(n)||f==='jalonlibre'?null:/brazos rectos/.test(n)||f==='jalonrecto'?(has('polea')?pick('straight-arm-pulldown'):null):/media altura|cruzado/.test(n)?null:has('banda')?(low?pick('band-lat-pulldown'):null):pick('lat-pulldown');
  if(/remo/.test(n)){
   if(/pecho apoyado|apoyando el pecho/.test(n))return has('sala')?pick('machine-row'):pick('chest-supported-dumbbell-row');
   if(/invertido/.test(n))return pick(/pies elevad/.test(n)?'feet-elevated-inverted-row':has('trx')?'suspension-row':'inverted-row');
   if(has('trx'))return pick('suspension-row');
   if(has('sala'))return pick('machine-row');
   if(has('multipower'))return pick('smith-machine-bent-over-row');
   if(has('polea'))return pick(/unilateral|una mano/.test(n)?'single-arm-cable-row':/de pie/.test(n)?null:'seated-cable-row');
   if(has('banda'))return seated?pick('band-row'):null;
   if(has('landmine'))return pick(/meadows|unilateral/.test(n)?'meadows-row':'t-bar-row');
   if(has('barra'))return pick(/pendlay/.test(n)?'pendlay-row':/supin/.test(n)?'reverse-grip-barbell-row':'bent-over-row');
   if(has('mancuernas'))return /dos mancuernas|bilateral/.test(n)?null:has('banco')||/apoyo|apoyad/.test(n)?pick('dumbbell-row'):null;
   if(has('kettlebell'))return /dos|dos manos/.test(n)?null:pick('kettlebell-row');
   return null;
  }
  if(/retraccion|escapul/.test(n))return seated?null:pick('shoulder-blade-squeezes');
  return null;
 }
 if(p==='biceps')return /autorresistencia/.test(n)?null:pick(has('sala')?'machine-preacher-curl':has('polea')?(/martillo/.test(n)?'rope-hammer-curl':'cable-curl'):has('banda')?(seated?null:'band-bicep-curl'):has('barra')?'barbell-curl':has('disco')?null:/concentrado/.test(n)?'concentration-curl':/martillo/.test(n)?'hammer-curls':/inclinad/.test(n)?'incline-dumbbell-curl':seated?'seated-dumbbell-curl':/alterno/.test(n)?'alternating-dumbbell-curl':'biceps-curl');
 if(p==='triceps'){
  if(has('sala'))return pick('machine-triceps-extension');
  if(/fondos/.test(n))return pick(has('banco')?'bench-dip':'dips');
  if(/sobre cabeza|sobre la cabeza|por encima/.test(n))return seated?null:pick(has('polea')?'cable-overhead-triceps-extension':'overhead-triceps-extension');
  if(/patada/.test(n))return seated?null:pick('dumbbell-kickback');
  if(/tumbado|suelo|frances/.test(n))return floor?pick('floor-press-top','position','Desde brazos extendidos, flexiona y extiende solo los codos; no hagas un press de pecho.'):pick('dumbbell-skull-crusher');
  if(has('polea'))return pick('tricep-pushdowns');
  return has('banda')?pick('band-tricep-pushdown'):null;
 }
 if(p==='hombro'){
  if(/desliz/.test(n))return pick('wall-slides');
  if(/flexion escapular/.test(n))return pick('incline-high-plank','position','Con los codos extendidos, mueve solo las escápulas.');
  if(/externa/.test(n))return pick('band-external-rotation');
  if(/retraccion/.test(n))return seated?null:pick('shoulder-blade-squeezes');
  if(/apertura.*banda/.test(n))return pick('band-pull-apart');
  if(/posterior|pajaro/.test(n))return has('sala')||seated?null:pick('rear-delt-fly');
  if(/frontal/.test(n))return has('banda')?null:pick(has('disco')?'plate-front-raise':'front-raises');
  if(/lateral/.test(n))return has('sala')?pick('machine-lateral-raise'):seated?null:pick(has('banda')?'band-lateral-raise':has('polea')?'cable-lateral-raise':'lateral-raises');
  return null;
 }
 if(p==='flexionrodilla'){
  if(/presion.*talon/.test(n))return /step/.test(n)?null:pick('supine-knees-bent','position','Presiona los talones sin mover las rodillas ni levantar la pelvis.');
  if(has('sala'))return pick(seated?'seated-leg-curl':/de pie/.test(n)?'standing-leg-curl-machine':'leg-curl');
  if(has('fitball'))return pick('stability-ball-hamstring-curl');
  if(seated)return null;
  return pick(has('banda')&&floor?'band-lying-leg-curl':/desliz/.test(n)?'sliding-hamstring-curl':'standing-hamstring-curl');
 }
 if(p==='abduccion')return has('sala')?pick('hip-abduction-machine'):seated||/desde banco|isometrica.*pared/.test(n)?null:pick(floor?(/clam|almeja/.test(n)?'clamshells':'side-lying-leg-raise'):has('polea')?'standing-cable-hip-abduction':/paso/.test(n)&&has('minibanda')?'band-lateral-walk':'standing-hip-abduction');
 if(p==='gemelo')return pick(seated?'seated-calf-raise':/unilateral|una pierna/.test(n)?'single-leg-calf-raise':has('mancuernas')?'dumbbell-calf-raise':'calf-raises');
 if(['antirotacion','antiextension','antilateral','flexiontronco'].includes(p)){
  if(/pallof/.test(n))return seated||low?null:pick(has('polea')?'pallof-press':'band-pallof-press');
  if(/dead bug/.test(n))return pick('dead-bug');
  if(/bird dog/.test(n))return pick('bird-dog');
  if(/oso|bear|elevacion.*rodillas.*cuadrupedia/.test(n))return pick('bear-plank');
  if(/cuatro apoyos/.test(n))return pick('quadruped-position','position','Mantén cuatro apoyos y realiza el cambio de peso de la ficha.');
  if(/plancha lateral/.test(n))return /inclinad|banco/.test(n)?null:pick(/rodillas/.test(n)?'knee-side-plank':/elevacion.*cadera|cadera.*eleva/.test(n)?'side-plank-hip-dip':'side-plank');
  if(/plancha/.test(n)){
   if(/pared/.test(n))return pick('wall-high-plank','position');
   if(/inclinad|banco/.test(n))return /antebrazo/.test(n)?null:pick('incline-high-plank','position');
   return pick(/antebrazos a manos|manos a antebrazos/.test(n)?'plank-up-down':/hombro/.test(n)?'plank-shoulder-tap':/rodillas/.test(n)?(/alta|manos/.test(n)?'knee-high-plank':'knee-plank'):/jack/.test(n)?'plank-jack':/alta|manos/.test(n)?'high-plank':'plank');
  }
  if(/mountain|escalador/.test(n))return pick('mountain-climbers');
  if(/hollow/.test(n))return pick(/rock/.test(n)?'hollow-body-rock':'hollow-body-hold');
  if(/crunch inverso|pelvis.*(?:supino|rodillas flexionadas)/.test(n))return pick('reverse-crunch');
  if(/crunch|encogimiento/.test(n))return pick('crunches');
  if(/maquina abdominal/.test(n))return pick('machine-abdominal-crunch');
  if(/sit.up|incorporacion/.test(n))return pick('sit-up');
  if(/recogida.*rodillas.*sentado|equilibrio sentado/.test(n))return pick('seated-knee-tuck');
  if(/russian|giro.*sentado/.test(n))return pick('russian-twists');
  if(/puente de cadera/.test(n))return pick('glute-bridge-march');
  if(/presion frontal de banda/.test(n))return pick('band-press-hold','position');
  if(/sosten.*rack|marcha.*carga frontal/.test(n))return has('mancuernas')?pick('dumbbell-front-rack-carry'):null;
  if(/sujecion lateral|sosten.*junto al cuerpo|carga de maleta|carga unilateral|sosten lateral/.test(n))return seated||has('disco')?null:pick('suitcase-carry','position','Sostén lateral; realiza los apoyos indicados en la ficha.');
  if(/talon|marcha supina|bajada alterna de pie|mano y rodilla en supino/.test(n))return pick('supine-knees-bent','position','Posición de partida; realiza el recorrido indicado sin cambiar el apoyo lumbar.');
  return null;
 }
 if(p==='locomocion'){
  if(seated)return null;
  if(/cinta/.test(n))return pick('treadmill-incline-walk');
  if(/bicicleta/.test(n))return pick('stationary-bike');
  if(/eliptica/.test(n))return pick('elliptical');
  if(/ergometro/.test(n))return pick('rowing-machine');
  if(/comba/.test(n))return /sin salto|simulada|por pasos|paso alterno/.test(n)?null:pick('jump-rope');
  if(/patinador|skater/.test(n))return /sin salto|por pasos|paso de patinador/.test(n)?pick('skater-position','position','Desplázate por pasos, sin saltar.'):pick('skater-jump');
  if(/toque|toques/.test(n)&&/step|cajon/.test(n)&&!/subida|subir/.test(n))return pick('step-tap-position','position','Toca el step y vuelve al suelo sin subir todo el cuerpo.');
  if(/step|cajon/.test(n))return pick(/\blateral\b/.test(n)?'lateral-step-up':'step-ups');
  if(/talones.*(?:atras|gluteos)|talon atras/.test(n))return pick('butt-kicks');
  if(/talon|punta|linea|esquiador|tandem/.test(n))return null;
  if(/rodillas altas/.test(n))return pick('high-knees');
  if(/marcha|rodilla/.test(n))return pick('marching-in-place');
  if(/paso lateral|pasos laterales|desplazamiento lateral|apertura|step.jack/.test(n))return pick('step-jack','base','Referencia de apoyos laterales; mantén los brazos a la altura indicada en la ficha.');
  return null;
 }
 if(p==='global'){
  if(/burpee|sprawl/.test(n))return /pared/.test(n)?pick('wall-high-plank','position','Apoyo final del burpee; entra y sal por pasos según la ficha.'):/banco|inclinad/.test(n)?pick('incline-high-plank','position','Apoyo elevado del burpee; entra y sal por pasos según la ficha.'):pick('squat-thrust','base','Realiza el regreso por pasos y añade solo los gestos indicados en la ficha.');
  if(/boxeo|jab|golpe/.test(n))return seated?null:/sentadilla/.test(n)?parts(['bodyweight-squat','shadow-boxing']):pick('shadow-boxing','base','La figura muestra los golpes rectos; añade los pasos y cambios indicados.');
  if(/skater|patinador/.test(n))return pick('skater-position','position','Pasa entre apoyos por pasos, sin salto.');
  if(/comba/.test(n))return pick('jump-rope');
  if(/pase.*balon/.test(n))return pick('medicine-ball-chest-pass');
  if(/sentarse|sentadilla/.test(n)){
   const squat=/sentarse/.test(n)?'box-squat':'bodyweight-squat';
   return /talon/.test(n)?parts([squat,'calf-raises']):pick(squat,'base','La figura muestra la sentadilla; añade únicamente la carga y los gestos de la ficha.');
  }
  if(/flexion.*pared/.test(n))return parts(['wall-push-up','marching-in-place']);
  if(/bisagra/.test(n))return has('mancuernas')?pick('dumbbell-romanian-deadlift','base','La figura muestra la bisagra; el remo se describe en la ficha.'):pick('bodyweight-good-mornings');
  if(/elevacion de talones/.test(n))return pick('calf-raises');
  if(/marcha.*banco/.test(n))return pick('incline-high-plank','position','Mantén los brazos extendidos y alterna los pies desde este apoyo.');
  if(/toque.*(?:step|banco)/.test(n))return pick('step-tap-position','position','Posición de toque; sigue el resto de la secuencia de la ficha.');
  if(/step jack/.test(n))return pick('step-jack','base','Referencia de apoyos; usa la altura de brazos indicada.');
  if(/marcha/.test(n))return /curl/.test(n)&&has('mancuernas')?parts(['marching-in-place','biceps-curl']):pick('marching-in-place','base','La figura muestra la marcha; añade los gestos indicados en la ficha.');
  return null;
 }
 return null;
}

export function exerciseVisualReference(e){
 if(!e)return {kind:'none',label:SCOPE.none,note:noSpecific,visuals:[]};
 const audited=VISUAL_COMBINATIONS[e.id];
 const setupMatches=audited&&e.name===audited.name&&e.pattern===audited.pattern&&e.position===audited.position&&e.cue===audited.cue&&JSON.stringify(e.equipment||[])===JSON.stringify(audited.equipment);
 const part=setupMatches?null:movement(e);
 const selected=setupMatches?parts(audited.keys,audited.note):Array.isArray(part)?part:part?[part]:[];
 const seen=new Set(),visuals=selected.filter(item=>item.key&&VISUAL_CATALOG[item.key]&&!seen.has(item.key)&&seen.add(item.key)).map(item=>({...VISUAL_CATALOG[item.key],...item,label:LABELS[item.key]||VISUAL_CATALOG[item.key].label}));
 const kind=visuals.length?(visuals.some(v=>v.kind==='steps')?'steps':visuals[0].kind):'none';
 return {kind,label:SCOPE[kind],note:visuals.length?visuals.map(v=>v.note).filter(Boolean).join(' '):noSpecific,visuals};
}
export const exerciseVisuals=e=>exerciseVisualReference(e).visuals;
export function visualStyle(visual){
 const x=visual.index%ATLAS_COLUMNS,y=Math.floor(visual.index/ATLAS_COLUMNS);
 return `--visual-width:${ATLAS_COLUMNS*100}%;--visual-height:${ATLAS_ROWS*100}%;--visual-x:${100*x/(ATLAS_COLUMNS-1)}%;--visual-y:${100*y/(ATLAS_ROWS-1)}%`;
}
