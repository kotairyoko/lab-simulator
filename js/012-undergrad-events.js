
'use strict';
globalThis.WeekEvents = (() => {
  const weeks = Object.freeze({
    recreationSpring:5, firstChoice:10, taPresentation:13, entrance:21, free:23, theme:27, recreationFall:31, fallExam:34,
    midterm:37, review:38, thesis:44, retake:45, winterExam:47, conference:50, graduation:51
  });
  const springRecreationWeek=s=>s.flags.springRecreationWeek ?? weeks.recreationSpring;
  const recreationOpening='今日は研究室のレクか。今回は何をやるんだろう？';
  const exams = {
    [weeks.entrance]: {name:'本学の大学院入試（夏）', short:'夏の院試（本学）', route:'home', cutoff:42},
    [weeks.fallExam]: {name:'他大学の大学院入試（秋）', short:'秋の院試（他大学）', route:'nov', cutoff:35},
    [weeks.winterExam]: {name:'本学の大学院入試（冬）', short:'冬の院試（本学）', route:'feb', cutoff:30}
  };
  const destinations={home:'固体量子研（本学）',macro:'マクロ量子研（他大学）',beam:'量子ビーム研（本学）'};
  const chosenExam=id=>id==='beam'?weeks.winterExam:id==='macro'?weeks.fallExam:weeks.entrance;
  const examOption=id=>destinations[id]+'　'+G.date(chosenExam(id))+'の院試';
  // A trial always starts from the same B4 research record. Its entrance exam
  // belongs to the lab selected on the trial screen, even in the B4 log.
  function trialRoute(s,id){
    const week=chosenExam(id),exam=exams[week];
    s.route=exam.route;
    s.flags.firstChoice=id;
    if(week===weeks.entrance)return;
    delete s.flags.entranceApplication;
    Object.assign(s.examLog[0],{week,cutoff:exam.cutoff});
    for(const item of s.history){
      if(item.week===12)item.lines=item.lines.map(line=>line==='大学院入試の願書提出'?Seasonal.title(12,s):
        line==='手帳の8月第4週に「院試本番」と書き込んだ。'?'手帳の'+G.date(week)+'に「院試本番」と書き込んだ。':line);
      if(item.week===weeks.entrance)item.lines=item.lines.filter(line=>!line.startsWith('本学の大学院入試'));
      if(item.week===week)item.lines.push(exam.name+'・合格発表',exam.name+'　合格！');
    }
  }
  function wantsExam(s,w) {
    return w>=chosenExam(s.flags?.firstChoice);
  }
  function nextExam(s) {
    if(s.route)return null;
    const week=[weeks.entrance,weeks.fallExam,weeks.winterExam].find(w=>w>=s.week&&wantsExam(s,w)&&!s.examLog.some(e=>e.week===w));
    return week===undefined?null:{week,...exams[week]};
  }
  function examAdvice(s) {
    const exam=nextExam(s);
    if(!exam)return '';
    const margin=s.stats.study-exam.cutoff;
    if(margin>10)return '今の過去問の出来なら、合格圏に入ってると思うで。';
    if(margin>=-5)return '今の過去問の出来なら、合格できるか微妙なとこやな。';
    return '今の過去問の出来やと、ちょっと心配やな。苦手なとこ、一緒に復習しよか。';
  }
  function submission(s,week) {
    if(week<weeks.thesis || week>weeks.graduation || !s.research.thesis || s.flags.delivered)return null;
    if(week===weeks.thesis && !slideLevel(s))return null;
    const last=week===weeks.graduation;
    return {type:'fixed',key:'submitThesis',week,title:last?'卒論提出の最終日':'卒業論文の提出',actor:'prof',
      text:last?'今年度の締め切りは今日だよ。今、卒論を受け取ってもいいかな？':
        '最後まで書き上げたね。この原稿で提出する？',
      place:'room',location:'卒論の受付・教員室',pose:'normal',
      choices:[{id:'submit',label:'卒論を提出する（週を消費しない）'},
        {id:'later',label:last?'未提出のまま卒業を延期する':'今週は提出を見送る'}]};
  }

  // Only use plots already in the deck. A result analyzed after the last
  // slide edit is not evidence for the abstract unless it was swapped in.
  function conferenceTitles(s) {
    const r=s.research, nmr=r.topic==='nmr';
    const figures=r.graphs.flatMap((g,index)=>{
      if(!g.series?.length)return [];
      const prepared=!!r.slides && (!r.slideFigures || r.slideFigures.includes(g.key));
      const graph=prepared?projectedFigure(s,{index,key:g.key,edition:'slide'}):g;
      const ids=graph.sourceIds || g.key.split(':').slice(1).map(Number);
      const items=ids.map(id=>r.raw.find(raw=>raw.id===id)).filter(Boolean);
      return [{index,prepared,graph,items,kind:graph.kind || graph.key.split(':')[0]}];
    });
    const slides=figures.filter(f=>f.prepared);
    const deck=slides.length?slides:figures;
    const candidates=[];
    function add(label,refs){
      if(candidates.some(c=>c.label===label))return;
      const used=[...new Set(refs)].sort((a,b)=>a.index-b.index);
      const source=(slides.length?'スライド':'研究ノート')+'　'+used.map(f=>'図'+(f.index+1)).join('・');
      candidates.push({id:'title:'+candidates.length,label,source,figures:used.map(f=>f.graph.key)});
    }
    const phase=deck.find(f=>f.kind==='phase');
    if(phase)add(nmr?'NMRで調べた反強磁性体の磁場–温度相図':
      '電気抵抗測定から求めた試料'+phase.graph.sample+'の磁場–温度相図',[phase]);
    const plots=deck.filter(f=>f.kind!=='phase');
    if(nmr)nmrTitles(plots,add);
    else resistanceTitles(r,plots,add);
    // A legacy save may have no surviving figures at all.
    if(!candidates.length)return [{id:'topic:'+r.topic,label:Research.summary(s).theme || '卒業研究の進捗',source:'卒研テーマ'}];
    return candidates.slice(0,3);
  }

  function nmrTitles(plots,add){
    const groups=new Map();
    for(const f of plots){
      const mode=f.graph.nmrMode || (f.items[0] && AnalysisData.measurementType(f.items[0]));
      const key=f.graph.comparisonCategory || (['single','pair'].includes(f.kind)?mode:f.kind);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(f);
    }
    const rates=groups.get('t1rate') || [];
    const shifts=groups.get('knight') || [];
    const matched=(a,b)=>a.items.some(x=>b.items.some(y=>
      x.sample===y.sample && Research.fieldOf(x)===Research.fieldOf(y)));
    for(const a of shifts){
      const b=rates.find(f=>matched(a,f));
      if(b){add('反強磁性体におけるナイトシフトと核スピン格子緩和率の温度依存性',[a,b]);break;}
    }
    if(groups.has('splitH'))add('反強磁性体におけるNMR共鳴線の分裂幅の磁場依存性',[groups.get('splitH')[0]]);
    const topics={knight:'ナイトシフト',t1rate:'核スピン格子緩和率（1/T₁）',t1t:'1/T₁T',splitT:'NMR共鳴線の分裂幅',
      linewidth:'NMRスペクトル線幅',spectrum:'NMRスペクトル',t1:'核磁化の回復曲線',slope:'NMRスペクトルの微分信号'};
    for(const [key,name] of Object.entries(topics)){
      const rows=groups.get(key);
      if(!rows)continue;
      const first=rows.find(f=>f.kind==='pair') || rows[0];
      const raw=first.items[0];
      const other=raw && rows.find(f=>f.items.some(x=>x.sample===raw.sample && Research.fieldOf(x)!==Research.fieldOf(raw)));
      const scope=other?'磁場依存性':'温度依存性';
      add('反強磁性体における'+name+'の'+scope,other?[first,other]:[first]);
    }
  }

  function resistanceTitles(r,plots,add){
    // A comparison plot can support the claim on its own. Two separate plots
    // can also support it when all but the parameter in question agree.
    const rows=plots.flatMap(f=>f.items.map(item=>({f,item})));
    const matches=new Map();
    for(const [i,a] of rows.entries())for(const b of rows.slice(i+1)){
      if(a.item===b.item)continue;
      const axes=Research.comparisonChanges([a.item,b.item]);
      if(axes.length>1)continue;
      const key=axes[0] || 'repeat';
      if(!matches.has(key) || a.f===b.f)matches.set(key,[a,b]);
    }
    const suggest=(key,makeTitle)=>{
      const pair=matches.get(key);
      if(!pair)return;
      const items=pair.map(x=>x.item);
      const marks=pair.map(({item,f})=>AnalysisData.resistanceMarks(item.points,f.graph));
      const tc=AnalysisData.usesPeak(pair[0].f.graph)===AnalysisData.usesPeak(pair[1].f.graph) &&
        marks.every(list=>list.some(p=>p.label==='Tc'));
      const extra=marks.some(list=>list.some(p=>p.label==='異常'));
      add(makeTitle('試料'+items[0].sample,tc,extra),pair.map(x=>x.f));
    };
    suggest('range',()=> '電気抵抗測定における自動レンジと固定レンジの比較');
    suggest('sample',(sample,tc,extra)=>r.topic==='double' && extra?
      '電気抵抗に現れる二段の変化とその試料依存性':
      tc?'電気抵抗測定による試料AとBの超伝導転移温度の比較':'試料AとBにおける電気抵抗の温度依存性の比較');
    suggest('field',(sample,tc,extra)=>extra && ['double','own-hard'].includes(r.topic)?
      sample+'の電気抵抗に現れる高温側の異常の磁場依存性':
      sample+'の'+(tc?'超伝導転移温度':'電気抵抗')+'の磁場依存性');
    suggest('repeat',sample=>sample+'の電気抵抗測定における再現性の検討');
    suggest('fine',sample=>sample+'の電気抵抗測定における温度刻みの影響');
    if(!matches.size && plots.length){
      const f=plots.find(row=>row.kind==='pair') || plots[0];
      const item=f.items[0];
      if(!item || f.items.length>1)add('異なる測定条件における電気抵抗の温度依存性',[f]);
      else {
        const prefix=Research.fieldOf(item)+' Tにおける試料'+item.sample+'の';
        const extra=AnalysisData.resistanceMarks(item.points,f.graph).some(p=>p.label==='異常');
        add(prefix+(f.graph.resistanceDerivative || f.kind==='slope'?'電気抵抗とその温度微分':
          extra?'電気抵抗に現れる二段の変化':'電気抵抗の温度依存性'),[f]);
      }
    }
  }
  function conferenceRegistration(s,week) {
    return {type:'fixed',key:'conferenceRegistration',week,title:'日本物理学会・発表申込',
      actor:'self',place:'room',location:'学会の申込画面',text:'どの演題で申し込みますか？',
      selectedTitleId:null,submitLabel:'この演題で申し込む',choices:conferenceTitles(s)};
  }
  const conferenceSubject=s=>s.flags.conferenceTitle?'「'+s.flags.conferenceTitle+'」':'卒研の成果';
  const conferenceResult=s=>'日本物理学会で'+conferenceSubject(s)+'を発表した。';
  const conferenceProxyResult=s=>'先生が代わりに'+conferenceSubject(s)+'を発表してくださった。客席で聞きながら、悔しくてたまらなかった。';

  function restoreTalkBeats(s,c) {
    const beats=leadIn(s,c.event);
    const index=beats.length-c.remaining.length-1;
    if(!beats[index])return;
    const prior=c.text, reply=c.lines?.[0];
    Object.assign(c,beats[index],{remaining:beats.slice(index+1)});
    const log=s.dialogueLog?.scenes?.at(-1);
    if(log && log.week===c.week && log.lines?.[0]?.text===prior){
      log.lines[0].text=c.text;
      if(reply && c.lines?.[0])for(const line of log.lines){
        if('自分「'+line.text+'」'===reply)line.text=c.lines[0].slice(3,-1);
      }
    }
  }
  function restoreConference(s) {
    const form=s.pending?.choice;
    const stale=label=>!s.flags.analysisIdea && label?.endsWith('電気抵抗とその温度微分');
    if(form?.key==='conferenceRegistration' && form.choices.some(c=>c.source==='卒研テーマ'||stale(c.label))){
      const next=conferenceRegistration(s,form.week);
      if(next.choices.some(c=>c.figures))Object.assign(form,next);
    }
    if(!s.flags.conference)return;
    // Prior acceptances already reserved the undergraduate's only eligible talk.
    const replace=!s.flags.conferenceTitle || stale(s.flags.conferenceTitle);
    if(replace){
      if(s.flags.conferenceTitle)s.flags.conferenceTitle=s.flags.conferenceTitle.replace('電気抵抗とその温度微分','電気抵抗の温度依存性');
      else s.flags.conferenceTitle=conferenceTitles(s)[0]?.label;
    }
    const c=s.pending?.choice;
    if(c?.type==='fixedBeat' && c.event?.key==='conference' && !c.event.qa){
      const graph=projectedFigure(s,c.event.figure);
      if(replace || graph?.yLabel==='規格化抵抗' && !AnalysisData.usesPeak(graph))restoreTalkBeats(s,c);
    }
    if(!replace)return;
    if(c?.key==='conference' || s.receipt?.event?.key==='conference'){
      for(const entry of [c,s.receipt,s.receipt?.event,s.pending]){
        if(entry?.lines)entry.lines=entry.lines.map(line=>{
          if(line==='日本物理学会で成果を発表した。')return conferenceResult(s);
          if(line==='先生が代わりに登壇した。自分は客席で発表を聞いた。')return conferenceProxyResult(s);
          return line;
        });
      }
    }
  }

  // Positions are stable, but phase diagrams and literature upgrades change in place.
  function leadingFigure(research) {
    let best = -1;
    research.graphs.forEach((graph,index) => {
      if (graph.series?.length && (best < 0 || graph.level >= research.graphs[best].level)) best = index;
    });
    if (best < 0) return null;
    return {index:best, key:research.graphs[best].key};
  }

  const copyFigure=graph=>JSON.parse(JSON.stringify(graph));
  // Keep the mutable parts of prepared slides. Reuse the immutable measurements
  // rather than copying every multi-temperature NMR series into all three saves.
  function editionOf(graph) {
    if(graph.kind==='phase' || graph.key?.startsWith('phase:'))return copyFigure(graph);
    const edition={level:graph.level,resistanceDerivative:Boolean(graph.resistanceDerivative)};
    if(graph.yLabel==='規格化抵抗'){
      // A later insight changes how the notebook is read, not the prepared slides.
      edition.name=graph.name;
      edition.tcCriterion=AnalysisData.usesPeak(graph)?'peak':'onset';
      if(graph.observation)edition.observation=graph.observation;
      if(graph.anomalyNote)edition.anomalyNote=graph.anomalyNote;
    }
    return edition;
  }
  function prepareFigures(r,deck='slide') {
    r[deck+'Figures']=r.graphs.map(graph=>graph.key);
    r[deck+'Editions']=Object.fromEntries(r.graphs.map(graph=>[graph.key,editionOf(graph)]));
  }
  function projectedFigure(s,ref) {
    if(!ref)return null;
    const r=s.research, graph=r.graphs[ref.index]?.key===ref.key?r.graphs[ref.index]:
      r.archivedSlopes?.[ref.key]||r.graphs.find(g=>g.key===ref.key);
    if(!graph?.series?.length || graph.key!==ref.key)return null;
    if(!ref.edition)return graph;
    if(ref.edition==='defense' && s.flags.defenseEdition?.key===ref.key)return s.flags.defenseEdition;
    const saved=r[ref.edition+'Editions']?.[graph.key];
    return saved?.series?saved:saved?{...graph,...saved}:graph;
  }
  function revised(old,graph) {
    return old.level!==graph.level || Boolean(old.resistanceDerivative)!==Boolean(graph.resistanceDerivative) ||
      (graph.yLabel==='規格化抵抗' && AnalysisData.usesPeak(old)!==AnalysisData.usesPeak(graph)) ||
      (graph.kind==='phase' && (JSON.stringify(old.series)!==JSON.stringify(graph.series) ||
       JSON.stringify(old.phaseSources)!==JSON.stringify(graph.phaseSources) ||
       JSON.stringify(old.rangeChecks||[])!==JSON.stringify(graph.rangeChecks||[])));
  }
  function restoreSlideFigures(s) {
    const r=s.research;
    if(r.slides && !Array.isArray(r.slideFigures))restoreSlideKeys(s);
    for(const deck of ['slide','retake']){
      const keys=r[deck+'Figures'];
      if(!keys || r[deck+'Editions'])continue;
      r[deck+'Editions']=Object.fromEntries(r.graphs.filter(graph=>keys.includes(graph.key))
        .map(graph=>[graph.key,editionOf(graph)]));
    }
  }
  function restoreSlideKeys(s) {
    const r=s.research;
    // Earlier versions kept the slides and figure creation dates in the weekly
    // journal. Exclude figures known to have been added after the last edit.
    const lines=s.history.flatMap(entry=>entry.lines || []).concat(s.pending?.lines || []);
    const slideEdit=lines.findLastIndex(line=>typeof line==='string' && line.includes('スライドが Lv.'));
    const added=new Set();
    if(slideEdit>=0)for(const line of lines.slice(slideEdit+1)){
      const figure=/^図(\d+)「.*研究ノートに追加。$/.exec(line);
      if(figure)added.add(r.graphs[Number(figure[1])-1]?.key);
      if(typeof line==='string' && line.includes('相図を作成！')){
        const phase=r.graphs.find(g=>g.kind==='phase' && line.startsWith(g.name+'を作成'));
        if(phase)added.add(phase.key);
      }
    }
    r.slideFigures=r.graphs.map(g=>g.key).filter(key=>!added.has(key));
  }

  const deckFor=(r,week)=>week===weeks.retake && r.retakeSlides && !r.slides?'retake':'slide';
  // A normal-state run contributes a measurement limit, never a second transition.
  const phaseLimits=graph=>graph.series.find(row=>row.measurementLimit || row.label?.includes('測定下限'))?.points||[];
  // A field can contribute both Tc and a higher-temperature anomaly.
  // Count each field once, including fields where only a lower limit is known.
  const phaseFields=graph=>[...new Set(graph.series.flatMap(row=>row.points.map(([field])=>field)))];
  function phaseSummary(graph){
    const count=phaseFields(graph).length;
    const transitions=new Set(graph.series[0].points.map(([field])=>field)).size;
    return count+'磁場'+(phaseLimits(graph).length?'（転移を確認したのは'+transitions+'磁場）':'');
  }
  function figureVersion(graph){
    const detail=graph.kind==='phase'?phaseFields(graph).length+'磁場・':
      graph.yLabel==='規格化抵抗'?(AnalysisData.usesPeak(graph)?'微分ピーク・':'オンセット・'):'';
    return detail+'Lv.'+graph.level;
  }
  function slideOptions(s,week) {
    const r=s.research;
    const deck=deckFor(r,week), prepared=r[deck+'Figures'];
    const plan=s.flags.midtermPlan;
    const focus=plan && week>weeks.midterm ? progress(s,plan) : null;
    return r.graphs.flatMap((graph,index)=>{
      if(!graph.series?.length)return [];
      const ref={index,key:graph.key}, saved={...ref,edition:deck};
      const original=projectedFigure(s,saved);
      const changed=Boolean(prepared?.includes(graph.key) && revised(original,graph));
      const replace=changed || (Array.isArray(prepared) && !prepared.includes(graph.key));
      const label='図'+(index+1)+'　'+graph.name;
      const options=[];
      if(changed)options.push({id:'prepared:'+index,label:'図'+(index+1)+'　'+original.name+'（準備済み・'+figureVersion(original)+'）',
        figure:saved,replace:false});
      options.push({id:'figure:'+index,label:label+(changed?'（更新版に差し替え・'+figureVersion(graph)+'）':
        replace?'（差し替えて発表）':'（準備済み）'),figure:ref,replace,
        fromPlan:Boolean(focus?.done && focus.graph?.key===graph.key)});
      return options;
    });
  }

  function representativeFigure(s) {
    const ref = s.flags.defenseFigure;
    const graph = ref && s.research.graphs[ref.index];
    return graph?.series?.length && graph.key === ref.key ?
      (s.flags.defenseEdition?{...ref,edition:'defense'}:ref) : null;
  }

  function retrospective(s) {
    const figure=representativeFigure(s);
    if(!figure || !s.flags.defenseEdition)return null;
    const first=projectedFigure(s,figure);
    const now=s.research.graphs[figure.index];
    const latest={key:now.key,index:figure.index};
    const title='図'+(figure.index+1)+'「'+first.name+'」';
    // Slides can be older than the notebook on the day of the talk. Older
    // saves have only the slide and the current figure, so don't infer dates.
    const atTalk=s.flags.defenseNotebook;
    const after=atTalk && revised(atTalk,now);
    const before=atTalk && revised(first,atTalk);
    const firstNew=s.flags.defenseCount;
    const last=s.research.graphs.at(-1);
    if(!after && Number.isInteger(firstNew) && firstNew<s.research.graphs.length){
      return {figure,latest:{index:s.research.graphs.length-1,key:last.key},title,
        latestLabel:'年度末の研究ノート（発表後に作成）',
        answer:'発表のあと、どうしても確かめたいことがあって、もう一枚、図を作ったんです。',
        feedback:'それがこの図か。最後まで自分の疑問を追いかけたんやね。'};
    }
    if(!revised(first,now))return null;
    const latestLabel='年度末の研究ノート'+(after?'（発表後に更新）':before?'（発表までに更新）':'');
    const result={figure,latest,title,latestLabel};
    const baseline=after?atTalk:first;
    const when=after?'発表のあとに':before?'発表までに':'';
    if(first.kind==='phase'){
      const fields=phaseFields(baseline);
      const extra=phaseFields(now).filter(field=>!fields.includes(field));
      const limit=phaseLimits(now).find(([field])=>extra.includes(field));
      if(limit)return {...result,answer:limit[0]+' Tでは、'+limit[1]+' Kまで冷やしても抵抗が残りました。',
        feedback:when+'転移が見えなかった磁場も書き込んだんやね。測定した温度の範囲まで分かるのがええね。'};
      if(extra.length)return {...result,
        answer:'発表では、'+phaseFields(first).length+'通りの磁場で測った結果を載せました。'+
          (before && after && phaseFields(first).length!==fields.length?'発表の日には、ノートにもう'+fields.length+'通りの結果がありました。':''),
        feedback:when+extra.map(field=>field+' T').join('と')+'の点も加えたんやね。'+
          (extra.length===1?'この一点があると、相境界がぐっと見やすいなあ。':'磁場でどう変わるか、よく見えるね。')};
      if(JSON.stringify(baseline.rangeChecks||[])!==JSON.stringify(now.rangeChecks||[])){
        const checked=now.rangeChecks?.find(check=>check.status==='absent' &&
          !baseline.rangeChecks?.some(old=>old.fieldT===check.fieldT && old.status==='absent'));
        return {...result,answer:'あの段差、レンジの切り替えで出たんじゃないかと思ったんです。',
          feedback:checked?when+checked.fieldT+' Tでレンジを固定したら、段差が消えたんやね。測り方までよく確かめたね。':
            when+'レンジの切り替えも図に書き込んだんやね。これなら、あとで測定条件を確かめられるね。'};
      }
      if(now.series.some(row=>row.label?.includes('異常')) && !baseline.series.some(row=>row.label?.includes('異常')))return {...result,
        answer:'発表でお見せしたのは、超伝導の転移温度だけでした。',
        feedback:when+'高温側の異常も書き込んだんやね。二つの温度が磁場でどう動くか、よく分かるよ。'};
      if(JSON.stringify(baseline.series)!==JSON.stringify(now.series))return {...result,
        answer:'転移の位置が気になって、もう一度確かめました。',
        feedback:when+'相図を描き直したんやね。どの点を確かめたか、よく分かるよ。'};
    }
    return {...result,
      answer:before && !after?'発表には準備していた図を使いました。そのとき、ノートにはもう新しい図があったんです。':
        before && after?'発表の直前まで迷っていたんです。終わってから、もう一度描き直しました。':
        'もう少し見やすくできそうだったので、描き直してみたんです。',
      feedback:now.resistanceDerivative && !baseline.resistanceDerivative?
        when+'抵抗と変化率を並べたんやね。どこで転移したか、一目で分かるよ。':
        after?'ここまで丁寧に仕上げたんやね。発表が終わってからも、よく頑張ったね。':
        'この一枚にいろんな工夫を重ねたんやね。よく頑張ったね。'};
  }

  function comparisonContext(research, graph) {
    const ids = graph.sourceIds || graph.key.split(':').slice(1).map(Number);
    const items = ids.map(id => research.raw.find(raw => raw.id === id));
    const count = graph.comparisonCategory ? ids.length : graph.series.length;
    if (items.length !== count || !items.every(Boolean)) return {ids, count, kind:'unknown'};
    const changes = Research.comparisonChanges(items);
    const names = {sample:'試料', field:'磁場', range:'記録レンジ', fine:'測定点の刻み'};
    return {ids, count, kind:changes.length > 1 ? 'mixed' : changes[0] || 'repeat',
      conditions:changes.map(change => names[change]).join('・')};
  }

  function knightDialogue(graph) {
    const branches={low:'低周波側 ',high:'高周波側 '};
    const temperatures=new Map();
    for(const series of graph.series){
      for(const [temp,shift] of series.points){
        if(!temperatures.has(temp))temperatures.set(temp,[]);
        temperatures.get(temp).push((branches[series.branch]||'')+shift.toFixed(2)+'%');
      }
    }
    const sorted=[...temperatures.keys()].sort((a,b)=>a-b);
    const describe=temp=>temp+' Kでは'+temperatures.get(temp).join('、');
    const split=graph.series.some(s=>s.branch==='low' || s.branch==='high');
    const legacy=!graph.series.some(s=>s.branch) && graph.observation?.includes('重心');
    const method=legacy?'スペクトルの重心と基準周波数の差から求めました。':'ピークの周波数から基準周波数を引いて、基準周波数で割りました。';
    return {question:'ナイトシフトはどう求めましたか？　低温側と高温側の値を教えてください。',
      answer:method+(split?'分裂したあとは、二つのピークを別々に追いました。':'')+
        describe(sorted[0])+'、'+describe(sorted.at(-1))+'です。'};
  }

  function spectrumDialogue(graph) {
    const marks=AnalysisData.spectrumAnnotations(graph);
    const comparison=graph.key.startsWith('pair:');
    const traces=graph.series.map((trace,i)=>{
      const peaks=marks.filter(mark=>mark.seriesIndex===i);
      const measurement=graph.sourceIds?.[i] || graph.key.split(':')[i+1];
      const label=comparison?'測定'+measurement:trace.label;
      const frequency=peak=>graph.xLabel===AnalysisData.frequencyRatio?'f/f₀ = '+peak.x.toFixed(5):peak.x.toFixed(3)+' MHz';
      const result=peaks.length===2?frequency(peaks[0])+'と'+frequency(peaks[1])+'に分裂していました':
        peaks.length===1?frequency(peaks[0])+'に一つのピークが見えました':'ピークを判別できませんでした';
      return {temp:/^(\d+(?:\.\d+)?)\s*K$/.exec(label)?.[1],split:peaks.length===2,text:label+'では'+result+'。'};
    });
    if(comparison)return {question:graph.xLabel===AnalysisData.frequencyRatio?
      '各磁場でピークは何本見えますか？　横軸の f/f₀ で位置を教えてください。':'それぞれのスペクトルで、ピークは何本、どの周波数に見えますか？',
      answer:traces.map(trace=>trace.text).join('')};
    const sorted=traces.filter(t=>t.temp!==undefined).sort((a,b)=>Number(a.temp)-Number(b.temp));
    if(sorted.length>1) {
      const selected=new Set([sorted.at(-1),sorted.find(t=>t.split),sorted[0]]);
      return {question:'温度を下げると、スペクトルはどう変わりましたか？',
        answer:[...selected].filter(Boolean).map(trace=>trace.text).join('')};
    }
    return {question:'ピークはどの周波数に見えますか？',answer:traces[0].text};
  }

  // Questions use only the projected edition. The overall review below may
  // also refer to measurements analyzed elsewhere in the notebook by this date.
  const kelvin=x=>'約'+x.toFixed(2)+' K';
  function contrastQuestion(research,graph){
    if(research.topic==='own-easy' && graph.rangeChecks?.length){
      const check=graph.rangeChecks.find(c=>c.status==='absent') || graph.rangeChecks.find(c=>c.status==='unverified');
      if(check)return {focus:'range',question:'この相図で、'+check.fieldT+' Tの段差に別の印を付けたのはなぜですか？',
        answer:'自動レンジで'+kelvin(check.temperatureK)+'に段差が見えました。'+(check.status==='absent'?
          'レンジを固定すると消えたので、切り替えの影響を考えて転移とは区別しました。':
          'まだレンジを固定して確かめていないので、転移とは区別しました。')};
    }
    if(!graph.key?.startsWith('pair:') || !['own-easy','double','own-hard'].includes(research.topic))return;
    const items=(graph.sourceIds||[]).map(id=>research.raw.find(raw=>raw.id===id)).filter(Boolean);
    if(research.topic==='own-hard'){
      const anomalies=resolvedAnomalies(items,graph);
      const pair=fieldContrast(anomalies);
      if(pair)return {focus:'anomaly',question:'超伝導転移のほかに見えた小さな異常は、磁場を変えるとどうなりましたか？',
        answer:'試料'+pair[0].sample+'で、'+pair.map(p=>p.field+' Tでは'+kelvin(p.t)).join('、')+
          (AnalysisData.usesPeak(graph)?'に変化率のピークを確認しました。':'から抵抗に小さな変化が見えました。')+'別の相転移かどうかはまだ分かりません。'};
      return;
    }
    const c=Research.resistanceContrast(items,graph);
    if(!c)return;
    const where=Research.fieldOf(c.first)+' T';
    const tc='Tcは'+(c.kind==='range'?'自動レンジで':'試料Aで')+kelvin(c.tc1)+(c.kind==='range'?'、固定レンジで':'、Bで')+kelvin(c.tc2)+'です。';
    if(c.kind==='range' && c.extra1!==null && c.extra2===null)return {
      focus:'range',question:'試料'+c.first.sample+'の'+where+'でレンジを固定したら、あの段差はどうなりましたか？',
      answer:'自動レンジで'+kelvin(c.extra1)+'に見えた段差は、レンジを固定すると消えました。'+tc+'段差はレンジの切り替えで出たのかもしれません。'};
    if(c.kind==='sample' && c.extra1!==null && c.extra2===null)return {
      focus:'sample',question:where+'で抵抗が二段に下がるのは、試料AとBで共通ですか？',
      answer:'試料Aでは'+kelvin(c.extra1)+'にも異常が見えましたが、Bでは確認できませんでした。'+tc+'高温側の異常は試料によって違うようです。'};
    return {focus:c.kind==='range'?'range':'sample',question:c.kind==='range'?'レンジによって高温側の段差は変わりましたか？':'試料を替えても高温側の異常は見えましたか？',
      answer:(c.extra1===null && c.extra2===null?'どちらの測定でも高温側の変化は確認できませんでした。':
        (c.kind==='range'?'自動レンジ':'試料A')+(c.extra1===null?'では見えず、':'では'+kelvin(c.extra1)+'に、')+
        (c.kind==='range'?'固定レンジ':'試料B')+'では'+kelvin(c.extra2)+'に見えました。')+tc};
  }

  function resolvedAnomalies(items,graph){
    return items.flatMap(raw=>{
      const anomaly=AnalysisData.resistanceMarks(raw.points,graph).find(mark=>mark.label==='異常');
      return anomaly?[{sample:raw.sample,field:Research.fieldOf(raw),fine:!!raw.fine,t:anomaly.x}]:[];
    });
  }
  function fieldContrast(peaks){
    for(const a of peaks){
      const b=peaks.find(b=>b.sample===a.sample && b.fine===a.fine && b.field>a.field);
      if(b)return [a,b];
    }
  }

  function nmrReview(r,items){
    const phase=r.graphs.find(g=>g.phaseSources?.length>=3);
    if(phase)return Research.sampleLabel(r,phase.sample,'の')+'NMR信号から、'+phase.phaseSources.length+'通りの磁場で転移温度を見積もり、相図にまとめられたね。';
    const graphs=new Map(r.graphs.map(g=>[g.key,g]));
    const spectra=items.filter(raw=>raw.nmrMode==='spectrum' && AnalysisData.spectrumTransition(graphs.get('single:'+raw.id),true));
    const rates=items.filter(raw=>graphs.has('t1rate:'+raw.id) && AnalysisData.measuredTransition(graphs.get('t1rate:'+raw.id),'t1rate',raw));
    const both=spectra.find(a=>rates.some(b=>b.sample===a.sample && Research.fieldOf(a)===Research.fieldOf(b)));
    if(both)return Research.sampleLabel(r,both.sample,'に')+Research.fieldOf(both)+' Tの磁場をかけて、スペクトルの分裂と1/T₁の低下を両方捉えたね。';
    if(spectra.length)return '信号を見つけて、冷やすとピークが二本に分かれるところまで追えたね。';
    if(rates.length)return '磁化の回復からT₁を求めて、低温で1/T₁が下がる様子を捉えたね。';
    if(items.some(raw=>raw.nmrMode==='t1'))return '試料の信号を捉えて、磁化が戻る速さを回復曲線から調べられたね。';
    return '反強磁性体の信号を見つけたね。ピークの形までよく分かるよ。';
  }

  function themeReview(s){
    const r=s.research,items=Research.analyzedMeasurements(s);
    if(!items.length)return r.raw.length?'データは取れたね。まずは一枚、図を描いてみよう。':
      'どんな結果が出たら何が言えるか、測る前に考えておこうね。';
    if(r.topic==='nmr')return nmrReview(r,items);
    if(items.every(raw=>raw.noTransition))return '最低温度でも抵抗が残っているね。磁場を弱くして、転移が見えるか確かめたいね。';
    const graph=projectedFigure(s,representativeFigure(s)) || r.graphs.find(g=>g.yLabel==='規格化抵抗');
    if(r.topic==='own-hard'){
      const peaks=resolvedAnomalies(items,graph),pair=fieldContrast(peaks);
      if(pair)return '試料'+pair[0].sample+'の小さな異常を、'+pair[0].field+' Tと'+pair[1].field+' Tで追えたね。正体を探る手がかりだよ。';
      if(peaks.length>1 && peaks.some((p,i)=>peaks.slice(i+1).some(q=>p.sample===q.sample && p.field===q.field && p.fine===q.fine)))
        return '同じ条件で高温側の異常が繰り返し現れたね。再現性を確かめたのは大きな一歩だよ。';
      return peaks.length?'超伝導転移より高温の'+kelvin(peaks[0].t)+'にも'+
        (AnalysisData.usesPeak(graph)?'変化率のピーク':'小さな変化')+'があるね。磁場を変えたらどう動くかな。':
        '抵抗の温度変化は追えたね。もう一つの異常があるかどうかは、これだけでは決められないね。';
    }
    const c=Research.resistanceContrast(items,graph);
    if(r.topic==='own-easy'){
      if(!c)return 'レンジの影響を切り分けるには、試料・磁場・精度をそろえて自動と固定を比べたいね。';
      if(c.extra1!==null && c.extra2===null)return '固定レンジで段差が消えても超伝導転移は残ったね。装置の影響を切り分けたのが今回の成果だよ。';
      return '記録レンジだけを変えて比較できたね。段差が切り替えの影響かどうかは、まだ断定できないね。';
    }
    if(r.topic==='double'){
      if(c && c.extra1!==null && c.extra2===null)return '同じ条件で、高温側の異常がAでだけ見えたんやね。二段になる理由を探る手がかりだよ。';
      if(c)return '試料AとBを同じ条件で比べられたね。高温側の変化が片方だけに現れるかは、まだ判断できないね。';
      return '試料を替えても抵抗が二段に下がるかな。磁場と精度をそろえて比べてみたいね。';
    }
    if(c)return Research.fieldOf(c.first)+' Tで試料AにもBにも超伝導転移が見えたね。条件をそろえて確かめたのがいいね。';
    const samples=new Set(items.filter(raw=>AnalysisData.resistanceMarks(raw.points,graph).some(p=>p.label==='Tc')).map(raw=>raw.sample));
    if(samples.size>1)return '両方の試料で超伝導転移を捉えたね。Tcの違いを議論するなら、磁場と精度もそろえたいね。';
    return samples.size?'試料'+[...samples][0]+'の転移は確認できたね。別の試料でも同じように見えるかな。':
      '抵抗の変化を図にできたね。転移温度を読み取るには、もう少し測定点が要りそうだね。';
  }

  function rehearsalMemory(s) {
    const {partner,partnerRehearsal,partnerRehearsalStage:stage}=s.flags;
    if(partnerRehearsal!=='practiced')return '';
    return {
      ito:stage==='slides'?'「今のひと言、最初に聞きたかったな」って灯が言ってくれたっけ。よし、あのひと言から始めよう。':
        stage?'灯が気に入ってくれた、あのたとえ話から始めよう。':
        '灯と練習したとき、話す順番を変えたら、すっと言えたんだ。あのときの調子でいこう。',
      yu:'悠が時計を見てくれたときみたいに、最初のひと言はゆっくり。……よし。',
      shiori:stage==='slides'?'栞に「この図、最初に見るのはどこ？」って聞かれたっけ。図を出したら、まずそこを指そう。':
        stage?'「それで何が分かったの？」って、栞が身を乗り出してくれたっけ。研究のきっかけから話そう。':
        '栞が途中で聞いてくれたこと、初めて聞く人も気になるよな。そこは丁寧に話そう。',
      rin:'奏恵に聞かれた、最初に知りたかったこと。そこから話せば、きっと伝わる。',
      gaku:stage==='intro'?'岳に聞かれて思い出した、最初に不思議だと思ったこと。今日はそこから話そう。':
        stage?'岳が図を指さしてくれたところ、あそこから説明したら話がつながったんだ。今日もあの順番でいこう。':
        '岳に話したときみたいに、自分が一番面白いと思ったところから話そう。'
    }[partner] || '';
  }

  // A second projection during the defense should extend the discussion,
  // even if the student has brought two plots of the same kind.
  function followUp(research,graph){
    const raw=research.raw.find(d=>d.id===graph.sourceIds?.[0]);
    const at=raw?Research.fieldOf(raw)+' Tで':'';
    if(raw?.nmrMode==='spectrum' && graph.kind==='single'){
      const estimate=AnalysisData.measuredTransition(graph,'spectrum',raw);
      if(estimate)return {focus:'splitOnset',question:'この図では、分裂が始まる温度をどこまで絞れますか？',
        answer:at+'は、'+(estimate.temperatureRange?
          estimate.temperatureRange.join('～')+' Kの間です。この間に測定点がないので、幅を持たせています。':
          '分裂の温度変化から約'+estimate.temperatureK+' Kと見積もりました。')};
    }
    if(raw?.nmrMode==='t1')return {focus:'wait',question:'磁化の戻りが遅いとき、測定時間はどう決めますか？',
      answer:'最後の数点で磁化がまだ増えていたら、待ち時間を延ばして平衡値を確かめます。'};
    if(research.topic==='nmr')return {focus:'grid',question:'二つの図を比べるとき、測った温度が違うところはどうしますか？',
      answer:'まず同じ温度で測った点を比べます。点の間で変化していそうなところは、両方の条件で測り足します。'};
    return {focus:'norm',question:'二つの図で、変化の大きさをそのまま比べてもいいですか？',
      answer:'試料の形や電極の間隔で抵抗値が変わるので、同じ温度での抵抗を基準に規格化して比べます。'};
  }

  function conferenceDialogue(research,graph,asked=[]) {
    const [kind]=graph.key.split(':');
    const first=graph.series[0];
    if(kind==='phase'){
      const [field,temp]=first.points.at(-1);
      const limit=phaseLimits(graph).at(-1);
      if(limit)return {focus:'limit',question:'この相図の測定下限の印は、どんな意味ですか？',
        answer:limit[0]+' Tでは、'+limit[1]+' Kまで冷やしても抵抗が残りました。転移温度を読み取れたのは'+field+' Tまでです。'};
      const interval=graph.phaseSources?.find(row=>row.fieldT===field)?.temperatureRange;
      const value=interval?interval.join('～')+' K':kelvin(temp);
      const feature=research.topic==='nmr'?'転移温度':'超伝導転移のオンセット温度';
      return {focus:'highField',question:'この相図で、いちばん強い磁場をかけたときの'+feature+'を教えてください。',
        answer:Research.sampleLabel(research,graph.sample,'に')+field+' Tをかけたときは、'+value+'です。'};
    }
    if(kind==='splitH')return {focus:'splitField',question:'磁場ごとに測定温度が違うところは、どう比較しましたか？',
      answer:'たとえば'+first.label+'なら、その温度で二本が分かれて見えた磁場だけで比べています。ほかの温度のデータで補間はしていません。'};
    if(kind==='splitT' || kind==='t1t'){
      const qty=kind==='t1t'?'1/T₁T':'分裂幅',unit=kind==='t1t'?' s⁻¹ K⁻¹':' MHz';
      const [t,y]=first.points[0],value=Number(y.toPrecision(3));
      return {focus:'lowest',question:'いちばん低い温度での'+qty+'を教えてください。',
        responses:[t+' Kで約'+value+unit,'最低温度の '+t+' K の点を指す',t+' Kで約'+value+(kind==='t1t'?' s⁻¹':' kHz'),
          kind==='t1t'?'緩和率を温度で割ったから、単位にも K⁻¹ が付くね。':'分裂幅は横軸の温度と縦軸の周波数差を組にして伝えよう。'],
        answer:t+' Kで、'+qty+'は約'+value+unit+'です。'};
    }
    if(kind==='t1rate' || kind==='linewidth'){
      const rate=kind==='t1rate', quantity=rate?'1/T₁':'線幅';
      const at=([t,y])=>t+' Kで'+(rate?y.toFixed(2)+' s⁻¹':y.toFixed(3)+' MHz');
      const [a,b]=first.points,unit=rate?' s⁻¹':' MHz';
      const wrongUnit=rate?' s':' kHz';
      const values=first.points.slice(0,2).map(at).join('、');
      return {focus:'twoPoints',question:quantity+'の低温側の二点、もう一度数値を教えていただけますか？',
        responses:b?[values,at(a)+'。もう一点は確認します',values.replaceAll(unit,wrongUnit),
          rate?'1/T₁ は時間の逆数だから、単位は s⁻¹ だね。':'線幅を伝える前に縦軸の単位が MHz か kHz か確かめよう。']:null,
        answer:quantity+'は'+values+'です。'};
    }
    if(kind==='knight'){
      const low=graph.series.find(row=>row.branch==='low')?.points[0];
      const high=graph.series.find(row=>row.branch==='high')?.points[0];
      if(low && high && low[0]===high[0])return {
        focus:'knightPair',question:'分裂した二本のナイトシフトは、いちばん低い温度でどれくらい離れていますか？',
        answer:low[0]+' Kでは、低周波側が'+low[1].toFixed(2)+'%、高周波側が'+high[1].toFixed(2)+'%で、差は約'+Math.abs(high[1]-low[1]).toFixed(2)+'パーセントポイントです。'};
    }
    if(kind==='single' && first.fit && graph.recoveryFitVersion){
      return {focus:'equilibrium',question:'磁化回復のフィットで、平衡磁化は固定しましたか？',
        answer:'いいえ、M(∞) も T₁ と一緒に求めました。'+first.label+'の T₁ は '+Number(first.fit.t1.toPrecision(3))+' s です。'};
    }
    if(kind==='single' && graph.yLabel==='規格化抵抗' && research.topic==='resist'){
      const tc=AnalysisData.resistanceMarks(first.points,graph).find(mark=>mark.label==='Tc');
      if(tc)return {focus:'arrow',question:'図の矢印は、抵抗がゼロになった温度ですか？',
        answer:AnalysisData.usesPeak(graph)?
          'いえ、抵抗の変化がいちばん急なところです。dR/dT のピークから、Tc を'+kelvin(tc.x)+'と読み取りました。':
          'いえ、試料を冷やしていって、抵抗が下がり始めたところです。この測定では'+kelvin(tc.x)+'です。'};
    }
    const original=defenseDialogue(research,graph);
    if(!asked.some(text=>text.includes(original.question)))return original;
    if(research.topic==='nmr'){
      const raw=research.raw.find(d=>d.id===graph.sourceIds?.[0]);
      if(kind==='single' && raw?.nmrMode==='spectrum'){
        const marks=AnalysisData.spectrumAnnotations(graph);
        const split=graph.series.map((trace,i)=>({label:trace.label,peaks:marks.filter(m=>m.seriesIndex===i)}))
          .filter(t=>t.peaks.length===2).sort((a,b)=>parseFloat(a.label)-parseFloat(b.label))[0];
        if(split)return {focus:'spacing',question:'二本のピークの間隔を、一例でいいので教えていただけますか？',
          answer:Research.fieldOf(raw)+' T、'+split.label+'では、二本の周波数の差は約'+
            Math.abs(split.peaks[1].x-split.peaks[0].x).toFixed(3)+' MHzです。'};
      }
      if(raw?.nmrMode==='t1')return {focus:'both',question:'低温での緩和の変化が、スペクトルの変化と対応するかどう確かめますか？',
        answer:'同じ磁場で測ったスペクトルと1/T₁を並べて、変化が始まる温度の範囲を比べます。'};
      return {focus:'frequency',question:'違う磁場のスペクトルを比べるとき、ピークの位置はどう扱いますか？',
        answer:'磁場によって基準周波数も変わるので、そこからのずれを基準周波数で割って比べます。'};
    }
    if(research.topic==='own-easy')return {focus:'range',question:'装置のレンジ切り替えで、段差が見えることはありませんか？',
      answer:'はい。試料と磁場はそのままにして、自動レンジで見えた段差が固定レンジでも残るかが判断の手がかりです。'};
    if(research.topic==='double')return {focus:'sample',question:'抵抗が二段で下がるかどうか、試料の違いだけを見るにはどうしますか？',
      answer:'磁場も温度の刻みもそろえて試料AとBを測ります。変化が近いと、点が粗いだけで一段に見えてしまうので。'};
    if(research.topic==='own-hard')return {focus:'anomaly',question:'小さな異常が超伝導転移とは別にあるとしたら、どう見分けますか？',
      answer:'同じ試料で磁場を変えます。抵抗が急に下がる温度と、小さな異常の温度が別々に動くかを見たいです。'};
    return {focus:'criteria',question:'抵抗が下がり始める温度と、変化が最も急な温度は区別していますか？',
      answer:'はい。転移に幅があるので、どちらの基準で読んだ温度なのかを明記して比べます。'};
  }

  function defenseDialogue(research, graph) {
    const contrast=contrastQuestion(research,graph);
    if(contrast)return contrast;
    const finding = Research.shoulderFinding(graph);
    if (finding) return {question:finding.question,answer:finding.answer};
    const [kind] = String(graph.key || '').split(':');
    if (kind==='pair' && graph.comparisonCategory){
      const quantity=graph.comparisonCategory==='knight'?'ナイトシフト':'1/T₁';
      const context=comparisonContext(research,graph);
      const items=context.ids.map(id=>research.raw.find(raw=>raw.id===id)).filter(Boolean);
      const conditions={
        sample:'磁場と測定温度をそろえて、試料AとBを比べました。',
        field:Research.sampleLabel(research,items[0]?.sample,'で、')+'磁場を'+items.map(item=>Research.fieldOf(item)+' T').join('、')+'と変えました。',
        fine:'同じ試料と磁場で、温度の刻みを変えて測りました。',
        repeat:'同じ条件で測り直して、どれくらい再現するかを調べました。',
        mixed:(context.conditions||'複数の条件')+'が異なるため、どれが効いたかはまだ分かりません。'
      };
      const split=graph.series.some(line=>line.branch==='low');
      return {question:quantity+'の温度依存性を比較するとき、どんな点に気をつけましたか？',
        answer:(conditions[context.kind] || '')+(split?
          'ピークが二本に分かれたところでは、低周波側と高周波側を別々に追いました。':
          '同じ温度で測った点どうしを比べました。')};
    }
    if (kind==='t1t')return {question:'1/T₁をさらに温度で割るのはどうしてですか？',
      answer:'緩和率が温度に比例していれば、1/T₁T は一定になります。その関係がどこで崩れるかを見たいからです。'};
    if (kind==='splitT' || kind==='splitH')return {question:'ピークを一本しか区別できないとき、分裂幅はどう扱いましたか？',
      answer:'ゼロとは限らないので、二本を見分けられた点だけを使い、高周波側と低周波側のピーク位置の差を求めました。'};
    if (kind==='knight')return knightDialogue(graph);
    if (kind==='linewidth') {
      const points=graph.series[0].points;
      const at=([t,w])=>t+' Kで'+w.toFixed(3)+' MHz';
      return {question:'スペクトルが二本に分かれた温度では、どの幅を線幅として読みましたか？',
        answer:'背景を引いてから、最大強度の半分の高さで、いちばん外側の交点どうしの幅を測りました。'+at(points.at(-1))+'、'+at(points[0])+'です。'};
    }
    if (kind==='t1rate') {
      const points=graph.series[0].points;
      const first=points[0], last=points.at(-1);
      const method=graph.recoveryFitVersion
        ? '各温度の回復曲線を指数関数でフィットし、平衡磁化 M(∞) と T₁ を求めました。'
        : '各温度の回復曲線を指数関数でフィットして T₁ を求めました。';
      const raw=research.raw.find(r=>r.id===(graph.sourceIds?.[0] ?? Number(graph.key.split(':')[1])));
      if(raw?.nmrThermalVersion>=3 && !raw.fine){
        const describe=([t,rate])=>t+' Kで'+rate.toFixed(2)+' s⁻¹';
        return {focus:'lowRates',question:'低温で1/T₁がどれくらい変わったか、測定値を教えてください。',
          answer:method+'1/T₁は、'+points.slice(0,3).reverse().map(describe).join('、')+'でした。高精度測定で点を増やせば、下がり始める温度を絞り込めそうです。'};
      }
      if(raw?.nmrThermalVersion>=2){
        const peak=points.reduce((a,b)=>a[1]>=b[1]?a:b);
        return {focus:'rateChange',question:'温度を下げていくと、1/T₁はどこで大きく変化しましたか？',
          answer:method+'冷やすと1/T₁は'+peak[0]+' Kあたりでほぼ一定の'+peak[1].toFixed(2)+' s⁻¹になり、'+first[0]+' Kでは'+first[1].toFixed(2)+' s⁻¹まで下がりました。'};
      }
      return {question:'回復曲線から1/T₁をどう求めましたか？　温度による違いも教えてください。',
        answer:method+'T₁ の逆数は、'+first[0]+' Kでは'+first[1].toFixed(2)+
          ' s⁻¹、'+last[0]+' Kでは'+last[1].toFixed(2)+' s⁻¹です。'};
    }
    if (kind === 'phase') {
      const points = graph.series[0].points;
      const low = points[0], high = points[points.length - 1];
      const anomaly=research.topic!=='nmr' && graph.series.find(row=>row.label?.includes('異常'))?.points.find(([field])=>points.some(([tcField])=>tcField===field));
      if(anomaly){
        const [field,temperature]=anomaly;
        const tc=points.find(([tcField])=>tcField===field)[1];
        return {focus:'phaseTwo',question:'相図の'+field+' Tにある二つの点は、それぞれ何の温度ですか？',
          answer:'試料'+graph.sample+'を'+field.toFixed(1)+' Tで冷やすと、まず'+temperature.toFixed(2)+' Kで高温側の異常が見えました。超伝導転移のオンセットは'+tc.toFixed(2)+' Kです。'};
      }
      const feature=research.topic==='nmr'?'転移温度':'超伝導転移のオンセット温度';
      const interval=field=>graph.phaseSources?.find(row=>row.fieldT===field)?.temperatureRange;
      const describe=([field,temperature])=>{
        const range=interval(field);
        const value=range?range.join('～'):research.topic==='nmr'?String(temperature):temperature.toFixed(2);
        return field.toFixed(1)+' Tで'+value+' K';
      };
      const limit=phaseLimits(graph).at(-1);
      const limitNote=limit?limit[0]+' Tでは、'+limit[1]+' Kまで冷やしても転移は見えませんでした。':'';
      const [lowMin,lowMax]=interval(low[0])||[low[1],low[1]];
      const [highMin,highMax]=interval(high[0])||[high[1],high[1]];
      const trend=highMax<lowMin?'磁場を強くすると下がりました。':highMin>lowMax?'磁場を強くすると上がりました。':
        'この温度間隔では、はっきりした差は読み取れませんでした。';
      return {question:'この相図で、磁場を変えると'+feature+'はどう動きましたか？',
        answer:Research.sampleLabel(research,graph.sample,'を')+phaseFields(graph).length+'通りの磁場で測りました。'+describe(low)+'、'+describe(high)+'です。'+trend+limitNote};
    }
    const nmr = research.topic === 'nmr';
    const sourceId = graph.sourceIds?.[0] ?? Number(graph.key.split(':')[1]);
    const raw = research.raw.find(item=>item.id===sourceId);
    if((graph.recoveryFitVersion || (graph.nmrMode||raw?.nmrMode)==='t1') && (kind==='single' || kind==='pair')){
      if(graph.recoveryFitVersion && graph.series[0]?.fit){
        const {label,fit}=graph.series[0];
        return {question:'回復曲線の点と実線はそれぞれ何を表しますか？　このフィットで何を求めましたか？',
          answer:'点は待ち時間 t ごとの磁化から計算した [M(∞) − M(t)] / M(∞) です。'+
            '測定データから平衡磁化 M(∞) と T₁ を求めました。実線はその T₁ を使って描いた exp(−t/T₁) です。'+
            label+'の T₁ は '+Number(fit.t1.toPrecision(3))+' s です。'};
      }
      const vertical=graph.yLabel?.includes('規格化')?'平衡値で規格化した磁化':'測定した磁化 M(t)';
      return {question:'回復曲線の横軸と縦軸は何ですか？　このデータからどんな量が求まりますか？',
        answer:'横軸は飽和させてからの待ち時間、縦軸は'+vertical+'です。磁化が戻る速さからスピン格子緩和時間 T₁ を求められます。'};
    }
    if(nmr && (kind==='single' || kind==='pair'))return spectrumDialogue(graph);
    if(graph.noTransition && raw?.points?.length && (kind==='single'||kind==='slope')){
      return {focus:'noTc',question:'この磁場では、超伝導転移が見えましたか？',
        answer:Research.fieldOf(raw)+' Tでは、'+raw.points[0][0]+' Kまで冷やしても抵抗が残り、転移温度は読み取れませんでした。'};
    }
    const unit = raw?.nmrMode==='t1' ? ' s' : nmr ? ' MHz' : ' K';
    const feature = nmr ? 'ピークの周波数' : AnalysisData.usesPeak(graph)?'dR/dTのピークから求めたTc':'転移のオンセット温度';
    const position = x => '約'+x.toFixed(nmr ? 1 : 2)+unit;
    if(kind==='single' && graph.yLabel==='規格化抵抗'){
      const marks=AnalysisData.resistanceMarks(graph.series[0].points,graph);
      if(marks.length){
        const upper=research.topic==='own-easy' && !(raw?.fixedRange ?? raw?.changed)?'自動レンジで見えた段差':'高温側の異常';
        const values=marks.map(mark=>(mark.label==='異常'?upper:mark.label)+'は'+position(mark.x)).join('、');
        if(!AnalysisData.usesPeak(graph))return {
          question:'矢印を付けた温度は、どうやって決めましたか？',
          answer:'高温側から順に見て、抵抗が下がり始めるところに矢印を付けました。'+values+'です。'};
        return {question:graph.resistanceDerivative?'抵抗とその変化率を一緒に描いて、何が読みやすくなりましたか？':'矢印を付けた温度は、どうやって決めましたか？',
          answer:(graph.resistanceDerivative?'抵抗が急に変わる温度が、上の図ではピークとして見えます。':
            '隣り合う測定点から抵抗の変化率を求め、dR/dTがピークになる温度に矢印を付けました。')+values+'です。'};
      }
      if(graph.resistanceDerivative){
        const derivative=Research.slopePoints(graph.series[0].points);
        if(derivative.length){
          const steepest=derivative.reduce((best,p)=>p[1]>best[1]?p:best);
          return {question:'抵抗とその変化率を一緒に描いて、何が読みやすくなりましたか？',
            answer:'測定範囲で傾きが最も大きいのは'+position(steepest[0])+'です。転移に対応するピークを確認するには、周辺の温度も測りたいです。'};
        }
      }
    }
    if (kind === 'slope' && graph.series[0]?.points?.length) {
      const steepest = graph.series[0].points.reduce((best,p) => Math.abs(p[1]) > Math.abs(best[1]) ? p : best);
      const temp=graph.series[0].temperatureK;
      const at=Number.isFinite(temp)?temp+' Kの':'';
      return {question:at+'元の曲線は、どのあたりで一番急に変わりましたか？',
        answer:'傾きの絶対値が最大になったのは'+position(steepest[0])+'です。'};
    }
    const values = graph.series.map(series => (nmr?Research.traceFeature(series.points,true):AnalysisData.resistanceMarks(series.points,graph).find(mark=>mark.label==='Tc'))?.x);
    if (kind === 'pair') {
      const context = comparisonContext(research,graph);
      const questions = {
        sample:'試料AとBで、'+feature+'はそれぞれいくつですか？',
        field:'磁場を変えると、'+feature+'はどうなりましたか？',
        range:'記録レンジを切り替えると、'+feature+'も変わりましたか？',
        fine:'測定点の間隔を変えると、'+feature+'に違いはありましたか？',
        repeat:'同じ条件で測り直しても、'+feature+'は一致しましたか？',
        mixed:context.conditions+'が違う測定ですね。それぞれの'+feature+'を教えてください。',
        unknown:'それぞれの曲線で、'+feature+'はどこに見えますか？'
      };
      const question = context.count+'本の曲線を重ねましたね。'+questions[context.kind];
      const measured = [], missing = [];
      values.forEach((value,index) => {
        const label = context.ids[index] ? '測定'+context.ids[index] : graph.series[index].label;
        if (Number.isFinite(value)) measured.push(label+'で'+position(value));
        else missing.push(label);
      });
      if(!nmr && missing.length && graph.series.every(row=>row.points?.length)){
        const limits=graph.series.flatMap((row,i)=>{
          if(Number.isFinite(values[i]))return [];
          const [t,y]=row.points.reduce((a,b)=>a[0]<b[0]?a:b);
          const name=context.ids[i]?'測定'+context.ids[i]:row.label;
          return [name+'は'+t+' Kで'+y.toFixed(3)];
        });
        const intro=context.count+'本の曲線を重ねましたね。';
        if(!measured.length)return {focus:'noTc',
          question:intro+'それぞれ、測定下限で規格化抵抗はどれくらい残りましたか？',
          answer:limits.join('、')+'です。測定範囲では転移温度を読み取れませんでした。'};
        return {focus:'pair',question:intro+'どの測定から転移温度を読めましたか？　ほかの測定ではどこまで冷やしましたか？',
          answer:feature+'は、'+measured.join('、')+'でした。'+missing.join('・')+'では転移温度を読み取れませんでした。最低温度での規格化抵抗を挙げると、'+limits.join('、')+'です。'};
      }
      let answer = measured.length ? feature+'は、'+measured.join('、')+'でした。' : '';
      if (missing.length) answer += missing.join('・')+'では、測定範囲内で'+feature+'を読み取れませんでした。';
      if (context.kind==='mixed') answer += '次は条件を一つずつ変えて、どれが効いているのか確かめたいです。';
      return {question,answer};
    }
    if (Number.isFinite(values[0])) return {question:'この図から読み取った'+feature+'を教えてください。',
      answer:'この測定では'+position(values[0])+'です。'+(nmr?'磁場を変えるとどう動くか、確かめたいです。':'試料を替えても同じ値になるか、確かめたいです。')};
    return {focus:'rangeExtend',question:'もう少し測り足すなら、どのあたりですか？',
      answer:'今の範囲では曲線の全体像が分からないので、両側に範囲を広げて測りたいです。'};
  }

  // Short response strategies fit on the buttons. Exact readings (including
  // units and bounds) stay in the original, slide-specific explanation.
  // Each row gives a complete answer, a partial answer, an error and a teaching point.
  const responses={
    firstShoulder:['抵抗が急に下がる手前の、小さな肩を指す','超伝導転移で抵抗が急に下がるところを指す','二種類の超伝導が共存していると説明する',
      '最初に気づいた小さな変化を、温度も添えて伝えられるといいね。'],
    shoulder:['肩が見えたか、どの測定のどの位置かを示す','抵抗が急に下がる温度だけを示す','曲線の肩を二つ目の超伝導転移と断定する',
      '曲線のどこに肩が見えるかと、その原因まで分かるかは、分けて考えよう。'],
    sample:['条件をそろえた試料AとBで、異常の有無を比べる','試料Aだけで温度の刻みを細かくする','試料ごとに磁場を変えて、違いを試料差とする',
      '試料だけを替えると、その違いがずっと見やすくなるね。'],
    range:['同じ試料と磁場で、レンジを固定しても段差が残るかを見る','自動レンジのまま、同じ段差が出るかを調べる','自動レンジで段差が再現すれば相転移と判断する',
      '同じところでレンジが切り替われば、装置由来の段差も再現するよ。'],
    anomaly:['小さな異常と超伝導転移の温度を磁場ごとに追う','ゼロ磁場で二つの変化の大きさを比べる','二つの変化を一つにまとめて転移温度を決める',
      '二つの温度が磁場に対して同じように動くかが手がかりになるね。'],
    criteria:['下がり始めと傾きが最大の点を区別して示す','どの試料でも抵抗が半分になる点を読む','どちらも同じ温度として扱う',
      '転移に幅があると、どこを読むかで温度が変わるよ。'],
    onset:['高温側から抵抗が下がり始める点を示す','抵抗の落ち幅の中点を示す','抵抗がゼロになった点を示す',
      'オンセットは、冷やしたときに抵抗が下がり始めるところだよ。'],
    derivative:['抵抗の傾きが最大の位置と微分の山を対応させる','抵抗が下がり始める位置だけを指す','抵抗がゼロになる位置を微分の山とする',
      '微分の山では、温度を少し変えただけで抵抗が大きく変わるんだ。'],
    slope:['傾きの絶対値が最大になる温度を読む','大きく変化した温度域だけを示す','元の曲線の値が最大になる温度を読む',
      '変化の速さは、元の曲線の傾きに表れるよ。'],
    norm:['同じ温度での抵抗を基準に規格化して比べる','同じ温度区間を切り出して並べる','測定電流が同じなら抵抗値をそのまま比べる',
      '試料の形や電極の間隔でも抵抗値は変わるよ。'],
    noTc:['到達した最低温度と、そこで残った抵抗を示す','転移が見えなかったことだけを伝える','最低温度をそのまま転移温度とする',
      'どこまで冷やしたのかが、この結果を解釈する鍵だよ。'],
    limit:['その磁場で測れた最低温度と、転移の有無を伝える','そこまで冷やしたことだけを伝える','印の位置で転移が起きたと答える',
      '転移を見つけた点と、測定を終えた点を区別しよう。'],
    phase:['弱い磁場と強い磁場の値を、読み取れる精度で比べる','温度が一番高い点だけを紹介する','点の間も直線に沿って転移したと答える',
      '測定した磁場と温度を組にすると、変化の大きさが伝わるね。'],
    phaseTwo:['同じ磁場で高温側の異常と超伝導転移を読み分ける','超伝導転移の温度だけを読み上げる','二種類の点を同じ転移のばらつきとする',
      '同じ磁場で冷やすと何がどの順で起きたかをたどってみよう。'],
    highField:['最大磁場の実測点で、磁場と温度をセットで答える','強磁場側での温度変化の傾向を話す','相図の線を延長して温度軸との交点を読む',
      '相図の右端の点で、横軸の磁場と縦軸の温度を一緒に読もう。'],
    pair:['測定ごとの値と、図からは読み取れない点を区別する','変化の大きい曲線を一つ選んで説明する','全曲線を平均した温度を各測定の値として示す',
      '測定条件ごとに同じ基準で読めるか、順に確認していこう。'],
    splitOnset:['分裂が見える点と見えない点で温度範囲を絞る','分裂を確認できた最低温度を示す','測定点の中間が正確な転移温度だと答える',
      '温度の刻みより細かく言えるかどうかは、測定点を見て判断しよう。'],
    splitField:['同じ温度で二本を区別できる磁場だけを使う','磁場ごとに最も近い温度の点を選ぶ','別の温度の点も同じ温度のデータとして使う',
      '温度をそろえると、磁場に対する変化を取り出せるね。'],
    split:['二本を区別できた点でピーク位置の差をとる','一本に見える温度域だけを示す','一本に見えた点の分裂幅をすべてゼロとする',
      '二本が近いと分解できないこともあるよ。'],
    spacing:['同じ温度の二本のピーク周波数の差を示す','二本に分かれて見える温度だけを伝える','片方のピークの半値全幅を読み上げる',
      '一本の線の幅と、二本のピークの間隔を区別しよう。'],
    spectrum:['温度ごとにピークの本数と位置を示す','温度ごとにいちばん高いピークだけを追う','信号の高さをそのまま分裂幅として比べる',
      '線の本数とピーク位置を追うと、温度による変化が見えるね。'],
    peak:['横軸を確かめ、各ピークの位置を読み取る','信号が最も強い一点だけを答える','ピークの高さを周波数として答える',
      'ピークがいくつあるかを確認して、横軸の値を読もう。'],
    knight:['基準からの周波数のずれを基準周波数で割り、両端の温度で示す','各温度でのピーク周波数をそのまま示す','周波数のずれをピークの高さで割る',
      'ナイトシフトで知りたいのは、基準周波数に対するずれの割合だよ。'],
    knightPair:['最低温度の二つのシフトを読み、差をとる','低周波側のシフトだけを読み上げる','二つのシフトの平均を間隔として示す',
      '同じ温度での二つの値を引き算すれば、シフトの差が求まるよ。'],
    frequency:['基準周波数からのずれを基準周波数で割る','基準周波数からのずれを MHz で比べる','各磁場で同じ基準周波数を使って重ねる',
      '基準周波数自体が磁場によって変わるのがポイントだね。'],
    linewidth:['背景を引き、半分の高さの最も外側の交点を使う','高い方のピーク一本の幅を測る','二本のピーク位置の差を線幅とする',
      'この図ではスペクトル全体の半値幅を測ったんだね。'],
    wait:['最後の数点で磁化が落ち着くまで待ち時間を延ばす','短い待ち時間の点を増やして立ち上がりを見る','最初に測った温度と同じ待ち時間で打ち切る',
      '平衡磁化に近づいたところまで測れているか、確認しよう。'],
    equilibrium:['平衡磁化も T₁ も回復曲線から求める','最後の一点を平衡磁化の目安にする','飽和直後の磁化を平衡磁化として固定する',
      '待ち時間が足りないと、最後の点でもまだ磁化が戻りきっていないことがあるよ。'],
    fit:['測定点と指数関数のフィットを区別し、M(∞) と T₁ を示す','待ち時間とともに磁化が戻ることを説明する','実線は測定点を順につないだものと説明する',
      '点が何から求まって、実線が何を仮定したものかを伝えよう。'],
    recovery:['待ち時間と磁化の関係から T₁ を求める','長く待つと磁化が戻ることを話す','最後に測った待ち時間を T₁ とする',
      '回復にどれくらい時間がかかるかを曲線の形から読み取るんだね。'],
    t1rate:['各温度で回復曲線をフィットし、T₁ の逆数を比べる','磁化が速く戻る温度を紹介する','回復に時間がかかるほど 1/T₁ は大きいと答える',
      'T₁ が長いと、逆数の緩和率は小さくなるね。'],
    rateChange:['1/T₁ が変化する温度域と、その前後の値を示す','最低温度での緩和率だけを答える','最も高い温度を変化の始まりとする',
      '変化の前後の点を示すと、どれくらい下がったかが伝わるね。'],
    lowRates:['低温側の測定点を温度と緩和率の組で示す','一番低い温度での値だけを答える','低温側の平均値を各温度での値として答える',
      '測った点を順にたどれば、どこまで温度変化が分かったか説明できるよ。'],
    t1t:['緩和率が温度に比例する範囲を調べる','低温側の変化を拡大して見る','緩和率を温度で微分した値を求める',
      '1/T₁ が温度に比例するなら、温度で割った 1/T₁T は一定になるね。'],
    twoPoints:['低温側の二点を、それぞれ温度と単位を添えて答える','低温側の二点の差だけを答える','二点の平均をそれぞれの測定値とする',
      '温度と測定値を一組ずつ伝えると、聞き手も図を追いやすいよ。'],
    both:['同じ磁場で分裂と緩和率の変化が起きる温度域を比べる','スペクトルが分裂する温度だけを調べる','違う磁場で見えた二つの変化を同じ転移とみなす',
      '両方を同じ磁場で測り、温度の刻みも考えて比べよう。'],
    grid:['共通する温度で比べ、足りない温度を測り足す','最も温度の近い測定点を並べる','測った順番が同じ点を同じ温度とみなす',
      '温度が違うと、温度による変化と測定条件の差が混ざってしまうよ。'],
    comparison:['変えた条件を示し、同じ温度の点どうしを比べる','各曲線の最も目立つ変化を一つずつ示す','測定条件をまとめて変え、違いをすべて磁場の効果とする',
      '何を変えて、何をそろえた比較かを、最初に伝えておこう。'],
    rangeExtend:['曲線の両側に範囲を広げて全体の形を確かめる','今の範囲で点を細かく取る','範囲外の形は直線を延ばして決める',
      '今の図の端で、変化の途中を見ている可能性があるね。'],
    repeat:['試料と測定条件をそろえて、もう一度測る','ノートの測定条件を読み上げる','一つのデータを二通りの方法で解析して比べる',
      '再現性を確かめるには、測定そのものを繰り返してみよう。'],
    conditions:['変えた条件と、そろえた条件を記録に沿って示す','測った試料の名前だけを伝える','最初の予定をそのまま実験条件として答える',
      '実際の測定条件をノートで確かめて、何を比べる実験か伝えよう。'],
    plan:['中間発表で決めた課題と実際に進めた作業を話す','これからの測定の予定を話す','予定していた実験をすべて終えたと報告する',
      '前回から何が進んだか、具体的に一つ挙げてみよう。'],
    raw:['測定結果を図にして、追加測定が必要な範囲を探す','測定記録を日付順に整理する','測定値を見ずに結論を決める',
      'まず今の測定で何が分かるか、一枚の図にしてみよう。'],
    prepare:['試料と装置を確認して、まずデータを取る','測定手順をノートにまとめる','文献の測定値を自分の結果として使う',
      '最初のデータが取れれば、次に何を確かめるか考えられるよ。']
  };
  function answerFocus(s,graph,focus){
    if(focus && focus!=='arrow')return focus;
    if(focus==='arrow')return AnalysisData.usesPeak(graph)?'derivative':'onset';
    if(graph.shoulderSources?.length)return graph.shoulderSources[0].mode==='initial' && graph.shoulderSources.length===1 && !graph.key.startsWith('slope:')?'firstShoulder':'shoulder';
    const kind=graph.key.split(':')[0];
    if(graph.comparisonCategory)return 'comparison';
    if(kind==='splitT'||kind==='splitH')return 'split';
    if(kind==='single'||kind==='pair'){
      const raw=s.research.raw.find(o=>o.id===(graph.sourceIds?.[0]??Number(graph.key.split(':')[1])));
      if(graph.recoveryFitVersion || (graph.nmrMode||raw?.nmrMode)==='t1')
        return graph.recoveryFitVersion && graph.series[0].fit?'fit':'recovery';
      if(s.research.topic==='nmr')return kind==='single'&&graph.series.length>1?'spectrum':'peak';
      if(kind==='single')return AnalysisData.usesPeak(graph)?'derivative':'onset';
    }
    return kind;
  }
  function talkQuestion(s,event,qa,number=1){
    const meeting=event.key==='conference',graph=projectedFigure(s,qa.figure);
    const focus=answerFocus(s,graph,qa.focus);
    const [full,part,miss,tip]=qa.responses||responses[focus]||responses.conditions;
    const title=meeting?'日本物理学会・質疑応答':event.title+(event.primary?'　'+number+'/2':'');
    const text=meeting?'会場の奥から手が挙がった。「'+qa.question+'」':qa.text;
    // Stable ordering on reload, without consuming any experiment or event rolls.
    let hash=(s.cohortSeed||0)^event.week;
    for(const ch of text+(qa.figure?.key||''))hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0;
    const choices=[full,part,miss].map((label,i)=>({label,score:10-5*i}));
    for(let i=2;i>0;i--){
      const j=hash%(i+1);
      hash=Math.floor(hash/(i+1));
      [choices[i],choices[j]]=[choices[j],choices[i]];
    }
    choices.forEach((choice,i)=>{choice.id='answer:'+number+':'+i;});
    return {type:'talkQuestion',title,text,answer:qa.answer,tip,choices,figure:qa.figure,
      actor:meeting?'self':'prof',partner:meeting?undefined:'self',place:'classroom',pose:'focus',
      location:meeting?'物理学会・質疑応答':'卒論発表会場',editionLabel:meeting?'学会発表':'卒論発表'};
  }
  function answerTalk(c,selected){
    const {event,remaining,answer,tip,figure,editionLabel}=c;
    const full=selected.score===10;
    event.qa.push({question:c.text,score:selected.score});
    const text=(full?'うん、よく伝わったよ。':selected.score===5?'そこまで言えたら、あと一歩。':'そこはもう一度、考えてみようか。')+tip;
    const explanation=full?'自分「'+answer+'」':'次はこう答えよう。「'+answer+'」';
    // A second question has its own slide. Give feedback on the first one
    // before switching slides, but award the talk only on the final screen.
    if(remaining.length)return [{actor:event.actor,partner:'self',place:'classroom',location:c.location,
      figure,editionLabel,text,pose:full?'joy':'focus',lines:[explanation]},...remaining];
    event.text=text;
    event.pose=full?'joy':'focus';
    event.editionLabel=editionLabel;
    event.explanation=explanation;
    return [];
  }

  function restoreDefense(s) {
    const pending=s.pending, choice=pending?.choice;
    const event=choice?.type==='fixedBeat' ? choice.event : choice;
    if(s.research.topic==='own-easy' && event?.key==='midterm' && !event.applied){
      const repeat=event.choices.find(c=>c.id==='repeat');
      if(repeat)repeat.label=proposalText(s,proposal(s,projectedFigure(s,event.figure),'repeat'))?.label||plans.repeat.label;
    }
    if(s.research.topic==='nmr' && event?.key==='midterm' && event.choices.some(c=>c.id==='sample')){
      // Replace an obsolete, still unanswered proposal without replaying the talk.
      const current=refresh(s,event);
      if(current?.key==='midterm')Object.assign(event,current);
    }
    // v49 could already be partway through graduation when reloaded. Correct
    // only the stale line in the queued scene without replaying its rewards.
    if(event?.key==='graduation' && s.flags.delivered && !s.flags.defenseNotebook &&
       event.text?.includes('発表が終わってからも、よく頑張ったね。')){
      const review=retrospective(s);
      if(review){
        const logged=s.dialogueLog?.scenes?.at(-1);
        const old=event.text;
        event.text=review.feedback+'卒業おめでとう。';
        event.editionLabel=review.latestLabel;
        event.figure=review.latest;
        if(logged?.week===event.week && logged.lines?.[0]?.text===old)logged.lines[0].text=event.text;
      }
    }
    if(s.phase!=='resolving' || event?.key!=='presentation' || event.qa)return;
    const primary=event.primary || event, graph=projectedFigure(s,primary.figure);
    if(!graph)return;
    const onset=g=>g?.yLabel==='規格化抵抗' && !AnalysisData.usesPeak(g);
    // Earlier saves may have baked the peak temperatures into the exchange,
    // including its second, separately projected follow-up. Never replay rewards.
    const reread=onset(graph) || event.primary && onset(projectedFigure(s,event.figure));
    if(event.primary && !reread)return;
    const outdated=s.research.topic==='nmr'
      ? event.answer?.includes('線の中心') || event.text?.includes('ピークの周波数') ||
        event.answer?.includes('各温度で回復の速さを比べると') || event.answer?.includes('得られたT1の逆数を取りました')
      : reread || (event.figure?.key?.startsWith('single:') || event.figure?.key?.startsWith('pair:')) &&
        (event.text?.includes('オンセット温度') || event.answer?.startsWith('上の図では抵抗が下がり始めるところを')) ||
        event.text?.includes('規格化抵抗が半分になる温度') || event.text==='この相図で、磁場を変えると転移温度はどう動きましたか？';
    if(!outdated)return;
    let {question,answer}=defenseDialogue(s.research,graph);
    if(event.primary){
      const follow=planDiscussion(s,primary.figure,question);
      if(!follow || follow.figure?.key!==event.figure?.key)return;
      primary.text=question;
      primary.answer=answer;
      if(choice.type==='fixedBeat')restoreTalkBeats(s,choice);
      question=follow.text;
      answer=follow.answer;
    }else if(event.text?.startsWith('中間発表のときに相談した続きですね。')){
      question='中間発表のときに相談した続きですね。'+question;
    }
    if(event.applied && reread){
      s.flags.defenseQuestions=[event.primary?.text,question].filter(Boolean);
      const old=s.flags.themeReview;
      if(old){
        s.flags.themeReview=themeReview(s);
        if(s.flags.themeReview!==old)for(const entry of [event,pending]){
          if(entry.lines)entry.lines=entry.lines.map(line=>typeof line==='string'?line.replace(old,s.flags.themeReview):line);
        }
      }
    }
    if(event.text===question && event.answer===answer)return;
    const oldQuestion=event.text, oldAnswer=event.answer, oldLine='自分「'+oldAnswer+'」';
    event.text=question;
    event.answer=answer;
    for(const entry of [event,pending]){
      if(entry.lines)entry.lines=entry.lines.map(line=>line===oldLine?'自分「'+answer+'」':line);
    }
    const currentLog=s.dialogueLog?.scenes?.at(-1);
    if(currentLog && currentLog.title===event.title && currentLog.week===event.week &&
       currentLog.lines[0]?.text===oldQuestion){
      currentLog.lines[0].text=question;
      for(const line of currentLog.lines)if(line.text===oldAnswer)line.text=answer;
    }
  }

  // Offer an extra research direction only when the student can try it
  // immediately with the two figures they have in the notebook.
  function fieldPair(s,graph){
    if(!graph)return;
    const sources=Research.comparisonSources(s);
    // A slide can still show the fit or spectrum after K(T) or 1/T₁(T)
    // was extracted. Look for that measurement's *current* comparison source.
    const row=sources.find(e=>e.graph.key===graph.key ||
      (graph.key.startsWith('single:') && graph.key==='single:'+e.item.id));
    if(!row)return;
    const a=row.item;
    const other=sources.find(({kind,item:b})=>kind===row.kind &&
      Research.comparisonChanges([a,b]).join()==='field' &&
      !Research.comparisonOption(s,[a.id,b.id]).disabled);
    return other && [a.id,other.item.id].sort((a,b)=>a-b);
  }
  const plans = {
    overlay: {answer:'二つの磁場で測った結果を、同じ図に重ねてみます。',reply:'どの温度で差が出るか、よく見てみよう。'},
    field:  {label:'別の磁場でも転移温度を調べる',answer:'磁場を変えて、どの温度で転移が見えるか調べます。',reply:'いいね。同じ試料で、磁場だけ変えて比べてみよう。'},
    range:  {label:'試料と磁場はそのまま、レンジを固定して段差を確かめる',answer:'試料と磁場、測定精度をそろえて、レンジを固定しても段差が残るか確かめます。',reply:'うん。自動レンジで測ったときの曲線と重ねてみよう。'},
    repeatRange:{label:'同じ試料と磁場で、レンジを固定して再現性を確かめる',answer:'同じ試料と磁場で、レンジを固定して測り直します。',reply:'そうやね。レンジを変えても同じ曲線になるか見てみよう。'},
    repeat: {label:'同じ試料を同じ条件でもう一度測る',answer:'同じ条件でもう一度測って、再現するか確かめます。',reply:'どれくらいばらつくかも見ておこうか。'},
    sample: {label:'別の試料でも同じ条件で測る',answer:'試料だけ替えて、同じ特徴が出るか確かめたいです。',reply:'うん。磁場と測定の精度はそろえておこう。'},
    fine:   {label:'気になる範囲の測定点を増やす',answer:'変化が気になるところを、もっと細かく測ってみます。',reply:'そこを詳しく見れば、今の点と点の間で何が起きているか分かりそうやね。'},
    plot:   {label:'手元のデータをグラフにする',answer:'まずは手元のデータをグラフにしてみます。',reply:'図にすると、どこを測り足せばいいか見えてくるよ。'},
    knight: {label:'ナイトシフトの温度依存性を調べる',answer:'ピークの位置から、各温度のナイトシフトを求めます。',reply:'二本に分かれたところは、それぞれの位置を追ってみよう。'},
    widthField:{label:'別の磁場で線幅の変化を調べる',answer:'磁場を変えて、もう一度線幅を測りたいです。',reply:'線幅が広がり始める温度を比べてみよう。'},
    checkNmr:{label:'スペクトルの分裂と1/T₁の低下を比べる',answer:'ピークが分裂する温度と、1/T₁が下がり始める温度を比べます。',reply:'試料と磁場をそろえれば、二つの変化が同時に起きるか確かめられるね。'},
    fineNmr:{label:'低温側を高精度で測り直す',answer:'低温での変化を追いたいので、測る温度の間隔を狭めます。',reply:'それなら変化が始まる温度を絞り込めそうやね。'},
    rate:   {label:'1/T₁の温度依存性を調べる',answer:'温度ごとに1/T₁を求めて、グラフにします。',reply:'冷やすと緩和の速さがどう変わるか、楽しみだね。'},
    prepare:{label:'装置と試料の準備を確かめる',answer:'装置と試料の準備から始めます。',reply:'試料の番号と装置の設定を、ノートに残しておいてね。'},
    read:   {label:'先行研究を読んで測定条件を決める',answer:'先行研究を読んで、測定条件を決めたいです。',reply:'論文の図を見て、どこからどこまで測ったのか調べてみよう。'}
  };

  // Anchor the proposal to the slide shown, even when it is an older edition.
  // The follow-up is optional. It observes the player's results and never rolls.
  function conditions(setup,item){
    return {sample:item.sample,fieldT:Research.fieldOf(item),fine:Boolean(item.fine),
      method:setup.nmr?AnalysisData.measurementType(item):'resist',
      fixedRange:setup.rangeTest && Boolean(item.fixedRange ?? item.changed)};
  }
  // The instrument fixes the range on repeats. Comparing different samples
  // still requires the same range on the two traces.
  const sameConditions=(a,b,matchRange=false)=>Object.keys(a).every(k=>(!matchRange&&k==='fixedRange')||a[k]===b[k]);
  function rangeStep(s,target){
    if(!target?.fixedRange || !Research.measurementSetup(s)?.rangeTest)return null;
    const prior=s.research.raw.find(raw=>raw.sample===target.sample && Research.fieldOf(raw)===target.fieldT &&
      !!raw.fine===target.fine && !(raw.fixedRange??raw.changed));
    const name='試料'+target.sample+'を'+target.fieldT+' T・'+(target.fine?'高精度':'標準')+'で';
    return {prior,task:name+'測り、固定レンジの結果を比べる。',
      text:prior?'測定'+prior.id+'は自動レンジ。'+name+'もう一度測って、固定レンジにそろえよう。':
      name+'測ろう。初回は自動レンジ、もう一度測ると固定レンジになる。'};
  }
  // In the range project, the first repeat of an automatic sweep changes
  // the range. Use the source measurement so existing promises work too.
  const automaticRange=raw=>raw?.rangeTest && !(raw.fixedRange ?? raw.changed);
  const checksRange=(s,p)=>p?.id==='repeat' && automaticRange(s.research.raw.find(o=>o.id===p.sourceId));
  const hasStep=raw=>automaticRange(raw)&&AnalysisData.resistanceOnsets(raw.points||[]).some(m=>m.label==='異常');
  const checkingStep=(s,p)=>checksRange(s,p)&&hasStep(s.research.raw.find(o=>o.id===p.sourceId));
  const proposalText=(s,p)=>checksRange(s,p)?(checkingStep(s,p)?plans.range:plans.repeatRange):plans[p?.id];
  const quantity={t1:'1/T₁',spectrum:'スペクトル',resist:'電気抵抗'};
  function proposal(s,graph,id,pair){
    const r=s.research, setup=Research.measurementSetup(s);
    if(!setup)return null;
    if(setup.nmr && id==='sample')return null;
    const start={id,rawCount:r.raw.length};
    if(id==='prepare')return r.prepared?null:start;
    if(id==='read')return {...start,reading:r.reading};
    if(id==='overlay')return pair?{...start,pair}:null;
    const ids=graph?.sourceIds || graph?.key.split(':').slice(1).map(Number) || [];
    let sources=graph ? ids.map(k=>r.raw.find(raw=>raw.id===k)).filter(Boolean) : r.raw;
    if(id==='repeat' && setup.rangeTest){
      // Only ask about a step actually seen on one of the displayed traces.
      const stepped=sources.filter(hasStep);
      if(stepped.length)sources=stepped;
      else if(sources.some(o=>!automaticRange(o)))sources=sources.filter(o=>!automaticRange(o));
    }
    const has=key=>r.graphs.some(g=>g.key===key);
    for(const raw of sources){
      const plan={...start,sourceId:raw.id};
      if(['plot','rate','knight'].includes(id)){
        const key=({plot:'single',rate:'t1rate',knight:'knight'})[id]+':'+raw.id;
        if(!has(key))return {...plan,key};
        continue;
      }
      const target=conditions(setup,raw);
      if(id==='repeat' && automaticRange(raw))target.fixedRange=true;
      if(id==='field' || id==='widthField'){
        target.fieldT=setup.fields.find(h=>!r.raw.some(other=>other.sample===target.sample &&
          Research.fieldOf(other)===h && (id==='field'||AnalysisData.measurementType(other)==='spectrum')));
      }else if(id==='sample'){
        target.sample=raw.sample==='A'?'B':'A';
        // A second automatic sweep cannot be selected on this instrument.
        if(setup.rangeTest && !target.fixedRange && Research.measurementCommand(s,target)?.settings.fixedRange)continue;
      }else if(id==='fine' || id==='fineNmr'){
        if(raw.fine)continue;
        target.fine=true;
        if(r.raw.some(other=>sameConditions(target,conditions(setup,other),target.fixedRange)))continue;
      }else if(id==='checkNmr'){
        target.method=target.method==='spectrum'?'t1':'spectrum';
        const other=r.raw.filter(item=>item.sample===target.sample && Research.fieldOf(item)===target.fieldT &&
          AnalysisData.measurementType(item)===target.method);
        const result=target.method==='t1'?'t1rate:':'single:';
        if(other.some(item=>has(result+item.id)))continue;
        const existing=other.find(item=>!!item.fine===target.fine) || other[0];
        if(existing)plan.measured=existing.id;
      }
      if(setup.fields.includes(target.fieldT))return {...plan,target};
    }
    return null;
  }

  const fieldPlan=p=>p.id==='field'||p.id==='widthField';
  const needsAnalysis=p=>fieldPlan(p)||p.id==='checkNmr';
  function progress(s,p){
    const r=s.research, setup=Research.measurementSetup(s);
    const graph=r.graphs.find(g=>p.pair?g.kind==='pair' && p.pair.every(id=>g.sourceIds?.includes(id)):g.key===p.key);
    if(p.pair || p.key)return {done:!!graph,graph};
    if(p.id==='prepare')return {done:!!r.prepared};
    if(p.id==='read')return {done:r.reading>p.reading};
    const a=checksRange(s,p)?{...p.target,fixedRange:true}:p.target;
    if(!a || !setup)return {done:false};
    const source=fieldPlan(p) && r.raw.find(o=>o.id===p.sourceId);
    let mismatch;
    const matches=r.raw.filter((item,index)=>{
      if(p.measured===item.id)return true;
      if(index<p.rawCount)return false;
      const b=conditions(setup,item);
      if(p.id==='checkNmr')return a.sample===b.sample && a.fieldT===b.fieldT && a.method===b.method;
      if(fieldPlan(p)){
        if(a.sample!==b.sample || a.method!==b.method || r.raw.slice(0,p.rawCount).some(old=>
          old.sample===a.sample && Research.fieldOf(old)===b.fieldT &&
          (p.id==='field' || AnalysisData.measurementType(old)==='spectrum')))return false;
        if(source?Research.comparisonChanges([source,item]).join()==='field':
          sameConditions({...a,fieldT:b.fieldT},b,true))return true;
        mismatch=item;
        return false;
      }
      return sameConditions(a,b,p.id==='sample'||p.id==='repeat'||p.id==='fine'&&a.fixedRange);
    });
    const kind=p.id==='widthField'?'linewidth':a.method==='t1'?'t1rate':'single';
    const result=r.graphs.find(g=>matches.some(raw=>g.key===kind+':'+raw.id));
    const item=matches.find(raw=>result?.key===kind+':'+raw.id) || matches[0];
    const done=needsAnalysis(p)?!!result:!!item;
    // An alternate new field is fine. Offer to finish that sweep at the original
    // precision/range rather than sending the student back to a different field.
    const target=!item && mismatch?{...a,fieldT:Research.fieldOf(mismatch)}:a;
    const partial=!item && mismatch && r.graphs.find(g=>g.key===kind+':'+mismatch.id);
    return {item,done,graph:result,mismatch,target,partial};
  }

  // A repeat establishes reproducibility on one specimen. Keep the student's
  // repeat for the defense and offer the matched second specimen as a preset.
  function comparisonSpecimen(s,p,repeat){
    const setup=Research.measurementSetup(s);
    const source=repeat?conditions(setup,repeat):Research.measurementCommand(s,p.target)?.settings||p.target;
    const target={...p.target,fixedRange:source.fixedRange,sample:p.target.sample==='A'?'B':'A'};
    const matches=s.research.raw.filter(o=>sameConditions(target,conditions(setup,o),true));
    const measured=matches.findLast(o=>s.research.graphs.some(g=>g.key==='single:'+o.id)) || matches.at(-1);
    const name='試料'+target.sample;
    return {target,name,measured};
  }
  function researchPlan(s){
    const p=s.flags.midtermPlan;
    if(!p)return null;
    const {done,item,target}=progress(s,p);
    const goal=p.pair?'測定'+p.pair.join('と')+'を重ねて比べる':proposalText(s,p).label;
    const a=target||p.target;
    const range=(p.id==='sample'||p.id==='fine'||fieldPlan(p)) && !item && rangeStep(s,a);
    const label=x=>Research.sampleLabel(s.research,x.sample,'・')+x.fieldT+' T';
    let text=goal+'。';
    if(p.key)text='測定'+p.sourceId+'のデータで、'+goal+'。';
    if(a && !item)text+=range?range.text:label(a)+(fieldPlan(p)?'・'+(a.fine?'高精度':'標準'):'')+'で'+quantity[a.method]+'を測ろう。';
    if(p.compareAfterRepeat&&!item&&a){
      // The promised repeat always needs a fresh analysis. Reuse any
      // matched second specimen, including its previous range setup.
      const {target:other,name,measured}=comparisonSpecimen(s,p);
      const step=rangeStep(s,other);
      const b=measured?Number(!s.research.graphs.some(g=>g.key==='single:'+measured.id)):2+Number(!!step&&!step.prior);
      const task=(measured?(b?name+'の測定結果も解析して、':''):step&&!step.prior?
        name+'も自動レンジ、固定レンジの順で測って、':name+'も同じ条件で測って、')+
        '試料AとBの図をそろえて比べる。';
      const first='試料'+a.sample+'の再測定';
      return {done:false,settings:{...a},weeks:2+b,text:text+'　そのあと、'+task,first,task};
    }
    const single=item && s.research.graphs.some(g=>g.key==='single:'+item.id);
    if(item && !done){
      const act=single?(p.id==='widthField'?'線幅':'1/T₁')+'の温度依存性を調べよう。':
        a.method==='t1'?'回復曲線をフィットしよう。':a.method==='spectrum'?'スペクトルのピークを調べよう。':'抵抗をグラフにしよう。';
      text+='測定'+item.id+'のデータから、'+act;
    }
    if(done){
      if(p.compareAfterRepeat && item){
        const {target,name,measured}=comparisonSpecimen(s,p,item);
        const lead='試料'+item.sample+'を'+(item.rangeTest&&item.fixedRange?'固定レンジ':'同じ条件')+'で測り直した。';
        const task=name+'も'+target.fieldT+' Tで測って、試料による違いを確かめる。';
        const needPlot=o=>!s.research.graphs.some(g=>g.key==='single:'+o.id);
        const plots=[item,measured].filter(o=>o && needPlot(o));
        if(!measured){
          const step=rangeStep(s,target);
          return {text:lead+(step?.text||'次は'+task),done:false,settings:target,
            weeks:2+plots.length+Number(!!step&&!step.prior),task:step?.task||task};
        }
        const action='測定'+plots.map(o=>o.id).join('と')+'を解析して、試料AとBの曲線を比べよう。';
        return {text:plots.length?lead+action:target.fieldT+' Tで試料AとBの図がそろった。抵抗の下がり方を比べてみよう。',
          done:!plots.length,settings:null,weeks:plots.length,task:plots.length?action:''};
      }
      const result={
        checkNmr:'スペクトルと1/T₁の温度変化を見比べられるようになった。',
        widthField:'別の磁場でも線幅の温度変化を調べた。',field:item?.noTransition?
          item.points[0][0]+' Kまで冷やしても転移は見えなかった。':'新しい磁場で転移温度を調べた。',
        sample:'試料を替えて同じ条件で測った。',repeat:checksRange(s,p)?'測定'+p.sourceId+'と同じ試料・磁場・精度で、レンジを自動から固定に変えて測り直した。':'同じ条件で測り直した。',
        fine:'温度の刻みを細かくして測った。',fineNmr:'低温側の測定点を増やした。',
        prepare:'装置と試料の準備が整った。',read:'先行研究で測定条件を確認した。',
        plot:'手元のデータがグラフになった。',knight:'ナイトシフトの温度変化を追った。',
        rate:'1/T₁の温度変化を追った。',overlay:'二つの磁場で測った結果を重ねた。'
      };
      text=(item?label(item)+'（測定'+item.id+'）　':p.key?'測定'+p.sourceId+'　':p.pair?'測定'+p.pair.join('・')+'　':'')+result[p.id];
    }
    // A single analysis produces the spectrum/fit and its temperature plots.
    // Old saves lacking a derived plot also need just one additional analysis.
    const needed=done?0:1+Number(needsAnalysis(p)&&!item)+Number(!!range&&!range.prior);
    if(!done && p.id==='checkNmr' && !item && s.week===weeks.graduation-1)
      text=goal+'。今週'+label(a)+'で'+quantity[a.method]+'を測って、来週解析しよう。';
    const task=range?range.task:a?goal+'（'+(item?'測定'+item.id:label(a)+'・'+quantity[a.method]+(a.fine?'・高精度':''))+'）。':text;
    return {text,done,settings:a && !item?{...a}:null,weeks:needed,task};
  }

  function planFollowup(s){
    const p=s.flags.midtermPlan;
    if(!p || p.discussed || s.week<=weeks.midterm)return null;
    const {item,done,graph,mismatch,target}=progress(s,p);
    if(!item && (p.id==='sample'||p.id==='fine'||fieldPlan(p))){
      if(mismatch && !!mismatch.fine!==target.fine && p.precisionHint!==mismatch.id){
        p.precisionHint=mismatch.id;
        return {type:'researchBeat',key:'planPrecision',week:s.week,title:'中間発表の続き',actor:'prof',
          text:'新しい磁場で測れたね。磁場だけの影響を見るなら、測定'+p.sourceId+'と同じ'+
            (target.fine?'高精度':'標準')+'にそろえて、もう一度測ってみよう。',
          pose:'focus',place:'lab',rawId:mismatch.id,choices:[{id:'continue',label:'次へ'}]};
      }
      const step=rangeStep(s,target);
      if(step?.prior && step.prior.id>p.rawCount && p.rangePrepared!==step.prior.id){
        p.rangePrepared=step.prior.id;
        return {type:'researchBeat',key:'planRange',week:s.week,title:'中間発表の続き',actor:'prof',
          text:(p.id==='fine'&&hasStep(step.prior)?'高精度に切り替えたら、また段差が出たね。':'')+step.text,pose:'focus',place:'lab',rawId:step.prior.id,choices:[{id:'continue',label:'次へ'}]};
      }
    }
    if(!done && (!item || item.id===p.measured))return null;
    if(p.id==='field' && !done){
      if(p.beforeAnalysis===item.id)return null;
      p.beforeAnalysis=item.id;
      return {type:'researchBeat',key:'planMeasured',week:s.week,title:'中間発表の続き',actor:'prof',
        text:'別の磁場でも測れたね。今度は何ケルビンまで冷やせた？　グラフにして確かめよう。',
        pose:'focus',place:'lab',rawId:item.id,choices:[{id:'continue',label:'次へ'}]};
    }
    const a=p.target;
    let text={
      repeat:checksRange(s,p)&&!checkingStep(s,p)?'固定レンジで測れたね。自動レンジの測定'+p.sourceId+'と重ねて、曲線がどこまで一致するか見てみよう。':checkingStep(s,p)?'レンジを固定して測り直したんやね。自動レンジの測定'+p.sourceId+'と重ねて、同じところに段差が残るか見てみよう。':
        'もう一度、同じ条件で測ったんやね。前のデータを重ねて、どこまで一致するか見てみよう。',
      sample:'試料だけ替えたんやね。どこが同じで、どこが変わったか、二つの図を並べてみよう。',
      fine:a?.fixedRange?'高精度でも固定レンジで測れたね。測定'+p.sourceId+'と比べてみよう。':'測定点が増えたね。前は点と点の間に隠れていた変化が見えるかな？',
      fineNmr:'低温のデータがそろったね。今度は変化が始まる温度をどこまで絞り込めるかな。',
      field:item?.noTransition?Research.fieldOf(item)+' Tでは'+item.points[0][0]+
        ' Kまで抵抗が残ったね。相図には測定下限を別の印で入れよう。':
        '相図に新しい点を打てそうやね。ほかの磁場の結果から想像した位置と近いかな？',
      widthField:'別の磁場でも信号が取れたね。線幅が広がり始める温度に注目してみよう。',
      overlay:'二つの磁場で測った結果が並んだね。一番離れて見えるのはどの温度かな？',
      knight:'ピークの動きが追えたね。冷やしたとき、どのあたりで様子が変わるかな？',
      rate:'温度ごとの緩和の速さが見えたね。低温の点に注目してみよう。',
      read:'測定条件を調べてきたんやね。うちの装置で試せそうなのはどれかな？',
      plot:'データが図になったね。どこをもう少し詳しく調べたい？',
      prepare:'準備が整ったね。まずはどの条件で測ってみる？',
      checkNmr:done?'これで二つの温度を比べられるね。測定点の間隔にも気を付けよう。':
        a?.method==='t1'?'同じ試料、同じ磁場で測れたね。回復曲線から1/T₁を求めて、分裂が見えた温度と比べよう。':
          '同じ条件でスペクトルを取れたね。ピークが分かれる温度を探して、1/T₁と比べてみよう。'
    }[p.id];
    if(p.compareAfterRepeat && item){
      const {name,measured,target}=comparisonSpecimen(s,p,item);
      text=(checksRange(s,p)?'レンジを固定して、':'')+'試料'+item.sample+'を測り直せたね。'+(measured?
        name+'のデータもあるし、両方の曲線を比べてみよう。':
        rangeStep(s,target)?.text || 'じゃあ次は'+name+'も'+a.fieldT+' Tで測ってみよう。抵抗の下がり方は同じかな？');
    }
    p.discussed=true;
    return {type:'researchBeat',key:'planFollowup',week:s.week,title:'中間発表の続き',actor:'prof',
      text,pose:'joy',place:graph?'room':'lab',choices:[{id:'continue',label:'次へ'}],
      ...(graph?{figure:{index:s.research.graphs.indexOf(graph),key:graph.key}}:item?{rawId:item.id}:{})};
  }
  // Keep the question about the chosen slide. The extra exchange refers
  // explicitly to the follow-up, not to whatever slide is on the screen.
  function planDiscussion(s,figure,primaryQuestion){
    const p=s.flags.midtermPlan;
    if(!p)return null;
    const {item,done,graph,partial,mismatch}=progress(s,p);
    const r=s.research;
    if(!done){
      // An unmatched sweep can still be discussed on its own. Avoid attributing
      // the difference to the field or treating the promised comparison as done.
      if(!partial || figure.key===partial.key)return null;
      let dialogue=defenseDialogue(r,partial);
      if(dialogue.question===primaryQuestion)dialogue=followUp(r,partial);
      const changed=!!mismatch.fine!==p.target.fine?'測定精度':'レンジ';
      return {text:'磁場と'+changed+'が変わりましたね。この図だけで考えましょう。'+dialogue.question,
        answer:dialogue.answer,focus:dialogue.focus,figure:{index:r.graphs.indexOf(partial),key:partial.key}};
    }
    let question='中間発表のあと、何を確かめましたか？',focus;
    let answer;
    if(p.compareAfterRepeat && graph && item){
      const {measured}=comparisonSpecimen(s,p,item);
      const other=measured && r.graphs.find(g=>g.key==='single:'+measured.id);
      const pair=other && r.graphs.find(g=>g.kind==='pair' && g.sourceIds?.length===2 &&
        g.sourceIds.includes(item.id) && g.sourceIds.includes(measured.id));
      if(pair?.key===figure.key)return null;
      const shown=pair || (other?.key===figure.key?graph:other);
      if(shown){
        const a=item,b=measured;
        const tc=o=>AnalysisData.resistanceMarks(o.points,shown).find(mark=>mark.label==='Tc');
        const tcA=tc(a),tcB=tc(b);
        const detail=a.shoulder && b.shoulder?
          (a.shoulder.visible===b.shoulder.visible?(a.shoulder.visible?
            'どちらにも転移の手前に小さな肩が見えました。':'この二回の測定では、どちらも肩は見分けられませんでした。'):
            '肩が見えたのは試料'+(a.shoulder.visible?a.sample:b.sample)+'だけでした。'):
          tcA && tcB?(AnalysisData.usesPeak(shown)?'抵抗の変化がいちばん急なのは':'抵抗が下がり始めるのは')+
            '、試料'+a.sample+'で約'+tcA.x.toFixed(2)+' K、試料'+b.sample+'で約'+tcB.x.toFixed(2)+' Kです。':
            '転移温度が同じかどうかは、まだ判断できません。';
        return {focus:'sample',text:'中間発表で話していた試料による違いは、どうでしたか？',
          answer:'試料'+a.sample+'を測り直して、'+a.fieldT+' Tで試料'+b.sample+'と比べました。'+detail,
          figure:{index:r.graphs.indexOf(shown),key:shown.key}};
      }
    }
    if(p.id==='checkNmr'){
      const src=r.raw.find(o=>o.id===p.sourceId);
      const [spectrum,rate]=p.target.method==='t1'?[src,item]:[item,src];
      const transition=(raw,mode,key)=>{
        const g=r.graphs.find(g=>g.key===key+':'+raw.id);
        const estimate=g && AnalysisData.measuredTransition(g,mode,raw);
        return estimate && (estimate.temperatureRange?.join('～') || '約'+estimate.temperatureK)+' K';
      };
      const split=transition(spectrum,'spectrum','single'),drop=transition(rate,'t1rate','t1rate');
      focus='both';
      question='中間発表で話していた、分裂と緩和の変化はどうでしたか？';
      answer=Research.sampleLabel(r,item.sample,'を')+item.fieldT+' Tで測りました。'+(split && drop?
        'スペクトルの分裂は'+split+'、1/T₁の低下は'+drop+'と見積もりました。':
        '二つの変化を比べましたが、同じ温度で起きるかはまだ分かりません。');
    }else if(graph){
      if(figure.key===graph.key)return null;
      let dialogue=defenseDialogue(r,graph);
      if(dialogue.question===primaryQuestion)dialogue=followUp(r,graph);
      const setup={repeat:checksRange(s,p)?'自動レンジから固定レンジに変えて測ったんですね。':'同じ条件でもう一度測ったんですね。',sample:'試料を替えた結果も見せてください。',
        fine:'測定点を増やした結果を見せてください。',fineNmr:'低温側を細かく測ったんですね。'};
      question=(setup[p.id] || '中間発表のあとに作った図を見せてください。')+dialogue.question;
      focus=dialogue.focus;
      answer=dialogue.answer;
      if(p.id==='repeat' && graph.shoulderSources?.length===1){
        const shoulder=graph.shoulderSources[0];
        focus='shoulder';
        question='中間発表のあと、同じ条件で測り直してどうでしたか？';
        const original=r.raw.find(raw=>raw.id===p.sourceId)?.shoulder;
        const when=original && original.visible===shoulder.visible?'今回も':'今回は';
        answer='試料'+item.sample+'を同じ磁場でもう一度測りました。'+when+(shoulder.visible?
          '、転移の高温側に小さな肩が見えました。':'、転移の手前に肩は見分けられませんでした。');
      }
    }else if(item){
      focus='conditions';
      question='中間発表のあと、測定条件はどうしましたか？';
      const method={repeat:checksRange(s,p)?'レンジを自動から固定に変えて、同じ試料を測り直しました。':'再現性を見るため、条件をそろえてもう一度測りました。',
        sample:(item.rangeTest?'レンジも'+(item.fixedRange?'固定':'自動')+'にそろえ、':'')+'試料だけを替えて、同じ条件で測り直しました。',
        fine:'温度の刻みを細かくして測り直しました。',fineNmr:'低温側の測定点を増やしました。'};
      answer=Research.sampleLabel(r,item.sample,'に対して、')+'磁場は'+item.fieldT+' Tです。'+method[p.id];
    }else answer=p.id==='read'?'先行研究を読み、測定条件を見直しました。':'試料と装置の準備を整えました。';
    return {text:question,answer,focus:focus||(!graph?'plan':undefined),figure:graph?{index:r.graphs.indexOf(graph),key:graph.key}:null};
  }

  const winterProblem='カリカリ……あっ、先輩にもらった夏の過去問と、聞き方が違うだけや。あの式から始めてみよう。';
  function interview(s,week){
    const r=s.research;
    if(week===weeks.winterExam){
      const figure=representativeFigure(s);
      const graph=projectedFigure(s,figure);
      if(graph){
        const topic=graph.noTransition?'どの温度まで測っても転移が見えなかったか':graph.kind==='phase'?'磁場ごとに転移温度をどう読み取ったか':
          graph.kind==='pair'?'どの条件をそろえて、どこを変えたか':
          graph.kind==='knight'?'ピークの位置からナイトシフトをどう求めたか':
          graph.kind==='t1rate'?'回復曲線から1/T₁をどう求めたか':
          graph.kind==='t1t'?'1/T₁を温度で割ると何が分かるか':
          graph.kind==='splitH'||graph.kind==='splitT'?'共鳴線が一本に見えるところをどう扱ったか':
          graph.kind==='linewidth'?'温度ごとに線幅をどう読み取ったか':
          graph.kind==='slope'?'変化率が大きいところで元の曲線がどう変わったか':
          r.topic==='nmr'?(graph.nmrMode==='t1'?'回復曲線からT₁をどう求めたか':'温度によってピークの形がどう変わるか'):
          '抵抗の変化から転移温度をどう決めたか';
        return ['卒業研究の発表で、どんなところを工夫しましたか？',
          '図を指しながら、'+topic+'を順に説明しました。結果だけ見せても、そこが伝わりにくいと思ったので。'];
      }
      return ['卒業研究で、難しかったことを教えてください。',r.raw.length?
        '一度測っただけでどこまで言っていいのか、迷いました。今は、実際に見えたことと自分の予想を分けてノートに書いています。':
        '最初のデータを取るまでに苦労しています。装置の設定と試料の状態を一つずつ確かめる大切さを学びました。'];
    }
    if(week===weeks.fallExam)return ['今、卒業研究ではどんなことに取り組んでいますか？',
      r.topic==='nmr'?'反強磁性体の核磁気共鳴を調べています。温度を下げると信号がどう変わるか、確かめたいです。':
      '電気抵抗の温度変化を調べています。条件を一つずつ変えて、抵抗が下がる様子を比べたいです。'];
    return ['では、大学院でどんな実験をしてみたいですか？',
      '実験室で、試料を冷やすと抵抗がゼロになるのを見ました。あの転移温度が、磁場をかけるとどう変わるのか、自分で測ってみたいです。'];
  }

  function nmrMidterm(s,graph,kind){
    const r=s.research;
    const ids=graph.sourceIds || graph.key.split(':').slice(1).map(Number);
    const sources=r.raw.filter(item=>ids.includes(item.id));
    const raw=sources[0], sample=graph.sample || raw?.sample;
    const sampleData=r.raw.filter(item=>item.sample===sample);
    const openField=Research.measurementSetup(s).fields.some(h=>!sampleData.some(item=>Research.fieldOf(item)===h));
    const canRefine=sources.some(item=>!item.fine && !r.raw.some(other=>other.fine &&
      other.sample===item.sample && Research.fieldOf(other)===Research.fieldOf(item) &&
      AnalysisData.measurementType(other)===AnalysisData.measurementType(item)));
    if(kind==='phase'){
      const plans=openField?['field']:['checkNmr'];
      if(canRefine)plans.push('fineNmr');
      if(openField && !canRefine)plans.push('checkNmr');
      return ['磁場ごとの転移温度が並んだね。この相図から、次は何を確かめたい？',...plans,'repeat'];
    }
    if(kind==='linewidth'){
      const canMeasureWidth=Research.measurementSetup(s).fields.some(h=>!sampleData.some(item=>
        Research.fieldOf(item)===h && AnalysisData.measurementType(item)==='spectrum'));
      return ['冷やすとスペクトルの幅が変わるね。次はどうやって確かめようか？',
        canMeasureWidth?'widthField':'checkNmr',canRefine?'fineNmr':openField?'field':'repeat'];
    }
    if(kind==='single' && raw){
      const recovery=AnalysisData.measurementType(raw)==='t1';
      const derived=(recovery?'t1rate:':'knight:')+raw.id;
      const canAnalyze=Research.options(s).some(option=>option.id==='r:'+derived && !option.disabled);
      if(canAnalyze)return recovery ?
        ['回復曲線をフィットしたんやね。緩和の速さが温度でどう変わるか、次はどう調べよう？','rate','repeat'] :
        ['ピークが見えたね。温度を変えると、どれくらい動くか知りたいね。どうやって調べようか？','knight','repeat'];
      if(r.graphs.some(g=>g.key===derived)){
        const result=recovery?'1/T₁':'ナイトシフト';
        return ['このデータから'+result+'の温度依存性も調べたんやね。次はどうしようか？',
          'checkNmr',canRefine?'fineNmr':openField?'field':'repeat'];
      }
    }
    if(['knight','t1rate','t1t','splitT','splitH','slope'].includes(kind)){
      const subject={knight:'ナイトシフトの温度変化',t1rate:'1/T₁の温度変化',t1t:'1/T₁Tの温度変化',
        splitT:'分裂幅の温度変化',splitH:'分裂幅の磁場依存性',slope:'信号の変化が急なところ'};
      return [subject[kind]+'が見えたね。次は何と比べてみよう？','checkNmr',canRefine?'fineNmr':openField?'field':'repeat'];
    }
    if(kind==='pair'){
      const {count,kind:change}=comparisonContext(r,graph);
      const quantity={knight:'ナイトシフト',t1rate:'1/T₁'}[graph.comparisonCategory] || '測定結果';
      const question=change==='field'?'磁場の影響をどう確かめる？':
        change==='sample'?'試料による違いをどう確かめよう？':'次にどの条件をそろえて比べよう？';
      return [quantity+'のグラフを'+count+'枚重ねたんやね。'+question,canRefine?'fineNmr':'checkNmr','repeat'];
    }
    return ['測定結果をどう確かめよう？','repeat','checkNmr'];
  }

  function midtermQuestion(s, graph) {
    const research=s.research;
    if (!graph) return research.raw.length
      ? ['最初のデータは取れたんやね。ここから、どう進めたい？','plot','repeat']
      : ['最初の測定に向けて、何から取りかかりたい？','prepare','read'];

    const [kind] = String(graph.key || '').split(':');
    if (research.topic==='nmr')return nmrMidterm(s,graph,kind);
    if(graph.noTransition)return ['冷やしても抵抗が残ったね。次はどう確かめよう？','field','sample'];
    if (kind === 'phase') return [graph.series.some(row=>row.label?.includes('異常') && row.points.length)?'Tcと高温側の異常、両方見えてきたね。次はどんな条件で測ろう？':'磁場ごとの転移温度が並んだね。相境界の続きはどう確かめよう？','field','sample'];
    if (kind === 'pair') {
      const {count,kind:comparison,conditions} = comparisonContext(research,graph);
      const quantity={knight:'ナイトシフト',t1rate:'1/T₁'}[graph.comparisonCategory];
      const intro=quantity?count+'件の'+quantity+'の温度依存性がそろったね。':count+'本の曲線を重ねたんやね。';
      if (comparison==='sample') return [intro+'試料による違いかどうか、次はどう確かめる？','sample','repeat'];
      if (comparison==='field') return [intro+'どこを測り足すと、磁場の影響を確かめられそう？','fine','repeat'];
      if (comparison==='range') return [intro+'段差と記録レンジの関係をどう確かめよう？','fine','repeat'];
      if (comparison==='fine') return [intro+'測定点の刻みを変えてみて、さらに詳しく見たいのはどこかな？','fine','sample'];
      if (comparison==='mixed') return [intro+conditions+'が違うね。条件を一つずつ確かめるなら、次はどう測ろう？','repeat','sample'];
      if (comparison==='repeat') return [intro+'この変化が再現するか、どう確かめようか？','repeat','sample'];
      return [intro+'ここから次に確かめたいのはどこかな？','fine','repeat'];
    }
    if (kind === 'slope') return ['変化率が大きいところを見つけたね。元の曲線の形を確かめるには、次にどう測ろう？','fine','repeat'];
    return ['この抵抗の変化は、試料によって違うのかな。どうやって確かめよう？','sample','repeat'];
  }

  const slideComments = [
    '次は、これだけは見せたいという図を一枚、用意してみよう。',
    '図を指しながら話すと、もっと伝わりやすくなるよ。',
    '図の横に短い説明があると、どこを見ればいいか分かるね。',
    '結果から考察まで、話の流れがよく分かった。',
    '測定条件を先に聞けたから、図の違いがすぐ分かったよ。',
    '最後の図で、最初の疑問にきちんと答えられたね。'
  ];
  const slideLevel = s => Math.max(0,Math.min(5,Math.floor(s.research.slides || 0)));
  const missedTalks = {
    midterm:{energy:8,bond:2,text:'スライドはちゃんと締め切りまでに作らないと駄目だよ。今日は次の人に代わろうか。'},
    presentation:{energy:12,bond:3,text:'スライドはちゃんと締め切りまでに作らないと駄目だよ。卒論発表は来週もう一回ね。'},
    conference:{energy:25,bond:8,advisor:15,text:'もう出番だ。今日は私が代わりに発表するよ。引き受けた以上、資料は締め切りまでに用意しないとね。'}
  };
  function prepareRetry(s) {
    if(s.research.retakeSlides)return [];
    s.research.retakeSlides=1;
    prepareFigures(s.research,'retake');
    const lines=['研究ノートを見返して、なんとか再発表のスライドを仕上げた。',G.energy(s,-8)];
    if(s.flags.conference)lines.push('学会用のスライドは、別に作っておこう。');
    return lines;
  }
  function missedResult(s,event) {
    const miss=missedTalks[event.key];
    if(event.key==='presentation')s.flags.defenseRetry=true;
    if(event.key==='conference')s.flags.conferenceProxy=true;
    const outcome={midterm:'発表できないまま、自分の番が終わってしまった。',presentation:'次こそ、研究してきたことをちゃんと伝えよう。',conference:conferenceProxyResult(s)};
    return [outcome[event.key],G.energy(s,-miss.energy),...(event.key==='conference'?[G.add(s,'talk',-miss.energy)]:[]),
      ...Campus.roster.filter(p=>s.bonds[p.id]>0).map(p=>Campus.bond(s,p.id,-(p.id==='prof'&&miss.advisor||miss.bond)))];
  }
  const presentationRewards={
    midterm:{basic:3,profBond:2,speaker:'prof',praise:'いい中間発表だったよ。'},
    presentation:{basic:3,profBond:3,speaker:'prof',praise:'立派な卒論発表やったよ。'},
    retake:{basic:3,profBond:1,speaker:'prof',praise:'よく立て直したね。'},
    conference:{basic:5,profBond:4,speaker:'haru',praise:'ええ発表やったで！　初めて聞く人にも、どこが面白いか伝わってたよ。'}
  };
  function presentationGrowth(s,occasion,level=slideLevel(s),qa=[]) {
    const {basic,profBond,speaker}=presentationRewards[occasion];
    const bonus=earnedPraise(level)?2:0;
    // Keep the defense as performed. Later conference preparation can change the deck.
    if(occasion==='presentation'||occasion==='retake'){
      const marks=qa.map(a=>a.score).filter(Number.isFinite);
      s.flags.b4DefenseMark={level,answer:marks.length?Math.round(marks.reduce((sum,n)=>sum+n,0)/marks.length):null};
    }
    if(occasion==='midterm')s.flags.b4MidtermGiven=true;
    const precise=qa.filter(reply=>reply.score===10).length;
    const gain=G.add(s,'talk',basic+level+bonus+precise);
    const prof=Campus.bond(s,'prof',profBond+(speaker==='prof'?bonus:0));
    const lines=[gain,prof];
    if(bonus && speaker!=='prof')lines.push(Campus.bond(s,speaker,bonus));
    return lines;
  }
  // The result chips show the actual gains. Put the praise in the conversation.
  const earnedPraise=level=>level>=3;
  function talkFeedback(occasion,level,hasFigure){
    const praise=earnedPraise(level)?presentationRewards[occasion].praise:'';
    return praise+(hasFigure && occasion==='midterm'?slideComments[level]:'');
  }

  function forWeek(s,week) {
    const events = [];
    const done = {id:'continue', label:'次へ'};
    function add(key,title,actor,text,options={}) {
      events.push({type:'fixed',key,week,title,actor,text,place:'room',location:'研究室の大部屋',
        pose:'normal',choices:[done],...options});
    }

    if (week === springRecreationWeek(s) || week === weeks.recreationFall) {
      const spring = week === springRecreationWeek(s);
      add('rec',spring?'春の研究室レク':'秋の研究室レク',spring?'mio':'haru',spring
        ? 'みんな、靴は履き替えた？　ほな、チーム決めよか。誰と組みたい？'
        : 'おなかすいたなあ。みんなで食べるのもええね。誰の隣に座る？',{
        pose:'joy',place:spring?'bowling':'cafe',location:spring?'ボウリング場':'レクの後の食堂',
        choices:Campus.roster.map(m=>({id:m.id,label:m.name+'（'+m.year+'）'}))
      });
    }

    if(week===weeks.taPresentation && !s.flags.taPresented && !s.flags.taObserved){
      const prepared=s.flags.taSlide===1;
      if(prepared){
        add('taPresentation','4回生の論文紹介','haru',
          '一つ質問してええ？　磁場を結晶の面に沿ってかけても、抵抗が落ちる温度は同じだけ下がるんかな？',{
            place:'classroom',location:'前期ゼミ・質疑応答',pose:'focus',taFigure:true,
            choices:[{id:'compare',label:'この図だけでは言えません。平行な場合のデータも見たいです'},
              {id:'same',label:'同じ強さの磁場なので、同じだけ下がると思います'}]
          });
      }else{
        add('taPresentation','4回生の論文紹介','haru',
          s.flags.circlePages===Campus.readingCircle.length?'スライド、間に合わんかったか。ほな、今ここで僕にだけ、読んだ図を一つ説明してみよか。':
          '今日の発表、気になった図はあった？　院試の勉強の合間に、今度はその図も一緒に読んでみよか。',{
            place:'classroom',location:'前期ゼミ・発表のあと',pose:'normal'
          });
      }
    }

    const exam = exams[week];
    if(s.flags.freeRoute&&!s.flags.firstChoice&&week>=weeks.firstChoice&&week<weeks.entrance){
      add('firstChoice','研究室見学・第一志望を決める','prof',
        'まずは第一志望の院試を受けて、結果次第で、その後の試験も考えよう。今いちばん行きたいのはどこかな？',{
          choices:Object.keys(destinations).map(id=>({id,label:examOption(id)}))
      });
    }
    if (exam && wantsExam(s,week) && !s.route && !s.examLog.some(entry=>entry.week===week)) {
      const passed = s.stats.study >= exam.cutoff;
      const deferred=week===weeks.winterExam && !s.flags.delivered && !s.research.thesis &&
        (s.flags.nextYearPlan || Research.thesisTooLate(s,week+1));
      const text = passed
        ? (week === weeks.entrance ? '受かったんだ！　おめでとう！　……ああ、僕までほっとした。みんなにも知らせようよ。'
          : week===weeks.fallExam ? '合格おめでとう！　春からは向こうの大学で結晶を育てるのかな。まずは卒論、一緒に仕上げよう。'
          : s.flags.delivered ? '合格おめでとう。量子ビーム研に行っても、たまにはこっちの大部屋に顔を出してね。'
          : s.research.thesis ? '合格おめでとう。卒論も書き上がったんやね。提出したら、一緒にお祝いしよう。'
          : deferred ? '合格おめでとう。最後までよく頑張ったね。進学の時期は、量子ビーム研の先生にも一緒に相談しよう。'
          : '合格おめでとう！　春からは量子ビーム研だね。卒論も一緒に仕上げよう。')
        : (week === weeks.entrance ? '……そっか。秋に、別の大学のマクロ量子研が院生を募集するよ。受けるなら、僕も過去問探すの手伝うから。'
          : week === weeks.fallExam ? '悔しいね。うちの大学の量子ビーム研は、2月に院試があるよ。落ち着いたら、これからのことを相談しにおいで。'
          : s.flags.delivered ? '結果、知らせてくれてありがとう。卒論はもう受け取ったよ。卒業後のこと、一緒に考えよう。'
          : '知らせてくれてありがとう。悔しかったね。落ち着いたら、卒論のことも相談しよう。');
      add('exam',exam.name+'・合格発表',week===weeks.entrance?'jun':'prof',text,{
        pose:passed?'joy':'worry',location:week===weeks.entrance?'合格発表の日・学生部屋':'結果報告・教員室'
      });
    }

    if (week === weeks.free) {
      add('summer','9月の研究室','mio',(s.flags.firstChoice==='beam'?'冬の院試の過去問、見つかった？　':s.flags.firstChoice==='macro'?'他大学の過去問、見つかった？　':s.flags.missedSummerExam?'また会えてよかった。':'夏の院試、お疲れさま。')+'卒研のテーマを決めるのは10月やし、今月は好きなことしとき。実験室をのぞいてみたくなったら声かけてな。',{pose:'wink'});
    }

    function missed(key,title,location) {
      let text=missedTalks[key].text;
      if(key==='presentation'){
        const p=s.pending;
        text+=(p && p.start+p.weeks-1>=weeks.retake)
          ? '今書いている原稿が仕上がったら、一緒にスライドを作ろう。'
          : '研究ノートを持ってきて。一緒にスライドを作ろう。';
      }
      add(key,title,'prof',text,{missingSlides:true,place:'classroom',location,pose:'worry'});
    }
    function figuresForTalk(talk,title,location) {
      const chosen=s.flags.talkFigures?.[talk];
      if(chosen && s.research.graphs[chosen.index]?.key===chosen.key)return chosen;
      const choices=slideOptions(s,week);
      if(talk==='conference' && s.flags.conferenceFigures?.length){
        for(const c of choices)c.forTitle=s.flags.conferenceFigures.includes(c.figure.key);
      }
      if(choices.length<2 && !choices.some(c=>c.replace))return leadingFigure(s.research);
      add('slideFigure',title+'・投影する図を選ぶ','self',
        talk==='conference' && s.flags.conferenceTitle?'演題は'+conferenceSubject(s)+'。どの図を中心に話そう？':
        choices.some(c=>c.replace)?'スライドを作ったあとに、もう少し解析が進んだんだよな。新しい図に差し替えようかな。':'今日いちばん伝えたいことは、どの図で話そう？',{
        talk,choices,place:'classroom',location:location+'・出番の前',pose:'focus'
      });
      return null;
    }
    if (week === weeks.midterm && !slideLevel(s)) {
      missed('midterm','卒研中間発表','中間発表会場');
    } else if (week === weeks.midterm) {
      const figure = figuresForTalk('midterm','卒研中間発表','中間発表会場');
      const graph = projectedFigure(s,figure);
      const [question,...answers] = midtermQuestion(s,graph);
      const pair=fieldPair(s,graph);
      if(pair)answers.push('overlay');
      const possible=answers.map(id=>proposal(s,graph,id,pair)).filter(Boolean);
      if(possible.length<2){
        for(const id of ['repeat','sample','read']){
          const next=proposal(s,graph,id,pair);
          if(next && !possible.some(p=>p.id===id))possible.push(next);
          if(possible.length>=2)break;
        }
      }
      const fields=pair?.map(id=>Research.fieldOf(s.research.raw.find(item=>item.id===id))+' T');
      const prompt=pair?fields.join('と')+'の結果は同じ図に重ねられそうやね。次は何を確かめてみたい？':question;
      if(!events.some(event=>event.key==='slideFigure'))add('midterm','卒研中間発表','prof',prompt,{
        pose:'focus',place:'classroom',location:'中間発表会場',figure,
        pair,choices:possible.map(p=>({id:p.id,label:p.id==='overlay'?'測定'+pair[0]+'と'+pair[1]+'を重ねて比べる':proposalText(s,p).label}))
      });
    }

    if (week === weeks.review) {
      if (Research.summary(s).merit >= 50) {
        const figure = leadingFigure(s.research);
        const subject = figure ? 'この結果、面白いね。' : 'ここまでよくまとめたね。';
        add('invite','先生からの学会発表の打診','prof',subject+'3月の物理学会で発表してみる？　資料が間に合わないと、研究室の信用にも関わるからね。今回は卒論に専念してもいいよ。',{
          location:'年末の成果相談・教員室',figure,choices:[{id:'yes',label:'発表を引き受ける'},{id:'no',label:'卒論に専念する'}]
        });
      } else {
        add('review','年末の成果相談','prof',s.research.thesis?'卒論、もう書き上げたんだね。年が明ける前に、一緒に読んでみようか。':'年が明けたら、すぐに卒論だね。研究ノートを見ながら、何を伝えたいか一緒に考えよう。',{
          location:'年末の成果相談・教員室'
        });
      }
    }

    const retry=week===weeks.retake && s.flags.defenseRetry;
    if (week===weeks.thesis && !slideLevel(s)) {
      missed('presentation','卒論発表・翌週に再発表','卒論発表会場');
    } else if (week===weeks.thesis || retry) {
      if(retry && !s.research.retakeSlides) {
        add('retryPrep','卒論再発表のスライド作成','prof','今日は再発表やね。始まるまでに資料を一緒に仕上げよう。最初の一枚には、何を確かめたいのか書いてみて。');
      }
      const title=retry?'卒論再発表':'卒論発表';
      const figure = representativeFigure(s);
      const options=slideOptions(s,week);
      if (!figure && options.length) {
        add('defenseFigure',title+'・代表の図を選ぶ','self',
          options.some(option=>option.replace)?'新しい図に差し替えるなら今のうちだ。どの一枚で説明しよう？':'一番伝えたいことが分かるのは、どの図だろう？',{
          pose:'focus',place:'classroom',location:'卒論発表会場・出番の前',choices:options
        });
      } else if (figure) {
        const graph = projectedFigure(s,figure);
        const {question,answer,focus} = defenseDialogue(s.research,graph);
        const p=s.flags.midtermPlan;
        const follow=planDiscussion(s,figure,question);
        const related=p && !follow && progress(s,p).graph?.key===graph.key;
        const primary={text:(related?'中間発表のときに相談した続きですね。':'')+question,answer,figure,focus};
        const last=follow || primary;
        add('presentation',title+'・質疑応答','prof',last.text,{qa:[],
          pose:'focus',place:'classroom',location:'卒論発表会場',figure:last.figure,answer:last.answer,focus:last.focus,
          ...(follow?{primary}:{})
        });
      } else {
        add('presentation',title+'・質疑応答','prof','卒論を仕上げるには、何が必要かな？',{qa:[],
          place:'classroom',location:'卒論発表会場',focus:s.research.raw.length?'raw':'prepare',answer:s.research.raw.length
            ? '測定記録をグラフにして、どこを測り足すか決めます。'
            : '試料と装置の準備を確かめて、最初のデータを取ります。'
        });
      }
    }

    if (week===weeks.conference && s.flags.conference && !slideLevel(s)) {
      missed('conference','日本物理学会・先生が代理発表','物理学会・発表会場');
    } else if (week === weeks.conference && s.flags.conference) {
      const figure=figuresForTalk('conference','日本物理学会での発表','物理学会・発表会場');
      const feedback = figure ? '最後の質問、この図のことやったね。'
        : '発表、お疲れさま！';
      if(!events.some(event=>event.key==='slideFigure'))add('conference','日本物理学会での発表','haru',feedback+'忘れんうちに、聞かれたことをノートに書いとこか。',{
        qa:[],pose:'joy',place:'classroom',location:'物理学会・発表会場',figure
      });
    }

    const desk=submission(s,week);
    if(desk && (!s.flags.thesisDeferred || week===weeks.graduation))events.push(desk);

    if (week === weeks.graduation) {
      // A submission can be accepted earlier in this same queue. refresh()
      // removes the choice if the student decided to defer the thesis.
      if((s.flags.delivered||desk)&&!s.flags.toolNote&&globalThis.LabAlumni?.keepsake&&
         s.items?.some(item=>item.id==='tweezers'&&(item.available??0)<=week)){
        add('toolNote','卒業式の朝、机を片づけながら','self',
          '先細ピンセット、まだ先がぴたりと合う。自分が使い終えたら、次の卒研生に譲ろうかな。ケースの裏に名前と一言、書いておこうか。',{
          choices:['tip','touch'].map(id=>({id,label:'「'+LabAlumni.keepsake(id).text+'」と書き残す'}))
            .concat({id:'keep',label:'自分の道具として大切にする'})
        });
      }
      if (s.flags.delivered) {
        const figure=representativeFigure(s), review=retrospective(s);
        const memory=figure ? (s.flags.defenseEdition?'この図、卒論発表のときのだね。もう君のほうが、僕よりずっと詳しく説明できるやろ。':'この図の元になったデータも、ノートも、大事にしときや。あとで思いがけない発見があるからね。')
          : '初めて超伝導を見た日のこと、覚えてる？　あれから一年、よく頑張ったね。';
        add('graduation','卒業式','prof',review?review.feedback+'卒業おめでとう。':'卒業おめでとう。'+memory,{
          pose:'joy',location:'卒業式・研究室の送別会',figure:review?.latest||figure,
          editionLabel:review?review.latestLabel:figure && s.flags.defenseEdition?'卒論発表時':''
        });
      } else {
        const next=s.flags.nextYearPlan?'この前立てた計画で、来年度の最初のゼミに向けて一緒に進めよう。':'これからのことを一緒に考えよう。';
        add('graduation','卒業判定・卒業延期','prof','卒論の締め切りを過ぎてしまったね。残念だけど、今年度は卒業できないんだ。'+next,{
          pose:'worry',location:'卒業判定・教員室'
        });
      }
    }
    if(week===weeks.graduation) {
      if(s.flags.delivered)events.push(...(Campus.graduationFarewells?.(s,week) || []));
      const farewell=Campus.partnerFarewell(s);
      if(farewell)add('partnerFarewell',farewell.title,farewell.who,farewell.line,{
        place:farewell.place,location:farewell.location,pose:s.flags.delivered?'joy':'normal'
      });
    }
    const seasonal=Seasonal.event(s,week);
    if(seasonal)events.push(seasonal);
    return events;
  }

  // The last frame is the existing decision or result. Build the lead-in only
  // when the event starts, after the week's action and any intervening choices.
  // Refer to the actual follow-up run, not merely to an accepted suggestion.
  function mentorExchange(s,line){
    const plan=s.flags.mentorPlan||s.research.advice,raw=s.research.raw;
    if(!plan)return [];
    const i=raw.findIndex(d=>d.id===plan.rawId);
    if(i<0)return [];
    const a=raw[i],target=plan.target;
    const pair=raw.slice(i+1).find(d=>Research.matchesPlan(target,a,d));
    const row={
      repeat:['同じ条件でもう一度測る','二度測ると、何を確かめられますか？','二つの測定で同じ変化が見えるか、差がばらつきの範囲かを比べられます。'],
      fine:['温度の刻みを細かくする','細かく測ると、どこが見やすくなりますか？','測定点の間に隠れていた変化を探して、どの温度で変わるかを絞れます。'],
      field:['磁場を変える','磁場以外は何をそろえましたか？','試料も測定の種類も同じです。温度の刻みもそろえて、磁場の違いを見ます。'],
      t1:['同じ磁場で緩和を測る','緩和を測ると、スペクトルだけでは分からない何が見えますか？','スペクトルに表れる内部磁場と、緩和に効く磁気揺らぎを同じ磁場で比べられます。'],
      spectrum:['同じ磁場でスペクトルを測る','緩和の図と何を見比べたいですか？','緩和が変わる温度とピークの形が変わる温度を比べて、静的な変化を探します。']
    }[target];
    if(!row)return [];
    const name=Campus.familiarName(plan.from)||'先輩';
    const ask=pair?name+'と相談して、測定'+a.id+'のあとに「'+row[0]+'」を選んだね。'+row[1]:
      name+'と相談した「'+row[0]+'」という案、もう試せましたか？';
    return [{...line(ask,'中間発表・先輩との相談から','focus','classroom'),actor:'prof'},
      line(pair?'測定'+a.id+'と測定'+pair.id+'です。'+row[2]:
        plan.attempted?'その条件で測定を試みましたが、データは取れませんでした。手順を見直して、同じ条件でもう一度試します。':
        'まだその条件ではデータがそろっていません。今の図から分かることと、これから確かめたいことを分けて考えています。','中間発表・質疑','focus','classroom')];
  }
  function leadIn(s,event) {
    const line=(text,location,pose='focus',place='room')=>({text,location,pose,place});
    const week=event.week;
    if(event.key.startsWith('season-'))return Seasonal.leadIn(s,event);
    if(event.missingSlides) {
      const thoughts={midterm:'次は自分の番だ。どうしよう、スライドが一枚もできていない……。',presentation:'卒論発表の順番が来た。スクリーンは真っ白。先生がこちらを見ている……。',conference:'座長が演題'+(s.flags.conferenceTitle?conferenceSubject(s):'')+'を読み上げた。発表資料が用意できていない。先生が席を立った……。'};
      return [line(thoughts[event.key],event.location,'worry','classroom')];
    }
    switch(event.key){
      case 'taPresentation':
        return s.flags.taSlide===1?[
          {...line('順番、次やで。緊張したら、僕に説明してくれたときみたいに、図を指しながらゆっくりな。','前期ゼミ・出番の前','wink','classroom'),actor:'haru'},
          {...line('横軸が温度、縦軸が電気抵抗です。結晶面に垂直に1テスラの磁場をかけると、抵抗が急に下がる温度が、約3ケルビンから2.2ケルビンに下がりました。','前期ゼミ・論文紹介','focus','classroom'),taFigure:true}
        ]:[line('みんな、図を見せる前に「何を調べた論文か」を一言で話してる。次の発表のとき、まねしてみよう。','前期ゼミ・論文紹介','focus','classroom')];
      case 'firstChoice':
        return [
          {...line('この抵抗が落ちる温度、試料を替えても同じかな？　うちならNMRで結晶の中の様子も追えるで。卒研の続きを調べてもいいよ。','見学 1　固体量子研','joy','lab'),actor:'azusa'},
          {...line('同じ温度で磁化にも変化が出るんかな。ここは粉から結晶を育てて、X線で確かめて、自分で測れるんやって。別の大学やけど、僕はここに来たいな。','見学 2　マクロ量子研','joy','lab'),actor:'sora'},
          line('同じ図を見せたら「電子のエネルギーを直接見てみる？」って。うちの大学で、年に4回も放射光施設へ行く研究室があったんや。','見学 3　量子ビーム研','focus','lab')
        ];
      case 'rec':
        return [line(recreationOpening,'研究室の大部屋','normal'),week===springRecreationWeek(s)
          ? line('ボウリング大会か！　靴を借りて、みんなの待つレーンに向かった。','ボウリング場の受付','joy','bowling')
          : line('みんなでひとしきり遊んだら、おなかがすいてきた。そろって食堂へ向かった。','レクの後・食堂の入口','joy','cafe')];
      case 'exam': {
        const exam=exams[week], passed=s.stats.study>=exam.cutoff;
        const [prompt,response]=interview(s,week);
        const morning=week===weeks.entrance
          ? (s.flags.entranceApplication?'6月に願書を出したときは、まだ先だと思ってたのに。……受験票、ある。さっきも確かめたっけ。':'今日は院試だ。受験票、鉛筆……消しゴムは、もう一つ出しておこう。') :
          week===weeks.fallExam?'マクロ量子研の院試だ。初めて入る講義棟、早めに来てよかった。番号を確かめて……よし、やるぞ。':
          '今日は量子ビーム研の院試。見慣れた講義棟なのに、受験票を持って入ると緊張するな。';
        const problem=s.flags.pastExam && week===weeks.entrance
          ?'カリカリ……あっ、これ、先輩にもらった過去問でやったところだ！　最初の式、覚えてる。'
          :s.flags.pastExam && week===weeks.winterExam?winterProblem:
          s.flags.pastExam?'カリカリ……大学が変わると、問題の出し方も違うな。でも、この考え方は前にも使ったぞ。':
          'カリカリ……うーん、練習したのと違うタイプだ。まず、わかることを図にしてみよう。';
        return [
          line(morning,'試験当日・試験会場','focus','classroom'),
          {...line(problem,'試験中・自分の席','focus','classroom'),written:true},
          {...line(prompt,'筆記のあと・面接室','normal','classroom'),actor:'examiner'},
          {...line(response,'筆記のあと・面接室','focus','classroom'),partner:'examiner'},
          line('いよいよ合格発表だ。受験票と見比べながら、番号を一つずつ目で追った。','合格発表の日','worry'),
          line('…………。','合格発表の日','worry'),
          line(passed?'あった！　……もう一回、受験票と見比べる。うん、間違いない。合格だ！':
            'もう一度、上から見てみた。……自分の番号は、なかった。','合格発表の日',passed?'joy':'worry')
        ];
      }
      case 'midterm':
        return [line('あ、名前を呼ばれた。……よし、落ち着いていこう。','中間発表会場・出番の前','focus','classroom'),
          line(event.figure?'図を映して、測定条件から順に説明した。話し終えたところで、先生の手が上がった。':
            'ここまでに試したことと、まだできていないことを話した。先生がノートから顔を上げた。','中間発表会場','focus','classroom'),...mentorExchange(s,line)];
      case 'invite':
      case 'review':
        return [line('今日は年内最後の面談だ。研究ノートを持って先生の部屋をノックした。','年末の面談・教員室の前')];
      case 'defenseFigure':
        return [line('前の人の発表が終わった。拍手が聞こえる。'+(rehearsalMemory(s) || '秋からずっと調べてきたこと、ちゃんと伝えよう。'),'卒論発表会場・出番の前','focus','classroom')];
      case 'presentation': {
        const first=event.primary;
        const beats=[line(first || event.figure?'「こちらの図をご覧ください」　結果を説明し終えると、先生が手を挙げた。':
          rehearsalMemory(s)+'名前を呼ばれた。ノートを開いて、これまで何を試したか、順を追って説明した。','卒論発表会場','focus','classroom')];
        if(event.qa){
          if(first)beats.push(talkQuestion(s,event,first));
          beats.push(talkQuestion(s,event,event,first?2:1));
          return beats;
        }
        // A pre-choice save can already be showing the original exchange.
        if(first)beats.push({...line(first.text,'卒論発表会場','focus','classroom'),actor:'prof',partner:'self',
          figure:first.figure,lines:['自分「'+first.answer+'」']});
        return beats;
      }
      case 'submitThesis':
        return [line(week===weeks.graduation?'今日が卒論を出せる最後の日だ。原稿を抱えて、教員室に向かった。'
          :'卒論のページをもう一度確かめて、先生の部屋をノックした。','卒論の受付・教員室の前')];
      case 'conference': {
        const opening=line('プログラムに'+conferenceSubject(s)+'と自分の名前が並んでいる。座長に呼ばれて、演台に向かった。','物理学会・出番の前','worry','classroom');
        const graph=projectedFigure(s,event.figure);
        if(!graph && event.qa)return [opening,talkQuestion(s,event,{
          focus:'repeat',question:'測定の再現性を確かめるには、どうしますか？',
          answer:'まずノートで試料と測定条件を確認し、同じ条件でもう一度測って比べます。'
        })];
        if(!graph)return [opening,line('最後の質問に答えて、一礼した。席に戻ると、先輩がこちらを見ていた。','物理学会・発表会場','focus','classroom')];
        const prior=s.flags.defenseEdition;
        const asked=s.flags.defenseQuestions || (prior?.key===graph.key && prior.series?.length?
          [defenseDialogue(s.research,prior).question]:[]);
        const dialogue=conferenceDialogue(s.research,graph,asked);
        if(event.qa)return [opening,talkQuestion(s,event,{...dialogue,figure:event.figure})];
        const {question,answer}=dialogue;
        return [opening,{...line('発表を終えると、会場の奥から質問が飛んできた。「'+question+'」','物理学会・質疑応答','focus','classroom'),
          figure:event.figure,editionLabel:'学会発表',lines:['自分「'+answer+'」']}];
      }
      case 'graduation': {
        const opening=line(s.flags.delivered?'4月は引き出し一つで十分だと思ってたのに。……この山積みのノート、どうやって持って帰ろう。':'卒論を出せないまま、年度末を迎えてしまった。先生に会いに行こう。','年度末・学生部屋');
        const review=s.flags.delivered && retrospective(s);
        if(!review)return [opening];
        const projection={figure:review.figure,editionLabel:'卒論発表時',partner:'prof'};
        return [opening,
          {...line('これ、卒論発表のときの図やね。今のノートと見比べてみようか。',event.location,'joy'),...projection,actor:'prof',partner:'self'},
          {...line(review.answer,event.location,'normal'),...projection}];
      }
      case 'partnerFarewell':
        return [line(event.place==='cafe'?'いつもの喫茶店に寄ると、カウンターの向こうから手を振ってくれた。'
          :'研究室を出て鴨川に向かった。いつもの待ち合わせ場所に、見慣れた笑顔があった。',event.location,'normal',event.place)];
      default:return [];
    }
  }

  // A submission earlier in the same week can change the dialogue for graduation.
  function refresh(s,event) {
    if(event.key==='toolNote'&&!s.flags.delivered)return null;
    const events=forWeek(s,event.week);
    // A previous-version save may already have queued the old, automatic presentation.
    if([weeks.thesis,weeks.retake].includes(event.week) && ['presentation','defenseFigure'].includes(event.key)){
      return events.find(next=>next.key==='presentation'||next.key==='defenseFigure') || null;
    }
    if(['slideFigure','midterm','conference'].includes(event.key)){
      return events.find(next=>['slideFigure','midterm','conference'].includes(next.key)) || null;
    }
    return events.find(next=>next.key===event.key) || null;
  }

  function apply(s,event,id) {
    if (!event.choices.some(option=>option.id===id)) return [];
    if(event.key.startsWith('season-'))return Seasonal.apply(s,event,id);
    const week=event.week;
    if(event.missingSlides)return missedResult(s,event);
    switch (event.key) {
      case 'taPresentation': {
        if(s.flags.taPresented || s.flags.taObserved)return [];
        if(s.flags.taSlide!==1){
          s.flags.taObserved=true;
          return [s.flags.circlePages===Campus.readingCircle.length?'発表のあと、酒林さんに図を見せながら磁場の向きと強さを説明した。':'同期の発表を聞き、図の見せ方をメモした。'];
        }
        s.flags.taPresented=true;
        const careful=id==='compare';
        const feedback=careful?'そうそう、そこやね。自分で『ここまでは言える』って線を引けてたよ。':
          'そう予想したんやね。結晶は向きによって性質が変わることもあるんよ。次は平行にかけたときの図も探してみよか。';
        return [Campus.actorName(s,'haru')+'「'+feedback+'」','論文紹介を終えて顔を上げると、酒林さんが後ろの席で大きくうなずいてくれた。',
          G.add(s,'talk',careful?4:3),Campus.bond(s,'haru',3)];
      }
      case 'firstChoice': {
        const school={home:'固体量子研',macro:'マクロ量子研',beam:'量子ビーム研'}[id];
        s.flags.firstChoice=id;
        return [school+'を第一志望に決めた。'+G.date(nextExam(s).week)+'の院試に備えよう。'];
      }
      case 'retryPrep': return prepareRetry(s);
      case 'rec': {
        const member=Campus.roster.find(person=>person.id===id);
        if (!member) return [];
        const text=week===springRecreationWeek(s)
          ? member.name+'と同じレーンで、最後の一投まで声をかけ合った。'
          : member.name+'の隣に座った。研究室では聞けない話で盛り上がった。';
        return [text,...Campus.groupBonds(s,id,event.choices.map(person=>person.id))];
      }
      case 'exam': {
        const exam=exams[week];
        if (!exam || s.route || s.examLog.some(entry=>entry.week===week)) return [];
        const score=s.stats.study, success=score>=exam.cutoff;
        if (success) s.route=exam.route;
        s.examLog.push({week,success,score,cutoff:exam.cutoff});
        return [exam.name+'　'+(success?'合格！':'不合格')];
      }
      case 'summer': return [];
      case 'midterm': {
        if (!plans[id]) return ['卒研中間発表でこれまでの進捗を報告した。',...presentationGrowth(s,'midterm')];
        const graph=projectedFigure(s,event.figure);
        s.flags.midtermPlan=proposal(s,graph,id,event.pair || fieldPair(s,graph));
        const proposalMade=s.flags.midtermPlan;
        const plan=proposalText(s,proposalMade)||plans[id];
        const sampleQuestion=s.research.topic!=='nmr' && !event.pair && graph &&
          (graph.kind==='single' || graph.kind==='pair' && comparisonContext(s.research,graph).kind==='sample');
        const partial=sampleQuestion && id==='repeat' && proposalMade?.target;
        if(id==='sample' || partial)s.research.clues.sample=true;
        let reply=plan.reply;
        if(id==='sample' && proposalMade?.target?.fixedRange)
          reply='うん。磁場と精度に加えて、レンジも固定でそろえよう。';
        if(partial){
          proposalMade.compareAfterRepeat=true;
          const {name,measured}=comparisonSpecimen(s,proposalMade);
          reply=(checkingStep(s,proposalMade)?'それで段差がレンジに関係するかを確かめられるね。':
            'それで試料'+proposalMade.target.sample+'で再現するかは分かるね。')+'試料による違いを見るには、'+
            (measured?name+'の結果とも比べてみよう。':name+'も同じ磁場で測ってみようか。');
        }
        const comment=partial?'':talkFeedback('midterm',slideLevel(s),Boolean(event.figure));
        const lines=['自分「'+plan.answer+'」',Campus.professor.name+'「'+reply+(comment?'　'+comment:'')+'」'];
        return [...lines,...presentationGrowth(s,'midterm')];
      }
      case 'invite':
        if(id==='yes')return ['3月の物理学会で発表することにした。'];
        s.flags.conference=false;
        return [s.research.thesis?'今回は見送って、卒論をもう一度読み直そう。':'今回は卒論の執筆に集中しよう。'];
      case 'conferenceRegistration': {
        const choice=event.choices.find(option=>option.id===event.selectedTitleId && option.id!=='submit');
        if(id!=='submit' || !choice)return [];
        s.flags.conferenceTitle=choice.label;
        s.flags.conferenceFigures=choice.figures || [];
        s.flags.conference=true;
        return [conferenceSubject(s)+'で申し込んだ。発表は3月の第3週だ。'];
      }
      case 'review': return [];
      case 'slideFigure':
      case 'defenseFigure': {
        const choice=event.choices.find(option=>option.id===id);
        const graph=projectedFigure(s,choice.figure);
        if(!graph || graph.key!==choice.figure.key)return [];
        if(choice.replace){
          const r=s.research;
          const deck=deckFor(r,event.week), keys=r[deck+'Figures'];
          if(keys && !keys.includes(graph.key))keys.push(graph.key);
          (r[deck+'Editions']??={})[graph.key]=editionOf(graph);
        }
        if(event.key==='defenseFigure'){
          s.flags.defenseFigure={index:choice.figure.index,key:graph.key};
          s.flags.defenseEdition=copyFigure(graph);
          s.flags.defenseNotebook=editionOf(s.research.graphs[choice.figure.index]);
          s.flags.defenseCount=s.research.graphs.length;
        } else (s.flags.talkFigures??={})[event.talk]={...choice.figure};
        const title='図'+(choice.figure.index+1)+'「'+graph.name+'」';
        return [choice.replace?'スライドの図を'+title+'に差し替えた。':title+'で説明しよう。'];
      }
      case 'presentation': {
        const retry=week===weeks.retake && s.flags.defenseRetry;
        const level=retry?Math.max(slideLevel(s),s.research.retakeSlides||0):slideLevel(s);
        if(retry){s.flags.defenseRetry=false;s.flags.defenseRetaken=true;}
        const lines=[];
        if(event.answer){
          lines.push(event.explanation||'自分「'+event.answer+'」');
          s.flags.defenseQuestions=event.qa?.length?event.qa.map(a=>a.question):[event.primary?.text,event.text].filter(Boolean);
          s.flags.themeReview=themeReview(s);
          const comment=talkFeedback(retry?'retake':'presentation',level);
          lines.push(Campus.professor.name+'「'+comment+s.flags.themeReview+'」');
          lines.push(s.research.thesis ? 'あとは書き上げた卒論を先生に渡そう。'
            : s.pending?.id==='r:thesis' ? '図を並べる順番は決まった。来週は今日の質問も踏まえて、考察を仕上げよう。'
            : s.research.graphs.length>=2 ? '図はそろった。卒論を書くのに2週間は見ておこう。'
            : '卒論には図が2枚いる。書くのに2週間はかかるし、急がないと。');
        }
        return [...lines,...presentationGrowth(s,retry?'retake':'presentation',level,event.qa)];
      }
      case 'submitThesis':
        if (!s.research.thesis || s.flags.delivered) return [];
        if (id==='submit') {
          s.flags.delivered=true;
          if(week===weeks.graduation && s.pending?.fixedQueue){
            // The queue was built before the decision on the final day.
            const q=s.pending.fixedQueue, at=q.findIndex(e=>e.key==='graduation');
            if(at>=0)q.splice(at+1,0,...(Campus.graduationFarewells?.(s,week)||[]));
          }
          return ['卒論を提出した！　先生に原稿を手渡したら、ふっと肩の力が抜けた。',Campus.bond(s,'prof',2)];
        }
        s.flags.thesisDeferred=true;
        return [week===weeks.graduation?'卒論を出さないまま、今年度の締め切りを迎えた。':'原稿はもう一度読み直してから、先生に渡そう。'];
      case 'conference': {
        // Later work can change both the slides and an existing phase diagram.
        // Save the projected edition without duplicating all of the NMR traces.
        const r=s.research;
        const keys=(r.slideFigures||r.graphs.map(g=>g.key)).slice();
        if(event.figure && !keys.includes(event.figure.key))keys.push(event.figure.key);
        const phaseCounts={};
        for(const g of r.graphs)if(g.key?.startsWith('phase:')&&keys.includes(g.key)){
          const prepared=r.slideEditions?.[g.key];
          phaseCounts[g.key]=phaseFields(prepared?.series?prepared:g).length;
        }
        s.flags.conferenceDeck={lead:event.figure?.key,keys,phaseCounts};
        const {speaker,praise}=presentationRewards.conference;
        const lines=event.explanation?[event.explanation,conferenceResult(s)]:[conferenceResult(s)];
        if(earnedPraise(slideLevel(s)))lines.push(Campus.actorName(s,speaker)+'「'+praise+'」');
        return [...lines,...presentationGrowth(s,'conference',slideLevel(s),event.qa)];
      }
      case 'toolNote': {
        if(!s.flags.delivered||s.flags.toolNote)return [];
        const note=globalThis.LabAlumni?.keepsake?.(id);
        s.flags.toolNote=note?id:'keep';
        return [note?'ケースの裏に「'+note.text+'」と書いて、端に小さく自分の名前を入れた。いつか、これを使う人に届きますように。':'先端にキャップをかぶせて、研究ノートと一緒にかばんにしまった。'];
      }
      case 'graduation': {
        if(!s.flags.delivered)return [];
        const lines=['卒業証書を受け取った。これで、学部の4年間が終わったんだ。'];
        const wish=Seasonal.wishText(s.flags.tanabataWish);
        if(wish)lines.push('机の引き出しから、七夕の短冊が出てきた。「'+wish+'」――あの頃の自分の字だ。そっと研究ノートに挟んだ。');
        return lines;
      }
      case 'partnerFarewell': return [Campus.partnerFarewell(s)?.line].filter(Boolean);
      default: return [];
    }
  }

  function restoreExamScenes(s) {
    if(s.flags.examScenesRevised===2)return;
    // B4 history is still visible during graduate play. Only a beam *first*
    // choice changes the June application and September conversation. A player
    // may also have arrived at the winter exam after a real off-campus exam.
    const beam=s.flags.firstChoice==='beam';
    const p=s.pending, c=p?.choice;
    function revise(text,week){
      text=text.replace(/（学力 \d+／合格基準 \d+）$/u,'')
        .replace('他大学の大学院入試（冬）',exams[weeks.winterExam].name)
        .replace(/^本学の大学院入試(?=・合格発表|　合格|　不合格)/u,exams[weeks.entrance].name)
        .replace('今日は同期が本学に出願する日。','今日は同期が夏の院試に出願する日。');
      if(beam)text=text.replace('他大学の募集要項を確認',Seasonal.title(12,s))
        .replace('他大学の過去問、見つかった？','冬の院試の過去問、見つかった？');
      if(week===weeks.winterExam && text.startsWith('カリカリ……大学が変わると、'))return winterProblem;
      if(s.route && /卒業おめでとう[。！](新しい街|今度はそっちの街)/u.test(text)){
        const farewell=Campus.partnerFarewell(s);
        if(farewell)return farewell.line;
      }
      return text;
    }
    for(const entry of [...(s.history||[]),...(s.dialogueLog?.scenes||[]),p,c,c?.event,...(c?.remaining||[]),
        ...(p?.fixedQueue||[]),s.receipt,s.receipt?.event]){
      if(!entry)continue;
      const week=entry.week??c?.week;
      if(week>=52)continue;
      for(const key of ['title','text','reply'])if(typeof entry[key]==='string')entry[key]=revise(entry[key],week);
      if(entry.key==='firstChoice')for(const choice of entry.choices||[]){
        if(Object.hasOwn(destinations,choice.id))choice.label=examOption(choice.id);
      }
      if(Array.isArray(entry.lines))entry.lines=entry.lines.map(line=>{
        if(typeof line==='string')return revise(line,week);
        if(typeof line?.text==='string')line.text=revise(line.text,week);
        return line;
      });
    }
    if(c?.type==='fixedBeat' && c.event?.key==='exam'){
      const beats=leadIn(s,c.event);
      const current=beats.findIndex(beat=>beat.location===c.location && beat.text===c.text);
      if(current>=0){Object.assign(c,beats[current]);c.remaining=beats.slice(current+1);}
    }
    s.flags.examScenesRevised=2;
  }
  // Preserve the student's own midterm plan with their original B4 plot.
  // The degree ceremony also uses this for earlier graduation records.
  function firstNotebook(s) {
    const r=s.research, first=r?.graphs?.[0];
    if(!first?.key||!r.topic)return null;
    const plan=s.flags.midtermPlan;
    const task=plan?.pair?'測定'+plan.pair.join('と')+'を重ねて比べる':proposalText(s,plan)?.label;
    const topic=Research.summary(s).theme;
    return {key:first.key,question:task||topic,from:task?'中間発表のあとに確かめたかったこと':'卒研のテーマ'};
  }
  return {weeks,phaseFields,phaseSummary,firstNotebook,answerTalk,trialRoute,wantsExam,researchPlan,planFollowup,springRecreationWeek,recreationOpening,prepareRetry,nextExam,examAdvice,restoreExamScenes,restoreConference,restoreDefense,restoreSlideFigures,submission,conferenceRegistration,leadingFigure,representativeFigure,prepareFigures,projectedFigure,retrospective,forWeek,leadIn,refresh,apply};
})();

