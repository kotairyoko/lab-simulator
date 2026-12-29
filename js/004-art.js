
/* Original setting artwork and cel-shaded character sprites for the research game. */
(() => {
  'use strict';
  const paintCache = new Map();
  const drawSequence = new WeakMap();

  // A small architectural drawing is visible while the full room painting loads.
  function drawRoomSketch(canvas, lab) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = 650, h = 366;
    canvas.width = w; canvas.height = h;
    const rect = (x,y,rw,rh,col) => {ctx.fillStyle = col; ctx.fillRect(x,y,rw,rh);};
    function polygon(color, ...points) {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(points[0],points[1]);
      for (let i=2;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1]);
      ctx.closePath(); ctx.fill();
    }
    function windowPane(x,y,width,height) {
      rect(x-4,y-4,width+8,height+8,'#587774');
      rect(x,y,width,height,'#b9d8cb');
      polygon('#94b9a3',x,y+height*.7,x+width*.45,y+height*.39,x+width*.69,y+height*.59,x+width,y+height*.47,x+width,y+height,x,y+height);
      polygon('#759b82',x,y+height*.8,x+width*.48,y+height*.62,x+width,y+height*.73,x+width,y+height,x,y+height);
      rect(x+width/2-2,y,4,height,'#e8e1c2'); rect(x,y+height*.45,width,4,'#e8e1c2');
      rect(x-6,y+height+2,width+12,5,'#918e76');
    }
    function monitor(x,y,size) {
      rect(x,y,size,Math.round(size*.65),'#415b59');
      rect(x+3,y+3,size-6,Math.round(size*.65)-6,'#668a7f');
      rect(x+size*.42,y+size*.65,size*.16,size*.18,'#647a70');
      rect(x+size*.25,y+size*.81,size*.5,3,'#63766a');
      ctx.strokeStyle='#c5dca9';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x+4,y+size*.49);ctx.lineTo(x+size*.36,y+size*.47);
      ctx.lineTo(x+size*.40,y+size*.26);ctx.lineTo(x+size*.56,y+size*.26);ctx.lineTo(x+size*.66,y+size*.19);ctx.lineTo(x+size*.9,y+size*.21);ctx.stroke();
    }
    function desk(x,y,ww,hh) {
      polygon('#b99e74',x,y,x+ww*.84,y,x+ww,y+hh,x-ww*.13,y+hh);
      polygon('#826f56',x-ww*.13,y+hh,x+ww,y+hh,x+ww,y+hh+6,x-ww*.13,y+hh+6);
      [x-ww*.08,x+ww*.92].forEach(l=>rect(l,y+hh+6,5,hh*2.1,'#56695e'));
    }
    rect(0,0,w,h,'#f0e3c4');
    polygon('#e3dcc3',0,0,w,0,486,53,155,53);polygon('#d5d8bd',0,0,155,53,155,222,0,315);
    polygon('#d4c7aa',486,53,w,0,w,307,486,218);
    polygon('#b3aa8a',0,309,155,215,486,215,w,306,w,h,0,h);
    for(let i=0;i<10;i++){const x=i*88-80;polygon('#a79c80',319+(x-319)*.13,215,321+(x-319)*.13,215,x+7,h,x,h)}
    windowPane(24,39,109,159);windowPane(180,79,100,86);windowPane(293,79,95,86);
    polygon('#fff0bd79',0,159,101,117,201,340,111,361);polygon('#fff0bd66',173,170,216,170,370,304,262,307);
    rect(412,94,66,52,'#88998b');rect(414,96,62,47,'#f4f0da');
    ctx.strokeStyle='#b1bba2';ctx.lineWidth=1;for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(422,105+i*7);ctx.lineTo(449-i*2,105+i*7);ctx.stroke()}
    for(let i=0;i<3;i++){const yy=109+i*42;rect(530,yy+26,88,5,'#806d54');for(let j=0;j<12;j++){const height=14+((i*11+j*5)%12);rect(531+j*7,yy+26-height,5,height,['#728b78','#c78165','#bdad82','#5d7972'][(j+i)%4])}}
    desk(182,201,132,24);monitor(224,166,43);desk(362,191,99,23);monitor(395,165,35);
    desk(106,275,213,43);polygon('#f4e6bd',147,281,202,283,220,297,160,296);polygon('#e2d6ae',202,283,236,280,258,292,220,297);
    if(lab){
      rect(464,201,92,116,'#64817b');rect(471,200,75,116,'#aac0ae');rect(485,205,19,107,'#dce2cb');
      rect(458,200,100,8,'#587974');rect(475,183,67,15,'#91a99d');rect(492,162,23,18,'#546f69');rect(498,130,7,40,'#607e76');
    }else{
      desk(475,251,138,31);monitor(521,216,53);
      rect(56,274,30,4,'#75513d');rect(64,245,5,30,'#a95e47');polygon('#cb7755',47,245,65,232,79,237,83,244);
    }
  }

  const locations = {
    theory:'theory-room',
    beamRoom:'beam-room', beamLab:'beam-lab',
    macroRoom:'macro-room', macroLab:'macro-lab',
    courtyard:'courtyard',lab:'measurement-room', experiment:'measurement-room',
    measurement:'measurement-room', research:'measurement-room',
    home:'home', shop:'shop', general:'general-store', cafe:'cafe', river:'river', bowling:'bowling',
    classroom:'classroom', conferenceHall:'hotel-conference', conferenceFoyer:'hotel-foyer', lorentz:'lorentz', festival:'festival', christmas:'christmas',
    tanabata:'tanabata', moonview:'moonview'
  };
  const waitingColors = {home:'#6d596b',shop:'#ba9664',general:'#73958a',cafe:'#a27351',river:'#a7c9c7',bowling:'#b9824d',
    classroom:'#bbbda8',conferenceHall:'#977855',conferenceFoyer:'#c9b395',lorentz:'#c9b994',festival:'#bd865b',christmas:'#97765c',tanabata:'#596760',moonview:'#25364f'};
  // Fifty-two weeks starting in April. The blossoms return for graduation.
  function studentRoom(week) {
    if (week < 4 || week >= 51) return 'student-room';
    if (week < 27) return 'student-room-summer';
    if (week < 35) return 'student-room-autumn';
    return 'student-room-winter';
  }
  function scene(canvas, mode='room', week=0, lab='home') {
    if (!canvas || typeof canvas.getContext !== 'function') return;
    if (mode==='homeRoom') {mode='room';lab='home';}
    // Keep the saved place generic. Resolve only the local rooms, leaving
    // explicit destinations (including visits to another lab) untouched.
    const experiment = ['lab','experiment','measurement','research'].includes(mode);
    if (mode==='room'||experiment) {
      if (lab==='beam'||lab==='macro') mode=lab+(experiment?'Lab':'Room');
      else if (lab==='theory') mode='theory';
    }
    const isLab = experiment || mode==='beamLab' || mode==='macroLab';
    const key = locations[mode] || studentRoom(week);
    drawSequence.set(canvas,key);
    const paint = image => {
      if (drawSequence.get(canvas)!==key) return;
      const ctx = canvas.getContext('2d'); if(!ctx)return;
      canvas.width=image.naturalWidth; canvas.height=image.naturalHeight;
      ctx.imageSmoothingEnabled=false;ctx.drawImage(image,0,0);
    };
    let art = paintCache.get(key);
    if (art && art.complete && art.naturalWidth>0) {paint(art);return;}
    if (waitingColors[mode]) {
      canvas.width=640;canvas.height=360;
      const ctx=canvas.getContext('2d');
      if(ctx){ctx.fillStyle=waitingColors[mode];ctx.fillRect(0,0,640,360);}
    } else drawRoomSketch(canvas,isLab);
    if(typeof Image!=='function')return;
    if (!art) {art = new Image();paintCache.set(key,art);}
    art.addEventListener('load',()=>paint(art),{once:true});
    if (!art.src) {art.src='assets/'+key+'.webp';}
  }

  const hairstyles = {
    'ショート':'short','ボブ':'bob','ミディアム':'medium','ロング':'long','ひとつ結び':'pony',
    'アップバング':'upsweep','おだんご':'bun','三つ編み':'braid','ツインテール':'twintail'
  };
  // Some haircuts share face geometry so that the same glasses fit each expression.
  const hairLayers = {
    long:{back:'pose'}, upsweep:{eyes:'short'}, bun:{eyes:'pony'},
    braid:{eyes:'bob',back:'pose'}, twintail:{front:'bob',back:'color'}
  };
  const colors = {'黒':'black','こげ茶':'dark-brown','赤茶':'chestnut','明るい茶':'light-brown','金':'blond','青':'blue','ピンク':'pink'};
  const outfits = {
    'Tシャツ':'tee', 'パーカー':'hoodie', 'シャツ':'shirt', 'カーディガン':'cardigan',
    'ニットベスト':'vest', 'デニムジャケット':'denim', 'ボーダー長袖':'stripe',
    'ブルゾン':'blouson', 'エプロン':'apron', 'テーラードジャケット':'blazer',
    '白衣':'labcoat', 'ケーブルニット':'cableknit', 'ラガーシャツ':'rugby', 'サロペット':'overalls'
  };
  // Every recurring character has a model shared by the roster, weekly hub and dialogue.
  const cast = {
    mio: {eyeShape:'まん丸',hair:'おだんご',color:'明るい茶',outfit:'サロペット',glasses:'なし'},
    tsumugi:{eyeShape:'たれ目',hair:'ボブ',color:'黒',outfit:'シャツ',glasses:'赤縁'},
    kei: {eyeShape:'切れ長',hair:'アップバング',color:'こげ茶',outfit:'テーラードジャケット',glasses:'黒縁'},
    ritsu:{eyeShape:'たれ目',hair:'ミディアム',color:'明るい茶',outfit:'パーカー',glasses:'なし'},
    haru:{eyeShape:'まん丸',hair:'ショート',color:'赤茶',outfit:'ラガーシャツ',glasses:'なし'},
    chihiro:{eyeShape:'つり目',hair:'ミディアム',color:'黒',outfit:'デニムジャケット',glasses:'なし'},
    azusa:{hair:'ボブ',color:'赤茶',outfit:'カーディガン',glasses:'赤縁',gender:'女性'},
    rin: {eyeShape:'たれ目',hair:'ツインテール',color:'ピンク',outfit:'ボーダー長袖',glasses:'なし'},
    sora:{eyeShape:'つり目',hair:'アップバング',color:'青',outfit:'ブルゾン',glasses:'なし'},
    jun: {eyeShape:'まん丸',hair:'ショート',color:'明るい茶',outfit:'Tシャツ',glasses:'なし'},
    nagi:{eyeShape:'つり目',hair:'三つ編み',color:'こげ茶',outfit:'ケーブルニット',glasses:'黒縁'},
    ito: {eyeShape:'まん丸',hair:'ロング',color:'赤茶',outfit:'ニットベスト',glasses:'赤縁'},
    yu:  {eyeShape:'たれ目',hair:'ミディアム',color:'こげ茶',outfit:'エプロン',glasses:'なし'},
    shiori:{eyeShape:'切れ長',hair:'ひとつ結び',color:'黒',outfit:'シャツ',glasses:'黒縁'},
    gaku:{eyeShape:'つり目',hair:'ショート',color:'金',outfit:'ラガーシャツ',glasses:'なし'},
    bookManager:{hair:'ひとつ結び',color:'こげ茶',outfit:'カーディガン',glasses:'黒縁',gender:'女性'},
    cafeManager:{hair:'ショート',color:'こげ茶',outfit:'エプロン',glasses:'黒縁',gender:'男性'},
    tutorManager:{hair:'ショート',color:'こげ茶',outfit:'テーラードジャケット',glasses:'赤縁',gender:'女性'},
    prof:{eyeShape:'たれ目',outfit:'白衣',glasses:'黒縁',gender:'男性'}
  };
  const glassesColors = {'赤縁':'red','黒縁':'black'};
  const expressions = {
    idle:'normal', happy:'wink', cheer:'joy', study:'focus', research:'focus', work:'focus',
    normal:'normal', wink:'wink', joy:'joy', focus:'focus', worry:'worry', rest:'rest'
  };
  const propPoses = new Set(['study','research','work']);
  const thumbnailColors = ['#e8edf1','#c9d8dd'];
  const portraitWidth = 400, portraitHeight = 460;

  function person(s,id) {
    // Keep the visiting graduate's saved appearance even if the record is
    // replaced mid-visit or both students have exactly the same name.
    if (id === 'alumniGuest') {
      const guest=s?.flags?.alumniVisit?.item.portraits[0];
      return guest ? {...guest[1],name:guest[0],id,year:'卒業生'} : null;
    }
    if (id === 'counselor') return {id,name:'学生相談員',role:'相談員',hair:'おだんご',color:'こげ茶',outfit:'ケーブルニット',glasses:'黒縁',gender:'女性'};
    if (id === 'examiner') return {id,name:'面接官',role:'教員',hair:'ひとつ結び',color:'黒',outfit:'テーラードジャケット',glasses:'なし',gender:'女性'};
    if (id === 'self') return s?.player ? {...s.player,id:'self'} : null;
    if (id === 'prof') return {...Campus.professor,role:Campus.professor.year,...cast.prof};
    const record=globalThis.Campus?.roster?.find(p=>p.id===id) ??
      globalThis.Campus?.contacts?.find(p=>p.id===id) ??
      globalThis.Campus?.managers?.find(p=>p.id===id);
    return record ? {...record,...cast[id]} : null;
  }

  function appearance(subject) {
    const look=cast[subject.id] || subject;
    const hair = look.hair || look.hairStyle || look.hairstyle;
    const color = look.color || look.hairColor;
    const outfit = look.outfit || look.clothes || look.clothing;
    const professor = subject.id === 'prof';
    return {
      hair:professor ? 'professor' : (hairstyles[hair] || 'bob'),
      color:professor ? 'silver' : (colors[color] || 'chestnut'),
      outfit:outfits[outfit] || 'cardigan',
      glasses:glassesColors[look.glasses],
      eyeShape:look.eyeShape,
      gender:look.gender || look.sex || subject.gender,
      backdrop:thumbnailColors
    };
  }

  // A complete set needs a small working cache even when a player tries every combination.
  const spriteImages = new Map();
  function loadSprite(path) {
    let pending = spriteImages.get(path);
    if (pending) {
      spriteImages.delete(path);
      spriteImages.set(path,pending);
      return pending;
    }
    const image = new Image();
    pending = new Promise((resolve,reject) => {
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not load portrait asset: ' + path));
    });
    spriteImages.set(path,pending);
    if (spriteImages.size > 40) spriteImages.delete(spriteImages.keys().next().value);
    pending.catch(() => { if (spriteImages.get(path) === pending) spriteImages.delete(path); });
    if(path.startsWith('heads/')){
      PlayMedia.head(path).then(src=>{image.src=src;},()=>image.onerror());
    }else image.src='assets/portraits/'+path+'.webp';
    return pending;
  }

  // The two illustrated eyes have different widths in a three-quarter view.
  // Move the lids relative to each eye's own centre, before glasses or mirroring.
  const eyeShapes = {
    '標準':null,
    'つり目':{tilt:10, aperture:.89},
    'たれ目':{tilt:-13, aperture:.97},
    'まん丸':{tilt:-1, aperture:1.23},
    '切れ長':{tilt:3, aperture:.64}
  };
  const shapedHeads=new Map();
  function fadeEdge(distance,inner,outer){
    const t=Math.max(0,Math.min(1,(distance-inner)/(outer-inner)));
    return 1-t*t*(3-2*t);
  }
  function shapeEye(ctx,cx,cy,side,style,closed){
    const radius=side<0?31:22;
    const w=radius+10,h=46,stride=(2*w+1)*4;
    const patch=ctx.getImageData(cx-w,cy-h,2*w+1,2*h+1);
    const src=patch.data.slice();
    for(let x=-w+1;x<w;x++){
      const u=Math.max(-1,Math.min(1,side*x/radius));
      // Emphasise the outer corner, leaving the catchlight and iris almost upright.
      const slope=style.tilt*u*(u>0?.35+.65*u:.58)*(closed?.42:1);
      const weight=fadeEdge(Math.abs(x),radius-3,w);
      for(let y=-h+1;y<h;y++){
        const rise=slope*fadeEdge(Math.max(0,y),2,26);
        const aperture=closed?0:y*(1/style.aperture-1);
        const dy=weight*fadeEdge(Math.abs(y),closed?12:19,h-1)*(rise+aperture);
        if(!dy)continue;
        const row=Math.max(0,Math.min(2*h-1,y+h+dy));
        const a=Math.floor(row),t=row-a;
        const p=a*stride+(x+w)*4,q=(y+h)*stride+(x+w)*4;
        for(let k=0;k<4;k++)patch.data[q+k]=src[p+k]*(1-t)+src[p+stride+k]*t;
      }
    }
    ctx.putImageData(patch,cx-w,cy-h);
  }
  function shapedHead(head,eyes,shape,expression){
    const style=Object.hasOwn(eyeShapes,shape)&&eyeShapes[shape];
    if(!style||!eyes||!globalThis.document?.createElement)return head;
    const key=head.src+'|'+shape;
    if(shapedHeads.has(key))return shapedHeads.get(key);
    const layer=document.createElement('canvas');
    layer.width=portraitWidth;layer.height=portraitHeight;
    const ctx=layer.getContext('2d',{willReadFrequently:true});
    if(!ctx?.getImageData)return head;
    ctx.drawImage(head,0,0,portraitWidth,portraitHeight);
    const closed=expression==='joy'||expression==='rest';
    try{
      shapeEye(ctx,eyes[0],eyes[1],-1,style,closed||expression==='wink');
      shapeEye(ctx,eyes[2],eyes[3],1,style,closed);
    }catch(e){
      if(e.name==='SecurityError')return head;
      throw e;
    }
    shapedHeads.set(key,layer);
    if(shapedHeads.size>24)shapedHeads.delete(shapedHeads.keys().next().value);
    return layer;
  }

  function drawHead(ctx,head,eyes,gender) {
    if (gender !== '男性' || !eyes) {
      ctx.drawImage(head,0,0,portraitWidth,portraitHeight);
      return;
    }
    // Preserve the slightly shallower eye shape of the original male avatar. Keep the crown,
    // neckline and eye centres in register with the other illustrated layers.
    const eyeLine = Math.round((eyes[1] + eyes[3]) / 2);
    const source = [0, eyeLine - 38, eyeLine + 38, portraitHeight];
    const dest = [0, eyeLine - 34, eyeLine + 34, portraitHeight];
    for (let i = 0; i < 3; i++) {
      ctx.drawImage(head,0,source[i],portraitWidth,source[i+1]-source[i],
        0,dest[i],portraitWidth,dest[i+1]-dest[i]);
    }
  }

  function drawGlasses(ctx,image,from,to) {
    const [ax,ay,bx,by] = from, [x,y,x2,y2] = to;
    const sourceLength = Math.hypot(bx-ax,by-ay);
    if (!sourceLength) return;
    const scale = Math.hypot(x2-x,y2-y) / sourceLength;
    const angle = Math.atan2(y2-y,x2-x) - Math.atan2(by-ay,bx-ax);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.scale(scale,scale);
    ctx.drawImage(image,-ax,-ay);
    ctx.restore();
  }

  function drawReadingPose(ctx,book,outfit,style) {
    const open=1.4, center=204, lift=9;
    const x=left=>center+(left-center)*open;
    const wrist=440;
    const shortSleeves=style==='tee' || style==='overalls';
    const angle=shortSleeves ? 1.0 : .43;
    // Widen the open reference book as a single piece so both hands stay on its covers.
    ctx.drawImage(book,123,321,165,wrist-321,x(123),321-lift,165*open,wrist-321);
    ctx.drawImage(book,170,wrist,73,460-wrist,x(170),wrist-lift,73*open,460-wrist);
    for(const [left,width,slant] of [[123,47,-angle],[243,45,angle]]) {
      ctx.save();ctx.translate(x(left),wrist-lift);ctx.transform(open,0,slant,1+lift/(460-wrist),0,0);
      ctx.drawImage(book,left,wrist,width,460-wrist,0,0,width,460-wrist);
      ctx.restore();
    }
    if(shortSleeves)return;
    // Raised forearms reuse the actual garment, including its weave, stripes and shading.
    for(const far of [false,true]){
      ctx.save();
      if(far){ctx.translate(408,0);ctx.scale(-1,1);}
      ctx.beginPath();ctx.moveTo(104,435);
      ctx.quadraticCurveTo(123,438,143,449);ctx.quadraticCurveTo(138,456,136,464);
      ctx.lineTo(77,464);ctx.bezierCurveTo(82,455,91,447,104,435);ctx.closePath();
      ctx.save();ctx.clip();
      ctx.drawImage(outfit,86,408,25,46,76,433,69,32);ctx.restore();
      ctx.strokeStyle='#453b42';ctx.lineWidth=1.7;ctx.lineJoin='round';ctx.stroke();
      ctx.beginPath();ctx.moveTo(100,439);ctx.quadraticCurveTo(119,443,139,453);
      ctx.strokeStyle='rgba(46,37,42,.55)';ctx.lineWidth=1;ctx.stroke();
      ctx.restore();
    }
  }

  // A dress shirt and tie inside the existing men's jacket. Draw on the
  // portrait canvas only, leaving the characters' everyday outfits intact.
  function suitFront(ctx,id) {
    const red=id==='jun';
    ctx.save();
    ctx.lineWidth=1.65;ctx.lineJoin='round';
    function panel(d,fill,edge='#263044'){
      const shape=new Path2D(d);
      ctx.fillStyle=fill;ctx.fill(shape);
      if(edge){ctx.strokeStyle=edge;ctx.stroke(shape)}
    }
    panel('M159 328 Q209 370 237 327 L249 358 L275 462 L205 462 Z','#f7faff');
    panel('M159 328 L213 354 L239 327 L246 364 L228 392 L211 368 L190 385 L168 364 Z','#c3cfe1',null);
    panel('M205 374 L222 372 L256 462 H214 Z',red?'#933449':'#225586');
    panel('M208 375 L214 379 L226 460 H218 Z',red?'#bd5161':'#4281ad',null);
    panel('M196 359 L214 352 L231 360 L222 377 L207 377 Z',red?'#b24456':'#3472a2');
    panel('M161 318 Q174 336 213 353 L195 380 L163 345 L158 329 Z','#ffffff');
    panel('M236 318 Q235 334 213 353 L239 377 L244 346 Z','#e7edf8');
    panel('M161 319 L206 462 H194 L137 402 L152 390 L129 381 L137 349 Z','#44424c','#242331');
    panel('M236 319 L274 462 H291 L294 402 L271 388 L287 378 L271 353 Z','#44424c','#242331');
    ctx.restore();
  }

  const activePortraits = new WeakMap();
  function portrait(canvas,subject={},pose='normal',facing='front',thumbnail=false) {
    if (!canvas?.getContext || typeof Image !== 'function') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const request = Symbol();
    activePortraits.set(canvas,request);
    const closeup = thumbnail==='eyes';
    const width = closeup ? 180 : thumbnail ? 240 : portraitWidth;
    const backRow=!thumbnail && canvas.dataset?.backRow==='true';
    const height = closeup ? 76 : thumbnail ? 270 : backRow ? 2*portraitHeight : portraitHeight;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const look = appearance(subject);
    const suit=canvas.dataset?.suit==='true'&&(subject.id==='jun'||subject.id==='sora');
    if(suit)look.outfit='blazer';
    const expression = expressions[pose] || 'normal';
    const landmarks = globalThis.PortraitLandmarks;
    const hair = hairLayers[look.hair] || {};
    const eyes = landmarks?.heads?.[hair.eyes || hair.front || look.hair]?.[expression];
    const prop = propPoses.has(pose) ? pose : null;
    const headPath = (hair.front || look.hair) + '/' + look.color + '/' + expression;
    const backPath = hair.back && 'hair-back/' + look.hair + '/' + look.color + (hair.back === 'pose' ? '/' + expression : '');
    const maleTorso = look.gender === '男性' || (!look.gender && look.hair === 'professor');
    const layers = () => Promise.all([
      backPath ? loadSprite(backPath) : null,
      loadSprite('outfits/' + (maleTorso ? 'male/' : '') + look.outfit),
      loadSprite('heads/' + headPath),
      look.glasses && eyes && landmarks.glasses ? loadSprite('glasses/' + look.glasses).catch(() => null) : null,
      prop ? loadSprite('props/' + prop).catch(() => null) : null
    ]);
    // Keep a rendered draft visible while a new choice loads. A late completion must never
    // paint a previous hairstyle or mood on top of the user's latest selection.
    return layers().catch(() => activePortraits.get(canvas) === request ? layers() : null)
      .then(images => {
        if (!images || activePortraits.get(canvas) !== request) return false;
        const [backHair, outfit, head, glasses, propImage] = images;
        const face=shapedHead(head,eyes,look.eyeShape,expression);
        ctx.clearRect(0,0,width,height);
        ctx.save();
        if(closeup){
          const [x,y,x2,y2]=eyes||[186,215,283,221];
          ctx.translate(Math.round((width-x-x2)/2),Math.round((height-y-y2)/2));
          drawHead(ctx,face,eyes,look.gender);
          ctx.restore();
          return true;
        }
        if (thumbnail) {
          const backdrop = ctx.createLinearGradient(0,0,width,height);
          backdrop.addColorStop(0,look.backdrop[0]);
          backdrop.addColorStop(1,look.backdrop[1]);
          ctx.fillStyle = backdrop;
          ctx.fillRect(0,0,width,height);
          const scale = Math.max(width / portraitWidth,height / portraitHeight);
          ctx.translate((width-portraitWidth*scale)/2,0);
          ctx.scale(scale,scale);
        } else if (facing === 'left') {
          ctx.translate(width,0);
          ctx.scale(-1,1);
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        if (backHair) drawHead(ctx,backHair,eyes,look.gender);
        // The outfits have a flat cut at the top of the neck (y=291–295).
        // Continue the shaded neck up behind the jaw, keeping the collar,
        // shoulders and hands at their original coordinates.
        const neckBase=300, neckTop=270, torsoHeight=portraitHeight-neckBase;
        ctx.drawImage(outfit,0,neckBase-2,portraitWidth,2,
          0,neckTop,portraitWidth,neckBase-neckTop);
        ctx.drawImage(outfit,0,neckBase,portraitWidth,torsoHeight,
          0,neckBase,portraitWidth,torsoHeight);
        if(suit)suitFront(ctx,subject.id);
        if(backRow){
          // Continue the fabric behind the nearer shoulders so the waist
          // doesn't end in midair between people in a large group.
          const hem=outfit.naturalHeight;
          ctx.drawImage(outfit,0,hem-8,portraitWidth,8,0,portraitHeight,portraitWidth,portraitHeight);
          const shade=ctx.createLinearGradient(0,portraitHeight,0,height);
          shade.addColorStop(0,'#16233a00');
          shade.addColorStop(1,'#16233abf');
          ctx.globalCompositeOperation='source-atop';
          ctx.fillStyle=shade;
          ctx.fillRect(0,portraitHeight,portraitWidth,portraitHeight);
          ctx.globalCompositeOperation='source-over';
        }
        drawHead(ctx,face,eyes,look.gender);
        if (glasses) drawGlasses(ctx,glasses,landmarks.glasses,eyes);
        if (pose === 'study' && propImage) drawReadingPose(ctx,propImage,outfit,look.outfit);
        else if (propImage) ctx.drawImage(propImage,0,0,portraitWidth,portraitHeight);
        ctx.restore();
        return true;
      })
      .catch(() => false);
  }

  globalThis.Art = {
    scene, person, defaultStudent:Object.freeze({hair:'ショート',color:'こげ茶',outfit:'ニットベスト',gender:'男性',glasses:'なし',eyeShape:'標準'}),
    eyeNames:Object.freeze(Object.keys(eyeShapes)),
    eyePreview:(canvas,player,eyeShape)=>portrait(canvas,{...player,eyeShape,glasses:'なし'},'normal','front','eyes'),
    hairNames:Object.freeze(Object.keys(hairstyles)), outfitNames:Object.freeze(Object.keys(outfits)),
    avatar:(canvas,person,expression='normal')=>portrait(canvas,person,expression,'front',true),
    standee:(canvas,person,pose='idle',facing='front')=>portrait(canvas,person,pose,facing)
  };
})();

