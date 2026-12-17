import {ATLAS_COLUMNS,ATLAS_ROWS,VISUAL_CATALOG} from './exercise-atlas.js?v=ciclos-exactos';
export {ATLAS_COLUMNS,ATLAS_ROWS,VISUAL_CATALOG};
export const ATLAS_URL=new URL('./exercise-atlas.jpg',import.meta.url).href;
export const IMAGE_SOURCE='https://github.com/hitmanrepo/open-exercise-illustrations';

const byFamily={
 cardiomarcha:'marching-in-place',cardiolateral:'step-jack',cardiocajon:'step-ups',
 cardioconos:'marching-in-place',cardioesqui:'reverse-lunge',cardiolinea:'step-jack',
 cardiocomba:'jump-rope',cardioboxeo:'shadow-boxing',cardioskaters:'skater-jump',
 cardioburpee:'squat-thrust',cardiojack:'step-jack',cardioalcance:'standing-knee-drive',
 cardiobalon:'medicine-ball-chest-pass',cardiocarga:'dumbbell-front-rack-carry',
 sentadilla:'bodyweight-squat',goblet:'kettlebell-goblet-squat',zancada:'reverse-lunge',
 bulgara:'bulgarian-split-squat',prensa:'leg-press',extensionrodilla:'leg-extension',
 hipthrust:'hip-thrusts',puente:'glute-bridge',rumano:'dumbbell-romanian-deadlift',
 facepull:'band-pull-apart',aperturaposterior:'rear-delt-fly',escapular:'shoulder-blade-squeezes',
 apertura:'dumbbell-fly',jalon:'lat-pulldown',dominadas:'lat-pulldown',
 femoral:'standing-hamstring-curl',talonpunta:'calf-raises'
};
function movementReference(exercise){
  const name=exercise.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const material=new Set(exercise.equipment);
  if(exercise.pattern==='respiracion')return null;
  if(exercise.pattern==='movilidad'){
    if(/cadera|pierna/.test(name))return 'standing-hip-abduction';
    if(/tobillo/.test(name))return 'ankle-circles';
    if(/hombro|brazo/.test(name))return 'arm-circles';
    if(/columna|torac/.test(name))return 'thoracic-rotations';
    return null;
  }
  if(/isometrica.*pared|sentadilla.*pared/.test(name))return 'wall-sit';
  if(/elevacion frontal/.test(name))return 'front-raises';
  if(/apertura.*banda/.test(name))return 'band-pull-apart';
  if(/pallof/.test(name))return 'band-pallof-press';
  if(/peso muerto.*sumo/.test(name)&&material.has('kettlebell'))return 'kettlebell-sumo-deadlift';
  if(/burpee|sprawl/.test(name))return /banco|cajon|inclinad/.test(name)?'incline-push-up':'squat-thrust';
  if(/thruster/.test(name))return material.has('barra')?'thruster':'dumbbell-thruster';
  if(/swing/.test(name))return 'kettlebell-swing';
  if(/plancha lateral/.test(name))return 'side-plank';
  if(/plancha/.test(name))return /banco/.test(name)?'incline-push-up':/rodillas/.test(name)?'knee-plank':'plank';
  if(/dead bug/.test(name))return 'dead-bug';
  if(/bird dog|cuadruped/.test(name))return 'bird-dog';
  if(/mountain|escalador/.test(name))return 'mountain-climbers';
  if(/sentarse|sentadilla.*banco/.test(name))return 'box-squat';
  if(/sentadilla.*later|cossack/.test(name))return 'cossack-squat';
  if(/bulgara/.test(name))return 'bulgarian-split-squat';
  if(/zancad/.test(name))return material.has('mancuernas')?'dumbbell-lunge':'reverse-lunge';
  if(/step|cajon|escalon/.test(name))return material.has('mancuernas')?'dumbbell-step-up':'step-ups';
  if(/flexion.*pared/.test(name))return 'wall-push-up';
  if(/flexion.*banco|flexion inclinada/.test(name))return 'incline-push-up';
  if(/flexion/.test(name)&&exercise.pattern==='empuje')return /rodillas/.test(name)?'knee-push-up':'push-up';
  if(/gemelo|talon|soleo/.test(name))return /sentado/.test(name)?'seated-calf-raise':'calf-raises';
  if(/rotacion externa/.test(name))return 'band-external-rotation';
  if(/remo renegado/.test(name))return 'renegade-row';
  if(/puente|glute bridge/.test(name))return /unilateral|una pierna/.test(name)?'single-leg-glute-bridge':'glute-bridge';
  if(/hip thrust/.test(name))return material.has('mancuernas')?'dumbbell-hip-thrust':'hip-thrusts';
  if(/isquio|femoral|curl.*pierna/.test(name))return material.has('sala')?(/sentado/.test(name)?'seated-leg-curl':'leg-curl'):'standing-hamstring-curl';
  if(/jalon/.test(name))return material.has('banda')?'band-lat-pulldown':'lat-pulldown';
  if(byFamily[exercise.family])return byFamily[exercise.family];
  const defaults={
    rodilla:material.has('kettlebell')?'kettlebell-goblet-squat':material.has('mancuernas')?'dumbbell-squat':material.has('barra')?'front-squat':'bodyweight-squat',
    cadera:material.has('kettlebell')?'kettlebell-romanian-deadlift':material.has('mancuernas')?'dumbbell-romanian-deadlift':material.has('barra')?'romanian-deadlift':'bodyweight-good-mornings',
    empuje:material.has('banda')?'band-chest-press':material.has('mancuernas')?(exercise.position==='tumbado'?'dumbbell-floor-press':'dumbbell-chest-press'):exercise.position==='suelo'?'push-up':'wall-push-up',
    tiron:material.has('banda')?'band-row':material.has('trx')?'suspension-row':material.has('mancuernas')?'dumbbell-row':material.has('barra')?'bent-over-row':'shoulder-blade-squeezes',
    antirotacion:material.has('banda')?'band-pallof-press':'bird-dog',antiextension:'dead-bug',antilateral:'side-plank',
    locomocion:'marching-in-place',global:null,movilidad:null,respiracion:null,
    biceps:material.has('banda')?'band-bicep-curl':'biceps-curl',triceps:material.has('banda')?'band-tricep-pushdown':'dumbbell-kickback',
    hombro:material.has('mancuernas')?'lateral-raises':'arm-circles',flexionrodilla:'standing-hamstring-curl',
    abduccion:material.has('minibanda')?'band-lateral-walk':'standing-hip-abduction',gemelo:'calf-raises',flexiontronco:'crunches'
  };
  return defaults[exercise.pattern];
}
export function exerciseVisuals(exercise){
  if(!exercise)return [];
  let keys=exercise.visualKeys?.length?exercise.visualKeys:[movementReference(exercise)];
  if(!keys.some(Boolean)&&exercise.components?.length){
    keys=exercise.components.slice(0,2).map(pattern=>movementReference({...exercise,pattern,components:undefined}));
  }
  return [...new Set(keys)].filter(key=>VISUAL_CATALOG[key]).map(key=>({key,...VISUAL_CATALOG[key]}));
}
export function visualStyle(visual){
  const x=visual.index%ATLAS_COLUMNS,y=Math.floor(visual.index/ATLAS_COLUMNS);
  return `--visual-width:${ATLAS_COLUMNS*100}%;--visual-height:${ATLAS_ROWS*100}%;--visual-x:${100*x/(ATLAS_COLUMNS-1)}%;--visual-y:${100*y/(ATLAS_ROWS-1)}%`;
}
