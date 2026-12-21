import {strengthPrescription} from './strength-criteria.js?v=cuatro-basicos';
import {exerciseVisualReference,exerciseVisuals,ATLAS_URL,ATLAS_COLUMNS,ATLAS_ROWS} from './exercise-visuals.js?v=imagenes-afinadas';
import {formatTime,solveTiming} from './engine.js?v=rotacion-completa';
import {CHANNELS,proposeChannels,sequenceGroups} from './metabolic.js?v=cuatro-basicos';
import {stimulationForBlock,formatRamp} from './stimulation.js?v=ciclos-exactos';
import {metabolicWorkSummary} from './session-variation.js?v=rotacion-completa';
import {EMPHASES,PROFILES} from './profiles.js?v=variantes-todos';
import {
  HYPERTROPHY_GROUPS,hypertrophyMuscleProposal,hypertrophyStimulation,
  isHypertrophyPlan,isHypertrophyWork
} from './hypertrophy.js?v=cuatro-basicos';

const range=([min,max])=>min===max?String(min):`${min}-${max}`;
const join=parts=>parts.filter(Boolean).join('  ·  ');
const count=(n,singular,plural)=>`${n} ${n===1?singular:plural}`;

function channelTable(block,database,profile,emphasis,hypertrophy){
  if(!hypertrophy){
    const {values}=proposeChannels(block,database,profile,emphasis);
    return {columns:CHANNELS,rows:[{label:'Referencia %',values:values.map(v=>v??'—')}]};
  }
  const {percentages,sensations}=hypertrophyMuscleProposal(block,database);
  const work=isHypertrophyWork(block);
  const indices=HYPERTROPHY_GROUPS.map((_,i)=>i).filter(i=>(work&&i<CHANNELS.length)||percentages[i]>0);
  if(!indices.length)return null;
  const rows=[{label:'Énfasis %',values:indices.map(i=>percentages[i])}];
  if(work)rows.push({label:'EMS /10',values:indices.map(i=>sensations[i]?.replace(/–/g,'-')??'—')});
  return {columns:indices.map(i=>HYPERTROPHY_GROUPS[i]),rows};
}

export function routineSheet(plan){
  const {blocks,database,profile='sin-definir',emphasis='equilibrado'}=plan;
  const hypertrophy=isHypertrophyPlan(plan);
  const exercises=new Map(database.map(exercise=>[exercise.id,exercise]));
  const timings=blocks.map(solveTiming);
  const invalid=timings.find(timing=>timing.error);
  if(invalid)throw new Error(invalid.error);
  const activity=metabolicWorkSummary(blocks,timings);
  return {
    title:plan.title.trim()||'Rutina EMS',
    profileNote:profile==='principiante'?'Iniciación tras familiarización':'',
    summary:join([
      hypertrophy?'Hipertrofia EMS':'EMS metabólico',
      profile!=='sin-definir'&&PROFILES[profile],
      EMPHASES[emphasis],
      `${formatTime(blocks.reduce((seconds,block)=>seconds+block.targetSeconds,0))} min`,
      !hypertrophy&&`ON intermitente ${formatTime(activity.work)}`,
      !hypertrophy&&activity.continuous>0&&`Calma continua ${formatTime(activity.continuous)}`
    ]),
    blocks:blocks.map((block,index)=>{
      const timing=timings[index];
      const {on,off,rounds,cycles,buffer,extraRest}=timing;
      const strength=hypertrophy?null:strengthPrescription(block,profile,timing);
      const voluntary=block.timingPolicy==='no-ems';
      const continuous=!voluntary&&block.phase==='recovery';
      const {hz,ems,rpe,rampUp,rampDown,program}=hypertrophy
        ? hypertrophyStimulation(block)
        : stimulationForBlock(block,profile,timing);
      const intervals=voluntary?'Sin EMS':join([
        `${hz} Hz`,continuous?`Continuo · ${on} s por intervalo`:`ON ${on} s`,`OFF ${off} s`,
        hypertrophy?count(rounds,'serie','series'):count(rounds,'vuelta','vueltas'),
        !hypertrophy&&count(cycles,'intervalo','intervalos'),
        `Rampa subida ${formatRamp(rampUp)} / bajada ${formatRamp(rampDown)}`
      ]);
      const rest=join([
        hypertrophy&&!voluntary&&rounds>1&&`Entre series ${block.restSeconds} s`,
        extraRest>0&&rounds>1&&`Pausa manual ${extraRest} s tras el OFF`,
        buffer>0&&`Pausa final sin EMS ${formatTime(buffer)}`
      ]);
      const groups=sequenceGroups(block);
      const order=!hypertrophy&&groups.length>1&&rounds>1
        ? join([block.sequence==='pairs'?'Parejas':'Minibloques',...groups.map(group=>`(${group.join('-')}) × ${rounds}`)])
        : '';
      const maxRpe=block.phase==='metabolic'&&profile!=='principiante'?' máx.':'';
      const effort=join([!voluntary&&`Sensación EMS ${range(ems)}/10`,`RPE físico ${range(rpe)}/10${maxRpe}`,strength?.repsShort,strength?.marginShort]);
      const pulse=program
        ? join(['Pulso (µs)',...program.pulseWidths.map((width,index)=>`${CHANNELS[index]} ${width}`)])
        : !hypertrophy&&!voluntary?'Comprobar ancho de pulso en Wiemspro':'';
      return {
        heading:`${String(index+1).padStart(2,'0')}   ${block.name}`,
        duration:timing.total%60===0?`${timing.total/60} min`:formatTime(timing.total),
        intervals,effort,rest,order,
        coaching:strength?.coachingPdf||'',
        progression:strength?.progressionPdf||'',
        program:program?`Wiemspro · ${program.name}`:'',
        pulse,
        exercises:block.slots.map(slot=>exercises.get(slot.exerciseId)?.name),
        visuals:block.slots.map(slot=>exerciseVisuals(exercises.get(slot.exerciseId))),
        visualKinds:block.slots.map(slot=>exerciseVisualReference(exercises.get(slot.exerciseId)).kind),
        channels:channelTable(block,database,profile,emphasis,hypertrophy)
      };
    })
  };
}

function wrap(text,font,size,width,supported){
  // Standard PDF fonts preserve Latin text. Decompose unsupported accents and
  // replace unsupported symbols so custom titles never prevent a download.
  const clean=[...text.normalize('NFC')].map(char=>{
    if(/\s/u.test(char))return ' ';
    if(supported.has(char.codePointAt(0)))return char;
    const base=char.normalize('NFKD').replace(/\p{M}/gu,'');
    return base&&[...base].every(c=>supported.has(c.codePointAt(0)))?base:'?';
  }).join('').trim();
  const fits=value=>font.widthOfTextAtSize(value,size)<=width;
  const lines=[];
  let line='';
  for(const word of clean.split(/ +/)){
    const combined=line?`${line} ${word}`:word;
    if(fits(combined)){
      line=combined;
      continue;
    }
    if(line)lines.push(line);
    line='';
    for(const char of word){
      if(!fits(line+char)){
        lines.push(line);
        line='';
      }
      line+=char;
    }
  }
  if(line)lines.push(line);
  return lines;
}

export async function renderRoutinePdf(sheet,{imageBytes}={}){
  const {PDFDocument,StandardFonts,rgb,pushGraphicsState,popGraphicsState,rectangle,clip,endPath}=await import('./pdf-lib.esm.min.js');
  const pdf=await PDFDocument.create();
  pdf.setTitle(sheet.title);pdf.setAuthor('ImpulsaFit');pdf.setLanguage('es');
  const regular=await pdf.embedFont(StandardFonts.Helvetica);
  const bold=await pdf.embedFont(StandardFonts.HelveticaBold);
  const supported=new Set(regular.getCharacterSet());
  const ink=rgb(.07,.15,.17),muted=rgb(.29,.36,.38),accent=rgb(.01,.36,.38);
  const soft=rgb(.92,.97,.97),lineColor=rgb(.8,.87,.87);
  const size=[841.89,595.28],margin=22,gap=18,columnWidth=(size[0]-margin*2-gap)/2;
  const bottom=30;
  let atlas=null;
  const hasImages=sheet.blocks.some(block=>block.visuals?.some(images=>images.length));
  if(hasImages){
    try{
      if(!imageBytes){
        const response=await fetch(ATLAS_URL,{signal:AbortSignal.timeout(10000)});
        if(!response.ok)throw Error('Imagen no disponible');
        imageBytes=await response.arrayBuffer();
      }
      atlas=await pdf.embedJpg(imageBytes);
    }catch{
      sheet.imageNotice='PDF descargado. Algunas imágenes no estaban disponibles. Vuelve a descargar con conexión.';
    }
  }
  let page,y,column=0,contentTop=0;
  const columnX=()=>margin+column*(columnWidth+gap);
  const lines=(value,font=regular,fontSize=9,width=columnWidth)=>wrap(String(value||''),font,fontSize,width,supported);
  function draw(value,x,top,{font=regular,fontSize=9,color=ink}={}){
    const clean=lines(value,font,fontSize,2000).join(' ');
    if(clean)page.drawText(clean,{x,y:top-fontSize,font,size:fontSize,color});
  }
  function newPage(){
    page=pdf.addPage(size);column=0;y=size[1]-margin;
    draw('IMPULSAFIT  /  FICHA WIEMSPRO',margin,y,{font:bold,fontSize:8,color:accent});
    y-=12;
    for(const title of lines(sheet.title,bold,15,size[0]-margin*2)){draw(title,margin,y,{font:bold,fontSize:15});y-=17;}
    for(const summary of lines(sheet.summary,regular,8.5,size[0]-margin*2)){draw(summary,margin,y,{fontSize:8.5,color:muted});y-=11;}
    if(sheet.profileNote){draw(sheet.profileNote,margin,y,{font:bold,fontSize:8.5,color:accent});y-=11;}
    contentTop=y-7;y=contentTop;
  }
  function nextColumn(){
    if(column===0){column=1;y=contentTop;}
    else newPage();
  }
  function paragraph(value,{font=regular,fontSize=8.5,color=muted}={}){
    return lines(value,font,fontSize,columnWidth-10).map(text=>({height:fontSize+2,paint:top=>draw(text,columnX()+5,top,{font,fontSize,color})}));
  }
  function blockHeading(block,continued=false){
    const label=block.heading+(continued?' (cont.)':'');
    const titles=lines(label,bold,10.5,columnWidth-60);
    const height=5+titles.length*12;
    page.drawRectangle({x:columnX(),y:y-height,width:columnWidth,height,color:soft});
    titles.forEach((text,i)=>draw(text,columnX()+5,y-2-i*12,{font:bold,fontSize:10.5}));
    draw(block.duration,columnX()+columnWidth-5-bold.widthOfTextAtSize(block.duration,9),y-3,{font:bold,fontSize:9,color:accent});
    y-=height+4;
  }
  function visual(index,x,top,width){
    const height=width*144/256,col=index%ATLAS_COLUMNS,row=Math.floor(index/ATLAS_COLUMNS);
    page.pushOperators(pushGraphicsState(),rectangle(x,top-height,width,height),clip(),endPath());
    page.drawImage(atlas,{
      x:x-col*width,y:top-height-(ATLAS_ROWS-row-1)*height,
      width:width*ATLAS_COLUMNS,height:height*ATLAS_ROWS
    });
    page.pushOperators(popGraphicsState());
  }
  function exerciseRows(block){
    const cardGap=10,cardWidth=(columnWidth-cardGap)/2;
    const rows=[];
    for(let i=0;i<block.exercises.length;i+=2){
      const cards=block.exercises.slice(i,i+2).map((name,j)=>{
        const images=atlas?(block.visuals?.[i+j]||[]).slice(0,2):[];
        const pictureWidth=images.length?65:0;
        const title=lines(`${i+j+1}. ${name}`,regular,9,cardWidth-pictureWidth-(images.length?5:0));
        const height=Math.max(images.length?38:0,title.length*10.4)+7;
        return {images,pictureWidth,title,height,kind:block.visualKinds?.[i+j]};
      });
      rows.push({height:Math.max(...cards.map(card=>card.height)),paint:top=>{
        cards.forEach((card,j)=>{
          const x=columnX()+j*(cardWidth+cardGap);
          card.images.forEach((image,k)=>visual(image.index,x+k*card.pictureWidth/card.images.length,top-1,card.pictureWidth/card.images.length));
          if(card.images.length)draw(({base:'Base',position:'Posición',steps:'Gestos'})[card.kind]||'Base',x,top-38,{fontSize:6.5,color:muted});
          const textX=x+card.pictureWidth+(card.images.length?5:0);
          card.title.forEach((text,n)=>draw(text,textX,top-n*10.4));
        });
      }});
    }
    return rows;
  }
  function channelRow(table){
    const {columns,rows}=table;
    const labels={'PIERNAS':'CUAD.','ISQUIO':'ISQ.','GLÚTEOS':'GLUT.','LUMBAR':'LUMB.','DORSAL':'DORS.','TRAPECIO':'TRAP.','ABDOM.':'ABD.','PECHO':'PECT.','BRAZO':'BRAZ.','EXTRA1':'E1','HOMBROS':'HOMB.','GEMELOS':'GEM.'};
    const labelWidth=62,cell=(columnWidth-labelWidth)/columns.length;
    return {height:(rows.length+1)*11+5,paint:top=>{
      columns.forEach((label,index)=>draw(labels[label]||label,columnX()+labelWidth+index*cell,top,{font:bold,fontSize:7.3,color:muted}));
      rows.forEach(({label,values},row)=>{
        draw(label,columnX(),top-(row+1)*11,{font:bold,fontSize:8});
        values.forEach((value,index)=>draw(value,columnX()+labelWidth+index*cell,top-(row+1)*11,{fontSize:8.5}));
      });
      page.drawLine({start:{x:columnX(),y:top+2},end:{x:columnX()+columnWidth,y:top+2},thickness:.4,color:lineColor});
    }};
  }
  newPage();
  const layouts=sheet.blocks.map(block=>{
    const rows=[
      ...paragraph(block.program,{font:bold,color:ink}),
      ...paragraph(block.intervals,{font:bold,color:ink}),
      ...paragraph(block.effort),
      ...paragraph(block.rest),
      ...paragraph(block.order),
      ...paragraph(block.coaching,{font:bold,color:ink}),
      ...paragraph(block.progression,{fontSize:8}),
      ...(block.program?paragraph(block.pulse,{fontSize:8}):[]),
      ...exerciseRows(block),
      ...(block.channels?[channelRow(block.channels)]:[])
    ];
    const headingHeight=9+lines(block.heading,bold,10.5,columnWidth-60).length*12;
    const height=headingHeight+rows.reduce((sum,row)=>sum+row.height,0)+8;
    return {block,rows,height};
  });
  // Six numbered blocks read across two columns. Independent column heights
  // keep four strength illustrations on one sheet without shrinking the text.
  const columnHeights=[0,0];
  layouts.forEach(({height},index)=>columnHeights[index%2]+=height);
  const across=layouts.length===6&&columnHeights.every(height=>height<=contentTop-bottom);
  const columnBottoms=[contentTop,contentTop];
  for(const [index,{block,rows,height}] of layouts.entries()){
    if(across){column=index%2;y=columnBottoms[column];}
    if(y-bottom<Math.min(height,contentTop-bottom))nextColumn();
    blockHeading(block);
    for(const row of rows){
      if(y-bottom<row.height){nextColumn();blockHeading(block,true);}
      row.paint(y);y-=row.height;
    }
    y-=8;
    if(across)columnBottoms[column]=y;
  }
  const pages=pdf.getPages();
  pages.forEach((current,index)=>{
    page=current;
    const note=sheet.imageNotice?'Imágenes no disponibles en esta descarga':
      'Base: gesto de referencia. Gestos: componentes. Posición: postura. Aplica la variante de la ficha. Imágenes CC0 · Open Exercise Illustrations.';
    draw(note,margin,19,{fontSize:7,color:muted});
    draw(`${index+1} / ${pages.length}`,size[0]-margin-22,19,{fontSize:8,color:muted});
  });
  return pdf.save();
}
