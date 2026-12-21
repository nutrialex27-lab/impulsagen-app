// Match the maximum supported bank size so a full tour cannot forget a record.
export const RECENT_EXERCISE_LIMIT=3000;

// A change of grip or equipment can share a movement family for rotation.
// The original catalog families are still available as search filters.
const MOVEMENT_FAMILIES={
  rodilla:[[/^(sentadilla|sumo)/,'sentadilla'],[/^(zancada|bulgara)/,'zancada'],[/^step/,'step']],
  cadera:[[/^(bisagra|rumano|pesomuerto)/,'bisagra'],[/^puente/,'puente'],[/^extension/,'extensioncadera']],
  empuje:[[/^flexion/,'flexion'],[/^(vertical|pressvertical)$/,'pressvertical'],[/^press/,'press']],
  tiron:[
    [/^remoapoyado/,'remoapoyado'],
    [/^remo(invertido|suspension)/,'remopeso'],
    [/^(remopunta|meadows)/,'remopunta'],
    [/^remo(polea|maquina)/,'remosentado'],
    [/^(remo|pendlay)/,'remo'],
    [/^jalon(?!recto)/,'jalon']
  ],
  antiextension:[[/^plancha/,'plancha'],[/^(deadbug|deslizamiento|marchasupina)/,'deadbug']],
  antilateral:[[/^(cargaunilateral|sostenlateral)/,'sostenlateral']],
  flexiontronco:[[/^crunch/,'crunch']]
};

// Compounds keep every recognizable movement so a push-up plus row also
// conflicts with a second row. Classification also covers older saved records.
const SHARED_MOVEMENTS=[
  ['sentadilla',/sentadilla|squat|goblet|thruster|wall.?ball/],
  ['zancada',/zancada|lunge|bulgara|split.?squat/],
  ['step',/step|cajon|escalon/],
  ['bisagra',/peso.?muerto|rumano|bisagra|deadlift|good.?morning/],
  ['swing',/swing/],
  ['cargada',/cargada (?:alterna|de|con|al|y)|\bclean\b|man.?maker/],
  ['remo',/remo|\brow\b|renegad/],
  ['jalon',/jalon|pulldown|dominada|pull.?up/],
  ['pressvertical',/thruster|push.?press|press.*(?:hombro|vertical|militar)|empuje.*sobre.*cabeza/],
  ['presspecho',/press (?:de |del )?(?:pecho|banca)|bench.?press|floor.?press|chest.?press/],
  ['transporte',/carry|caminata|farmer|paseo|marcha .*carg|marcha en rack|suitcase/],
  ['burpee',/burpee|sprawl/],
  ['boxeo',/boxeo|jab.?cross/],
  ['comba',/comba|jump.?rope/],
  ['skater',/skater/],
  ['plancha',/plancha|plank|bear/],
  ['escalador',/mountain.?climber|escalador/],
  ['deadbug',/dead.?bug|deslizamiento.*talon/],
  ['pallof',/pallof/],
  ['puente',/puente|hip.?thrust|glute.?bridge/],
  ['abduccion',/abduccion|monster.?walk|lateral.?walk/],
  ['gemelo',/gemelo|elevacion.*talon|calf/]
];

export function movementFamilies(exercise){
  const text=`${exercise.name||''} ${exercise.family||''}`
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const movements=SHARED_MOVEMENTS
    .filter(([family,expression])=>expression.test(text)
      &&!(family==='sentadilla'&&/bulgara|split.?squat/.test(text))
      &&!(family==='step'&&!['rodilla','global','locomocion'].includes(exercise.pattern)))
    .map(([family])=>family);
  if(['empuje','global'].includes(exercise.pattern)&&/flexion|push.?up/.test(text))movements.push('flexion');
  if(movements.length)return movements;
  const {pattern,family}=exercise;
  const match=MOVEMENT_FAMILIES[pattern]?.find(([form])=>form.test(family));
  return [`${pattern}:${match?.[1]??family}`];
}

export const rotationFamily=exercise=>movementFamilies(exercise)[0];

export function rememberExercise(block,previousId,records=null){
  if(!previousId)return;
  const older=block.recentExerciseIds??[];
  block.recentExerciseIds=[...new Set([previousId,...older])]
    .filter(id=>!records||records.has(id)).slice(0,RECENT_EXERCISE_LIMIT);
}

export function exerciseRecency(block,records){
  const exercises=new Map(),families=new Map();
  for(const [index,id] of (block.recentExerciseIds??[]).entries()){
    exercises.set(id,index);
    const exercise=records.get(id);
    if(exercise){
      const family=rotationFamily(exercise);
      if(!families.has(family))families.set(family,index);
    }
  }
  return {exercises,families};
}

// Family refinements from the former selector must not restrict automatic changes.
// Exercise records keep their own families for classification and rotation.
export function withoutSlotFamilies(blocks){
  return blocks.map(block=>({...block,slots:block.slots.map(({family,...slot})=>slot)}));
}
