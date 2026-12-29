
'use strict';
// The album contains spoken lines, never executable choices or game states.
// Opening a scene cannot replay rewards, advance the calendar, or draw RNG.
globalThis.LabMemories=(()=>{
 const key='kotai-lab.memories.v1';
 const stages=['すべて','4回生','修士','博士'];
 const stage=w=>w<52?1:w<156?2:3;
 const when=w=>w<52?'B4　'+G.date(w):MX.date(w-51);
 const labOf=(s,w)=>w<52?'固体量子研':MX.labs[s.m?.lab];
 const hints=new Map();
 // Old logs recorded the action name in place of an untitled continuation.
 // Only join known exchanges, never read beyond the week or into a new event.
 const add=(n,text)=>text.split('|').forEach(t=>hints.set(t,n));
 add(1,'先輩から院試の過去問|円が大部屋にやってきた|同期からの着信|火曜日、午後の着信|二人で歩いた帰り道|卒論発表、練習してみる？|火曜午後・合同ゼミのあと|帰り際、先輩からの頼みごと|大部屋の発表練習|今日、ごはん行かへん？|机に置かれたお下がり|帰る前に、フェルミのところへ|机を囲んで・地元の話|大部屋からのお誘い|窓辺の先住者|鴨川でお月見|当番表の空白|机の上の当番表|先週のお返し|お土産の使い道|ただいま、の五分後|最後まで残った二人|ローレンツ祭の説明係|七夕の願い|笹の葉に願いを|鴨川の飛び石で|大部屋のクリスマス|フェルミとひと休み|学園祭　超伝導の実演|大掃除の難問|大部屋での報告|初書き|夏のひと休み|バレンタイン|ホワイトデーのメッセージ|2月の差し入れ|創立記念日|修士の春休み|久しぶりのメッセージ|ふたりのこれから|ふたりの約束|プロポーズ|論文ケーキ|10月の大部屋|10月、新しい4回生|後輩からの相談|4月、新しい4回生|先生が来てくれた|発表前夜|最後の引き継ぎ|公募の話|新しい後輩|試作品の評価|論文の束|再現性の話|研究員の春|新しい座席表|隣の机から|講義棟で立ち話|同期からのメッセージ|会社での初発表|材料メーカーの春|見覚えのある二人|輪読から卒業研究へ|モニターの前の椅子|後輩の目に映る自分|余白のメモ|久しぶりの通話|ひとつ隣の席から|三つの点|空いた椅子|ノートの貸し借り|引き継がれた表|研究室からの着信|引っ越しの支度|樋口さんの引き継ぎ|帰国して、みんなと|実験ノートに残したこと|装置の予約表|古いカタログ|AIからの提案|理論研の円に相談|ふたりで発表練習|河原でばったり|画面が真っ暗|研究室の思い出');
 add(2,'実験台の下で|引用先をたどって|図を原寸で印刷したら|ゼミが終わって|研究室のポインター|早起きしたつもりが|閉店間際のラーメン屋|土曜日の研究室|机を囲んで、地元の話|空いたままの席|休憩時間、ポスターの前で');
 add(3,'先生の笑顔のわけ|修論と申請書類|博士論文と申請書類|研究室のみんなでごはん|データに名前をつける|先輩の実験ノート|ねじ箱の仕切り|黒板のすみっこ|コピー機の前で');
 add(1,'シフトを終えたあとで|喫茶店の店長からのボーナス|河原のベンチで|次はどう測ろう？|教授から声がかかった|先輩と実験ノートを開く|先輩が教えてくれたコツ|先輩と読み返す参考文献|助教から声がかかった|先輩と論文を開く|ノートを閉じる前に|商店街の雑貨屋から|昇給のお知らせ|転移の手前に、小さな肩|湯川円が大部屋にやってきた|湯川円からの電話|樋口さんからの報告|樋口さんのお祝い会|春からは助教に|進藤さんのお祝い会');
 add(4,'ファイル名と実験ノート|データのファイル名');
 add(1,'4月の案内役と、初めての測定|次は、後輩の隣で|施設実験を終えて、みんなと');
 add(6,'あのときの先輩');
 add(2,'初めての筆頭論文を手に|後輩からの採択報告');
 add(6,'投稿ボタンの前で');
 add(4,'黒板の隅の予言');
 const welcome='今度は、うちの研究室へ',thanks='海の向こうの研究室でも';
 hints.set(welcome,4);hints.set(thanks,1);
 // A visit and the reply may be unlocked on different days. The title
 // alone cannot distinguish choices made in parallel saves.
 function hosting(s,w,lab,title){
   const r=s.m?.doc?.guest;
   if(!r||w!==51+(title===welcome?r.week:r.sent))return;
   const label=r.path==='pass'?'あいさつだけ':r.path==='notes'?'後輩のノートを紹介':
     r.path==='setup'?({theory:'計算環境を案内',macro:'結晶の取り付けを紹介',beam:'試料の向きを紹介',
       home:'低温測定の配線を紹介',nmr:'プローブの調整を紹介'})[r.kind]:null;
   if(!label)return;
   const id=JSON.stringify(['host',lab,s.cohortSeed,s.player.name,r.start,r.week,r.kind,r.path]);
   return {id,label};
 }
 function hostLabel(r){
   if(r.title!==welcome&&r.title!==thanks)return '';
   if(typeof r.host?.label==='string')return r.host.label;
   // An old album may only have the reply. Never infer a link to an
   // unrelated visit from the player's name or from the week alone.
   if(r.title===thanks)return r.lines.some(l=>l.text.includes('後輩'))?'後輩のノートを紹介':'研究室を案内';
   return r.lines.find(l=>l.choice)?.text||'';
 }
 const arrivals=new Map([['初めての国際会議',5],['今度は自分が先に',4],['受付までご一緒に',3],['名札を見る前に',3]]);
 for(const [title,count] of arrivals)hints.set(title,count);
 add(2,'水草の向こうに、ディラック|充電中のクーパー|ディラックとひと休み|クーパーとひと休み|中庭のシュレ|シュレのもう一つの名前|みたらしの居場所|シュレのお昼寝|シュレの巡回路|シュレと卒業写真');
 const side=t=>hints.has(t)||/^(隣の机から　|講義棟で立ち話　|施設に届いたメッセージ　|同期からの連絡　|研究室レク　|歴代メンバーとの再会　)/.test(t);
 const link=(a,b)=>a==='画面が真っ暗'&&['隣の席から','昨日の自分に感謝'].includes(b)||
    a==='投稿ボタンの前で'&&b==='後輩の原稿'||
    a==='黒板の隅の予言'&&['円の予言を確かめる','測定点を拡大すると','黒板に書き足す問い'].includes(b);
 function marker(s,q){
  if(s.m.lab==='theory'&&globalThis.MTheory?.memoryTitles.has(q.title))return q.title;
  // Only follow lines queued together. A later action on the same day
  // (e.g. a figure picker) must not be appended to the conversation.
  const last=s.m.queue.at(-1);
   const follow=last?.side&&last.side!=='湯船でひらめいた'&&(!q.title||link(last.side,q.title));
  return follow?last.side:side(q.title)?q.title:'';
 }
 // Recognize pre-v85 recordings, too. The opener identifies the story,
 // never the chosen answer, date, speaker or position in the album.
 const petStories={
  'ディンガーの巡回路':[['nap','計算ノートで昼寝',/ベンチにディンガー|ノートを開くと/],['calls','二つの呼び声',/シュレ！|両側から呼ばれて/]],
  'フェルミとひと休み':[
    ['sun','石の上でひなたぼっこ',/石の上で/],['peek','水槽の裏から',/水槽の裏/],
    ['listen','計算の聞き役',/何回やっても/],['wait','待っててくれた？',/水槽の前で黙って/],
    ['bite','指先をぱくり',/指先をぱくり/],['again','また指をぱくっと',/また指をぱくっと/]
  ],
  'ディラックとひと休み':[['plants','水草の陰',/水草/],['chart','出張の当番表',/当番表/],['fin','ひれの色',/ひらり|緑に見える/]],
  'クーパーとひと休み':[['sit','机の下でおすわり',/おすわり/],['charge','充電台の前で',/充電台/],['pair','クーパー対',/クーパー対/]]
 };
 function story(title,lines){
  return petStories[title]?.find(([, ,pattern])=>pattern.test(lines[0]?.text||''));
 }
 function identity(w,lab,title,lines,visitor){
  const episode=story(title,lines);
  return JSON.stringify([stage(w),lab,title,...(episode?[episode[0]]:[]),...(visitor?[visitor]:[])]);
 }
 function read(){
  try{
   const a=JSON.parse(localStorage.getItem(key)??'[]');
   return Array.isArray(a)&&a.every(r=>typeof r?.title==='string'&&Number.isInteger(r.week)&&
    Array.isArray(r.lines)&&r.lines.length&&r.lines.every(l=>typeof l?.text==='string'))?
      a.map(r=>{
       if(r.title==='湯船でひらめいた'){
         r.place='home';
         for(const line of r.lines)if(!line.choice){line.speaker=r.hero;line.actor='self';}
       }
       if(r.title==='先生の笑顔のわけ'&&globalThis.MTheory&&r.lab===MX.labs.theory){
         for(const line of r.lines)line.text=MTheory.wording(line.text);
       }
       if(r.title===globalThis.MSocial?.reunionTitle){
         r.place='cafe';
         for(const line of r.lines)line.text=MSocial.reunionText(line.text);
       }
       return story(r.title,r.lines)?{...r,id:identity(r.week,r.lab,r.title,r.lines)}:r;
      }):null;
  }catch{return null}
 }
 const looks=p=>Object.fromEntries(Object.entries(p?.look||p||{}).filter(([k,v])=>
   ['name','gender','hair','color','outfit','glasses','eyeShape','id','year'].includes(k)&&typeof v==='string'));
 function face(s,w,name,actor){
  if(!name)return;
  if(!actor&&name===s.player.name)return looks(w<52?s.m?.b4Look||s.player:w<156?s.m?.doc?.masters?.look||s.player:s.player);
  const who=MSocial.speakerLook(name,actor||Campus.speakerId(s,name));
  if(who)return looks(who);
 }
 // Unlike a single conversation, a visit spans four weeks, then two
 // analyses and possibly a publication. Only replay lines already read.
 function visitStory(s,scenes,v){
   const p=s.m.projects[v.project],week=v.start+51;
   if(!p||!!v.theory!==(p.kind==='theory'))return;
   const pair=MOverseas.visitData(p,v);
   if(pair.length!==2)return;
   const titles=[0,1,2,3].map(i=>MOverseas.visitTitle(v,i));
   const figures=MOverseas.visitFigures(p,v,true);
   const trip=v.theory?'海外共同計算':'海外共同実験';
   const local=v.theory?['先生からの提案　海外共同計算','二色のチョーク','二人分の計算ノート','海外共同計算の成果']:
     ['先生からの提案　海外実験','二人で立てた測定計画','深夜の測定ログ','海外実験の成果'];
   const recorded=scenes.filter(e=>titles.includes(e.title)||
     (week<=e.week&&e.week<=week+3&&(local.includes(e.title)||e.title?.startsWith(trip+'　'+(e.week-week+1)+'／4'))));
   if(!recorded.some(e=>e.title===local.at(-1)))return;
   const lines=[],portraits=[],lab=labOf(s,week),hero=s.player.name;
   for(const e of recorded){
     const part=titles.indexOf(e.title),i=part===3?1:part;
     for(const line of e.lines){
       const speaker=Campus.speakerName(line.speaker,s)||hero;
       const look=face(s,e.week,speaker,line.actor);
       if(look&&!portraits.some(([n])=>n===speaker))portraits.push([speaker,look]);
       const copy={...line,speaker};
       const sent=(part===0||part===1)&&!v.theory&&v.sentPanels?.[i];
       if(sent?.plot?.measurement&&sent.data===p.data.indexOf(pair[i])&&sent.title===v.figureTitles?.[i]){
         copy.plot=sent.plot;
       }else if((i===0||i===1)&&!v.theory&&figures[i]){
         const f=figures[i],prev=i===1&&(part===3||!v.lateComparison&&(v.compared??line.text.includes('重ねて')))&&MOverseas.previousFigure(s.m,p,v,f);
         const graph=MView.visitGraph(s,p,f,prev);
         if(graph){
           // Later learning dR/dT may rename the live plot. Keep the edition
           // actually sent overseas, even when the album gains a new line.
           const title=v.figureTitles?.[i]||f.title;
           const upper=graph.upperPanel&&(!f.resistanceDerivative||title.includes('温度微分'));
           copy.plot=measurementPanel(graph,prev?graph.name:title,upper,!!prev);
         }
       }else if((i===0||i===1)&&v.theory){
         // Persist a small recipe, not a save or executable SVG. Each host
         // uses the same extended model and a high precision calculation.
         copy.plot=recipe(p,pair[i]);
         if(i===1&&v.followUp?.goal==='repeat'){
           const prior=s.m.doc.visitsAbroad.findLast(r=>r.project===v.project&&r.start<v.start&&r.completed!==false);
           const first=prior&&MOverseas.visitData(p,prior)[1];
           if(first&&MTheory.visitComparison(p,[p.data.indexOf(first),p.data.indexOf(pair[i])])){
             copy.plot.previous=recipe(p,first);
           }
         }
       }
       lines.push(copy);
     }
     if(e.reply)lines.push({speaker:'選んだ答え',text:e.reply,choice:true});
   }
   const title=trip+'　'+p.title;
   const base=[3,lab,title,MX.cal[v.start].y,...pair.map(d=>v.theory?d.output:d.title)];
   // Identical D2 runs can answer different questions about D1. Keep
   // the context stable from the first conversation through publication.
   let visitLabel,legacyVisit;
   if(v.followUp){
     const prior=s.m.doc.visitsAbroad.findLast(r=>r.project===v.project&&r.start<v.start&&r.completed!==false);
     const ref=prior&&MOverseas.visitData(p,prior)[1];
     legacyVisit=JSON.stringify(base);
     base.push(v.followUp.goal,v.followUp.year,v.theory?[ref?.output,ref?.method,!!ref?.strainStudy]:ref?.title);
     visitLabel=({repeat:'再現性の確認',extend:'新しい条件',contrast:'別の条件との比較'})[v.followUp.goal];
   }
   const id=JSON.stringify(base);
   return {id,title,visitLabel,legacyVisit,lab,week,hero,place:v.theory?'theory':'lab',lines,portraits,cohort:s.cohortSeed,
     publication:recorded.some(e=>e.title===titles[2])};
 }
 // Keep the first telling when two visits reached the same point. If a
 // different playthrough progressed further, replace the whole story so
 // the student's name, portraits, visit dates and measurements stay together.
 function visitProgress(row){
   const charts=row.lines.filter(l=>l.plot).length;
   const published=row.publication??row.lines.some(l=>l.text.includes('掲載おめでとう'));
   return charts*2+Number(published);
 }
 // Extend only this student's exact sequence of read lines. An independent
 // playthrough is still ranked as a whole, never used as a source of panels.
 function extendVisit(old,row){
   if(old.cohort==null||old.cohort!==row.cohort||old.hero!==row.hero||old.week!==row.week||
      old.id!==row.id||old.lines.length>row.lines.length||
      !old.lines.every((l,i)=>l.text===row.lines[i].text&&l.speaker===row.lines[i].speaker&&
        !!l.choice===!!row.lines[i].choice))return false;
   let repair=false;
   for(const [i,l] of old.lines.entries()){
     const before=l.plot,now=row.lines[i].plot;
     if(!before?.measurement)continue;
     if(!now){row.lines[i].plot=before;continue;}
     if(!now.measurement)continue;
     if(before.title===now.title&&(before.xlabel!==now.xlabel||before.ylabel!==now.ylabel)){
       // Repair a pre-197 header paired with the axes of a different observable.
       repair=true;
     }else if(before.other&&before.compared===now.compared)row.lines[i].plot=before;
   }
   return repair||row.lines.length>old.lines.length;
 }
 function sentPanel(s,p,f,previous){
   const graph=MView.visitGraph(s,p,f,previous);
   if(!graph)return;
   const plot=measurementPanel(graph,previous?graph.name:f.title,graph.upperPanel,!!previous);
   return {data:f.data,key:f.key,title:f.title,plot:JSON.parse(JSON.stringify(plot))};
 }
 function recipe(p,d){
   const {output,method,strainStudy,w}=d;
   const spec={key:p.key,output,method,strainStudy,w};
   const base=panel(spec);
   // Preserve older curves if they differ from the standard model.
   for(const key of ['points','branches'])if(d[key]&&JSON.stringify(base?.[key])!==JSON.stringify(d[key]))spec[key]=d[key];
   return spec;
 }
 // Archive the plotted data only, never a scan, a game object or markup.
 function measurementPanel(g,title,upper,compared){
   const series=g.series.map(({label,points,unresolved})=>({label,points,...(unresolved?.length?{unresolved}:{})}));
   const [first,...other]=series;
   const {kind,pointsOnly,annotations,noTransition}=g;
   if(!upper)title=title.replace('電気抵抗と温度微分','電気抵抗').replace('・温度微分','');
   return {measurement:true,title,xlabel:g.xLabel,ylabel:g.yLabel,...first,kind,pointsOnly,noTransition,
     annotations,other,compared,...(upper?{upperPanel:g.upperPanel}:{})};
 }
 const pointList=pts=>Array.isArray(pts)&&pts.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite));
 function savedMarks(list){
   return Array.isArray(list)?list.filter(a=>a&&Number.isInteger(a.seriesIndex)&&typeof a.label==='string'&&
     Number.isFinite(a.x)&&Number.isFinite(a.y)&&(a.note==null||typeof a.note==='string')):[];
 }
 function replayMeasurement(plot,esc){
   const {title,xlabel,ylabel,kind,other,upperPanel}=plot;
   const traces=[plot,...other];
   if(!traces.every(t=>t&&typeof t.label==='string'&&pointList(t.points)&&
       (t.unresolved==null||Array.isArray(t.unresolved)&&t.unresolved.every(Number.isFinite))))return '';
   const series=traces.map(({label,points,unresolved})=>({label,points,unresolved}));
   const g={name:title,xLabel:xlabel,yLabel:ylabel,kind:typeof kind==='string'?kind:undefined,
      series,pointsOnly:!!plot.pointsOnly,noTransition:!!plot.noTransition,annotations:savedMarks(plot.annotations)};
   if(upperPanel&&pointList(upperPanel.points)&&typeof upperPanel.yLabel==='string')
     g.upperPanel={points:upperPanel.points,yLabel:upperPanel.yLabel,annotations:savedMarks(upperPanel.annotations)};
   return '<b>'+esc(title.replace('・海外共同実験',''))+'</b>'+Views.chart(g);
 }
 function visitPlot(plot,esc){
   if(!plot)return '';
   if(plot.measurement){
     const {title,xlabel,ylabel,points}=plot;
     if(![title,xlabel,ylabel].every(v=>typeof v==='string')||!Array.isArray(points)||
       !points.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite)))return '';
     if(Array.isArray(plot.other))return replayMeasurement(plot,esc);
     const split=ylabel==='分裂幅 Δf (MHz)'&&xlabel==='磁場 (T)';
     // Replay pre-144 albums as well as new ones without changing the archived story.
     const unresolved=split&&(Array.isArray(plot.unresolved)?plot.unresolved.filter(Number.isFinite):
       points.filter(([,y])=>y===0).map(([x])=>x))||[];
     const measured=split?points.filter(([,y])=>y!==0):points;
     if(measured.length+unresolved.length<2)return '';
     const name=title.replace('電気抵抗と温度微分','電気抵抗').replace('・温度微分','');
     const scope=ylabel==='ナイトシフト K (%)'?'<small>単一ピークの記録のみ</small>':'';
     return scope+'<b>'+esc(name.replace('・海外共同実験',''))+'</b>'+Views.chart({
       name,xLabel:xlabel,yLabel:ylabel,pointsOnly:split,series:[{label:name,points:measured,unresolved}]});
   }
   const d=panel(plot);
   if(!d)return '';
   const prev=plot.previous;
   if(prev?.key===plot.key&&prev.output===plot.output&&Number.isInteger(prev.w)&&Number.isInteger(plot.w)&&
      prev.w<plot.w&&MX.cal[prev.w]&&MX.cal[plot.w]){
     const first=panel(prev);
     if(first){
       const data=[{...first,w:prev.w,overseas:true},{...d,w:plot.w,overseas:true}];
       const view=MTheory.visitComparison({data},[0,1]);
       if(view)return '<b>'+esc(view.name)+'</b>'+TheoryData.chart(view.series);
     }
   }
   return '<b>'+esc(TheoryData.specs[d.output].title)+'</b>'+TheoryData.chart([d]);
 }
 function panel(plot){
   if(!plot||!Object.hasOwn(TheoryData.topics,plot.key)||!TheoryData.topics[plot.key].items.includes(plot.output)||
     ![1,2,3].includes(plot.method))return;
   const d=TheoryData.sample({key:plot.key,strainStudy:!!plot.strainStudy},plot.output,{method:plot.method,model:1,fine:true});
   if(Array.isArray(plot.points)&&plot.points.length===d.points.length&&
      plot.points.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite)))d.points=plot.points;
   if(Array.isArray(plot.branches)&&d.branches?.length===plot.branches.length&&
      plot.branches.every((branch,i)=>Array.isArray(branch)&&branch.length===d.branches[i].length&&
        branch.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite))))d.branches=plot.branches;
   return d;
 }
 const scanned=new WeakMap();
 function collect(s){
  const scenes=s?.dialogueLog?.scenes;
  if(!scenes?.length)return true;
  const old=scanned.get(s),last=scenes.at(-1);
  if(old?.last===last&&old.reply===last.reply)return true;
  // A just-selected answer, or a new line in the same conversation,
  // may complete a previously saved scene. Revisit that week only.
  let i=old&&old.count<=scenes.length?old.count-1:0;
  while(i>0&&scenes[i-1].week===scenes[i].week)i--;
  let rows,dirty=false;
  const trips=s.m?.doc?.visitsAbroad;
  if(trips?.length&&scenes.slice(i).some(e=>
      e.title==='海外共同計算の成果'||e.title==='海外実験の成果'||/^D\d+の海外共同(?:計算|実験)　/.test(e.title))){
   rows??=read();
   if(!rows)return false;
   for(const v of trips){
     const row=visitStory(s,scenes,v);
     if(!row)continue;
     let prior=rows.findIndex(r=>r.id===row.id);
     if(prior<0&&row.legacyVisit){
       // Only upgrade an old album entry for the same visit and choices.
       // An unrelated playthrough must never overwrite an ambiguous entry.
       const old=rows.findIndex(r=>r.id===row.legacyVisit&&r.week===row.week&&r.hero===row.hero&&r.cohort===row.cohort&&
         r.lines.some(l=>l.choice)&&r.lines.every((l,i)=>l.text===row.lines[i]?.text));
       if(old>=0){prior=old;rows[old].id=row.id;rows[old].visitLabel=row.visitLabel;dirty=true;}
     }
     delete row.legacyVisit;
     if(prior===-1)rows.push(row);
     else if(!v.theory&&extendVisit(rows[prior],row)||visitProgress(row)>visitProgress(rows[prior]))rows[prior]=row;
     else{
       // Upgrade a legacy single panel only from the matching original log.
       const older=rows[prior];
       if(older.cohort!==row.cohort||older.hero!==row.hero||older.week!==row.week)continue;
       if(!v.theory){
         for(const line of row.lines.filter(l=>l.plot?.measurement)){
           const saved=older.lines.find(l=>l.text===line.text&&l.plot?.measurement);
           if(!saved||saved.plot.other)continue;
           const traces=[line.plot,...line.plot.other];
           if(traces.some(t=>JSON.stringify(t.points)===JSON.stringify(saved.plot.points))){
             saved.plot=line.plot;dirty=true;
           }
         }
         continue;
       }
       const reply=row.lines.find(l=>l.plot?.previous);
       if(!reply)continue;
       const saved=older.lines.find(l=>l.text===reply.text&&l.plot?.output===reply.plot.output);
       if(!saved||saved.plot.previous)continue;
       saved.plot=reply.plot;
     }
     dirty=true;
   }
  }

  for(;i<scenes.length;i++){
   const e=scenes[i],w=e.week,invite=scenes[i+1];
   // Wait for the invitation before saving the opening monologue. In
   // older logs only the invitation identifies which game was played.
   const opening=w>=52&&e.title==='研究室レク'&&invite?.week===w&&/^研究室レク　/.test(invite.title);
   const title=opening?invite.title:e.side||e.title;
   const bath=title==='湯船でひらめいた';
   if(bath&&e.title!==title)continue; // Pre-197 untitled advice inherited the bath marker.
   if(!e.lines?.length||!Number.isInteger(w)||!title||(!e.side&&!side(title))||
      (s.flags?.doctorBaseline&&w<(s.m?.lab==='theory'?52:156)))continue;
   const recreation=w>=52&&title.startsWith('研究室レク　');
   const lines=[],people=[],lab=labOf(s,w);
   const limit=hints.get(title)||1,place=arrivals.has(title)?'conferenceFoyer':(opening?invite.place:e.place)||(/^講義棟で立ち話　/.test(title)?'classroom':
    /データ|実験台|^施設に届いたメッセージ　/.test(title)?'lab':/鴨川|河原/.test(title)?'river':'room');
   let n=0;
   do{
    const item=scenes[i++];
    for(const line of item.lines){
     if(!line.text)continue;
     const speaker=bath?s.player.name:(item.visitor?line.speaker:Campus.speakerName(line.speaker,s))||'',
       actor=bath?'self':line.actor;
     if(speaker&&!people.some(p=>p.speaker===speaker&&p.actor===actor))people.push({speaker,actor});
     lines.push({speaker,text:line.text,...(actor?{actor}:{})});
    }
    if(item.reply&&!/^(次へ|続ける|戻る|確認|OK|わかった|次の週へ)$/.test(item.reply))
      lines.push({speaker:'選んだ答え',text:item.reply,choice:true});
    const next=scenes[i];
    n++;
    if(!next?.lines?.length||next.week!==w)break;
     if(bath&&(next.title!==title||lines.length>=2))break;
    if((next.side||next.title)===title||link(title,next.title))continue;
    // Recover the two named continuations in pre-142 logs. Do not
    // capture a different conversation or the next action that week.
    if(recreation&&(next.title==='ふたりで研究室レクへ'||
       next.title===title.slice('研究室レク　'.length)+'　ペア決め'||
       item.title.endsWith('　ペア決め')&&next.title.endsWith('とペアに')))continue;
    if(e.side||w<52||n>=limit||next.side||next.reply||side(next.title)||!next.lines[0].speaker||
       next.title==='今週の記録'||(n>1&&next.title!==item.title))break;
   }while(true);
   i--;
   if(!lines.length)continue;
   rows??=read();
   if(!rows)return false;
   // Earlier saves kept the guest IDs in order in flags, but only their
   // names and portraits in the dialogue. Recover the link when unambiguous.
   let guest=e.visitor?.lineage;
   if(e.visitor&&!guest&&s.flags.visitors?.length){
    const visits=scenes.filter(q=>q.visitor);
    if(visits.length===s.flags.visitors.length)guest=s.flags.visitors[visits.indexOf(e)];
   }
   // Wait for the group's photo before filing a new board game. An
   // invitation saved mid-conversation should not become a second card.
   const board=recreation&&title==='研究室レク　喫茶店でボードゲーム';
   if(board&&s.m.w===w-51&&s.m.queue.some(q=>q.recreation==='board'))continue;
   const photo=board&&s.m.social?.boardPhotos?.[w-51];
   const host=(title===welcome||title===thanks)&&hosting(s,w,lab,title);
   // Keep the opener pending until the player actually picks a tour.
   if(title===welcome&&!host&&!lines.some(l=>l.choice))continue;
   const id=host?JSON.stringify([host.id,title]):photo?JSON.stringify([stage(w),lab,title,s.cohortSeed,s.player.name,photo.caption]):identity(w,lab,title,lines,guest);
   let ix=rows.findIndex(r=>r.id===id);
   if(ix<0&&host){
     const legacy=rows.findIndex(r=>!r.host&&r.title===title&&r.week===w&&r.lab===lab&&r.hero===s.player.name&&
       r.lines.length<=lines.length&&r.lines.every((l,j)=>l.text===lines[j].text&&l.speaker===lines[j].speaker));
     if(legacy>=0){
       rows[legacy]={...rows[legacy],host,id};
       ix=legacy;dirty=true;
     }
   }
   if(ix<0&&guest){
    const legacy=identity(w,lab,title,lines);
    const prior=rows.findIndex(r=>r.id===legacy&&r.week===w&&r.hero===s.player.name&&
     r.lines.length===lines.length&&r.lines.every((l,j)=>l.text===lines[j].text&&l.speaker===lines[j].speaker));
    if(prior>=0){
     rows[prior]={...rows[prior],id,topic:e.visitor.topic};
     dirty=true;continue;
    }
   }
   // Keep the first performance, including its actual choice and speakers.
   // A repeat play never splices its answer onto another player's scene.
   if(ix>=0){
    const prior=rows[ix];
    if(prior.week!==w||prior.hero!==s.player.name||bath&&prior.cohort!=null&&prior.cohort!==s.cohortSeed)continue;
    if(bath&&lines.length===2&&prior.lines.length>2&&lines.every((l,j)=>l.text===prior.lines[j].text)){
      prior.lines=lines;prior.cohort=s.cohortSeed;dirty=true;continue;
    }
    if(prior.lines.length>lines.length)continue;
    // Correct a legacy professor alias only when the original log verifies
    // the entire saved performance, including the response if present.
    const offset=opening&&prior.lines[0].text!==lines[0].text?e.lines.length:0;
    let corrected=offset>0;
    const matches=prior.lines.every((l,j)=>{
     const line=lines[j+offset];
     if(!line||l.text!==line.text||l.actor&&l.actor!==line.actor)return false;
     if(l.speaker===line.speaker){if(line.actor&&!l.actor)corrected=true;return true}
     if(l.speaker!==Campus.speakerName(line.speaker))return false;
     corrected=true;return true;
    });
    if(!matches||(!corrected&&prior.lines.length===lines.length))continue;
   }
   const portraits=e.visitor?[[e.visitor.name,looks(e.visitor)],[s.player.name,looks(s.player)]]:
    people.map(({speaker,actor})=>[speaker,face(s,w,speaker,actor)]).filter(([,p])=>p);
   const row={id,title,week:w,lab,place,hero:s.player.name,portraits,lines,...(host?{host}:{}),...(e.visitor?.topic?{topic:e.visitor.topic}:{}),...(e.pet?{pet:e.pet}:{})};
   if(bath)row.cohort=s.cohortSeed;
   if(photo){
     const cast=[face(s,w,s.player.name),...photo.guests.map(id=>MSocial.speakerLook('',id))].filter(Boolean);
     row.board={caption:photo.caption,cast:cast.map(looks)};
   }
   if(ix<0)rows.push(row);else rows[ix]=row;
   dirty=true;
  }
  if(dirty)try{localStorage.setItem(key,JSON.stringify(rows))}catch{return false}
  scanned.set(s,{count:scenes.length,last,reply:last.reply});
  return true;
 }
 // Keep both questions with the live visitor so a change to the alumni
 // album in another tab cannot swap the answers midway through a visit.
 function visitorQuestion(r,lab){
  const dest=r.destination||'';
  if(/助教|教授|講師/.test(dest))return [
   '今、学生には何を教えているんですか？',
   '最初のゼミでは、図を一枚だけ持ってきてもらうんよ。「ここが変なんです」って指さしたら、そこからは私も一緒に考える。',
   '今度のゼミ、気になってるところを丸で囲んで持っていこう。'];
  if(/学振PD|ポスドク|研究員/.test(dest))return [
   '研究室を移って、何が変わりましたか？',
   lab==='theory'?'同じ記号が隣の分野では別の意味でね。二人で黒板に式を書き直したら、近似の違いまで見えてきたんよ。':
    '前の研究室なら捨ててた小さな肩を、隣の席の人が「もう一回見せて」って。今、その肩を二人で追ってる。',
   '見慣れた図も、違う分野の人と見ると面白そうだ。'];
  if(!dest||dest==='進路未定'||/進学/.test(dest))return [
   'この部屋でいちばん覚えているのは？',
   '発表前夜にね、先輩が椅子を引いて「最初の一枚だけ聞かせて」って。結局、最後の一枚まで付き合ってくれた。',
   '次は自分が誰かの発表を聞けるといいな。'];
  const reply={
    '博士号取得':'見返すよ。博士の頃、何か月も結論が出なかったページをね。今は開発会議で「あと一つ、これを試せば決められます」って言えるようになった。',
    '単位取得退学':'うん。大学で解き切れなかった問題のページを開いたら、今の仕事で行き詰まった理由が分かってね。あの続きが会社でできるなんて思わなかった。',
    '修士課程修了':'この前、引き継ぎで開いたよ。修論には載せなかった失敗の一覧が、新人の「これ、どこから確認します？」にぴったりやってん。',
    '学部卒業':'うん。卒論の頃の、分からない言葉を片っ端から書いたページ。会社でも新しい仕事のたびに、一ページ目は用語集にしてるよ。'
  };
  return ['会社でもノートを見返しますか？',reply[r.result],'うまくいかなかった日も、何を試したか残しておこう。'];
 }
 // Visitors only use downtime at the home lab. The offer consumes neither a
 // turn nor a random number. Once begun, a visit survives a reload mid-line.
 function visit(s,members){
  if(s.flags.alumniVisit)return s.flags.alumniVisit;
  const m=s.m,w=m?51+m.w:s.week,year=Math.floor(w/52),lab=labOf(s,w);
  if(w%52<5||w%52>48||s.flags.visitYear===year||
    (m?(m.done||m.stage!=='plan'||m.force||m.queue.length||m.life?.shopping||
       m.projects[m.active]?.pending||m.meetings?.facility===m.w||m.doc&&globalThis.MOverseas?.away(s)):
      (s.phase!=='week'||s.pending||s.itemInsight)))return;
  const r=members.find(r=>{
   if(r.ongoing||r.lab!==lab||!['学部卒業','修士課程修了','博士号取得','単位取得退学'].includes(r.result)||
      s.flags.visitors?.includes(r.lineage))return false;
   try{const [seed,name]=JSON.parse(r.lineage);return seed!==(s.flags.alumniSeed??s.cohortSeed??s.seed)||name!==s.player.name}catch{return false}
  });
  if(!r)return;
  const guest=r.player.name,me=s.player.name;
  const dest=r.destination&&r.destination!=='進路未定'?'　／　'+r.destination:'';
  const topic=r.title?'「'+r.title+'」':m?.lab==='theory'?'物性理論':'低温の実験';
  const course=m?.lab||'home';
  const notebook={
   theory:'計算ノートの最後に、ずっと消せなかった式が残ってるよ。今ならあれ、もっと簡単に解けそうやね。',
   home:'あの実験ノート、後ろからも開いてみて。うまくいかなかった日の配線図、全部そっちに描いてあるんよ。',
   macro:'あのノートの端っこ、よく見ると結晶の絵があるよ。どっち向きに取り付けたか、写真だけでは思い出せんことがあってね。',
   beam:'あのノートに、夜中に測定を交代するときのメモが挟んであるはず。眠くても読めるように、字がやたら大きいんよ。'
  };
  const questions=[visitorQuestion(r,course),['先輩のノート、どこから読むのがおすすめですか？',notebook[course],
   'あの一冊、もう一度開いてみよう。自分のノートも、いつか誰かが手に取ってくれるかもしれない。']];
  const item={
   title:'歴代メンバーとの再会　'+guest,lab,week:w,place:'room',hero:me,
   portraits:[[guest,looks(r.player)],[me,looks(s.player)]],
   lines:[
    {speaker:guest,text:'こんにちは、'+guest+'です。前にこの研究室にいたんです。あっ、この机、まだあるんや！'},
    {speaker:me,text:'もしかして、'+topic+'を研究していた先輩ですか？　書棚でお名前を見ました。'}
   ]};
  const note=m?.margin;
  // Older notebooks only kept the name and page. Avoid mistaking another
  // visitor with the same name for the senior who wrote back.
  if(note&&!note.skipped&&note.name===guest&&note.page&&
     (note.author?note.author===r.lineage:r.margin?.title===note.page.title)){
   const title='「'+note.page.title+'」';
   if(note.done){
    item.lines[0].text='こんにちは、'+guest+'です。あのノート、見つけてくれてありがとう。約束の続きを聞きに来たよ。';
    item.lines[1].text='この前のノート、持ってきました。'+(note.sent?'送った図も、先輩の図の隣に貼りました！':'あの返事、うれしかったです！');
    questions[1]=note.sent?['お送りした図、見てどう思いました？',note.sent.reply,
      '先輩の問いと自分の図をつないだら、次に確かめたいことが見えてきた。']:
     ['あのページの続き、どう残しましょうか？',title+'の隣に、同じ問いを自分で調べた図を貼ってみて。楽しみにしてるよ。',
      '次は自分の図を添えて、先輩に続きを送ろう。'];
   }else{
    item.lines[1].text='先輩、ノートの最後にあった'+title+'のこと、まだ考えているんです。';
    questions[1]=['あの「？」のヒントをもらえますか？',globalThis.LabMargins?.hint?.(note.page)||'まず、図の軸と測定条件を見直してみて。',
      '「解析・文献」から、先輩のノートをもう一度開いてみよう。'];
   }
  }
  return s.flags.alumniVisit={item,questions,line:0,lineage:r.lineage,topic:r.title,caption:r.result+dest};
 }
 function askVisitor(s,id){
  const v=s.flags.alumniVisit;
  if(v?.line!==1||!v.questions||!['0','1'].includes(id))return false;
  const [question,answer,thought]=v.questions[id];
  v.item.lines[1].text+='　'+question;
  v.item.lines.push({speaker:v.item.portraits[0][0],text:answer},{speaker:v.item.hero,text:thought});
  delete v.questions;
  v.line++;
  return true;
 }
 // The log can show the visit in progress, but only a completed conversation
 // belongs in the permanent log and the replay gallery.
 function visitRecord(s,visible){
  const {item,lineage,topic}=s.flags.alumniVisit;
  const {week,title,lines,portraits}=item;
  return {week,title,lines:lines.slice(0,visible),side:title,place:'room',visitor:{...portraits[0][1],lineage,topic}};
 }
 function finish(s){
  const {item:{week},lineage}=s.flags.alumniVisit;
  DialogueLog.record(s,visitRecord(s));
  (s.flags.visitors??=[]).push(lineage);
  s.flags.visitYear=Math.floor(week/52);
  delete s.flags.alumniVisit;
 }
 function create(){
  let rows=[],tab=0,lab='',chosen=null,line=0,scroll=0;
  const current=()=>rows[chosen];
  function open(){rows=(read()||[]).reverse();tab=0;lab='';chosen=null;scroll=0}
  function filter(name){lab=Object.values(MX.labs).includes(name)?name:''}
  function list({btn,esc}){
   const matches=rows.map((r,i)=>({r,i})).filter(({r})=>!lab||r.lab===lab);
   const visible=matches.filter(({r})=>!tab||stage(r.week)===tab);
   const groups=new Map();
   for(const item of visible){
     const {r,i}=item,episode=r.board?['board',r.board.caption]:story(r.title,r.lines);
     const key=r.host?.id|| (episode?JSON.stringify([stage(r.week),r.lab,r.title]):i);
     if(!groups.has(key))groups.set(key,[]);
     groups.get(key).push({...item,episode});
   }
   const card=items=>{
     const {r,i,episode}=items[0];
     if(r.host?.id){
       return '<section class="mem-stories"><small>'+esc(r.lab)+'　'+esc(r.hero)+'</small><b>'+esc(hostLabel(r))+'</b>'+
        items.reverse().map(({r,i})=>btn('memory-read','<b>'+esc(r.title)+'</b><small>'+esc(when(r.week))+(r.visitLabel?'　'+esc(r.visitLabel):'')+'</small>','mem-card',i)).join('')+'</section>';
     }
     if(!episode){
      const topic=r.visitLabel||hostLabel(r)||r.title.startsWith('歴代メンバーとの再会　')&&(r.topic||r.lines[1]?.text.match(/「(.+)」を研究していた/)?.[1]);
      return btn('memory-read','<small>'+esc(when(r.week))+'　'+esc(r.lab)+'</small><b>'+esc(r.title)+'</b>'+
        (topic?'<small>'+esc(topic)+'</small>':'')+'<span>'+esc(r.hero)+'　／　'+r.lines.length+'コマ</span>','mem-card',i);
     }
     return '<section class="mem-stories"><small>'+stages[stage(r.week)]+'　'+esc(r.lab)+'</small><b>'+esc(r.title)+'</b>'+
       items.map(({r,i,episode})=>btn('memory-read','<b>'+esc(episode[1])+'</b><small>'+esc(when(r.week))+'　'+esc(r.hero)+'</small>','mem-card',i)).join('')+'</section>';
   };
   return '<section class="alum-book memory-book"><div class="alum-header"><h2>研究室の思い出</h2>'+btn('title','タイトルへ','btn soft')+'</div>'+
    '<p>同じ時期に同じ研究室で経験したイベントは、最初の会話と選んだ答えを記録します。海外研究は図の送信や論文掲載まで進んだ回を優先し、共同研究者の訪問とお礼は案内の仕方ごとにまとめます。歴代メンバーとの再会は先輩ごとに、動物たちとの休憩は小話ごとに選べます。研究室すごろくは、書き込んだマスの言葉から記念写真を選べます。再鑑賞で週や能力は変わりません。</p>'+
    '<div class="mem-filter"><div class="mem-tabs">'+stages.map((title,k)=>btn('memory-tab',title+' <small>'+matches.filter(({r})=>!k||stage(r.week)===k).length+'</small>','mem-tab'+(tab===k?' selected':''),k)).join('')+'</div>'+
    '<select aria-label="研究室で絞り込む" id="memory-lab"><option value="">全研究室</option>'+Object.values(MX.labs).filter(n=>n!==MX.labs.theory||globalThis.MPerks?.owned('theory')||rows.some(r=>r.lab===n)).map(n=>'<option'+(lab===n?' selected':'')+'>'+n+'</option>').join('')+'</select></div>'+
    (visible.length?'<div class="mem-grid">'+[...groups.values()].map(card).join('')+'</div>':
     '<p class="mem-empty">'+(rows.length?'この時期の思い出はまだありません。':'まだ思い出がありません。通常プレイで研究室の仲間との出来事を経験すると、ここに記録されます。')+'</p>')+'</section>';
  }
  function scene({btn,esc}){
   const r=current(),i=line,l=r.lines[i];
   const reunion=r.title.startsWith('歴代メンバーとの再会　');
   let faceIndex=reunion&&r.portraits.length===2?i%2:r.portraits.findIndex(([n,p])=>
    n===l.speaker&&(l.actor?p?.id===l.actor:n!==r.hero||!p?.id||p.id==='self'));
   // Older albums sometimes have only the partner's name. Complete the
   // in-memory copy without writing to storage or borrowing another hero.
   if(faceIndex<0&&!reunion&&!l.choice&&l.speaker&&(l.actor||l.speaker!==r.hero)){
    const npc=MSocial.speakerLook(l.speaker,l.actor);
    if(npc)faceIndex=r.portraits.push([l.speaker,looks(npc)])-1;
   }
   const suited=r.title===MSocial.reunionTitle&&['jun','sora'].includes(r.portraits[faceIndex]?.[1]?.id);
   const end=i===r.lines.length-1,plot=visitPlot(l.plot,esc),board=end&&r.board;
   return '<section class="alum-book mem-view"><div class="alum-header"><div><small>'+esc(when(r.week))+'　'+esc(r.lab)+(hostLabel(r)?'　'+esc(hostLabel(r)):'')+'</small><h2>'+esc(reunion?'歴代メンバーとの再会':story(r.title,r.lines)?.[1]||r.title)+'</h2></div>'+
    btn('memory-close','一覧へ','btn soft')+'</div>'+
    (plot?'<div class="mem-panel" data-advance-surface>'+(l.plot&&!l.plot.previous&&!l.plot.compared&&/D\d+の記録に重ね/.test(l.text)?(l.plot.measurement?'<small>今回の測定結果のみ</small>':'<small>今回の計算結果のみ</small>'):'')+plot+'</div>':
    '<div class="mem-stage" data-advance-surface><canvas class="mem-scene" aria-hidden="true"></canvas>'+
    (board?'<div class="mem-board">'+board.cast.map(()=>'<canvas aria-hidden="true"></canvas>').join('')+'</div>'+
      MView.recreationProp('board')+'<span>'+esc(board.caption)+'</span>':
      faceIndex<0?'':'<canvas class="mem-face" '+(suited?'data-suit="true" ':'')+'data-index="'+faceIndex+'" aria-hidden="true"></canvas>')+
    (r.pet?Turns.petArt(r.pet):'')+
    '</div>')+
    '<div class="mem-talk" data-advance-surface aria-live="polite"><b>'+esc(l.speaker||r.hero)+'</b><p>'+esc(l.text)+'</p></div>'+
    '<div class="mem-foot">'+btn('memory-prev','前へ','btn soft','',!i)+'<small>'+(i+1)+' / '+r.lines.length+'</small>'+
    btn('memory-next',end?'一覧へ':'次へ','btn primary')+'</div></section>';
  }
  function paint(el){
   const r=current();
   if(!r)return;
   const canvas=el.querySelector('.mem-scene');
   if(canvas?.getContext){
    const lab=Object.keys(MX.labs).find(k=>MX.labs[k]===r.lab);
    Art.scene(canvas,r.title==='マクロ量子研を訪ねて'?'macroLab':r.place,r.week%52,lab);
   }
   const actor=el.querySelector('.mem-face');
   if(r.board)el.querySelectorAll('.mem-board canvas').forEach((c,i)=>{
     if(c.getContext)Art.standee(c,r.board.cast[i],'joy','front');
   });
   const text=r.lines[line].text;
   if(actor?.getContext)Art.standee(actor,r.portraits[Number(actor.dataset.index)][1],/[！!]/.test(text)?'joy':/[？?]/.test(text)?'focus':'normal','front');
  }
  function command(action,id){
   if(action==='memory-tab'&&stages[id]){tab=+id;return 'memories'}
   if(action==='memory-read'&&rows[id]){chosen=+id;line=0;scroll=window.scrollY??0;return 'memory'}
   if(action==='memory-prev')line=Math.max(0,line-1);
   if(action==='memory-close'||action==='memory-next'&&++line===current().lines.length)return 'memories';
   return 'memory';
  }
  return {open,list,filter,scene,command,paint,get scroll(){return scroll}};
 }
 return {key,create,collect,marker,visit,askVisitor,visitRecord,finish,sentPanel};
})();

