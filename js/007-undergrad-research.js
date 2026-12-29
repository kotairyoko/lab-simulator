
(() => {
  "use strict";

  const topics = [
    { id: "resist", title: "別の試料でも超伝導になる？", difficulty: 1, family: "resist", desc: "試料を替えて電気抵抗を測り、超伝導になる温度を比べる。" },
    { id: "double", title: "二段に見える転移を追う", difficulty: 2, family: "double", desc: "抵抗が二段に分かれて下がる理由を、試料や磁場を変えて探る。" },
    { id: "nmr", title: "反強磁性体のNMR信号を探す", difficulty: 3, family: "nmr", desc: "どの周波数で信号が出るかを探し、冷やすとどう変わるかを調べる。" },
    { id: "own", title: "自分で研究テーマを提案する", difficulty: 0, family: "", desc: "春に見た電気抵抗のグラフで、気になったところを先生に相談する。" }
  ];
  const ownTopics = [
    { id: "own-easy", title: "測定レンジを変えた跡を検証", difficulty: 0, family: "range", desc: "測定器のレンジを固定しても、抵抗の段差が残るか確かめる。" },
    { id: "own-hard", title: "未知の相転移の手がかりを探す", difficulty: 4, family: "unknown", desc: "抵抗の曲線に見えた小さな肩が、磁場を変えるとどう動くか調べる。" }
  ];
  const allTopics = [...topics, ...ownTopics];
  const nmrFields = [1,3,5], resistanceFields=[0,.5,1,2];
  const nmrTemperatures=(fine,field=1)=>AnalysisData.afTemperatures(fine,field);
  const difficultyLabels = ["超簡単", "易しい", "標準", "難しい", "超高難度"];

  function init() {
    return { topic: "", prepared: false, raw: [], graphs: [], reading: 0, figureReadingTier: 0, clues: {}, misses: {}, slides: 0,
      thesis: false, paper: 0, edits: 0, submitted: false };
  }
  function topic(s) {
    return allTopics.find(t => t.id === s.research.topic);
  }
  const professorThemeLine = "じゃあ、そのテーマは君に任せるよ。まずは試料と装置の準備やね";
  function chooseTheme(s, id) {
    if (!s.research) s.research = init();
    if (topic(s)) return "卒業研究「" + topic(s).title + "」を進めよう。";
    let choice = topics.find(t => t.id === id);
    if (!choice) return "研究テーマを選んでください。";
    if (choice.id === "own") choice = ownTopics[G.roll(s) < .5 ? 0 : 1];
    s.research.topic = choice.id;
    if (choice.id === "own-easy") return Campus.professor.name+"「その段差、レンジを切り替えた跡かもしれへん。固定して測ってみようか」　卒研のテーマは「" + choice.title + "」に決まった。";
    if (choice.id === "own-hard") return Campus.professor.name+"「別の試料にも同じ肩があるんや。これはまだ誰も説明できてへん」　卒研のテーマは「" + choice.title + "」に決まった。";
    return Campus.professor.name+"「"+professorThemeLine+"」　「" + choice.title + "」に決めた。";
  }
  function hasItem(s, id) {
    return (s.items || []).some(item => item.id === id && (item.available ?? 0) <= s.week);
  }
  function readToolCase(s,lines) {
    const note=s.flags.inheritedTool;
    if(!note||!hasItem(s,'tweezers'))return;
    delete s.flags.inheritedTool;
    lines.unshift('ピンセットのケースを裏返すと、手書きで「'+note.text+'」とある。隅に小さく、'+note.name+'先輩の名前。まずは力を抜いて、そっと試料に触れてみた。');
  }
  const coachingBond=12;
  const planNotes={
    prep:'先輩と手順を見直して、次にどこから始めるかノートに印を付けた。',
    measure:'次の測定で真っ先に確認する設定を、先輩と一緒に書き出した。',
    analysis:'先輩と元のデータを見直し、次の解析に使う範囲を決めた。',
    read:'先輩と図の説明を読み、次に本文で確かめたいことを付箋に書いた。',
    repeat:'次は同じ条件で測り直そう。先輩と一緒に、今日の設定を書き留めた。',
    field:'先輩と、次に試したい磁場を相談した。ほかの条件はそろえておこう。',
    t1:'次は同じ磁場で磁化の回復を測ろう。先輩と一緒に、温度ごとの測定手順を確かめた。',
    spectrum:'次は同じ磁場でスペクトルを取ろう。先輩と一緒に、信号を探す周波数をノートに書いた。',
    fine:'先輩とグラフを見ながら、細かく測ってみたい温度に印を付けた。'
  };

  const measureGoals={
    repeat:'同じ条件でもう一度測ろう。',fine:'温度を細かく刻んで測ろう。',field:'磁場だけを変えてみよう。',
    t1:'同じ磁場で磁化の回復を測ろう。',spectrum:'同じ磁場でスペクトルを取ろう。'
  };
  // Keep the mentor's reference measurement even if another sample is measured first.
  function adviceReference(s){
    const r=s.research, item=r.advice.rawId==null?r.raw.at(-1):r.raw.find(x=>x.id===r.advice.rawId);
    return item && previousSettings(topic(s),item);
  }
  function measureAdvice(s){
    const r=s.research, advice=r?.advice;
    if(!advice || !Object.hasOwn(measureGoals,advice.target))return null;
    const settings=adviceReference(s);
    if(!settings)return null;
    const name=Campus.familiarName(advice.from);
    const target=advice.target;
    if(target==='fine')settings.fine=true;
    else if(target==='field'){
      const other=measurementSetup(s).fields.filter(f=>f!==settings.fieldT);
      settings.fieldT=other.find(f=>!r.raw.some(x=>x.sample===settings.sample && fieldOf(x)===f)) ?? other[0];
    }else if(target!=='repeat')settings.method=target;
    if(topic(s).family==='range')settings.fixedRange=rangeCheck(r,settings);
    const label=describeSettings(r,topic(s),settings).label;
    const task=name+'と相談した条件「'+label+'」で測定する。';
    return {text:name+'と相談した条件は「'+label+'」。'+measureGoals[target],settings,task,label};
  }
  // A tip about a failed task and a plan for a specific measurement can coexist.
  function matchingAdvice(s,kind,mode) {
    return plannedAdvice(s,kind,mode) || s.research.retryAdvice?.[kind] || null;
  }
  function plannedAdvice(s,kind,mode) {
    const advice=s.research.advice;
    if(!advice || advice.target===kind)return advice || null;
    if(kind!=='measure' || !Object.hasOwn(measureGoals,advice.target))return null;
    const ref=adviceReference(s);
    // The oldest fine-measurement hints predate the reference measurement.
    if(!ref&&advice.rawId==null&&advice.target==='fine')return mode?.fine?advice:null;
    return matchesPlan(advice.target,ref,mode)?advice:null;
  }
  // Settings in the measurement menu and completed notebook entries use
  // different names for the NMR method. Compare the physical conditions once.
  function matchesPlan(target,ref,mode){
    if(!ref||!mode||!Object.hasOwn(measureGoals,target))return false;
    const method=d=>d.nmrMode||d.method||'resist';
    const expected=['t1','spectrum'].includes(target)?target:method(ref);
    return (ref.sample||'A')===(mode.sample||'A')&&method(mode)===expected&&
      // Range switching is automatic on repeats, not a player control.
      (target==='fine'?!ref.fine&&!!mode.fine:!!ref.fine===!!mode.fine)&&
      (target==='field'?fieldOf(ref)!==fieldOf(mode):fieldOf(ref)===fieldOf(mode));
  }
  function nextPlan(s,item){
    if(item.noTransition)return {id:'field',label:'磁場を弱くして測る',prompt:'磁場を弱くしてみる？'};
    if(!item.fine)return {id:'fine',label:'温度を細かく刻んで測る',prompt:'温度の刻みを細かくしてみる？'};
    if(item.nmrMode){
      const other=item.nmrMode==='spectrum'?'t1':'spectrum';
      const measured=s.research.raw.some(x=>x.nmrMode===other && x.sample===item.sample && fieldOf(x)===fieldOf(item) && x.fine);
      if(!measured)return other==='t1'
        ? {id:other,label:'同じ磁場で1/T₁を測る',prompt:'この磁場で磁化の戻る速さも調べてみる？'}
        : {id:other,label:'同じ磁場でスペクトルを測る',prompt:'同じ磁場でスペクトルも取って、ピークの形を見てみる？'};
    }
    return {id:'field',label:'磁場だけを変えて測る',prompt:'磁場だけ変えて、違いを見てみる？'};
  }

  function offerCoaching(s,kind,item) {
    const r=s.research, planning=kind==='plan', desk=kind==='analysis'||kind==='read', skill=desk?kind:'exp';
    if(s.pending?.group!=='research' || !s.pending.acceptingSub)return false;
    if(planning && (r.advice || s.flags.plannedWithMentor))return false;
    const mentors=Campus.present(s).filter(m=>/^[MD]/.test(m.year) && (!planning || s.bonds[m.id]>=coachingBond));
    // The B4 TA takes equal-bond cases when on duty. Closer contacts
    // can still volunteer, and unavailable members are never called in.
    mentors.sort((a,b)=>s.bonds[b.id]-s.bonds[a.id] || Number(b.id==='haru')-Number(a.id==='haru') || b.stats[skill]-a.stats[skill]);
    const mentor=mentors[0];
    if(!mentor)return false;
    // The first failure always gets help. Later support is frequent, even before bonding.
    if(!planning && s.flags.retriedWithMentor && G.int(s,1,100)>80)return false;
    if(s.week>=51)return G.queueSub(s,{title:'ノートを閉じる前に',actor:mentor.id,
      place:desk?'room':'lab',pose:'focus',coaching:'review',
      text:'帰る前に、今日の分を一緒に見直そか。どこまで確かめたか、書いとこうな。',
      choices:[{id:'review',label:'今日の記録を見直す'}]});
    const nmr=topic(s).family==='nmr';
    const recovery=item?.nmrMode==='t1';
    const firstLook=item?.noTransition?'ここまで冷やしても、まだ抵抗が残ってるね。':
      recovery?'時間をおくと、磁化が元の値に近づいていくね。':item?.shoulder?.visible?'転移の手前に、小さな肩があるね。':
      nmr?'ほら、この辺りに信号の山が見えるね。':'抵抗が落ちるところ、見えてきたね。';
    const plan=planning && nextPlan(s,item);
    const text=planning?firstLook+'もう一度、同じ条件で確かめる？　それとも、'+plan.prompt:
      {prep:'準備はどこまで進んだ？　次にどこから始めるか、ノートに印を付けとこか。',
       measure:'今日はもう時間やね。次に何から確かめるか、設定を見ながら決めとこか。',
       analysis:'どこまでを解析に使うかで、結果が変わるね。元のデータを見ながら一緒に考えよか。',
       read:'最初から全部読もうとすると大変やろ。気になった図の説明から読んで、本文に戻ってみよか。'}[kind];
    return G.queueSub(s,{title:planning?'次はどう測ろう？':kind==='read'?'先輩と論文を開く':'先輩と実験ノートを開く',actor:mentor.id,
      place:desk?'room':'lab',pose:'focus',text,rawId:item?.id,
      coaching:kind,bonus:mentor.stats[skill]>=75?12:8,
      choices:planning?[{id:'repeat',label:'同じ条件で、もう一度確かめる'},
        {id:plan.id,label:plan.label}]:
        [{id:'retry',label:'次に試すことをノートに書く'}]});
  }

  function acceptAdvice(s,event,id) {
    if(s.week>=51)return [Campus.bond(s,event.actor,2)];
    const planning=event.coaching==='plan', target=planning?id:event.coaching;
    const flag=planning?'plannedWithMentor':'retriedWithMentor';
    if(!Object.hasOwn(planNotes,target))return [];
    if(planning?(s.flags[flag] || s.research.advice):s.research.retryAdvice?.[target])return [];
    s.flags[flag]=true;
    const advice={target,from:event.actor,bonus:event.bonus};
    if(planning){
      const plan={...advice,rawId:event.rawId};
      s.research.advice=plan;
      s.flags.mentorPlan={...plan};
    }
    else {
      (s.research.retryAdvice??={})[target]=advice;
      // The bonus is spent once, but the first conversation can be remembered much later.
      s.flags.firstMentorAdvice??={...advice};
    }
    if(target==='fine')s.research.clues.fine=true;
    return [planNotes[target],Campus.bond(s,event.actor,2)];
  }

  const activityKinds={prep:'prep',measure:'measure',literature:'literature',analysis:'analysis',
    single:'analysis',compare:'analysis',pair:'analysis',slope:'analysis',knight:'analysis',t1rate:'analysis',linewidth:'analysis',
    t1t:'analysis',splitT:'analysis',splitH:'analysis'};
  const methods={
    '好奇心旺盛':{energy:2,extraSkill:{prep:'analysis',measure:'analysis',analysis:'exp',literature:'exp'},activities:{
      prep:['信号の形を予想する','試料をつないだらどんな信号が出るか、予想をノートに描いた。'],
      measure:['予想と読み値を見比べる','測る前に描いた予想と装置の読み値を見比べ、気になった点を書き留めた。'],
      analysis:['測定条件に戻って考える','解析しながら、次の測定で何を変えて確かめたいかをノートに書いた。'],
      literature:['自分の装置で試す方法を考える','論文と同じ測定をするには、どう配線すればいいだろう。ノートに図を描いてみた。']
    }},
    '慎重':{energy:2,chancePoints:6,activities:{
      prep:['配線を一本ずつ照合する','配線図を開き、試料から装置までの端子を一本ずつたどった。'],
      measure:['設定表と照合して測る','測定の前後に、装置の設定をノートと照らし合わせた。'],
      analysis:['単位と元データを再確認する','装置の出力単位と元データを確かめ、取り違えやすい箇所に印を付けた。'],
      literature:['本文と図注を照合する','本文と図の説明を読み比べ、どの試料をどんな条件で測ったのか書き出した。']
    }},
    '社交的':{energy:1,withMentor:true,activities:{
      prep:['先輩と配線をたどる','先輩に配線図を持ってもらい、配線を一本ずつ確認した。'],
      measure:['先輩と読み値を確かめる','表示が少し変わるたびに、隣の先輩と値を確かめ合った。'],
      analysis:['先輩とデータを見直す','先輩と交代でグラフを指さしながら、気になったところを話した。'],
      literature:['先輩と論文の図を読む','同じ図を開いて、著者が何を比べたのかを先輩と話し合った。']
    }},
    'マイペース':{energy:-2,chancePoints:-4,activities:{
      prep:['手順を区切って準備する','準備がひと区切りつくたびに、ひと息ついた。'],
      measure:['見たい箇所を決めて測る','今日確かめたいことをノートに書いてから、測定を始めた。'],
      analysis:['見るポイントを絞って解析する','いちばん気になるところに絞って、じっくりデータを見直した。'],
      literature:['一つの問いに絞って読む','調べたいことを一つだけ付箋に書き、その答えを探しながら読んだ。']
    }}
  };
  function styleDescription(key,experiment,partner) {
    switch(key) {
      case '慎重':return '一つずつ確認する。成功しやすい分、少し疲れる。';
      case 'マイペース':return '体力を温存できる分、少し失敗しやすくなる。';
      case '好奇心旺盛':return experiment?'実験しながら解析のコツも学ぶ。少し疲れる。':
        '次の実験を考えながら進める。実験力も伸びる分、少し疲れる。';
      case '社交的':return (partner||'研究室の仲間')+'と一緒に進める。少し疲れるが、親密度が上がる。';
    }
  }
  function styleInfo(s,id) {
    if(typeof id!=='string' || !id.startsWith('r:') || s.week<27 || !s.research?.topic)return null;
    const method=methods[s.player?.personality], activity=activityKinds[id.split(':')[1]];
    const entry=method?.activities?.[activity];
    if(!entry)return null;
    const [label,result]=entry;
    const skill=method.extraSkill?.[activity];
    const seniors=method.withMentor && Campus.present(s).filter(member=>/^[MD]/.test(member.year));
    const booked=s.pending?.id===id?s.pending.researchPartner:undefined;
    const partner=seniors && (seniors.find(member=>member.id===booked)||seniors[0]);
    if(method.withMentor && !partner)return null;
    const detail=styleDescription(s.player.personality,skill==='analysis',partner&&Campus.familiarName(partner.id));
    return {label,detail,result,skill,actor:partner?.id,energy:method.energy,chancePoints:method.chancePoints||0};
  }
  // One useful idea per activity. Keep the latest key in readingIdea so saves
  // from before separate notes existed remain valid in both chapters.
  function readingIdeas(book){
    return book.readingIdea?[book.readingIdea,...(book.otherIdeas||[])]:[];
  }
  function rememberIdea(book,kind){
    const rest=readingIdeas(book).filter(k=>k!==kind);
    book.readingIdea=kind;
    if(rest.length)book.otherIdeas=rest;
    else delete book.otherIdeas;
  }
  function spendIdea(book,kind){
    const ideas=readingIdeas(book);
    if(!ideas.includes(kind))return;
    const [latest,...rest]=ideas.filter(k=>k!==kind);
    if(latest)book.readingIdea=latest;
    else delete book.readingIdea;
    if(rest.length)book.otherIdeas=rest;
    else delete book.otherIdeas;
  }
  // Both chapters use the same difficulty, experience and fatigue adjustments.
  function preparationChance(s,difficulty,misses=0,advice=0,skillBonus=0,chancePoints=0) {
    if(s.flags?.superEasy)return 1;
    const base=Research.experimentBase(.91-.065*difficulty,s.stats.exp+skillBonus,120);
    const tired=Math.max(0,34-s.energy)*.006;
    const standard=Math.max(.27,Math.min(.98,base-tired+misses*.14+advice/100));
    return Math.round(1000*Math.max(.27,Math.min(.98,standard+chancePoints/100)))/1000;
  }
  function odds(s, skill, kind, mode, skillBonus=0, chancePoints=0) {
    if(s.flags?.superEasy)return 1;
    if(kind==='prep')return preparationChance(s,topic(s).difficulty,s.research.misses.prep||0,matchingAdvice(s,kind)?.bonus||0,skillBonus,chancePoints);
    if(kind==='measure' && typeof mode!=='object')mode=measurementSettings(s.research,topic(s),mode);
    const level = topic(s).difficulty;
    const ability=s.stats[skill]+skillBonus;
    const base=kind==='measure' ? Research.experimentBase(.87-.084*level,ability,150)
      : Research.workOdds(ability,level).success;
    const tired = Math.max(0, 34 - s.energy) * .006;
    const recovery = (s.research.misses[kind] || 0) * .14;
    const reading = kind === "analysis" ? Math.min(2, s.research.reading) * .055 : 0;
    const bonus=(matchingAdvice(s,kind,mode)?.bonus || 0) / 100;
    const idea=readingIdeas(s.research).includes(kind) ? .08 : 0;
    const standard=Math.max(.27, Math.min(.98, base - tired + recovery + reading + bonus + idea));
    const styled=Math.max(.27,Math.min(.98,standard+chancePoints/100));
    return kind==='measure'?measurementChance(styled,mode):Math.round(styled*1000)/1000;
  }
  // Apply the same condition costs to each chapter's own base probability.
  function measurementChance(baseProbability,mode) {
    const nmr=mode.method==='spectrum'||mode.method==='t1';
    const fieldSteps=!nmr?mode.fieldT/.3:mode.legacyNmrField?Math.abs(mode.fieldT-7)/.2:(mode.fieldT-1)/2;
    const settingCost=(mode.sample==='B' ? .03 : 0)+(mode.method==='t1' ? .06 : 0)+
      (mode.fixedRange ? .02 : 0)+Math.min(.10,fieldSteps*.025);
    const normalPrecision=Math.max(.27,baseProbability-settingCost);
    // Apply precision after the ceiling, preserving the measurement roll to two decimal places.
    return (Math.round(100*normalPrecision+1e-9)-(mode.fine ? 14 : 0))/100;
  }
  function attempt(s, skill, kind, mode, style) {
    const chance=odds(s,skill,kind,mode,0,style?.chancePoints);
    const draw=G.roll(s),success=draw<chance;
    // A single draw keeps the great outcome conditional on this actual, adjusted success rate.
    const great=success && (kind==='analysis'||kind==='read') &&
      draw>=chance*(1-Research.workOdds(s.stats[skill],topic(s).difficulty).great);
    if(plannedAdvice(s,kind,mode)){
      const plan=s.flags.mentorPlan;
      if(kind==='measure'&&plan&&plan.rawId===s.research.advice.rawId)plan.attempted=s.week;
      delete s.research.advice;
    }
    else if(s.research.retryAdvice)delete s.research.retryAdvice[kind];
    spendIdea(s.research,kind);
    s.research.misses[kind] = success ? 0 : (s.research.misses[kind] || 0) + 1;
    return {success,great};
  }
  // Presentation only. Keep the probability used for the roll and saved
  // in-progress measurements numeric, even when two settings share a band.
  function chanceBand(percent,guaranteed=false) {
    if(guaranteed)return '100％';
    return percent>=75?'高':percent>=50?'中':'低';
  }
  function rate(s, skill, kind, mode, bonusRange, chancePoints=0) {
    if(kind==='measure' && typeof mode!=='object')mode=measurementSettings(s.research,topic(s),mode);
    const advice=matchingAdvice(s,kind,mode);
    // During joint work the teacher gives a uniformly distributed skill
    // gain before the roll. Average over the possibilities without rolling.
    const [lo,hi]=bonusRange||[0,0];
    let total=0;
    for(let bonus=lo;bonus<=hi;bonus++)total+=odds(s,skill,kind,mode,bonus,chancePoints);
    const band=chanceBand(Math.round(1000*total/(hi-lo+1))/10,s.flags?.superEasy);
    const notes=[advice && Campus.actorName(s,advice.from)+'先輩の助言あり',
      readingIdeas(s.research).includes(kind) && '文献のヒントあり'].filter(Boolean);
    return '成功率 '+band+(notes.length?'（'+notes.join('・')+'）':'');
  }
  function cost(s, value, style) {
    G.energy(s,-Math.max(1,value+(style?.energy||0)));
  }
  function gain(s, skill, n) {
    return G.add(s, skill, n);
  }
  function assist(s, skill, lines) {
    if (typeof G.assist === "function") {
      const note = G.assist(s, skill);
      if (note) lines.push(note);
    }
  }
  const ranges={
    prep:[1,2], measure:[3,5], analysis:[2,4], read:Object.freeze([3,5]), readAnalysis:[1,2], talk:[2,4]
  };
  function experimentRange(s,kind,success=true){
    const difficultyOffset=topic(s).difficulty-1; // Easy is the baseline for experience gains.
    const kitBonus=Number(hasItem(s,"kit"));
    const base=kind==="measure"&&success?ranges.measure:ranges.prep;
    return base.map(n=>Math.max(1,n+difficultyOffset)+kitBonus);
  }
  function analysisRange(s,success){
    const bonus=Number(hasItem(s,"graphbook"));
    return (success?ranges.analysis:[1,1]).map(n=>n+bonus);
  }
  // Every 30 points, up to 210. The same thresholds apply to later degrees.
  const skillTier=score=>Math.max(0,Math.min(7,Math.floor((score||0)/30)));
  const talkTier=s=>skillTier(s.stats.talk);
  const paperTalkBonus=s=>Number(s.stats.talk>=100)+Number(s.stats.talk>=200);
  function slideGain(s,base=0){
    const tier=talkTier(s);
    return 1+(base?Math.floor(tier/2):tier);
  }
  function talkInsight(s,previous){
    const tier=talkTier(s), threshold=tier*30;
    if(!tier || previous>=threshold)return null;
    const text=[
      '発表のコツがわかってきたかも！　図を見せる前に、何を確かめたかったかを一言で伝えるといいんだ。',
      'この図を見て、次に何を知りたくなるかな？　聞く人の立場で考えたら、話す順番が見えてきた！',
      'いちばん伝えたいことが決まれば、どの図を残すか迷わない。論文の流れも、すっと頭に浮かぶぞ！',
      'さっきの質問、最初の一枚で答えられたかも。先に、何と何を比べるのか伝えよう。',
      'この図を出したら、みんな一斉に顔を上げた。ここ、少し黙って見てもらってもいいな。',
      'あのとき聞かれたこと、予備のスライドにまとめておこう。口で説明するよりずっと早い。',
      '最後にもう一度、最初の図を見せてみよう。同じ図でも、今なら違って見えるはずだ。'
    ][tier-1];
    return {title:['発表のコツ','聴く人の立場で','伝えたいことは一つ','最初の一枚','図を見る時間','質問を思い出して','もう一度、あの図を'][tier-1],text,lines:[]};
  }
  function slideProgress(s){
    const level=s.research.slides;
    const next=Math.min(5,level+slideGain(s,level));
    return {level,next,gain:next-level};
  }
  function reviewingTalk(s,week=s.week) {
    const {thesis,conference}=WeekEvents.weeks;
    return week>thesis && !s.flags.defenseAbsent && !s.flags.defenseRetry && (!s.flags.conference || week>conference);
  }
  function slidesTalkRange(s) {
    const bonus=Number(hasItem(s,"slides-guide"));
    return ranges.talk.map(n=>n+bonus);
  }
  function gainText(s,skill,range,note=""){
    const max=999-s.stats[skill];
    if(s.flags?.superEasy&&note==='（失敗時）')return '';
    return Campus.gainText(G.names[skill]+note,...range.map(n=>Math.min(max,G.growth(s,n))));
  }
  function inspire(s) {
    s.flags = s.flags || {};
    if (s.flags.analysisIdea) return "";
    s.flags.analysisIdea = true;
    syncResistanceFigures(s);
    const nmr=s.research.topic==="nmr";
    const mode=nmr?"spectrum":"resistance";
    const ready=s.research.raw.some(item=>AnalysisData.measurementType(item)===mode);
    const when=ready?"":(nmr?"スペクトル":"電気抵抗")+"を測定すると、";
    const note=!nmr && s.research.graphs.some(g=>g.tcCriterion==='peak' && readTc(g.series[0],g))?
      "ノートの矢印は、抵抗がいちばん急に下がるところに付け直そう。":"";
    return when+(nmr?"信号強度の変化率 dI/df":"電気抵抗の変化率 dR/dT")+"もグラフにできそうだ。"+note;
  }
  function literatureIdea(s){
    const r=s.research,nmr=r.topic==='nmr';
    // Once the additional plots are known, turn the next idea into a practical one-use tip.
    if(!r.clues.fine || !r.raw.length || r.raw.at(-1).fine===false){
      r.clues.fine=true;
      rememberIdea(r,'measure');
      return nmr?'低温の測定点を増やしてる。これならピークが分かれ始めるところを追えそうだ！':
        '抵抗が下がる少し手前から温度の刻みを変えてる。次の測定で試してみよう！';
    }
    rememberIdea(r,'analysis');
    return nmr?'同じ温度で信号の位置と緩和率を見比べるのか。自分のデータでも試してみたい！':
      '軸をそろえて、抵抗の変化と測定条件の記録を重ねてる。これなら小さな段差の原因も絞れそうだ！';
  }
  function rawLabel(item) { return item.label; }

  // Older notebooks distinguish two fields with a boolean. The range study used
  // the same boolean for the recording range, at zero field in both cases.
  function fieldOf(item) {
    if (Number.isFinite(item.fieldT)) return item.fieldT;
    if (item.xLabel === "周波数 (MHz)") return item.changed ? 7.2 : 7;
    return !item.rangeTest && item.changed ? .3 : 0;
  }
  function fieldName(tesla) {
    return tesla+" T";
  }
  function nearestNmrField(tesla) {
    return nmrFields.reduce((closest,field)=>Math.abs(field-tesla)<Math.abs(closest-tesla)?field:closest);
  }
  function nextField(r, sample, nmr, legacyNmrField) {
    const used = new Set(r.raw.filter(raw => raw.sample === sample).map(fieldOf));
    if(!nmr){
      const unused=resistanceFields.find(h=>!used.has(h));
      const previous=fieldOf(r.raw.at(-1)||{});
      return unused ?? resistanceFields[(resistanceFields.indexOf(previous)+1)%resistanceFields.length];
    }
    if(!legacyNmrField){
      const unused=nmrFields.find(field=>!used.has(field));
      if(unused!==undefined)return unused;
      const previous=nearestNmrField(fieldOf(r.raw.at(-1)));
      return nmrFields[(nmrFields.indexOf(previous)+1)%nmrFields.length];
    }
    // A mode-based reservation in an older save used the first unused 0.2 T step from 7 T.
    let tenths=70;
    while(used.has(tenths/10))tenths+=2;
    return tenths / 10;
  }
  // Use the points on the plotted curve. The interval describes its local grid,
  // so comparisons can distinguish a visible shift from a change of sampling.
  function traceFeature(points, nmr) {
    if (!nmr) return AnalysisData.resistanceOnsets(points).find(mark=>mark.label==="Tc") || null;
    const p = (points || []).filter(row => Array.isArray(row) && row.length === 2 && row.every(Number.isFinite));
    if (p.length < 3) return null;
    const height = Math.max(...p.map(row => row[1]));
    const first = p.findIndex(row => row[1] === height);
    let last = first;
    while (last + 1 < p.length && p[last + 1][1] === height) last++;
    // A maximum on an edge, or two separate equal maxima, cannot locate a unique peak.
    if (!first || last === p.length - 1 || p.slice(last + 1).some(row => row[1] === height)) return null;
    const x = (p[first][0] + p[last][0]) / 2;
    const a = (p[first - 1][0] + p[first][0]) / 2, b = (p[last][0] + p[last + 1][0]) / 2;
    return {x, low:Math.min(a,b), high:Math.max(a,b)};
  }
  function transitionTemperature(item) {
    if (item.noTransition || item.yLabel !== "規格化抵抗") return null;
    const feature = traceFeature(item.points, false);
    return feature ? +feature.x.toFixed(3) : null;
  }
  function previousSettings(t, record) {
    const nmr=t.family==='nmr';
    const lastField=record?fieldOf(record):0;
    return {sample:record?.sample || 'A', fine:Boolean(record?.fine),
      fieldT:nmr?nearestNmrField(lastField):resistanceFields.includes(lastField)?lastField:0,
      method:nmr?(record?.method || record?.nmrMode || 'spectrum'):'resist',
      fixedRange:t.family==='range' && Boolean(record?.fixedRange ?? record?.changed)};
  }
  // Keep sample identifiers on legacy notebooks with distinct specimens. The
  // internal sample key is also used by old phase diagrams and manuscripts.
  function sampleLabel(r,sample,suffix='') {
    return r.topic==='nmr' && sample!=='B' && !r.raw.some(raw=>raw.sample==='B') ? '' : '試料'+sample+suffix;
  }
  function describeSettings(r,t,selection,legacyNmrField=false) {
    const previous=r.raw.at(-1);
    const {sample,fine,fieldT,method,fixedRange}=selection;
    const nmr=t.family==='nmr', rangeTest=t.family==='range';
    const changed=rangeTest?fixedRange:fieldT!==(nmr?(legacyNmrField?7:1):0);
    const before=previousSettings(t,previous);
    let intent='repeat';
    if(!previous)intent='initial';
    else if(sample!==before.sample)intent='sample';
    else if(fieldT!==before.fieldT)intent='field';
    else if(rangeTest && fixedRange!==before.fixedRange)intent='range';
    else if(method!==before.method || fine!==before.fine)intent=fine?'fine':'settings';
    const conditionLabel=sampleLabel(r,sample,'・')+fieldName(fieldT);
    const parts=[conditionLabel];
    if(rangeTest)parts.push(fixedRange?'固定レンジ':'自動レンジ');
    if(nmr)parts.push(method==='t1'?'T₁':'スペクトル');
    parts.push(fine?'高精度':'標準');
    const settings={sample,fine,fieldT,method,fixedRange,rangeTest,changed,intent,label:parts.join('・')};
    if(nmr)settings.conditionLabel=conditionLabel;
    if(legacyNmrField)settings.legacyNmrField=true;
    return settings;
  }
  function oldNmrReservation(s,id) {
    const turn=s.pending;
    return s.research.topic==='nmr' && turn && !turn.fixedNmrFields &&
      (turn.id===id || (turn.id==='campus:teacherLab' && !id.startsWith('r:measure:config:')));
  }
  // In-progress saves and faculty experiments can still use the original command ids.
  function measurementSettings(r,t,mode,legacyNmrField=false) {
    const previous=r.raw.at(-1);
    const selection=previousSettings(t,previous);
    if(legacyNmrField)selection.fieldT=previous?fieldOf(previous):7;
    if(mode==='field')selection.fieldT=nextField(r,selection.sample,t.family==='nmr',legacyNmrField);
    if(mode==='sample')selection.sample=selection.sample==='A'?'B':'A';
    if(mode==='fine')selection.fine=true;
    if(mode==='range')selection.fixedRange=!selection.fixedRange;
    return describeSettings(r,t,selection,legacyNmrField);
  }
  const measurementId = x => ['r','measure','config',x.sample,Number(x.fine),x.fieldT,x.method,Number(x.fixedRange)].join(':');
  // Count completed acquisitions only. Never snap legacy fields to a nearby
  // setting or treat an NMR tuning sweep as a second measurement.
  function measurementCount(s,settings){
    const t=topic(s);
    if(!t || !settings)return 0;
    return s.research.raw.filter(raw=>{
      if((raw.sample||'A')!==settings.sample || Boolean(raw.fine)!==settings.fine ||
         fieldOf(raw)!==settings.fieldT)return false;
      // The automatic range check is part of the repeat, not a selectable setting.
      if(t.family==='nmr'){
        const method=raw.method||raw.nmrMode||(AnalysisData.measurementType(raw)==='t1'?'t1':'spectrum');
        return method===settings.method;
      }
      return true;
    }).length;
  }
  function rangeCheck(r,choice){
    return r.raw.some(d=>d.sample===choice.sample && fieldOf(d)===choice.fieldT && !!d.fine===choice.fine && !isFixed(d));
  }
  function measurementSetup(s) {
    const t=topic(s);
    if(!t)return null;
    const nmr=t.family==='nmr', rangeTest=t.family==='range';
    const r=s.research, defaults=previousSettings(t,r.lastMeasurementSettings || r.raw.at(-1));
    if(nmr && !r.raw.some(raw=>raw.sample==='B'))defaults.sample='A';
    const fields=(nmr?nmrFields:resistanceFields).slice();
    const opt=(value,label)=>({value,label});
    const controls=[
      {key:'fine',label:'測定精度',options:[opt(false,'標準'),opt(true,'高精度')]},
      {key:'fieldT',label:'磁場',options:fields.map(f=>opt(f,fieldName(f)))}
    ];
    if(nmr)controls.splice(1,0,{key:'method',label:'測定量',options:[opt('spectrum','スペクトル'),opt('t1','T₁')]});
    if(!nmr)controls.unshift({key:'sample',label:'測定試料',options:[opt('A','試料A'),opt('B','試料B')]});
    // In the range investigation a repeat checks the automatic switch using
    // a fixed range. This setting no longer adds a fourth control.
    if(rangeTest)defaults.fixedRange=rangeCheck(r,defaults);
    return {defaults,fields,nmr,rangeTest,controls};
  }
  // A comparison can include unmatched runs. Only a like-for-like pair
  // supports the sample control in a manuscript. Prefer the latest match.
  function sampleControlHint(r,settings) {
    if(settings.method!=='resist')return '';
    const other=settings.sample==='A'?'B':'A';
    const control=target=>r.raw.findLast(d=>d.sample===other && AnalysisData.measurementType(d)==='resistance' &&
      sameFieldAndRange(d,target) && !!d.fine===target.fine);
    const match=control(settings);
    const alternate={...settings,fine:!settings.fine};
    // In the range study, changing precision can also change the automatic range.
    if(settings.rangeTest)alternate.fixedRange=rangeCheck(r,alternate);
    const reference=match||control(alternate);
    if(!reference)return '';
    const label='測定'+(reference.id??(r.raw.indexOf(reference)+1))+'の試料'+other+'は'+(reference.fine?'高精度':'標準')+'。';
    return label+(match?'磁場と精度をそろえて、試料の違いを確かめられる。':'試料の違いを調べるなら、測定精度もそろえよう。');
  }
  function measurementCommand(s,input,styled=false) {
    const setup=measurementSetup(s);
    if(!setup || !input)return null;
    let choice=input;
    if(typeof input==='string'){
      const match=/^r:measure:config:([AB]):([01]):(\d+(?:\.\d+)?):(resist|spectrum|t1):([01])$/.exec(input);
      if(!match)return null;
      choice={sample:match[1],fine:match[2]==='1',fieldT:Number(match[3]),method:match[4],fixedRange:match[5]==='1'};
      if(input!==measurementId(choice))return null;
    }
    const legacyNmrField=typeof input==='string' && oldNmrReservation(s,input);
    const booked=typeof input==='string' && s.pending?.id===input;
    if(setup.rangeTest && typeof input!=='string')choice={...choice,fixedRange:rangeCheck(s.research,choice)};
    if(!['A','B'].includes(choice.sample) || typeof choice.fine!=='boolean' ||
       (!setup.fields.includes(choice.fieldT) && !legacyNmrField && !booked) || typeof choice.fixedRange!=='boolean' ||
       (!setup.rangeTest && choice.fixedRange) || !(setup.nmr?['spectrum','t1']:['resist']).includes(choice.method))return null;
    // An older save can still contain a booked B sweep or a promise to
    // acquire one specific B trace. Never reinterpret that trace as A.
    if(setup.nmr && choice.sample==='B' && !s.research.raw.some(raw=>raw.sample==='B')){
      const plan=s.flags?.midtermPlan, id=measurementId(choice);
      if(s.pending?.id!==id && !(plan?.id==='sample' && plan.target && measurementId(plan.target)===id))return null;
    }
    const settings=describeSettings(s.research,topic(s),choice,legacyNmrField);
    const id=measurementId(settings);
    const label=setup.nmr?(settings.method==='t1'?'T₁を測定':'NMRスペクトルを測定'):'電気抵抗を測定';
    const product=setup.nmr?(settings.method==='t1'?'磁化回復曲線':'NMRスペクトル'):'電気抵抗の温度依存性';
    const chancePoints=styled?styleInfo(s,id)?.chancePoints:0;
    return {...researchOption(s.week,id.slice(2),label,[],'実験',s.research.prepared?'':'先に測定準備を成功させる',1,
      [settings.label,product],rate(s,'exp','measure',settings,undefined,chancePoints)),settings,
      sampleHint:sampleControlHint(s.research,settings)};
  }
  // A continued thesis uses these same frequency and recovery grids.
  function nmrSampling(method,refineGrid){
    const delays=method==='t1'?AnalysisData.recoveryGrid(48,refineGrid):null;
    const baseCount=refineGrid?97:49;
    return {delays,baseCount,count:delays?.length??baseCount};
  }
  function collectNmr(s,settings,id,temperatures=nmrTemperatures(settings.fine,settings.fieldT)) {
    const {sample,fieldT,method}=settings;
    const recovery=method==='t1';
    const deltaH=fieldT-7;
    const relaxationScale=1-deltaH/(7+Math.abs(deltaH));
    const onset=Number((Math.max(2,3.2-.4*deltaH)+(sample==='B' ? .08 : 0)).toFixed(2));
    const plateau=6.5*(sample==='B'?1.13:1)*relaxationScale;
    // Rechecks refine frequency or delay without changing the shared temperature grid.
    const temperatureScans=[];
    const referenceMHz=Number((5.84*fieldT).toFixed(5));
    const sweepScale=Math.min(1,fieldT/7);
    const {delays,baseCount,count}=nmrSampling(method,settings.refineGrid);
    // Extra readings must not change the other temperatures or future event rolls.
    const tailNoise={seed:s.seed^0x9e3779b1};
    for(const temperatureK of temperatures){
      const shift=.0012+.0058*(1-Math.exp(-temperatureK/(1.5*onset)))+(sample==='B' ? .0013 : 0);
      const center=referenceMHz*(1+shift);
      const split=temperatureK<onset ? .47*sweepScale*Math.sqrt(1-temperatureK/onset) : 0;
      const width=(sample==='B' ? .07 : .062)*sweepScale;
      // Both probes share one transition. The normal-state rate levels off there,
      // and the ordered-state relaxation is strongly suppressed on cooling.
      const above=(temperatureK-onset)/1.7;
      const ratePerSecond=plateau*(temperatureK>=onset
        ? .78+.22*Math.exp(-above*above)
        : .05+.95*(temperatureK/onset)**5);
      const equilibrium=(sample==='B'?1.18:.91)*(1+.9/(.8+temperatureK))*(.85+.15*fieldT/7);
      const points=[];
      for(let i=0;i<count;i++){
        const x=recovery?delays[i]/ratePerSecond:center+sweepScale*(-.95+1.9*i/(count-1));
        const peak=offset=>Math.exp(-.5*((x-center-offset)/width)**2);
        const signal=recovery?equilibrium*(-Math.expm1(-ratePerSecond*x)):.06+.44*(peak(split)+peak(-split));
        const noisy=signal+(G.roll(i<baseCount?s:tailNoise)-.5)*.02*(recovery?equilibrium:1);
        points.push([Number(x.toFixed(recovery?5:4)),Number((recovery?noisy:Math.max(0,noisy)).toFixed(4))]);
      }
      temperatureScans.push({temperatureK,points});
    }
    const item={...settings,id,label:settings.label+'（測定'+id+'）',fieldLabel:fieldName(fieldT),nmrMode:method,nmrThermalVersion:5,
      xLabel:recovery?'回復時間 (s)':'周波数 (MHz)',yLabel:recovery?'磁化 M(t) (a.u.)':'信号強度 (a.u.)',
      temperatureK:temperatureScans[0].temperatureK,points:temperatureScans[0].points,temperatureScans};
    item.transitionK=onset;
    if(!recovery)item.referenceMHz=referenceMHz;
    return item;
  }
  // The preview and the acquired trace describe the same instrument settings.
  function collect(s,settings) {
    const r=s.research,t=topic(s);
    const id=r.raw.length+1;
    if(t.family==='nmr'){
      const item=collectNmr(s,settings,id);
      if(id===1 && item.nmrMode==='t1'){
        // The setup sweep illustrates tuning only. It is not a separate dataset or a gameplay roll.
        const warm=item.temperatureScans.at(-1).temperatureK;
        item.survey=collectNmr({seed:s.seed},{...settings,method:'spectrum'},id,[warm]).temperatureScans[0];
      }
      r.raw.push(item);
      return item;
    }
    const {sample,fine,changed,fieldT} = settings;
    const normal=fieldT>=2;
    const shoulder = !normal && !settings.noShoulder && Shoulder.observe(s, settings.intent, sample);
    const label = settings.label + "（測定" + id + "）";
    const center=AnalysisData.sampleTc(fieldT,sample);
    if(normal){
      // There is no crossing. Keep a finite, gently varying normal-state
      // resistance and record the lowest temperature actually reached.
      const n=settings.refineGrid?91:fine?46:28, min=fine?.1:.4;
      const points=Array.from({length:n},(_,i)=>{
        const x=min+(5.5-min)*i/(n-1);
        const y=.82+.0048*x*x+Number(sample==='B')*.03+(G.roll(s)-.5)*(fine?.003:.008);
        return [+x.toFixed(3),+y.toFixed(4)];
      });
      const item={...settings,id,label,fieldLabel:fieldName(fieldT),xLabel:'温度 (K)',yLabel:'規格化抵抗',points,noTransition:true};
      r.raw.push(item);
      return item;
    }
    if(shoulder)shoulder.temperatureK=Number((center+.45).toFixed(2));
    let min=fine?center-.5:Math.min(1,center*.5);
    let max=fine ? center+(t.family==="unknown" ? .95 : .7) : 5.5;
    if (shoulder && fine) {
      // Both samples use the same fine temperature grid at a given field.
      const referenceCenter = center - Number(sample === "B") * .07;
      min = referenceCenter - .28;
      max = referenceCenter + .75;
    }
    const count = (fine ? 46 : 38) + (shoulder ? 10 : 0);
    const total = settings.refineGrid ? 2*count-1 : count;
    const points = [];
    const logistic = x => 1 / (1 + Math.exp(-x));
    // Keep the weak second step resolvable on the coarser introductory grid.
    const noise=fine ? .014 : t.family==='unknown' ? .016 : .024;
    for (let i = 0; i < total; i++) {
      const x = min + (max - min) * i / (total - 1);
      let y = logistic((x - center) / .09);
      if (shoulder?.visible) y = .81 * logistic((x - center) / .048) + .19 * logistic((x - center - .45) / .034);
      if (t.family === "double" && sample === "A") y = .56 * y + .44 * logistic((x - center - .43) / .055);
      if (t.family === "unknown") y = .82 * y + .18 * logistic((x - center - .6 + Number(changed) * .16) / .065);
      if (t.family === "range" && !changed) y += x > center + .5 ? .08 : 0;
      y *= .94 + .035 * (x - center);
      y = Math.max(0, y + (G.roll(s) - .5) * noise);
      points.push([Number(x.toFixed(3)), Number(y.toFixed(4))]);
    }
    const item = {...settings,id,label,fieldLabel:fieldName(fieldT),xLabel:"温度 (K)",yLabel:"規格化抵抗",points};
    if (shoulder) item.shoulder = shoulder;
    r.raw.push(item);
    return item;
  }
  // A new sweep of the graduate's original specimen uses the same signal
  // model, including any recurring shoulder. Do not append to the archived
  // notebook or consume the weekly RNG for noise in the synthetic data.
  function continuationTrace(s,config,serial) {
    const source=s.research, t=topic(s);
    if(!t)return null;
    const research={topic:source.topic,shoulderPattern:source.shoulderPattern,raw:[...(source.raw||[])]};
    const state={research,seed:(s.seed^Math.imul(serial+1,0x9e3779b1))>>>0};
    const settings=describeSettings(research,t,{sample:config.sample||'A',fine:!!config.fine,
      fieldT:config.field,method:config.mode,fixedRange:!!config.fixedRange});
    if(config.refineGrid)settings.refineGrid=true;
    if(config.noShoulder)settings.noShoulder=true;
    return collect(state,settings);
  }
  function analyzeTitle(item) {
    const method = {spectrum:"NMRスペクトル",t1:"磁化回復のフィット",resistance:"抵抗の温度依存性"}[AnalysisData.measurementType(item)];
    const range = item.rangeTest ? (item.changed ? "・固定レンジ" : "・自動レンジ") : "";
    return method + "・" + (item.conditionLabel ?? "試料"+item.sample+"・"+fieldName(fieldOf(item))) + range +
      (item.fine ? "・高精度" : "・標準") + "（測定" + item.id + "）";
  }
  function comparisonChanges(items) {
    if (!items.length) return [];
    const [first] = items, changes = [];
    if (items.some(item => item.sample !== first.sample)) changes.push("sample");
    if (items.some(item => fieldOf(item) !== fieldOf(first))) changes.push("field");
    if (items.some(item => Boolean(item.rangeTest && isFixed(item)) !== Boolean(first.rangeTest && isFixed(first)))) changes.push("range");
    if (items.some(item => Boolean(item.fine) !== Boolean(first.fine))) changes.push("fine");
    return changes;
  }
  function comparisonTitle(items) {
    const changes = comparisonChanges(items);
    if (changes.length > 1) return "複数の測定条件の比較";
    const titles = {sample:"試料AとBの比較", field:"磁場条件による変化", range:"記録レンジによる変化", fine:"標準と高精度の比較"};
    return titles[changes[0]] || "同じ条件での再現性";
  }
  const thermalNames={knight:"ナイトシフト K(T)",t1rate:"緩和率 1/T₁(T)"};
  const branchNames={low:"低周波側",high:"高周波側",single:"単一ピーク"};

  function comparisonSources(s,legacyNmr=false) {
    const graphs=new Map(s.research.graphs.map(graph=>[graph.key,graph]));
    const rows=[];
    for(const item of s.research.raw){
      const mode=AnalysisData.measurementType(item);
      const kind=legacyNmr || mode==="resistance" ? "single" : mode==="t1" ? "t1rate" : "knight";
      const graph=graphs.get(kind+":"+item.id);
      if(graph)rows.push({item,kind,graph});
    }
    return rows;
  }
  // Compare only actually measured temperatures shared by all traces. A
  // resolved doublet vs a single line is more informative than a shift.
  // When a coarse sweep brackets the fall in the very same interval for
  // every field, the experiment cannot resolve how the onset moves. Avoid
  // selecting a random fluctuation in the high-temperature plateau instead.
  function sharedRateInterval(rows) {
    if(rows[0].kind!=="t1rate" || rows.some(({item})=>item.fine || !(item.nmrThermalVersion>=3)))return;
    const changes=comparisonChanges(rows.map(row=>row.item));
    if(changes.length!==1 || changes[0]!=="field")return;
    const intervals=rows.map(({item,graph})=>AnalysisData.measuredTransition(graph,"t1rate",item)?.temperatureRange);
    const interval=intervals[0];
    if(interval && intervals.every(pair=>pair?.[0]===interval[0] && pair[1]===interval[1]))return interval;
  }
  function thermalFocus(rows) {
    const interval=sharedRateInterval(rows);
    const knight=rows[0].kind==="knight";
    const scans=rows.map(({graph})=>{
      const map=new Map();
      for(const line of graph.series)for(const [t,value] of line.points){
        if(!Number.isFinite(t) || !Number.isFinite(value))continue;
        if(!map.has(t))map.set(t,[]);
        map.get(t).push(value);
      }
      return map;
    });
    // For distinct fields, compare how far each rate has fallen from its
    // own maximum. The raw rates can have different high-temperature scales.
    // For replicate measurements keep the absolute scatter instead.
    const normalized=!knight && new Set(rows.map(({item})=>fieldOf(item))).size>1;
    const maxima=normalized && scans.map(scan=>Math.max(...[...scan.values()].flat()));
    let best;
    for(const temp of [...scans[0].keys()].sort((a,b)=>a-b)){
      if(interval && temp!==interval[1])continue;
      if(!scans.every(scan=>scan.has(temp)))continue;
      const values=scans.map(scan=>scan.get(temp).sort((a,b)=>a-b));
      const split=knight && values.some(v=>v.length===2) && values.some(v=>v.length===1);
      const spread=i=>{
        const a=values.map(v=>v.at(i));
        return Math.max(...a)-Math.min(...a);
      };
      const gap=Math.max(spread(0),spread(-1));
      const rates=normalized && values.map((v,i)=>v[0]/maxima[i]);
      const score=normalized ? Math.max(...rates)-Math.min(...rates) : gap;
      if(!best || (split && !best.split) || (split===best.split && score>best.score)){
        best={temp,values,split,gap,score,interval};
      }
    }
    return best;
  }
  function thermalComparison(rows) {
    const kind=rows[0].kind, name=thermalNames[kind];
    const series=rows.flatMap(({item,graph})=>graph.series.map(line=>{
      const branch=branchNames[line.branch];
      const label=[AnalysisData.nmrCondition(item),item.fine?"高精度":"標準",branch].filter(Boolean).join("・");
      const trace={sourceId:item.id,branch:line.branch,label,points:line.points};
      if(Number.isFinite(item.transitionK)&&!item.noTransition)trace.transitionK=item.transitionK;
      return trace;
    }));
    const focus=thermalFocus(rows);
    const unit=kind==="knight"?"%":" s⁻¹";
    let observation=name+"のグラフを"+rows.length+"枚重ねた。";
    if(focus){
      const {temp,split,gap}=focus;
      const values=rows.map(({item},i)=>{
        const readings=focus.values[i].map(value=>value.toFixed(2).replace(/^-0[.]00$/, "0.00")+unit);
        return "測定"+item.id+"（"+AnalysisData.nmrCondition(item)+"・"+(item.fine?"高精度":"標準")+"）は"+readings.join("と");
      });
      observation+=temp+" Kでは"+values.join("、")+"。";
      if(split)observation+="同じ温度でも、ピークが二本に分かれる場合と一本のままの場合がある。";
      else if(focus.interval)observation+="どの磁場でも1/T₁が下がるのは"+focus.interval.join("〜")+" Kの間だ。下がり始める温度の違いまでは読み取れない。";
      else if(!comparisonChanges(rows.map(row=>row.item)).length){
        observation+="同じ条件で測り直した。温度をそろえて比べると、差は最大で"+gap.toFixed(3)+unit+"だった。";
      }
    }else observation+="同じ温度で直接比べられる点はなかった。";
    return {comparisonCategory:kind,name:name+"の比較（測定"+rows.map(row=>row.item.id).join("・")+"）",
      xLabel:rows[0].graph.xLabel,yLabel:rows[0].graph.yLabel,pointsOnly:true,series,observation,
      level:rows.reduce((sum,row)=>sum+row.graph.level,0)};
  }
  const isFixed=item=>Boolean(item.fixedRange ?? item.changed);
  const sameSweep=(a,b)=>fieldOf(a)===fieldOf(b) && Boolean(a.fine)===Boolean(b.fine);
  // Only draw a conclusion when one variable changed. Keep measurement IDs
  // attached to the matched pair even in a comparison with three or four curves.
  function resistanceContrast(items,graph) {
    const sweeps=items.filter(item=>item?.yLabel==="規格化抵抗");
    const peak=(item,label)=>AnalysisData.resistanceMarks(item.points,graph).find(p=>p.label===label)?.x ?? null;
    for(const first of sweeps){
      const range=first.rangeTest;
      if(range ? isFixed(first) : first.sample!=="A")continue;
      for(const second of sweeps){
        if(!sameSweep(first,second))continue;
        if(range ? !second.rangeTest || !isFixed(second) || second.sample!==first.sample :
            second.rangeTest || second.sample!=="B")continue;
        const tc1=peak(first,"Tc"),tc2=peak(second,"Tc");
        if(tc1===null || tc2===null)continue;
        // A coarse sweep can resolve the start of a small step without a
        // separate dR/dT maximum. Distinguish that case in the notebook.
        const onset=item=>AnalysisData.resistanceOnsets(item.points).find(p=>p.label==="異常")?.x ?? null;
        const peak1=AnalysisData.usesPeak(graph)?peak(first,"異常"):null;
        const peak2=AnalysisData.usesPeak(graph)?peak(second,"異常"):null;
        const extra1=peak1 ?? onset(first),extra2=peak2 ?? onset(second);
        const a=(range?"自動レンジ":"試料A")+"（測定"+first.id+"）";
        const b=(range?"固定レンジ":"試料B")+"（測定"+second.id+"）";
        const step=range?"段差":"異常";
        const describe=(name,x,max)=>name+"では"+(x===null?"高温側の"+step+"を確認できなかった。" :
          "約"+x.toFixed(2)+" Kにも"+step+(max===null?"の始まりが見えた。":"が見えた。"));
        const observation=describe(a,extra1,peak1)+describe(b,extra2,peak2)+
          (range && extra1!==null && extra2===null?"レンジ切り替えの影響が考えられる。":"");
        return {kind:range?"range":"sample",first,second,tc1,tc2,extra1,extra2,observation};
      }
    }
    return null;
  }
  function comparisonDialogue(r,graph) {
    const sources=graph.sourceIds.map(id=>r.raw.find(item=>item.id===id));
    if(!sources.every(Boolean))return;
    const changes=comparisonChanges(sources);
    const kind=graph.comparisonCategory;
    if(!kind){
      if(graph.yLabel!=="規格化抵抗")return;
      const readable=graph.series.filter(line=>readTc(line,graph));
      if(!readable.length)return [
        'いちばん低い温度でも、どれくらい抵抗が残ってるかな？',
        'それぞれの測定で最低温度と規格化抵抗を確認します。磁場を弱くしたら、抵抗の落ち始めが見えるでしょうか。'];
      if(readable.length!==graph.series.length)return [
        '転移温度が読める曲線と、読めない曲線があるね。どこまで冷やせた？',
        '転移温度を読めないところは、測定下限とそこでの抵抗を記録しておきます。'];
      const pair=(r.topic==="own-easy" || r.topic==="double") && resistanceContrast(sources,graph);
      if(pair && pair.extra1!==null && pair.extra2===null){
        const t=pair.extra1.toFixed(2)+" K";
        if(pair.kind==="range")return [
          "自動レンジで見えてた"+t+"あたりの段差、レンジを固定したらどうなった？",
          "消えました！　抵抗が大きく下がるところは残っています。小さい段差はレンジ切り替えのせいかもしれません。"];
        return ["試料Aで見えてた"+t+"付近のもう一段の変化、試料Bにもあるかな？",
          "Bでは見えません。同じ磁場でも違うんですね。Aをもう一度測って、本当に二段になるか確かめたいです。"];
      }
      if(changes.length===1 && changes[0]==='field'){
        const shift=fieldShift(sources,graph);
        if(shift)return ['同じ試料で磁場だけ変えたんやね。'+dropDescription(graph)+'温度はどうなった？',shift];
      }
      if(changes.length)return;
      return [graph.observation?.includes("位置を再現") ?
        "測り直しても、同じ温度で抵抗が下がったな。再現性があるって言えそうやね。" :
        "同じ条件で測った結果やね。転移温度のばらつきと温度の刻みを見比べてみよか。",
        "測り直した分も残しておきます。条件を変えたとき、どれくらいの差があれば意味があるか分かりそうです。"];
    }
    const rows=sources.map(item=>({item,kind,graph:r.graphs.find(g=>g.key===kind+":"+item.id)}));
    if(!rows.every(row=>row.graph))return;
    const focus=thermalFocus(rows);
    if(!focus)return ["同じ温度で比べられる点がないね。","次は温度をそろえて測ってみます。"];
    const {temp,values,split,gap}=focus;
    const t=temp+" K";
    const fieldOnly=changes.length===1 && changes[0]==="field";
    const label=i=>fieldOnly ? fieldOf(sources[i])+" T" : "測定"+sources[i].id;
    const quantity=kind==="knight"?"ナイトシフト":"1/T₁";
    if(focus.interval){
      const [cold,warm]=focus.interval;
      const fine=sources.map(item=>r.raw.find(other=>other.sample===item.sample && other.fine &&
        other.nmrMode==="t1" && fieldOf(other)===fieldOf(item)));
      const reply=fine.every(Boolean) ? "高精度で測ったデータがあります！　この間の温度で、1/T₁の変化を追ってみます。" :
        fine.some(Boolean) ? "まだ温度の刻みが粗いところも、高精度で測って比べてみます！" :
        "次は高精度で、この間の温度も測ってみます！";
      return [warm+" Kではまだ緩和が速いのに、"+cold+" Kではどの磁場でも遅くなってるやろ。この間で何が起きたんやろな。",reply];
    }
    if(split){
      const a=values.findIndex(v=>v.length===2), b=values.findIndex(v=>v.length===1);
      const missing=nmrFields.filter(h=>h>Math.min(...sources.map(fieldOf)) && h<Math.max(...sources.map(fieldOf)) &&
        !r.raw.some(raw=>raw.sample===sources[0].sample && raw.nmrMode==="spectrum" && fieldOf(raw)===h));
      const reply=fieldOnly ? (missing.length ? missing.join(" Tと")+" Tでも測って、分裂し始める温度を比べてみたいです！" :
        "磁場を変えると、分裂し始める温度も変わるんでしょうか。スペクトルを見直してみます。") :
        "本当だ！　条件を一つずつそろえて、分裂し始める温度を確かめたいです。";
      return [t+"のところ、見てみ。"+label(a)+"ではピークが二本に分かれてるのに、"+label(b)+"では一本や。",reply];
    }
    if(!changes.length){
      const similar=kind==="knight" ? gap<.05 : gap<.05*Math.max(...values.flat());
      return [similar ? "同じ条件で測り直しても、"+quantity+"の値はよくそろってるね。再現性を確かめられたな。" :
        "同じ条件やけど、"+t+"で"+quantity+"に差があるね。もう一度、測定の記録に戻ってみよか。",
        "どれくらいばらつくか、ノートに書き添えておきます。"];
    }
    if(kind==="t1rate"){
      const rates=values.map(v=>v[0]),lo=rates.indexOf(Math.min(...rates)),hi=rates.indexOf(Math.max(...rates));
      if(gap>=.01)return [t+"の1/T₁を見てみ。"+label(lo)+"では"+rates[lo].toFixed(2)+" s⁻¹、"+label(hi)+"では"+rates[hi].toFixed(2)+" s⁻¹や。",
        fieldOnly?"同じ温度でも違うんですね。1/T₁が下がり始める温度を、磁場ごとに比べてみます。":"どの条件が効いたんでしょう。測定の記録を並べてみます。"];
    }
    return [t+"のところ、"+quantity+"の点がどれくらい重なるか見てみよか。",
      "はい。ほかの温度でも同じように重なるか、確かめてみます。"];
  }
  function mentorHint(graph) {
    if(!graph)return "ノートに書いた測定条件と、解析に使ったデータは合ってる？　一緒に確かめてみよか。";
    if(graph.kind==="pair")return "この図では、何を変えて何をそろえたんやったかな？　まず凡例を見てみよか。";
    if(graph.noTransition)return "いちばん低い温度の点を見てみ。何ケルビンまで冷やして、そこでも抵抗がどれだけ残ったか、説明できるかな？";
    if(graph.kind==="slope")return graph.nmrMode==="spectrum" ?
      "変化率がプラスからマイナスに変わる周波数を、元のスペクトルの山と比べてみよう。" :
      "変化率が山になる温度に目印を置いて、元の抵抗がどこで急に変わるか見てみよか。";
    if(graph.kind==="knight")return "ピークが二本に分かれたところでは、低周波側と高周波側を別々に追うんや。一本のときの点とも見比べてみよう。";
    if(graph.kind==="t1rate")return "高温から順に点を追って、1/T₁がぐっと小さくなるところを探してみよう。スペクトルの分裂と同じ温度かな？";
    if(graph.kind==="t1t")return "1/T₁ が温度に比例するところでは、1/T₁T は一定になるね。そんな温度域はあるかな？";
    if(graph.kind==="splitT")return "ピークが一本に見えるところは、間隔がゼロなのか、二本に見分けられないのか、気をつけて読んでな。";
    if(graph.kind==="splitH")return "同じ温度の点を追ってみよう。磁場を強くしたとき、二本の間隔はどう変わってる？";
    if(graph.kind==="linewidth")return "ピークが二本に分かれたら、全体の線幅には二本の間隔も含まれるで。スペクトルも見てみよか。";
    if(graph.recoveryFits?.length){
      const slowest=graph.recoveryFits.reduce((a,b)=>a.rate<b.rate?a:b);
      return (Number.isFinite(slowest.temperatureK)?slowest.temperatureK+" Kの減衰がいちばんゆっくりやね。":"ゆっくり減衰するほどT₁は長いんや。")+"温度ごとに1/T₁を並べてみよか。";
    }
    if(graph.nmrMode==="spectrum")return "冷やすとピークの数や位置はどう変わるかな？　ピークの位置からナイトシフトも出せるで。";
    return "抵抗がいちばん急に下がるのはどこかな？　矢印の近くで、曲線の傾きがどう変わるか見てみよか。";
  }
  const readTc=(raw,graph)=>AnalysisData.resistanceMarks(raw.points,graph).find(p=>p.label==='Tc');
  const dropDescription=graph=>AnalysisData.usesPeak(graph)?'抵抗がいちばん急に下がる':'抵抗が下がり始める';
  function fieldShift(sources,graph,spoken=true){
    const ordered=[...sources].sort((a,b)=>fieldOf(a)-fieldOf(b));
    const a=ordered[0],b=ordered.at(-1),lo=readTc(a,graph),hi=readTc(b,graph);
    if(!lo || !hi || fieldOf(a)===fieldOf(b))return '';
    const start=fieldOf(a)+' Tで約'+lo.x.toFixed(2)+' K、'+fieldOf(b)+' Tで約'+hi.x.toFixed(2)+(spoken?' Kです。':' K。');
    if(hi.low<=lo.high && lo.low<=hi.high)return start+(spoken?'今の温度刻みでは、違いがあるかまでは分かりません。':'この温度刻みで違いを見分けるのは難しいな。');
    return start+'強い磁場のほうが'+(hi.x<lo.x?'低温':'高温')+(spoken?'側です！':'側だ！');
  }
  // Read back two actual plots. Never compare a predicted transition to a
  // measured one, mix up specimens in NMR or infer a shift from two grids.
  function reread(r,raw,graph){
    const mode=AnalysisData.measurementType(raw);
    if(raw.noTransition && graph.kind==='single')return '一番低い温度でも抵抗が残った。転移温度は読み取れない。';
    if(graph.kind!==(mode==='t1'?'t1rate':'single'))return '';
    const otherField=old=>r.raw.findLast(o=>fieldOf(o)!==fieldOf(old) &&
      AnalysisData.measurementType(o)===mode && comparisonChanges([o,raw]).join()==='field' &&
      r.graphs.some(g=>g.key===graph.kind+':'+o.id));
    for(let i=r.graphs.length-1;i>=0;i--){
      const prior=r.graphs[i];
      if(prior.kind!==graph.kind)continue;
      const old=r.raw.find(o=>prior.key===prior.kind+':'+o.id);
      if(!old || old.id===raw.id || AnalysisData.measurementType(old)!==mode)continue;
      const changes=comparisonChanges([old,raw]);
      if(changes.length>1 || (mode!=='resistance' && old.sample!==raw.sample))continue;
      const axis=changes[0],a=fieldOf(old),b=fieldOf(raw);
      const lead='測定'+old.id+'と比べてみた。';
      if(mode==='resistance'){
        if(axis==='field'){
          const third=otherField(old);
          if(third){
            const scans=[third,old,raw].sort((x,y)=>fieldOf(x)-fieldOf(y)),peaks=scans.map(scan=>readTc(scan,graph));
            if(peaks.every(Boolean) && peaks.slice(1).every((p,j)=>p.high<peaks[j].low)){
              return scans.map(o=>fieldOf(o)+' T').join('、')+'の順で、'+dropDescription(graph)+'温度は'+
                peaks.map(p=>p.x.toFixed(2)+' K').join('、')+'。磁場を強くするほど下がってる！';
            }
          }
          const shift=fieldShift([old,raw],graph,false);
          if(shift)return lead+dropDescription(graph)+'のは'+shift;
          continue;
        }
        if((axis==='range' && r.topic==='own-easy') || (axis==='sample' && r.topic==='double')){
          const contrast=resistanceContrast([old,raw],graph);
          if(contrast)return contrast.observation;
        }
        const x=readTc(old,graph),y=readTc(raw,graph);
        if(!x || !y || axis==='range')continue;
        const same=x.low<=y.high && y.low<=x.high;
        const labels=axis==='sample'?['試料'+old.sample,'試料'+raw.sample]:
          axis==='fine'?(old.fine?['高精度','標準']:['標準','高精度']):['測定'+old.id,'今回'];
        const data=b+' Tで'+dropDescription(graph)+'のは、'+labels[0]+'が約'+x.x.toFixed(2)+' K、'+labels[1]+'が約'+y.x.toFixed(2)+' K。';
        if(axis==='sample')return data+(same?'今の温度刻みでは、差があるかまでは分からないな。':'試料を替えたら、転移温度がずれた！');
        if(axis==='fine')return data+'温度の刻みを変えると、どこまで読み取れるかな。';
        return data+(same?'測り直しても、ほぼ同じ温度だ！':'測り直すと少しずれた。温度の刻みと比べてどれくらいの差だろう？');
      }
      const labels=axis==='field'?[a+' T',b+' T']:['測定'+old.id,'今回'];
      if(mode==='spectrum'){
        const common=AnalysisData.scans(old);
        for(const scan of AnalysisData.scans(raw).sort((x,y)=>x.temperatureK-y.temperatureK)){
          const prev=common.find(o=>o.temperatureK===scan.temperatureK);
          if(!prev)continue;
          const l=AnalysisData.spectrumPeaks(prev.points),h=AnalysisData.spectrumPeaks(scan.points);
          if(!l.length || !h.length)continue;
          const at=scan.temperatureK+' Kで見ると、';
          if(l.length!==h.length)return at+labels[0]+'ではピークが'+l.length+'本、'+labels[1]+'では'+h.length+'本だ。';
          if(l.length!==2)continue;
          const gap=v=>v[1].x-v[0].x;
          const value=v=>gap(v).toFixed(3)+' MHz';
          const third=axis==='field' && otherField(old);
          if(third){
            const scan3=AnalysisData.scans(third).find(o=>o.temperatureK===scan.temperatureK);
            const peaks=scan3 && AnalysisData.spectrumPeaks(scan3.points);
            if(peaks?.length===2){
              const series=[[fieldOf(third),peaks],[a,l],[b,h]].sort((x,y)=>y[0]-x[0]);
              if(series.slice(1).every(([,v],j)=>gap(series[j][1])-gap(v)>.01)){
                return at+series.map(([field])=>field+' T').join('、')+'の順に二本の間隔は'+
                  series.map(([,v])=>value(v)).join('、')+'。弱い磁場ほど狭くなってる！';
              }
            }
          }
          const data=at+'二本のピークの間隔は'+labels[0]+'で'+value(l)+'、'+labels[1]+'で'+value(h)+'。';
          if(axis!=='field')return data+'ほかの温度でも比べてみよう。';
          return data+(Math.abs(gap(l)-gap(h))<.01?'差は小さいな。':'磁場を変えたら、間隔が'+(gap(l)<gap(h)?'広がった':'狭くなった')+'！');
        }
      }else{
        const left=prior.series?.[0]?.points || [],right=graph.series?.[0]?.points || [];
        for(const [t,rate] of right){
          const match=left.find(([other])=>t===other);
          if(!match || !Number.isFinite(match[1]) || !Number.isFinite(rate))continue;
          return t+' Kの1/T₁は'+labels[0]+'で'+match[1].toFixed(2)+' s⁻¹、'+labels[1]+'で'+rate.toFixed(2)+' s⁻¹。ほかの温度も重ねて比べたいな。';
        }
      }
    }
    return '';
  }
  function comparisonObservation(graph, sources, topic) {
    if(graph.nmrMode==="t1"){
      const rates=graph.series.map(series=>series.fit?.rate ?? AnalysisData.recoveryRate(series.points));
      if(rates.every(Number.isFinite) && sources.every(Boolean)){
        const temperatures=graph.series.map((series,i)=>series.temperatureK ?? sources[i].temperatureScans?.[0]?.temperatureK);
        const common=Number.isFinite(temperatures[0]) && temperatures.every(t=>t===temperatures[0]);
        const readings=rates.map((value,i)=>"測定"+sources[i].id+(!common && Number.isFinite(temperatures[i])?"（"+temperatures[i]+" K）":"")+"で"+Number(value.toFixed(2))+" s⁻¹");
        return (common?"代表温度 "+temperatures[0]+" K。":"")+"回復曲線のフィットで求めた1/T₁は"+readings.join("、")+"。";
      }
      return "";
    }
    const ratio=graph.xLabel===AnalysisData.frequencyRatio;
    const nmr = (ratio || graph.xLabel === "周波数 (MHz)") && graph.yLabel === "信号強度 (a.u.)";
    const resist = graph.xLabel === "温度 (K)" && graph.yLabel === "規格化抵抗";
    if ((!nmr && !resist) || !graph.series?.length) return "";
    const ids = graph.sourceIds || graph.key.split(":").slice(1);
    const changes = sources.length === graph.series.length && sources.every(Boolean) ? comparisonChanges(sources) : null;
    const condition = !changes ? "unknown" : changes.length > 1 ? "mixed" : changes[0] || "repeat";
    const labels = graph.series.map((line,i) => {
      const item = sources[i];
      if (condition === "field") return fieldName(fieldOf(item));
      if (condition === "sample") return "試料" + item.sample;
      if (condition === "fine") return item.fine ? "高精度" : "標準";
      if (condition === "range") return item.changed ? "固定レンジ" : "自動レンジ";
      return ids[i] ? "測定" + ids[i] : "曲線" + (i + 1);
    });
    if(nmr){
      const temperatures=sources.map(item=>item?.temperatureScans?.[0]?.temperatureK ?? item?.temperatureK);
      const common=Number.isFinite(temperatures[0]) && temperatures.every(t=>t===temperatures[0]);
      const readings=graph.series.map((line,i)=>{
        const measurement=labels.indexOf(labels[i])===labels.lastIndexOf(labels[i])?labels[i]:"測定"+ids[i];
        const label=!common && Number.isFinite(temperatures[i])?measurement+"（"+temperatures[i]+" K）":measurement;
        const peaks=AnalysisData.spectrumPeaks(line.points);
        if(!peaks.length)return label+"ではピークの位置を特定できなかった。";
        const frequencies=peaks.map(peak=>ratio?"f/f₀ = "+peak.x.toFixed(5):peak.x.toFixed(3)+" MHz").join("と");
        return label+"では"+frequencies+"に"+(peaks.length>1?"分裂した二つのピーク":"一つのピーク")+"が見える。";
      }).join("");
      return (common?"代表温度 "+temperatures[0]+" K。":"")+readings;
    }
    const features = graph.series.map(line => readTc(line,graph));
    const reading = AnalysisData.usesPeak(graph)?"dR/dTピークから読んだTc":"抵抗が下がり始める温度（Tc）";
    const unit = " K";
    const position = x => "約" + x.toFixed(2).replace(/0$/, "") + unit;
    const measured = features.filter(Boolean);
    const missing = [];
    const values = [];
    features.forEach((value,i) => {
      const label = labels.indexOf(labels[i]) === labels.lastIndexOf(labels[i]) ? labels[i] : "測定" + ids[i];
      if (value) values.push(label + "で" + position(value.x));
      else missing.push(label);
    });
    if (missing.length) {
      const partial = measured.length ? reading + "は" + values.join("、") + "。" : "";
      const next=features.every((tc,i)=>tc||sources[i]?.noTransition)
        ? (measured.length?"最低温度でも抵抗が残っている。":"同じ試料で磁場を弱くして比べてみよう。")
        : "温度の範囲や刻みを変えてみよう。";
      return partial + missing.join("・") + "ではTcを読み取れなかった。" + next;
    }
    const low = Math.max(...measured.map(f => f.low)), high = Math.min(...measured.map(f => f.high));
    const rounded = measured[0].x.toFixed(1);
    const together = low <= high && measured.every(f => f.x.toFixed(1) === rounded);
    const subject = condition === "fine" ? "標準でも高精度でも、" : features.length + "本とも、";
    const observation = together ? subject + reading + "は" + rounded + unit + "付近にある。" :
      reading + "は" + values.join("、") + "。";
    const questions = {
      fine:"同じ試料で磁場を変えたら、抵抗が下がる温度はどう変わるだろう？",
      field:"磁場を強くしたときの変化を、ほかの磁場でも確かめよう。",
      sample:"同じ磁場でもう一度測ると、それぞれの試料でこの位置を再現できるだろうか？",
      range:"レンジを固定したまま温度刻みを細かくすると、転移付近の曲線はどう見えるだろう？",
      repeat:together?"同じ条件で転移の位置を再現できた。":"同じ条件で測り直した結果だ。温度の刻みと、転移温度のばらつきを見比べよう。",
      mixed:"次は条件を一つずつ変えて、どれが転移温度に効くか調べたい。",
      unknown:"試料と磁場をそろえて測り直すと、この位置を再現できるだろうか？"
    };
    const pair=(topic==="own-easy" || topic==="double") && resistanceContrast(sources,graph);
    return observation + (pair ? pair.observation : questions[condition]);
  }
  function shortSeries(item) {
    const temperature=item.temperatureScans?.[0]?.temperatureK ?? item.temperatureK;
    return {label:item.label+(Number.isFinite(temperature)?"・"+temperature+" K":""), points:item.points};
  }
  function recoveryComparison(graph,sources,r) {
    const singles=sources.map(raw=>r.graphs.find(g=>g.key==="single:"+raw.id));
    const curves=singles.map((g,i)=>g?.series?.find(line=>line.temperatureK===sources[i].temperatureK) || g?.series?.[0]);
    if(!curves.every(line=>line?.fit && line.fitPoints?.length))return false;
    graph.xLabel=singles[0].xLabel;
    graph.yLabel=singles[0].yLabel;
    graph.nmrMode="t1";
    graph.pointsOnly=true;
    graph.recoveryFitVersion=1;
    graph.series=curves.map((line,i)=>({...line,label:sources[i].label+(Number.isFinite(line.temperatureK)?"・"+line.temperatureK+" K":"")}));
    return true;
  }
  function hasTemperatureRates(single) {
    const fits=single?.recoveryFits || [];
    return new Set(fits.filter(f=>Number.isFinite(f.temperatureK) && Number.isFinite(f.rate) && f.rate>0).map(f=>f.temperatureK)).size>=2;
  }
  const measuredNmrTransitions=new WeakMap();
  function updateNmrPhaseDiagram(r,sample,lines) {
    const key="phase:"+sample, existing=r.graphs.find(g=>g.key===key);
    const prefix=sampleLabel(r,sample,"の");
    const figures=new Map(r.graphs.map(g=>[g.key,g])), byField=new Map();
    const steps=new Map();
    // Preserve previously earned points, including spectra saved before
    // temperature sweeps existed. Their old plotted value is the only record.
    const previous=existing?.phaseSources ?? (existing?.series?.[0]?.points || []).map(([fieldT,temperatureK],i)=>
      ({fieldT,temperatureK,method:"legacy",sourceId:existing.sourceIds?.[i] ?? null,fine:false}));
    for(const point of previous)if(point.method==="legacy" || !r.raw.some(raw=>raw.id===point.sourceId))
      byField.set(point.fieldT,point);
    for(const raw of r.raw){
      if(raw.sample!==sample)continue;
      const mode=AnalysisData.measurementType(raw);
      if(mode==="resistance")continue;
      const method=mode==="spectrum"?"spectrum":"t1rate", fieldT=fieldOf(raw);
      const figure=figures.get((method==="spectrum"?"single:":"t1rate:")+raw.id);
      if(!figure || !Number.isFinite(fieldT))continue;
      const earlier=byField.get(fieldT);
      if(earlier?.method==="legacy" && !raw.nmrThermalVersion)continue;
      // Saved sweeps can have closer temperature spacing than the current
      // high-precision mode. Compare the measured temperatures themselves.
      const temperatures=AnalysisData.scans(raw).map(scan=>scan.temperatureK).sort((a,b)=>a-b);
      const step=temperatures.length>1?Math.max(...temperatures.slice(1).map((t,i)=>t-temperatures[i])):Infinity;
      const bestStep=steps.get(fieldT) ?? Infinity;
      if(earlier && earlier.method!=="legacy" &&
         (step>bestStep || step===bestStep && (earlier.method==="spectrum" || method==="t1rate")))continue;
      if(!measuredNmrTransitions.has(figure))measuredNmrTransitions.set(figure,AnalysisData.measuredTransition(figure,method,raw));
      const estimate=measuredNmrTransitions.get(figure);
      if(!estimate)continue;
      byField.set(fieldT,{fieldT,...estimate,method,sourceId:raw.id,fine:!!raw.fine});
      steps.set(fieldT,step);
    }
    const count=byField.size;
    if(count<3){
      const estimates=[...byField.values()].map(row=>row.fieldT+" Tで"+
        (row.temperatureRange?row.temperatureRange.join("～")+" K":"約"+row.temperatureK+" K"));
      lines?.push(count?prefix+"転移温度は"+estimates.join("、")+"。":
        prefix+"転移温度はまだ分からない。スペクトルの分裂や1/T₁の変化を確かめよう。");
      return;
    }
    const phaseSources=[...byField.values()].sort((a,b)=>a.fieldT-b.fieldT);
    if(existing?.temperatureCriterion==="nmr-transition" && JSON.stringify(phaseSources)===JSON.stringify(previous))return;
    const name=prefix+"磁場–温度相図";
    const level=figureLevel(Math.max(existing?.level || 0,analysisLevel(r,Math.min(10,count))));
    const methods={spectrum:"スペクトルの分裂",t1rate:"低温での1/T₁の低下",legacy:"以前の相図の記録"};
    const observation=phaseSources.map(row=>row.fieldT+" T："+(row.temperatureRange?row.temperatureRange.join("～"):row.temperatureK)+
      " K（"+methods[row.method]+(row.sourceId?"・測定"+row.sourceId:"")+"）").join("、")+"。"+
      (phaseSources.some(row=>row.temperatureRange)?"転移温度に幅があるところは、区間の中央に点を打った。":"");
    const graph={key,kind:"phase",name,sample,conditionCount:count,sourceIds:phaseSources.map(p=>p.sourceId),phaseSources,level,
      temperatureCriterion:"nmr-transition",pointsOnly:true,xLabel:"磁場 (T)",yLabel:"転移温度 (K)",observation,
      series:[{label:prefix+"転移温度",points:phaseSources.map(p=>[p.fieldT,p.temperatureK])}]};
    graph.levelReason=figureLevelReason(r,graph);
    if(existing)Object.assign(existing,graph);
    else r.graphs.push(graph);
    lines?.push(existing?name+"に今回の結果を反映した。":name+"ができた！　磁場を変えたときの転移温度を一枚にまとめた。");
  }
  function updatePhaseDiagram(r, sample, lines) {
    if(r.topic==="nmr")return updateNmrPhaseDiagram(r,sample,lines);
    const singles=new Set(r.graphs.map(g=>g.key));
    const tcByField=new Map(), anomalyByField=new Map(), limitsByField=new Map();
    const rangeTest=r.topic==="own-easy";
    const rangeChecks=[];
    const enhanced=readingTier(r)>=1;
    // At each field use the first resolved measurement, preferring high precision.
    // The two onsets can come from different sweeps if a shoulder was unresolved.
    function remember(map,field,raw,temperature,preferFine) {
      const old=map.get(field);
      if(!old || (preferFine && raw.fine && !old.raw.fine) ||
          (rangeTest && sameSweep(raw,old.raw) && isFixed(raw) && !isFixed(old.raw))){
        map.set(field,{raw,point:[field,temperature]});
      }
    }
    for(const raw of r.raw){
      if(raw.sample!==sample || !singles.has("single:"+raw.id))continue;
      const field=fieldOf(raw), tc=transitionTemperature(raw);
      if(!Number.isFinite(field))continue;
      if(tc===null){
        if(raw.noTransition && raw.points.length)remember(limitsByField,field,raw,raw.points[0][0],true);
        continue;
      }
      const resist=raw.yLabel==="規格化抵抗";
      remember(tcByField,field,raw,tc,resist);
      if(enhanced && resist){
        const anomaly=AnalysisData.resistanceOnsets(raw.points).find(mark=>mark.label==="異常");
        if(!anomaly)continue;
        const temperatureK=+anomaly.x.toFixed(3);
        if(rangeTest && !isFixed(raw)){
          // An automatic switch is a candidate artifact, never a second phase
          // boundary. Only a matching, analyzed fixed sweep checks this point.
          const fixed=r.raw.find(item=>item.sample===sample && isFixed(item) && sameSweep(raw,item) &&
            singles.has("single:"+item.id) && transitionTemperature(item)!==null);
          const repeated=fixed && AnalysisData.resistanceOnsets(fixed.points).some(mark=>mark.label==="異常");
          rangeChecks.push({fieldT:field,temperatureK,autoId:raw.id,fixedId:fixed?.id ?? null,
            status:!fixed?"unverified":repeated?"reproduced":"absent"});
        }else remember(anomalyByField,field,raw,temperatureK,true);
      }
    }
    for(const field of tcByField.keys())limitsByField.delete(field);
    const count=tcByField.size+limitsByField.size, key="phase:"+sample;
    if(count<3 || !tcByField.size){
      if(count===2)lines?.push("試料"+sample+"を二つの磁場で調べた。あと一つで相図が描けそうだ。");
      return;
    }
    const ordered=map=>[...map.values()].sort((a,b)=>a.point[0]-b.point[0]);
    const tc=ordered(tcByField), anomaly=ordered(anomalyByField), limits=ordered(limitsByField);
    const resist=tc[0].raw.yLabel==="規格化抵抗";
    const name="試料"+sample+"の磁場–温度相図";
    const existing=r.graphs.find(g=>g.key===key);
    const sourceIds=[...tc,...limits].map(e=>e.raw.id), anomalyIds=anomaly.map(e=>e.raw.id);
    const sameIds=(a,b)=>a.length===b.length && a.every((id,i)=>id===b[i]);
    if(existing && (!resist || existing.temperatureCriterion==="onset" && !!existing.anomaliesAnalyzed===enhanced) &&
       sameIds(existing.sourceIds || [],sourceIds) && sameIds(existing.series?.find(g=>g.label.includes('異常'))?.sourceIds || [],anomalyIds) &&
       (!rangeTest || JSON.stringify(existing.rangeChecks)===JSON.stringify(rangeChecks)))return;
    const series=[{label:"試料"+sample+(resist?"のTc（オンセット）":"の転移温度"),points:tc.map(e=>e.point)}];
    if(anomaly.length)series.push({label:"試料"+sample+"の異常温度（オンセット）",points:anomaly.map(e=>e.point),sourceIds:anomalyIds});
    if(limits.length)series.push({label:'転移なし（測定下限）',measurementLimit:true,points:limits.map(e=>e.point),sourceIds:limits.map(e=>e.raw.id)});
    const graph={key,kind:"phase",name,sample,conditionCount:count,sourceIds,
      level:figureLevel(Math.max(existing?.level || 0,analysisLevel(r,Math.min(10,count)))),
      xLabel:"磁場 (T)",yLabel:anomaly.length || rangeChecks.length || limits.length?"温度 (K)":"転移温度 (K)",series};
    if(rangeTest){
      graph.rangeChecks=rangeChecks;
      graph.observation=rangeChecks.map(({fieldT,autoId,fixedId,status})=>
        fieldT+" T・自動レンジ（測定"+autoId+"）の段差は、"+(status==="unverified"?"同条件の固定レンジでは未検証。" :
        "固定レンジ（測定"+fixedId+"）で"+(status==="absent"?"再現しなかった。":"も確認できた。"))).join("");
    }
    if(limits.length)graph.observation=(graph.observation||'')+'転移が見えなかった磁場では、測定下限を別の印で示した。';
    if(resist){
      graph.temperatureCriterion="onset";
      if(enhanced)graph.anomaliesAnalyzed=true;
    }
    graph.levelReason=figureLevelReason(r,graph);
    if(existing)Object.assign(existing,graph);
    else r.graphs.push(graph);
    lines?.push(existing?name+"に今回の結果を反映した。":name+"ができた！　磁場ごとに抵抗が下がり始める温度を記した。");
    if(rangeChecks.some(c=>c.status==="absent"))lines?.push("固定レンジで消えた段差には、転移と区別して×を付けた。");
  }
  function paperCondition(item) {
    return [item.sample,fieldOf(item),AnalysisData.measurementType(item),
      Boolean(item.rangeTest && isFixed(item))].join(':');
  }
  // Repeating the same sweep or changing its position cannot create another
  // independent comparison. Distinct comparisons may still share a reference.
  function comparisonIncludes(a,b) {
    if(a.category!==b.category)return false;
    if(b.ids.every(id=>a.ids.includes(id)))return true;
    // A reproducibility check is distinct from a comparison across fields.
    if(b.conditions.size===1 && a.conditions.size>1)return false;
    return [...b.conditions].every(key=>a.conditions.has(key));
  }
  function paperConflict(s,keys,graphs=s.research.graphs) {
    const figuresByCondition=new Map(), derivatives=new Set(), singles=new Set(), comparisons=[];
    const names={spectrum:'NMRスペクトル',t1:'磁化回復曲線',knight:'ナイトシフトの温度依存性',t1rate:'1/T₁の温度依存性',linewidth:'線幅の温度依存性'};
    for(const key of keys){
      if(typeof key!=='string')return '研究ノートの図を選び直してください。';
      const [kind,...ids]=key.split(':');
      if(!['pair','single','slope','knight','t1rate','linewidth','t1t','splitT','splitH'].includes(kind))continue;
      const graph=graphs?.find(g=>g.key===key);
      const isComparison=kind==='pair'||kind==='splitH';
      // In old notebooks the figure key alone identified its source measurements.
      const sources=(graph?.sourceIds ?? ids.filter(part=>/^\d+$/.test(part))).map(Number);
      const derived=kind==='pair' ? graph?.comparisonCategory || (thermalNames[ids[0]] && ids[0]) :
        ['knight','t1rate','linewidth','splitH','splitT','t1t'].includes(kind) ? kind : null;
      const comparison=isComparison && {ids:sources,conditions:new Set(),category:derived || 'single'};
      for(const id of sources){
        const raw=s.research.raw.find(item=>item.id===id);
        if(!raw)continue;
        const measurement=AnalysisData.measurementType(raw);
        if(measurement==='resistance' && (kind==='slope' || (kind==='single' && graph?.resistanceDerivative))){
          if(derivatives.has(paperCondition(raw)))return '測定'+raw.id+'の変化率 dR/dT が重複します。どちらか1枚を選んでください。';
          derivatives.add(paperCondition(raw));
        }
        if(comparison)comparison.conditions.add(paperCondition(raw));
        const category=derived || measurement;
        if(!comparison){
          const signature=kind+':'+paperCondition(raw);
          if(singles.has(signature))return '同じ測定条件の図は、1枚にまとめるか、どちらかを選ぼう。';
          singles.add(signature);
        }
        // A new field is independent, even on the same crystal. A fresh ID
        // or finer sampling of the very same scan does not make a new result.
        const signal=category+':'+paperCondition(raw);
        if(figuresByCondition.has(signal) && figuresByCondition.get(signal)!==isComparison){
          const condition=sampleLabel(s.research,raw.sample,'・')+fieldOf(raw)+' T';
          return condition+'の'+(names[category]||'結果')+'は比較図にも入っています。単独図には別の条件の結果を選ぼう。';
        }
        figuresByCondition.set(signal,isComparison);
      }
      if(comparison && comparison.conditions.size){
        for(const prior of comparisons){
          if(!comparisonIncludes(prior,comparison) && !comparisonIncludes(comparison,prior))continue;
          if(prior.conditions.size===1 && comparison.conditions.size===1)
            return '同じ条件での再現性は、比較図1枚にまとめよう。';
          return '比較する条件がすべてもう一方の図に含まれます。どちらか1枚を選んでください。';
        }
        comparisons.push(comparison);
      }
    }
    return '';
  }

  // Manuscripts saved before figure selection existed used the three strongest figures.
  function legacyPaperFigures(r) {
    return [...r.graphs].sort((a,b)=>b.level-a.level).slice(0,3).map(g=>g.key);
  }
  function committedPaperFigures(r,chosen) {
    return chosen ?? (r.paperFigures || legacyPaperFigures(r));
  }
  function savedPaperFigures(r) {
    return r.paperEdition?.figures.map(g=>g.key) ?? r.paperFigures ?? (r.paper ? legacyPaperFigures(r) : []);
  }
  // A phase diagram is extended in place. All other plots keep their original
  // measurements, so save their annotations and levels without duplicating
  // the temperature sweeps in every slot.
  function capturePaper(r,week,talkBonus,levelReason) {
    const figures=r.paperFigures.map(key=>r.graphs.find(g=>g.key===key)||r.archivedSlopes?.[key]);
    if(!figures.every(Boolean))return;
    const frozen=figures.map(graph=>{
      if(graph.kind==='phase' || graph.key.startsWith('phase:'))return graph;
      const {series,...metadata}=graph;
      // Older drafts stored keys only. If they explicitly included a separate
      // derivative, the original resistance trace did not include that panel.
      if(week===null && metadata.resistanceDerivative &&
         r.paperFigures.includes('slope:'+graph.key.split(':')[1]))delete metadata.resistanceDerivative;
      return metadata;
    });
    r.paperEdition=JSON.parse(JSON.stringify({week,level:r.paper,talkBonus,levelReason,figures:frozen}));
  }
  function restorePaperReason(paper,draftWeek) {
    // A dated edition freezes its figures. Undated saves reconstructed
    // from the live notebook cannot tell us what the author actually used.
    if(!paper?.level || paper.levelReason || !Number.isInteger(draftWeek) ||
       !paper.figures?.length || !paper.figures.every(g=>Number.isFinite(g?.level)))return;
    const average=paper.figures.reduce((sum,g)=>sum+g.level,0)/paper.figures.length;
    const base=Math.round(average), difference=paper.level-base;
    const net=difference>0?'　執筆時の加点 +'+difference:difference<0?'　当時の上限 Lv.'+paper.level:'';
    paper.levelReason='図'+paper.figures.length+'枚の平均 '+Number(average.toFixed(2))+' → Lv.'+base+net+'（旧記録）';
  }
  function manuscriptFigures(r) {
    if(r.submission)return r.submission.figures;
    if(!r.paperEdition)return savedPaperFigures(r).map(key=>r.graphs.find(g=>g.key===key)||r.archivedSlopes?.[key]);
    return r.paperEdition.figures.map(g=>{
      if(g.series)return g;
      const source=r.graphs.find(graph=>graph.key===g.key)||r.archivedSlopes?.[g.key];
      return source && {...g,series:source.series};
    });
  }
  // NMR permits several views of a scan on the page, but needs two
  // experimental conditions. Evaluate the whole selection only at confirmation;
  // the picker must allow inserting those complementary views in any order.
  function nmrCoverage(r,graphs) {
    if(r.topic!=='nmr'||graphs.length<3)return '';
    const settings=new Set();
    for(const g of graphs){
      const ids=g.sourceIds||g.key.split(':').slice(1).filter(id=>/^\d+$/.test(id));
      for(const id of ids){
        const raw=r.raw.find(d=>d.id===Number(id));
        if(raw)settings.add(AnalysisData.measurementType(raw)+'|'+fieldOf(raw));
      }
    }
    return settings.size>=2?'':'同じ測定の図は一緒に載せられるよ。磁場や測定法を変えた結果も加えよう。';
  }
  function savedPaperConflict(s) {
    const r=s.research, keys=savedPaperFigures(r);
    if(keys.length<3 || keys.some(key=>!r.graphs.some(g=>g.key===key)&&!r.archivedSlopes?.[key]))return '掲載図を確認できません。';
    return paperConflict(s,keys,r.paperEdition?.figures)||nmrCoverage(r,manuscriptFigures(r));
  }
  function previousPaperFigures(s) {
    const chosen=[];
    for(const saved of savedPaperFigures(s.research)){
      const key=s.research.archivedSlopes?.[saved]?saved.replace('slope:','single:'):saved;
      if(s.research.graphs.some(g=>g.key===key) && !chosen.includes(key) && !paperConflict(s,[...chosen,key]))chosen.push(key);
    }
    return chosen;
  }
  function seriesForPaper(s,keys) {
    let note='';
    for(let i=2;i<keys.length;i++){
      const trio=keys.slice(i-2,i+1).map(key=>key.split(':'));
      if(['single','slope','knight','t1rate','linewidth','t1t','splitT'].includes(trio[0][0]) && trio.every(([kind])=>kind===trio[0][0])){
        const items=trio.map(([,id])=>s.research.raw.find(item=>item.id===Number(id)));
        if(items.every(item=>item && item.sample===items[0].sample && AnalysisData.measurementType(item)===AnalysisData.measurementType(items[0]))){
          const [a,b,c]=items.map(fieldOf);
          if((a<b && b<c)||(a>b && b>c))return {label:sampleLabel(s.research,items[0].sample,'の')+'磁場依存性'};
        }
      }
      if(trio.every(([kind])=>kind==='pair')){
        const figures=trio.map(parts=>s.research.graphs.find(g=>g.key===parts.join(':')));
        if(!figures.every(g=>g && g.comparisonCategory===figures[0].comparisonCategory))continue;
        const groups=figures.map(g=>[...(g.sourceIds ?? g.key.split(':').slice(1).filter(id=>/^\d+$/.test(id)))].map(Number).sort((a,b)=>a-b));
        // Reordering the curves in an old notebook does not make a new comparison.
        if(new Set(groups.map(ids=>ids.join(':'))).size!==groups.length)continue;
        const shared=groups[0].filter(id=>groups.every(ids=>ids.includes(id)));
        if(shared.length!==1)continue;
        // Repeated runs contribute to reproducibility, not new conditions.
        // Count each physical setting once regardless of raw ID or plot order.
        const settings=groups.map(ids=>ids.map(id=>s.research.raw.find(item=>item.id===id)));
        if(!settings.flat().every(Boolean))continue;
        const signatures=settings.map(items=>new Set(items.map(paperCondition)));
        if(signatures.some(set=>set.size<2) || new Set(signatures.map(set=>[...set].sort().join('|'))).size<3){
          note='同じ条件の測定は、再現性を示すのに役立ちます。条件による違いを示すなら、組み合わせを3通りそろえましょう。';
          continue;
        }
        return {label:'測定'+shared[0]+'を基準にした比較'};
      }
    }
    return {note};
  }
  // Journal requirements do not change draft quality or the four-skill Lv.20 rule.
  const paperReadFloors=Object.freeze([0,8,14,22,60,62,65,80,87,95,102,110,119,128,137,146,156,161,166,171]);
  const paperSkills=['実験力','解析力','文献読解力','発表力'];
  function submissionRequirements(s,level,overlap){
    const read=paperReadFloors[level-1], talk=level>=17?60:0;
    const facts='投稿条件 Lv.'+level+'　文献読解力 '+read+(talk?'　発表力 '+talk:'');
    const hint=s.stats.read<read?'先行研究をもう少し読んで、何が新しいのか考察に書き足してみよう。':
      s.stats.talk<talk?'いちばん伝えたいことを、誰かに一度説明してみよう。':'';
    const r=s.research;
    const disabled=r.submitted?'投稿済み':overlap?'「論文を推敲する」で図の重複を解消':
      r.paper && needsBetterFigure(r)?'違いがよく分かる図を加えて書き直そう':r.paper<level?'論文 Lv.'+level+' が必要':hint;
    return {facts,disabled};
  }
  const paperStatKeys=['exp','analysis','read','talk'];
  function paperLimit(stats,bonuses,hot=false){
    const needs=hot?[]:paperStatKeys.filter(k=>!(stats[k]>=200));
    const reasons=[];
    if(needs.length)reasons.push(needs.map(k=>paperSkills[paperStatKeys.indexOf(k)]).join('・')+'が200未満');
    if(!bonuses.evidence)reasons.push('測定の裏付けなし');
    if(!bonuses.consistency)reasons.push('一貫性なし');
    return {needs,max:reasons.length?19:20,reason:reasons.join('、')||'最高レベル'};
  }
  function sameFieldAndRange(a,b){
    return fieldOf(a)===fieldOf(b) && !!(a.rangeTest&&isFixed(a))===!!(b.rangeTest&&isFixed(b));
  }
  // Resolve the exact acquisitions in B4 panels, including pre-batch notebooks.
  function notebookBonuses(r,figures){
    const plots=figures.map(g=>{
      const [key,...ids]=g.key.split(':');
      const rows=(g.sourceIds||ids.filter(x=>/^\d+$/.test(x))).map(id=>r.raw.find(d=>d.id===+id)).filter(Boolean);
      return {g,rows,pair:key==='pair',kind:key==='pair'?g.comparisonCategory||thermalNames[ids[0]]&&ids[0]||'single':key};
    });
    const traces=plots.filter(x=>x.kind!=='phase').flatMap(({kind,rows})=>rows.map(d=>({d,kind,mode:AnalysisData.measurementType(d)})));
    if(r.topic==='nmr'){
      const spectra=traces.filter(a=>a.mode==='spectrum');
      const rates=traces.filter(a=>a.mode==='t1'&&['t1rate','t1t'].includes(a.kind));
      const paired=(a,b)=>a.d===b.d;
      return {evidence:!!(spectra.length&&rates.length),consistency:
        traces.some(a=>a.kind==='single'&&(rates.some(b=>paired(a,b))||spectra.some(b=>b.kind==='knight'&&paired(a,b))))};
    }
    const evidence=traces.some(a=>a.d.sample==='A'&&traces.some(b=>b.d.sample==='B'&&a.mode===b.mode&&
      sameFieldAndRange(a.d,b.d)&&!!a.d.fine===!!b.d.fine));
    const consistency=plots.some(({kind,g,rows})=>{
      if(kind!=='phase'||rows.length<Math.max(3,g.conditionCount||g.sourceIds?.length||0))return false;
      const comparisons=plots.filter(x=>x.pair&&x.kind==='single'&&x.rows.filter(d=>rows.includes(d)).length>=2);
      return rows.every(d=>comparisons.some(x=>x.rows.includes(d)));
    });
    return {evidence,consistency};
  }
  // A shared reference can appear in several comparisons. Split its
  // contribution between those panels before applying each panel's cap.
  // All shares have denominator <=6, so accumulate in sixtieths to keep
  // exact half-level boundaries independent of manuscript order.
  function manuscriptAverage(figures,components) {
    const uses=new Map(), levels=figures.map(f=>f.lv??f.level);
    const rows=figures.map(f=>components(f));
    for(const row of rows)if(row)for(const key of row.keys())uses.set(key,1+(uses.get(key)||0));
    let adjusted=false;
    const credits=levels.map((lv,i)=>{
      const row=rows[i];
      if(!row||![...row.keys()].some(key=>uses.get(key)>1))return 60*lv;
      adjusted=true;
      let shared=0,full=0;
      for(const [key,value] of row){
        shared+=value*(60/uses.get(key));
        full+=value;
      }
      // Retain a B4 comparison's independent analysis bonus or penalty.
      const change=figures[i].analysisDelta??Math.max(0,lv-full);
      return Math.max(60,Math.min(60*lv,shared+60*change));
    });
    const average=credits.reduce((n,v)=>n+v,0)/(60*levels.length);
    return {average,adjusted};
  }
  function pairLevels(r,g){
    if(!/^(pair|splitH):/.test(g.key))return;
    const category=g.comparisonCategory||'single';
    const ids=g.sourceIds||g.key.split(':').slice(1).filter(id=>/^\d+$/.test(id));
    const result=new Map();
    for(const id of ids){
      const key=category+':'+id,level=r.graphs.find(a=>a.key===key)?.level;
      if(!Number.isFinite(level))return;
      result.set(key,level);
    }
    return result;
  }
  function paperPreview(s,keys) {
    const r=s.research;
    const selected=Array.isArray(keys)?keys:[];
    const figures=selected.map(key=>r.graphs.find(g=>typeof key==='string' && g.key===key));
    const unique=new Set(selected).size===selected.length;
    const known=figures.every(Boolean);
    const {average,adjusted}=known&&figures.length?manuscriptAverage(figures,g=>pairLevels(r,g)):{average:0};
    const rounded=Math.round(average);
    const conflict=known ? paperConflict(s,selected)||nmrCoverage(r,figures) : '';
    const {label:series='',note:seriesNote=''}=unique && known && !conflict ? seriesForPaper(s,selected) : {};
    const bonus=series?1:0;
    const valid=known && unique && !conflict && selected.length>=3 && selected.length<=6;
    const allLow=valid && figures.every(g=>g.level===1);
    const polish=Math.min(3,r.edits||0);
    // Recalculate each revision from the chosen figures, never the prior level.
    const talkBonus=allLow ? 0 : paperTalkBonus(s);
    const bonuses=valid?notebookBonuses(r,figures):{evidence:false,consistency:false};
    const sum=rounded+bonus+polish+talkBonus+Number(bonuses.evidence)+Number(bonuses.consistency);
    const contentLevel=valid && !allLow ? Math.min(paperReadFloors.length,sum) : 0;
    // Both the guaranteed writing gain and any help already received in
    // the first week count for this draft. Never assume a random mentor.
    const readScore=Math.min(999,s.stats.read+1);
    const after={...s.stats,read:readScore,analysis:s.stats.analysis+2};
    const limit=paperLimit(after,bonuses);
    const level=Math.min(contentLevel,limit.max);
    const nextHint=level<contentLevel?'Lv.20の条件を確認しよう。'+limit.reason+'。':'';
    const replacingOverlap=r.paper>0 && Boolean(savedPaperConflict(s));
    let reason='';
    if(!known || !unique)reason='研究ノートにある異なる図を選んでください。';
    else if(conflict)reason=conflict;
    else if(!valid)reason='論文に載せる図を3〜6枚選んでください。';
    else if(allLow && r.paperReturned)reason='違いがはっきり分かる図を一枚入れて書き直そう。';
    else if(!replacingOverlap && r.paper>level && !(allLow && needsBetterFigure(r))){
      reason=nextHint||'現在の原稿 Lv.'+r.paper+' を下回ります。図を選び直そう。';
    } else if(!replacingOverlap && r.paper && level===r.paper && r.edits>=4){
      reason=nextHint||'同じ内容になりそうです。使う図や掲載順を見直してください。';
    }
    // Use the exact bonuses and caps in this preview. Later gains in skill
    // and changes to the notebook must not rewrite a finished draft.
    const parts=['図'+figures.length+'枚の平均 '+Number(average.toFixed(2))+' → Lv.'+rounded];
    if(adjusted)parts.push('比較図で共通の元図は使用回数で配分');
    if(bonus)parts.push('図の並び +'+bonus);
    if(bonuses.evidence)parts.push('測定の裏付け +1');
    if(bonuses.consistency)parts.push('一貫性 +1');
    if(talkBonus)parts.push('発表力 +'+talkBonus);
    if(polish)parts.push('推敲 +'+polish);
    if(valid && !allLow && level<sum){
      parts.push('合計 Lv.'+sum+' → 上限 Lv.'+level+'（'+limit.reason+'）');
    }
    const levelReason=!valid?'':allLow?'掲載図がすべて Lv.1 のため差し戻し':parts.join('　');
    return {average,rounded,bonus,talkBonus,...bonuses,contentLevel,readScore,nextHint,level,levelReason,seriesLabel:series,seriesNote,valid,allLow,polish,reason};
  }
  function manuscriptFeedback(draft,s,nextWeek) {
    // A journal submission uses a separate week, even after a successful revision.
    const left=52-nextWeek;
    const professor=Campus.professor.name;
    if(left<=0)return professor+'「よくここまで書けたね。今日で年度末やし、投稿の話はまた今度にしよう。原稿も図も大事に取っておいてね。」';
    const thesisOwed=!s.research.thesis && !s.flags.delivered;
    if(thesisOwed && left<=2)return professor+(left===2
      ? '「論文はいったん置いて、来週からの2週間は卒論に集中しよう。書き上げたら、忘れずに持ってきてね。」'
      : '「今年度の卒論には間に合わないね。この原稿をどう生かすか、面談で来年度の計画を一緒に考えよう。」');
    const spare=left-(thesisOwed?2:0);
    const overlap=savedPaperConflict(s);
    const canSubmit=journals.some(j=>!submissionRequirements(s,j.level,overlap).disabled);
    if(!canSubmit && draft.level>=journals[0].level){
      if(overlap||needsBetterFigure(s.research))return professor+'「投稿先を決める前に、考察の根拠にした図をもう一度確認しようか。」';
      if(spare===1)return professor+'「原稿はここまでで十分やね。続きは春に、先行研究を読み直してからにしよか。」';
      return professor+'「原稿はまとまったね。投稿の前に、先行研究とどこが違うか、もう一度文献を読んで確かめようか。」';
    }
    if(canSubmit && spare<3)return professor+'「よくまとめたね。'+(thesisOwed?'卒論の時間も必要やし、':'')+
      'もう一度書き直す時間はなさそうやね。今年度中に投稿するなら、この原稿でいこうか。」';
    if(draft.level<4 && spare<3)return professor+'「自分の言葉で結果をまとめられたね。年度内の投稿は難しそうやけど、ここまでの考察は大事に残しておこう。」';
    const revision=Math.max(0,(s.research.edits||1)-1);
    if(draft.nextHint){
      const cue=['大筋は見えてきたね。','前よりずっと読みやすいよ。もう一つだけ、いいかな。','ここまで来たら、考察をもう少し練りたいね。'];
      return professor+'「'+cue[revision%cue.length]+draft.nextHint+'」';
    }
    if(draft.level>=7)return professor+'「先行研究で残っていた問いに、君の結果がどう答えたか。最後の段落でよく分かったよ。投稿先を相談しようか。」';
    const comments=draft.level>=4?[
      '先行研究と条件をそろえて比べたところがいいね。この原稿なら、雑誌に投稿してみようか。',
      '書き直したところ、いいね。何が新しいのか、すっと頭に入ってきたよ。どこに投稿しようか？',
      'うん、結論まで迷わずに読めたよ。僕ならこの原稿で投稿するかな。'
    ]:[
      '何を測ったかはよく分かったよ。いちばん見てほしい図から、どこまで言えるかな？',
      '図と説明がうまくつながったね。ここに、君がどう考えたかをもう一段落、書いてみてくれる？',
      'この考察、おもしろいね。どのデータを見てそう思ったのか、図の番号を添えておこうか。'
    ];
    return professor+'「'+comments[revision%comments.length]+'」';
  }
  const journals = [
    {id:'jpsj',name:'J. Phys. Soc. Jpn.',level:4}, {id:'prb',name:'Phys. Rev. B',level:4},
    {id:'prl',name:'Phys. Rev. Lett.',level:7}, {id:'ncomms',name:'Nature Communications',level:10},
    {id:'sciadv',name:'Science Advances',level:12}, {id:'nphys',name:'Nature Physics',level:14},
    {id:'nature',name:'Nature',level:17}, {id:'science',name:'Science',level:17}
  ];
  function needsBetterFigure(r) { return r.graphs.length>=3 && r.graphs.every(g=>g.level===1); }
  function firstManuscriptFigureReason(s, requireStrong=s.research.paperReturned) {
    const r=s.research;
    // Every valid first manuscript contains a valid trio. For a rewrite,
    // start with its strongest figure so all-low selections can be skipped.
    const figures=requireStrong ? [...r.graphs].sort((a,b)=>b.level-a.level) : r.graphs;
    for(let i=0;i<figures.length-2;i++){
      if(requireStrong && figures[i].level<2)break;
      for(let j=i+1;j<figures.length-1;j++){
        const pair=[figures[i].key,figures[j].key];
        if(paperConflict(s,pair))continue;
        for(let k=j+1;k<figures.length;k++){
          if(!paperPreview(s,[...pair,figures[k].key]).reason)return '';
        }
      }
    }
    const lacking=nmrCoverage(r,figures);
    if(lacking)return lacking;
    const minimum=requireStrong ? '精密測定や比較の図を含め、同じ原稿に載せられる図を3枚そろえよう。'
      : '同じ原稿に載せられる図が3枚必要です。';
    return minimum+paperConflict(s,figures.map(g=>g.key));
  }
  // Each measurement produces one set of figures in a single week. A
  // newly learned method can fill in a missing result from a prior sweep.
  function thesisFigurePlan(s) {
    const r=s.research;
    let needed=2-r.graphs.length;
    if(needed<=0)return [];
    const plan=[], ready=options(s).filter(o=>!o.disabled && o.outputs?.length)
      .sort((a,b)=>b.outputs.length-a.outputs.length);
    for(const option of ready){
      plan.push(option.label);
      needed-=option.outputs.length;
      if(needed<=0)return plan;
    }
    if(!r.prepared)plan.push('測定の準備');
    const nmr=r.topic==='nmr';
    plan.push(nmr?'スペクトルを測定':'電気抵抗を測定',nmr?'スペクトルを解析':'測定データを解析');
    // Resistance and dR/dT share one figure. Only an NMR run gives two by default.
    if(needed===2 && !nmr)plan.push('もう一度測定','そのデータを解析');
    return plan;
  }
  function thesisWindow(s,startWeek) {
    const r=s.research;
    if(r.thesis || s.flags.delivered || !topic(s) || startWeek<43 || startWeek>51)return null;
    const plan=thesisFigurePlan(s);
    const available=52-startWeek, required=plan.length+2;
    // If the player still needs to make figures on defense week, either slide
    // preparation or the compulsory makeup session takes another action.
    const defenseTime=(!r.slides && startWeek<=44 && startWeek+plan.length>44) ||
      (startWeek===45 && s.flags.defenseRetry && !r.retakeSlides);
    const freeWeeks=available-Number(defenseTime);
    const timing={plan,available,required,defenseTime,freeWeeks};
    // A two-week thesis counts as one action. Do not call a week spare if
    // spending it on another tiring action would make writing the third.
    if(startWeek>WeekEvents.weeks.retake && s.energy<=10 && freeWeeks>=required){
      const strain=s.pending?.strain ?? s.flags.strain ?? 0;
      const safe=Math.max(0,2-strain), actions=plan.length+1;
      if(actions+Number(freeWeeks>required)>safe){
        const foodBy=week=>Campus.items.find(item=>item.energy>10-s.energy &&
          s.items.some(owned=>owned.id===item.id && (owned.available??0)<=week));
        timing.recovery={safe,actions,snack:foodBy(startWeek)};
        // A gift due before the first unsafe action can still save the year.
        if(safe && freeWeeks===required && !timing.recovery.snack)
          timing.recovery.later=foodBy(startWeek+safe);
      }
    }
    return timing;
  }
  function thesisTooLate(s,startWeek=s.week) {
    const timing=thesisWindow(s,startWeek);
    return !!timing && timing.freeWeeks<timing.required;
  }
  function thesisDeadline(s, startWeek=s.week) {
    const r=s.research;
    const timing=thesisWindow(s,startWeek);
    if(!timing)return '';
    if(s.pending?.id==='r:thesis')return '卒論は執筆中。書き上げた原稿を年度内に先生に提出しよう。';
    const {plan,available,required,defenseTime,freeWeeks}=timing;
    // Notebook and first-paper dialogue can be opened before the next turn.
    const when=startWeek===s.week?'今週':G.date(startWeek).replace(' ','');
    const after=startWeek===s.week?'来週':G.date(startWeek+1).replace(' ','');
    const strain=s.pending?.strain ?? s.flags.strain;
    if(freeWeeks<required){
      if(startWeek>WeekEvents.weeks.retake && strain===2 && s.energy<=10)return '今年度の卒論提出には間に合わない。'+when+'は家で休もう。来年度のことは年度末の面談で話せる。';
      if(s.flags.nextYearPlan)return '来年度の計画を先生と立てた。まず何に取り組むか、ノートに書いておこう。';
      if(startWeek===51)return '今年度の卒論提出には間に合わない。面談で先生と来年度の計画を立てよう。';
      return '卒論を出すまでに、どう急いでもあと'+required+'週間。残り'+freeWeeks+'週間では間に合わない。来年度のことを先生に相談しよう。';
    }
    if(startWeek<48 && freeWeeks>required+1)return '';
    let recovery='';
    if(startWeek>=48 || timing.recovery){
      const needsSlides=s.flags.conference && !r.slides;
      const spare=freeWeeks-required;
      // A proxy talk is automatic. A separate consultation costs a week.
      const lastChance=week=>(plan.length
        ? week+'は'+plan[0]+'。図がそろい次第、卒論を書いて提出しよう。'
        : week+'から2週間で卒論を書いて、最終日に提出しよう。')+
        (needsSlides?'学会は先生の代理発表になる。':'');
      if(timing.recovery){
        const {safe,actions,snack,later}=timing.recovery;
        const warning=safe?'体力10以下で研究を続けられるのはあと'+safe+'回。':'次に無理をしたら動けなくなる。';
        if(snack)recovery='まず「持ち物」の'+snack.name+'で体力を回復しよう。週は進まない。';
        else if(later)recovery=warning+G.date(startWeek+safe).replace(' ','')+'の行動前に「持ち物」の'+later.name+'を食べよう。';
        else if(spare)return warning+when+'は家で休もう。'+(spare===1?lastChance(after):after+'からでも卒論は間に合う。');
        else if(safe)return warning+'図の準備と卒論の執筆には最低'+actions+'回必要だ。途中で体力を11以上に戻せなければ、無理せず家で休もう。';
        else return warning+'この体力では卒論の提出までもたない。'+when+'は家で休んで、年度末の面談で来年度のことを話そう。';
      }
      if(!spare)return recovery+lastChance(when);
      if(needsSlides && startWeek>=48){
        if(startWeek===49)return recovery+when+'のうちに学会のスライドを作って、'+after+'からの2週間で卒論を仕上げて出そう。';
        if(!plan.length)return recovery+when+'からの2週間で卒論を仕上げて出そう。そうすれば学会の週にスライドを作れる。';
        return recovery+when+'は'+plan[0]+'。図がそろったら、'+after+'は学会のスライド作りだ。残り2週間で卒論を書いて提出しよう。';
      }
    }
    const time=recovery+(defenseTime?'発表の準備をすると、卒論に使えるのはあと'+freeWeeks+'週間。':'年度末まであと'+available+'週間。');
    if(!plan.length)return time+'卒論は2週間で仕上げて、先生に提出しよう。';
    const urgency=freeWeeks===required?'急がないと。':!recovery && freeWeeks===required+1?'1週間だけ余裕がある。':'';
    return time+'図はあと'+(2-r.graphs.length)+'枚。'+urgency+when+'は'+plan[0]+'。卒論の執筆に2週間は空けておこう。';
  }
  function strongerFigureAdvice(s,commands) {
    const r=s.research, last=r.raw.at(-1);
    const repeated=r.raw.length>1 && r.raw.every(item=>paperCondition(item)===paperCondition(last));
    const intro=repeated?'同じ条件で再現性を確かめられたね。':'違いがはっきり分かる図がもう一枚ほしいね。';
    // Use a high-precision run already in the notebook before proposing a new one.
    for(const command of commands){
      if(command.disabled || !/^r:(single|knight|t1rate|linewidth|t1t|splitT):/.test(command.id))continue;
      const [,kind,id]=command.id.split(':');
      const item=r.raw.find(raw=>raw.id===Number(id));
      if(!item || singleAnalysisLevel(r,item)<2)continue;
      const subject={single:'データ',knight:'ナイトシフトの温度依存性',t1rate:'1/T₁の温度依存性',linewidth:'線幅の温度依存性',t1t:'1/T₁Tの温度依存性',splitT:'分裂幅の温度依存性'}[kind];
      return intro+'測定'+id+'（'+sampleLabel(r,item.sample,'・')+fieldName(fieldOf(item))+'）の'+subject+'を解析してみようか。';
    }
    if(!r.prepared || !last)return intro+'まずは試料と装置を用意しよう。';
    const setup=measurementSetup(s), selection=previousSettings(topic(s),last);
    const field=setup.fields.find(h=>!r.raw.some(raw=>raw.sample===last.sample && fieldOf(raw)===h));
    if(field!==undefined)selection.fieldT=field;
    else if(!setup.nmr)selection.sample=last.sample==='A'?'B':'A';
    else selection.method=selection.method==='spectrum'?'t1':'spectrum';
    const subject={resist:'電気抵抗',spectrum:'スペクトル',t1:'磁化の回復'}[selection.method];
    return intro+'今度は'+sampleLabel(r,selection.sample,'に')+(selection.fieldT?selection.fieldT+' Tの磁場をかけて':'磁場をかけずに')+
      '、'+subject+'を高精度で測ってみようか。';
  }
  function manuscriptAdvice(s, startWeek=s.week) {
    const deadline=thesisDeadline(s,startWeek);
    if(deadline){
      const {freeWeeks,required,recovery}=thesisWindow(s,startWeek);
      const spoken=freeWeeks<required?'今年度の提出にはもう間に合わないね。卒論をどう仕上げるか、来年度の予定も含めて一緒に考えよう。':
        recovery?'卒論を書くには2週間はかかるよ。無理をせずに、体力を戻す時間も一緒に考えよう。':
        'まずは卒論やね。書き上げるのに2週間は見ておこう。できたら年度内に持ってきてね。';
      return {text:deadline,spoken,thesisFirst:true};
    }
    const r=s.research, commands=options(s,startWeek);
    const enabled=id=>commands.some(o=>o.id===id && !o.disabled);
    const paper=commands.find(o=>o.id==='r:paper');
    if(r.submitted)return {text:'研究成果を'+(r.journal || '雑誌')+'に投稿しました。'};
    if(startWeek>=52)return {text:'今年度の研究はここまで。これまでにまとめた成果を振り返ろう。'};
    // A first all-Lv.1 draft can be attempted for the return scene. Don't
    // recommend spending two weeks on it, even if an incompatible Lv.2 exists.
    const sameTrace=r.raw.length>1&&r.raw.every(item=>paperCondition(item)===paperCondition(r.raw[0]));
    const needsFigure=!r.paper && r.graphs.length>=3 && Boolean(paper?.disabled ? r.paperReturned||sameTrace :
      paper && !paper.disabled && firstManuscriptFigureReason(s,true));
    const prlFloor=paperReadFloors[6];
    const journal=commands.filter(o=>o.id.startsWith('r:submit:') && !o.disabled).pop();
    if(journal && startWeek>=49){
      if(startWeek===49 && paper && !paper.disabled && !paperPreview(s,savedPaperFigures(r)).reason)
        return {text:'今の原稿で投稿できる。3月第2週から推敲して、最終週に投稿する時間もあるよ。'};
      return {text:'今年度中に投稿するなら、今の原稿で投稿先を選ぼう。'};
    }
    if(r.paper>=journals[0].level && s.stats.read<paperReadFloors[journals[0].level-1] &&
       !savedPaperConflict(s) && !needsBetterFigure(r) && enabled('r:literature')){
      if(startWeek===51)return {text:'原稿はまとまった。春に備えて、先行研究との違いをノートに残しておこう。'};
      if(startWeek===50)return {text:'原稿はできている。文献調査をして、3月第4週に投稿できるか確かめよう。'};
      return {text:'原稿はできている。投稿の前に文献調査をして、先行研究との違いを整理しよう。'};
    }
    if(startWeek>=49){
      if(startWeek===51)return {text:'今年度はあと1週間。今ある図と考察をノートに残しておこう。'};
      if(startWeek===50 && !r.paper && (needsFigure || paper?.disabled))return {text:'今年度はあと2週間。手元のデータを整理して、どこまで分かったかノートにまとめておこう。'};
      if(startWeek===50)return {text:'今年度はあと2週間。投稿は来年度にして、まずは原稿を仕上げようか。'};
      if(paper && !paper.disabled && !needsFigure)return {ready:true,text:'書き上げるのに2週間、投稿の手続きにもう1週間。年度内に投稿したいなら、3月第2週には書き始めよう。'};
    }
    if(r.paper>=5 && r.paper<7 && s.stats.read<prlFloor && startWeek<51 && enabled('r:literature')){
      return {text:'Phys. Rev. Lett.を目指すなら、先行研究をもう少し読んで、今回の発見がなぜ大事なのか考えてみよう。'};
    }
    if(journal)return {text:'この原稿なら、'+journal.label+'してみようか。'};
    if(r.paper){
      const overlap=paperConflict(s,savedPaperFigures(r));
      if(overlap)return {text:'同じ結果を何度も見せていないかな。原稿に載せる図を選び直そう。'};
      if(paper && !paper.disabled && !paperPreview(s,savedPaperFigures(r)).reason){
        return {text:'今の図を生かして、考察をもう少し掘り下げてみよう。'};
      }
      return {text:'条件を変えて測った結果や、先行研究との違いを書き足せないかな？'};
    }
    if(needsFigure)return {text:strongerFigureAdvice(s,commands)};
    if(paper && !paper.disabled){
      const ready=r.paperReturned?'書き直しに使えそうな図がそろったね。':'まず、いちばん見せたい図はどれかな？　';
      return {ready:true,text:ready+'その図を中心に、どんな話ができるか考えてみよう。'};
    }
    const lacking=nmrCoverage(r,r.graphs);
    if(lacking)return {text:lacking};
    const keys=r.graphs.map(g=>g.key);
    const comparison=r.graphs.find(g=>g.key.startsWith('pair:'));
    const ids=comparison && (comparison.sourceIds ?? comparison.key.split(':').slice(1).filter(id=>/^\d+$/.test(id)));
    const sourcePair=keys.length===3 && ids?.length===2 && ids.every(id=>keys.includes((comparison.comparisonCategory || 'single')+':'+id));
    const explanation=sourcePair?'この比較図には、測定'+ids.join('と測定')+'の結果が両方入ってるね。元の図も載せたら、同じ結果を二度見せることになるよ。':
      paperConflict(s,keys)?'同じ結果を二度見せないように、載せる図を選ぼう。':'';
    const retry=r.paperReturned?'書き直すなら、違いがよく分かる図を一枚加えたいね。':'';
    const derived=commands.find(o=>/^r:(knight|t1rate):/.test(o.id) && !o.disabled &&
      (!r.paperReturned || singleAnalysisLevel(r,r.raw.find(item=>item.id===Number(o.id.split(':')[2])))>=2));
    const raw=[...r.raw].reverse().find(item=>enabled('r:single:'+item.id) && (!r.paperReturned || singleAnalysisLevel(r,item)>=2));
    let next;
    if(derived)next='手元のデータから、'+(derived.id.startsWith('r:knight:')?'ナイトシフト':'1/T₁')+'の温度依存性も調べてみようか。';
    else if(raw)next='測定'+raw.id+'のデータがあるね。これも解析して図にしてみよう。';
    else if(r.paperReturned && r.prepared)next='温度の刻みを細かくして、もう一度測ってみよう。';
    else if(r.prepared)next='今度は磁場を変えて、どんな違いが出るか調べてみよう。';
    else next='まずは試料と装置を用意しよう。';
    return {text:explanation+retry+next};
  }
  function condition(s, mode) {
    const r = s.research;
    if (!r.prepared) return "先に測定準備を成功させる";
    if (mode === "initial") return r.raw.length ? "最初の測定は完了" : "";
    if (!r.raw.length) return "最初の測定データが必要";
    if (mode === "field" && !r.clues.field && r.reading < 1) return "データ解析か文献調査を済ませる";
    if (mode === "sample" && !r.shoulderPattern && r.reading < 1 && !r.clues.sample) return "比較試料の文献を読むか再現性を検証する";
    if (mode === "fine" && !r.shoulderPattern && !r.clues.fine) return "データ解析で着目点を見つける";
    return "";
  }
  function researchOption(startWeek,id,label,gainList,group,disabled="",weeks=1,facts=[],chance="") {
    const gains = gainList.filter(Boolean).join("　");
    return {id:"r:"+id, label, gains, desc:gains, group, facts, chance, weeks,
      disabled:disabled || (startWeek + weeks > 52 ? "卒業式までの日数が足りない" : "")};
  }
  function analysisGains(s) {
    return [gainText(s,"analysis",analysisRange(s,true),"（成功時）"), gainText(s,"analysis",analysisRange(s,false),"（失敗時）")];
  }
  function readingTier(r) {
    // Old saves already earned one permanent upgrade after three successful literature searches.
    return r.figureReadingTier ?? Number(r.reading>=3);
  }
  const figureCap=15;
  const figureLevel=value=>Math.min(figureCap,value);
  function analysisLevel(r, base) {
    return base + readingTier(r);
  }
  const onsetInsight="この論文、転移のところを拡大してる。これなら抵抗が下がり始める温度を読み取りやすいな！";
  const resistanceInsight="あっ、変化率の山がここにある！　抵抗が急に変わる温度が、一目で分かるぞ。";
  function readingInsight(s,previousTier) {
    const r=s.research, tier=readingTier(r);
    if(tier<=previousTier || !tier)return null;
    let text;
    if(!previousTier && r.topic!=="nmr"){
      text=!s.flags.analysisIdea?onsetInsight:r.topic==="own-easy"?"なるほど、変化率の山と、レンジを切り替えた温度を見比べてみよう！":resistanceInsight;
    }else if(!previousTier){
      text="この論文、温度の順に色を変えてるんだ。これなら信号の変化を追いやすいな！";
    }else if(tier===2){
      text="条件をそろえて図を並べると、わずかな違いも見えてくるんだ！";
    }else{
      text=[
        "この図、何を確かめたのか一目で伝わってくる。自分の図も、こんなふうに描きたいな！",
        "図の隅にある小さな拡大図、こういうときに使うのか。全体も細かい違いも見える。",
        "この点だけ色を変えたの、どうしてだろう。……あっ、ここで測定条件を変えたんだ。",
        "誤差を描き込むと、違いをどこまで信じていいかがよくわかる。自分の図にも入れよう。",
        "別々の論文の図なのに、横軸をそろえたらつながった。自分の結果はどこに来るかな。"
      ][tier-3];
    }
    return {title:"図の見せ方を学んだ！",text};
  }
  // Earlier saves embed rule explanations in both active scenes and logs.
  // Keep the original results, speakers and rewards when removing the notes.
  const phaseOnsetDialogue=[
    '磁場を変えると、抵抗の下がり方も少しずつ違うね。相図の点は、どこを読んだの？',
    '冷やしていって、抵抗が下がり始めるところです。どの磁場でも同じ基準で読み取りました。'
  ];
  function restoreStoryText(s,firstFigureLine,corrections) {
    const obsolete=/^(?:文献読解力が[\d・]+を超えてからの文献調査|今ある図とこれから作る図に Lv\.＋|比較図のレベルは、元の単独図|新しい解析　電気抵抗の単独図|相図には、見分けられた異常|「変化率を調べる」をまだ覚えて|抵抗の下に変化率 dR\/dT)/;
    const oldScoring=/^\s*(?:スライド Lv\.\d+　発表の基本|好評ボーナス　発表力|発表資料は初回から Lv\.|「発表資料を磨く」で一度に Lv\.|論文の執筆・推敲に発表力ボーナス|図の平均 [\d.]+（四捨五入 |加点後 Lv\.|試料[AB]の相図に使える磁場条件)/;
    const oldHints=/^(?:本学の院試まで、次の院試勉強か7月の集中講義で学力が|次に研究室へ行くときは、「今週の機会」|1月末までは「休養」から、改めて卒論発表の練習を頼める|研究の進め方　実験・解析・文献調査では「性格を活かす」|［データ解析］で、各温度のスペクトルから半値全幅)/;
    function reviseOldCriterion(text){
      if(s.flags.analysisIdea || s.research?.topic==='nmr')return text;
      if(corrections?.size)for(const [old,updated] of corrections){
        if(old && updated && text.includes(old))return text.replace(old,updated);
      }
      if(text.startsWith('抵抗の図の矢印と、相図の点が少しずれてるね。'))return phaseOnsetDialogue[0];
      if(text.startsWith('はい。矢印は dR/dT のピークです。'))return phaseOnsetDialogue[1];
      if(text===resistanceInsight || text.startsWith('なるほど、変化率の山と、'))return onsetInsight;
      return text;
    }
    const revise=text=>reviseOldCriterion(AnalysisData.compactThermalTitle(text)
      .replace(/内容は十分やね。Lv\.\d+には [^」]+ が必要です。/gu,'大筋は見えてきたね。図や文献を見返して、考察を仕上げよう。')
      .replace(/^Lv\.\d+には [^。]+ が必要です。$/u,'図や文献を見返して、考察を仕上げよう。')
      .replace('初めての図ができた！　研究室で「発表資料を作る」を選べるようになった。',firstFigureLine)
      .replace(/^「休養」から(.+?)を誘えるようになった。$/,"$1と連絡先を交換した。")
      .replace(/^スライドの講評　/,"")
      .replace('学会のスライドは、研究室で「発表資料を作る」を選んで用意しよう。','学会に向けて、スライドを用意しよう。')
      .replace('原稿は手元に置いた。次に行動を選ぶ画面で「卒論を提出」を選べば、先生に渡せる。','もう一度読み返してから先生に渡そう。')
      .replace('研究ノートから目的とこれまでの進捗を抜き出し、卒論再発表専用のスライド Lv.1 を仕上げた。','研究ノートを見返して、なんとか再発表のスライドを仕上げた。')
      .replace(/^院試勉強　同期と問題を解いたり.+学力が伸びます。$/,'院試勉強　同期と一緒に過去問を解いてみてください。')
      .replace(/^研究室に行く　在室の先輩を訪ねると、実験力と親密度が上がります。/,'研究室に行く　実験を見たいときは、部屋にいる先輩に声をかけてみてください。')
      .replace(/^実験と解析　準備ができたら、試料・精度・磁場を選ぼう。高精度は成功率.+$/,'実験と解析　まずは測定の準備から。データが取れたら解析してみよか。')
      .replace('手を入れた分だけ、本番で発表力が伸びますよ。','')
      .replace('提出は週を使いません。','')
      .replace('難しいテーマは失敗も増えるけど、そのぶん実験力がよく伸びるよ。','難しいテーマは苦労するぶん、腕も上がるよ。')
      .replace(/テーマは「([^」]+)」、難易度は「[^」]+」やね。/,'テーマは「$1」やね。')
      .replace(/（発表力ボーナス ＋\d+）/g,"")
      .replace(/次の[^。]{1,14}の成功率に＋\d+ポイント（上限98%）。/,"")
      .replace(/卒論発表の週から、先生に原稿を提出できる。提出に行動週はかからない。/,"卒論発表の週から先生に提出できる。忘れずに持っていこう。")
      .replace(/文献調査で読解力を\d+まで上げたら、推敲でLv\.\d+を狙えるよ。/,"もう少し文献を読んで、そこを考察に書き足してみよう。")
      .replace(/(?:次の機会に)?Lv\.2以上の図を入れて(?:書き直そう|みよう)。/,"次は、違いが伝わる図を入れてみよう。")
      .replace(/(試料[AB])で転移を読み取れた磁場：0 \/ 3。/,"$1の転移温度はまだ分からない。")
      .replace(/(試料[AB])で転移を読み取れた磁場：[12] \/ 3。/,"$1の転移温度は")
      .replace(/［データ解析］の「変化率を調べる」で、([^。]+)を独立した図にできる。/,"$1もグラフにできそうだ。")
      .replace(/(?:なるほど！　抵抗の下に変化率[^。]+。これなら、[^。]+。|抵抗と変化率、温度の軸をそろえて[^！]+！)/,resistanceInsight)
      .replace(/　(?:高温側にも異常が見えたら|レンジを切り替えた跡は)、[^。]+。/,"")
      .replace(/解析の成功率も上昇。|今後のデータ解析の成功率がさらに上がった。|比較図のレベルは選んだ図の合計やで。/g,""));
    const p=s.pending;
    if(s.flags.defenseEdition?.name)s.flags.defenseEdition.name=AnalysisData.compactThermalTitle(s.flags.defenseEdition.name);
    if(s.research.topic==='nmr')restoreNmrTransitions(s.research,s.flags.defenseEdition);
    // Relabel older stored editions without replacing their measured points.
    const r=s.research;
    for(const g of [...r.graphs,...Object.values(r.slideEditions||{}),...Object.values(r.retakeEditions||{}),
      s.flags.defenseEdition,s.flags.defenseNotebook,...(r.paperEdition?.figures||[]),...(r.submission?.figures||[])]){
      if(g?.kind==='phase' && g.yLabel==='転移温度 (K)' && g.series?.some(x=>x.measurementLimit || x.label?.includes('測定下限')))
        g.yLabel='温度 (K)';
    }
    if(p?.id==='r:slides' && s.phase==='action' && reviewingTalk(s,p.start))p.title='発表を振り返る';
    // Only update a pending, unanswered question. A previously chosen reply keeps its reward.
    for(const scene of [p?.choice,...(p?.postQueue||[])]){
      if(scene?.coaching!=='plan' || scene.choices?.[1]?.id!=='fine')continue;
      const raw=s.research.raw.find(x=>x.id===scene.rawId);
      if(!raw?.fine)continue;
      const {id,label,prompt}=nextPlan(s,raw);
      scene.text=scene.text.replace('温度の刻みを細かくしてみる？',prompt);
      scene.choices[1]={id,label};
    }
    if(s.receipt?.nextLabel==='サブイベントへ')s.receipt.nextLabel='次へ';
    for(const entry of [s.itemInsight,p,p?.choice,p?.choice?.original,p?.choice?.event,...(p?.postQueue||[]),...(p?.fixedQueue||[]),
      s.receipt,s.receipt?.event,...(s.history||[]),...(s.dialogueLog?.scenes||[])]){
      if(entry && entry===s.itemInsight)entry.lines??=[];
      if(typeof entry?.title==='string'&&/^発表力 \d+ 達成！$/.test(entry.title))entry.title='発表のコツ';
      if(typeof entry?.text==="string")entry.text=revise(entry.text);
      if(typeof entry?.reply==="string")entry.reply=AnalysisData.compactThermalTitle(entry.reply);
      for(const choice of entry?.choices||[]){
        if(typeof choice.label==="string")choice.label=AnalysisData.compactThermalTitle(choice.label);
      }
      if(!Array.isArray(entry?.lines))continue;
      entry.lines=entry.lines.filter(line=>{
        const text=line?.text??line;
        return !obsolete.test(text) && !oldScoring.test(text) && !oldHints.test(text);
      }).map(line=>{
        if(typeof line==="string")return revise(line);
        if(typeof line?.text==="string")line.text=revise(line.text);
        return line;
      });
    }
  }
  function applyReadingTiers(r,priorScore) {
    const previous=readingTier(r);
    const eligible=skillTier(priorScore);
    if(eligible<=previous)return;
    r.figureReadingTier=eligible;
    const gain=eligible-previous;
    for(const graph of r.graphs) {
      if(!graph.key?.startsWith('pair:'))graph.level=figureLevel(graph.level+gain);
    }
    if(previous===0) {
      for(const graph of r.graphs) {
        attachResistanceDerivative(r,graph);
        if(graph.kind==="phase" && graph.temperatureCriterion==="onset")updatePhaseDiagram(r,graph.sample);
      }
    }
    refreshComparisonLevels(r);
  }
  function singleAnalysisLevel(r, item) {
    return analysisLevel(r, item.fine ? 2 : 1);
  }
  function singleFigureLevel(r, item) {
    const graph = r.graphs.find(g => g.key === "single:" + item.id);
    return graph?.level ?? singleAnalysisLevel(r, item);
  }
  function sumSingleLevels(r, sources) {
    return sources.reduce((sum, item) => sum + singleFigureLevel(r, item), 0);
  }
  function figureLevelReason(r,graph) {
    const kind=graph.kind||graph.key?.split(':')[0];
    const delta=graph.analysisDelta||0, reading=readingTier(r);
    const ids=graph.sourceIds||graph.key?.split(':').slice(1).map(Number).filter(Number.isFinite)||[];
    const parts=[];
    let base;
    if(kind==='pair'||kind==='splitH'){
      // Each contributing figure already includes its own bonuses.
      const category=graph.comparisonCategory||'single';
      const levels=ids.map(id=>r.graphs.find(g=>g.key===category+':'+id)?.level);
      if(!levels.length||!levels.every(Number.isFinite))return '';
      base=levels.reduce((a,b)=>a+b,0);
      parts.push('元の図 '+levels.join(' + ')+' → Lv.'+base);
    }else{
      if(kind==='phase'){
        base=Math.min(10,graph.conditionCount);
        parts.push('磁場'+graph.conditionCount+'条件で Lv.'+base);
      }else if(kind==='slope'&&!graph.batchAnalysis){
        // Standalone derivative plots in earlier saves used a fixed base.
        base=3;
        parts.push('基本 Lv.3');
      }else{
        const raw=r.raw.find(item=>item.id===ids[0]);
        if(!raw)return '';
        base=raw.fine?2:1;
        parts.push('基本 Lv.1');
        if(raw.fine)parts.push('高精度 +1');
      }
      if(reading)parts.push('文献読解力 +'+reading);
      base+=reading;
    }
    // Some old records preserve a higher score but no details of its origin.
    if(figureLevel(base+delta)!==graph.level)return '';
    if(delta>0)parts.push('大成功 +'+delta);
    if(delta<0)parts.push('解析失敗 −'+Math.abs(delta));
    if(base+delta>figureCap)parts.push('上限 Lv.'+figureCap);
    return parts.join('　');
  }
  function refreshComparisonLevels(r) {
    for (const graph of r.graphs) {
      if (!graph.key?.startsWith("pair:")) continue;
      // Earlier notebooks recorded the source IDs only in the figure key.
      const ids = graph.sourceIds ?? graph.key.split(":").slice(1).map(Number);
      const sources = ids.map(id => r.raw.find(item => item.id === id));
      // An older B4 save can contain comparisons of the spectra themselves.
      // A ratio axis is never converted again on later visits to the notebook.
      const scaled=AnalysisData.nmrComparison(graph,sources);
      if(scaled!==graph){
        Object.assign(graph,scaled);
        if(graph.xLabel===AnalysisData.frequencyRatio)graph.observation=comparisonObservation(graph,sources,r.topic);
      }
      if(graph.comparisonCategory){
        const components=ids.map(id=>r.graphs.find(g=>g.key===graph.comparisonCategory+":"+id));
        if(components.every(Boolean)){
          graph.level=figureLevel(components.reduce((sum,g)=>sum+g.level,0)+(graph.analysisDelta||0));
          if(graph.comparisonCategory==='linewidth'){
            graph.observation=graph.yLabel===AnalysisData.linewidthRatio?'各磁場の半値全幅を基準周波数で割って、温度変化を比較した。':'同じ磁場で半値全幅の温度変化を比較した。';
          }else if(sources.every(Boolean)){
            const rows=components.map((g,i)=>({item:sources[i],graph:g,kind:graph.comparisonCategory}));
            graph.observation=thermalComparison(rows).observation;
          }
        }
        continue;
      }
      if (sources.every(Boolean)) graph.level = figureLevel(sumSingleLevels(r, sources)+(graph.analysisDelta||0));
      if(!graph.recoveryFitVersion && sources.every(item=>item && AnalysisData.measurementType(item)==="t1") && recoveryComparison(graph,sources,r)){
        graph.observation=comparisonObservation(graph,sources);
      }
      const oldSpectrum=graph.xLabel==="周波数 (MHz)" && !graph.peakAnalysisVersion;
      const refreshResistance=graph.yLabel==="規格化抵抗";
      if (!graph.observation || oldSpectrum || refreshResistance) graph.observation = comparisonObservation(graph,sources,r.topic);
      if(oldSpectrum)graph.peakAnalysisVersion=1;
    }
    // Reading upgrades the source figures as well as their comparisons.
    for(const graph of r.graphs)graph.levelReason=figureLevelReason(r,graph);
  }
  // Older plots stored the transition only on the raw acquisition. Preserve
  // the order of a saved comparison, which can differ from the notebook order.
  function restoreNmrTransitions(r,graph) {
    if(!graph?.series?.length)return;
    const keys=graph.key?.split(':')||[];
    const pair=keys[0]==='pair';
    const kinds=['knight','t1rate','t1t'];
    if(pair&&kinds.includes(keys[1]))graph.comparisonCategory??=keys[1];
    const kind=graph.comparisonCategory||graph.kind||keys[0];
    if(!kinds.includes(kind))return;
    const ids=graph.sourceIds||keys.slice(pair?2:1).map(Number);
    // An early comparison can lack per-line IDs. A doublet still belongs
    // to one measurement, so advance only when the branch order restarts.
    let group=0;
    const order={single:0,low:1,high:2};
    graph.series.forEach((line,i)=>{
      if(i&&pair&&(kind!=='knight'||(order[line.branch]??0)<=(order[graph.series[i-1].branch]??0)))group++;
      const id=line.sourceId??ids[group];
      if(pair&&kind==='knight'&&Number.isInteger(id))line.sourceId??=id;
      if(Number.isFinite(line.transitionK))return;
      const raw=r.raw.find(a=>a.id===id);
      if(Number.isFinite(raw?.transitionK)&&!raw.noTransition)line.transitionK=raw.transitionK;
    });
  }
  function restoreFigureLevels(r) {
    r.figureReadingTier=readingTier(r);
    // An older manuscript may still refer implicitly to its original top three.
    if (r.paper && !r.submitted && !r.paperFigures) r.paperFigures = legacyPaperFigures(r);
    for(const g of r.graphs)if(g.level>figureCap)g.level=figureCap;
    for (const item of r.raw) {
      const graph = r.graphs.find(g => g.key === "single:" + item.id);
      const type=AnalysisData.measurementType(item);
      if(type!=="resistance")item.fieldLabel??=fieldName(fieldOf(item));
      if(type==="spectrum"){
        const knight=r.graphs.find(g=>g.key==="knight:"+item.id);
        if(knight)AnalysisData.restoreKnightFigure(knight,item);
        const slope=r.graphs.find(g=>g.key==="slope:"+item.id);
        if(slope && !slope.spectrumSlopes)Object.assign(slope,spectrumSlopes(item));
      } else if(type==="t1"){
        const rateGraph=r.graphs.find(g=>g.key==="t1rate:"+item.id);
        if(graph || rateGraph)AnalysisData.restoreRecoveryFigures(item,graph,rateGraph);
      }
      if (graph) {
        graph.level = figureLevel(Math.max(graph.level, singleAnalysisLevel(r, item)+(graph.analysisDelta||0)));
        graph.name = analyzeTitle(item);
        attachResistanceDerivative(r,graph);
      }
    }
    if(r.topic==="nmr"){
      for(const graph of [...r.graphs,...(r.paperEdition?.figures||[]),...(r.submission?.figures||[])]){
        if(graph?.name)graph.name=AnalysisData.compactThermalTitle(graph.name);
        restoreNmrTransitions(r,graph);
      }
      for(const sample of new Set(r.raw.map(raw=>raw.sample)))updateNmrPhaseDiagram(r,sample);
    }
    for(const graph of r.graphs.filter(g=>g.kind==="phase" || g.key?.startsWith("phase:"))){
      if(graph.temperatureCriterion==="onset" && (!readingTier(r) || graph.anomaliesAnalyzed) &&
        (r.topic!=="own-easy" || Array.isArray(graph.rangeChecks)))continue;
      const sample=graph.sample ?? graph.key?.split(":")[1];
      if(r.raw.some(raw=>raw.sample===sample && raw.yLabel==="規格化抵抗"))updatePhaseDiagram(r,sample);
    }
    refreshComparisonLevels(r);
    if(r.paper && !r.submitted && !r.paperEdition)capturePaper(r,null);
    if(r.submission)restorePaperReason(r.submission,r.submission.draftWeek);
    else restorePaperReason(r.paperEdition,r.paperEdition?.week);
  }
  function analyzedMeasurements(s) {
    if (!s.research) return [];
    const figures = new Set(s.research.graphs.map(graph => graph.key));
    return s.research.raw.filter(item => figures.has("single:" + item.id));
  }
  function comparisonAvailability(rows,graphByKey,nmr) {
    const byKind=new Map();
    for(const row of rows){
      if(!byKind.has(row.kind))byKind.set(row.kind,[]);
      byKind.get(row.kind).push(row.item.id);
    }
    const sets=[...byKind].filter(([,ids])=>ids.length>=2);
    if(!sets.length)return nmr?"ナイトシフト K(T) の図か、1/T₁(T) の図を、同じ種類で2件そろえると比較できます。":
      "測定を2件以上、1件ずつ解析すると選べます。";
    // Check only as far as the first unused combination (two to five figures).
    function hasUnused(ids,start,key,count){
      if(count>=2 && !graphByKey.has(key))return true;
      if(count===5)return false;
      return ids.slice(start).some((id,i)=>hasUnused(ids,start+i+1,key+":"+id,count+1));
    }
    return sets.some(([kind,ids])=>hasUnused(ids.sort((a,b)=>a-b),0,kind==="single"?"pair":"pair:"+kind,0))?
      "":"作成できる比較図はすべて作成済みです。";
  }
  function comparisonOption(s,ids,startWeek=s.week,styled=false,legacyNmr=false) {
    const validIds=Array.isArray(ids) && ids.every(id=>Number.isSafeInteger(id) && id>0);
    const sorted=validIds ? [...ids].sort((a,b)=>a-b) : [];
    const hasTopic=s.research && topic(s);
    const available=hasTopic?comparisonSources(s,legacyNmr):[];
    const rows=sorted.map(id=>available.find(row=>row.item.id===id));
    const kind=rows[0]?.kind, thermal=Boolean(thermalNames[kind]);
    const key=["pair",...(thermal?[kind]:[]),...sorted].join(":");
    let disabled="", facts=[],level=null,preview=null;
    let label="解析済みデータを比較";
    if(!hasTopic)disabled="先に研究テーマを選ぶ";
    else if(!validIds || sorted.length<2 || sorted.length>5)disabled="解析済みの図を2〜5件選んでください。";
    else if(new Set(sorted).size!==sorted.length)disabled="異なる測定を選んでください。";
    else if(rows.some(row=>!row))disabled=s.research.topic==="nmr" && !legacyNmr?
      "各測定で先にナイトシフトか1/T₁の温度依存性を解析してください。":"選んだ測定を先に1件ずつ解析してください。";
    else if(!rows.every(row=>row.kind===kind && AnalysisData.measurementType(row.item)===AnalysisData.measurementType(rows[0].item)))
      disabled="同じ種類の図を選んでください。";
    else {
      if(s.research.graphs.some(graph=>graph.key===key))disabled="この組み合わせの比較図は作成済みです。";
      const sources=rows.map(row=>row.item);
      if(thermal)preview={kind:"pair",sourceIds:sorted,...thermalComparison(rows)};
      level=figureLevel(rows.reduce((sum,row)=>sum+row.graph.level,0));
      label=preview?preview.name:"測定"+sorted.join("・")+"を比較";
      facts=[...sources.map(rawLabel),"比較図「"+(preview?thermalNames[kind]:comparisonTitle(sources))+"」　基準 Lv."+level];
    }
    const style=styled?styleInfo(s,"r:compare"):null;
    const option=researchOption(startWeek,key,label,hasTopic?analysisGains(s):[],"データ解析",disabled,1,facts,
      hasTopic?rate(s,"analysis","analysis",undefined,undefined,style?.chancePoints):"");
    return {...option,level,preview};
  }
  function comparisonCommand(s,id,startWeek=s.week,styled=false) {
    const parsed=typeof id==="string" && /^r:pair:(?:(knight|t1rate):)?([1-9]\d*(?::[1-9]\d*){1,4})$/.exec(id);
    if(!parsed)return;
    const ids=parsed[2].split(":").map(Number);
    if(ids.some((value,i)=>!Number.isSafeInteger(value) || (i>0 && value<=ids[i-1])))return;
    // Finish actions reserved in older saves using their original figure type.
    const legacyNmr=!parsed[1] && s.research.topic==="nmr" && s.pending?.id===id;
    const option=comparisonOption(s,ids,startWeek,styled,legacyNmr);
    if(option.id===id)return option;
  }
  // Obtain each field from one analysed sweep on the same specimen. Only
  // align measured temperatures; never interpolate across an unresolved line.
  function splitFieldFigure(items) {
    const fields=new Map();
    for(const raw of items){
      const h=fieldOf(raw);
      if(!(h>0) || !AnalysisData.peakGaps(raw).length || fields.has(h) && (!raw.fine || fields.get(h).fine))continue;
      fields.set(h,raw);
    }
    if(fields.size<3)return null;
    const byTemp=new Map();
    for(const [h,raw] of [...fields].sort(([a],[b])=>a-b)){
      for(const [t,df] of AnalysisData.peakGaps(raw)){
        if(!byTemp.has(t))byTemp.set(t,[]);
        byTemp.get(t).push([h,df]);
      }
    }
    const series=[...byTemp].filter(([,points])=>points.length>=3).sort(([a],[b])=>a-b)
      .map(([t,points])=>({label:t+' K',temperatureK:t,points}));
    if(!series.length)return null;
    const sourceIds=[...new Set(series.flatMap(row=>row.points.map(([h])=>fields.get(h).id)))].sort((a,b)=>a-b);
    return {name:'分裂幅の磁場依存性（測定'+sourceIds.join('・')+'）',sourceIds,
      xLabel:'磁場 (T)',yLabel:'分裂幅 Δf (MHz)',series,pointsOnly:true,
      observation:'同じ温度で二本のピークを見分けられた磁場を三つ以上そろえ、間隔を比べた。'};
  }
  const resultNames={
    resistance:'抵抗の温度依存性',spectrum:'スペクトル',t1:'磁化回復のフィット',
    knight:'ナイトシフト',t1rate:'1/T₁',linewidth:'半値全幅',t1t:'1/(T₁T)',slope:'抵抗と温度微分'
  };
  function missingOutputs(s,raw,figures) {
    const mode=AnalysisData.measurementType(raw), wanted=['single'];
    const has=k=>figures.has(k+':'+raw.id);
    const learned=(key,flag)=>globalThis.LabIdeas?.has(s,key)??s.flags[flag];
    if(mode!=='resistance'&&!AnalysisData.derivedReason(raw)){
      if(mode==='spectrum'){
        wanted.push('knight');
        if(learned('linewidth','linewidthIdea'))wanted.push('linewidth');
      }else{
        wanted.push('t1rate');
        if(learned('t1t','t1tIdea'))wanted.push('t1t');
      }
    }
    return wanted.filter(k=>!has(k));
  }
  function options(s, startWeek = s.week, styled = false) {
    if (!s.research || !topic(s)) return [];
    const r = s.research, list = [], groupExp = "実験", groupAnalysis = "データ解析", groupWrite = "発表・執筆";
    const entry = (...args) => list.push(researchOption(startWeek,...args));
    const chancePoints=styled?styleInfo(s,'r:prep')?.chancePoints:0;
    const methodRate=(skill,kind,mode)=>rate(s,skill,kind,mode,undefined,chancePoints);
    const t=topic(s), nmr=t.family==="nmr";
    if (!r.prepared) entry("prep","測定準備",[gainText(s,"exp",experimentRange(s,"prep"))],groupExp,"",1,
      ["装置と試料を用意して、最初の測定に備える"],methodRate("exp","prep"));
    const last=r.raw[r.raw.length-1];
    const measureGains=[gainText(s,"exp",experimentRange(s,"measure",true),"（成功時）"),
      gainText(s,"exp",experimentRange(s,"measure",false),"（失敗時）")];
    const measurementModes=!last?[["initial","最初の測定"]]:[
      ["repeat",r.shoulderPattern?"同じ条件でもう一度測る":"続きを測定"],
      ["field","磁場を変えて測定"],
      ["sample",r.shoulderPattern?"もう一方の試料で肩を確かめる":"別の試料を測定"],
      ["fine",r.shoulderPattern?"肩の温度域を細かく測る":"気になる部分を細かく測定"]
    ];
    if (last?.rangeTest) measurementModes.push(["range", "記録レンジを" + (last.changed ? "自動" : "固定") + "に変える"]);
    for(const [key,title] of measurementModes){
      if(nmr && key==='sample' && s.pending?.id!=='r:measure:sample')continue;
      const settings = measurementSettings(r,t,key,oldNmrReservation(s,"r:measure:"+key));
      const dataType=settings.method==="spectrum"?"各温度のNMRスペクトル":settings.method==="t1"?"各温度の磁化回復曲線":"電気抵抗の温度依存性";
      const option = researchOption(startWeek,"measure:"+key,title,measureGains,groupExp,condition(s,key),1,
        [settings.label, dataType],methodRate("exp","measure",settings));
      option.settings = settings;
      list.push(option);
    }
    const gains = analysisGains(s), chance = methodRate("analysis","analysis");
    const graphByKey = new Map(r.graphs.map(graph => [graph.key, graph]));
    const addAnalysis=(id,label,facts,disabled="")=>
      entry(id,label,gains,groupAnalysis,disabled,1,facts,chance);
    if(!last) addAnalysis("analysis","データ解析",["測定したデータから図を作る"],"まずは測定してデータを取ろう");
    else{
      for(const item of [...r.raw].reverse()){
        const existing=graphByKey.has('single:'+item.id);
        const mode=AnalysisData.measurementType(item);
        const outputs=missingOutputs(s,item,graphByKey);
        if(!outputs.length)continue;
        const label='測定'+item.id+(existing?'の追加解析':'を解析');
        const facts=[(item.label||'').replace(/（測定\d+）$/u,''),outputs.map(k=>resultNames[k==='single'?mode:k]).join('・')];
        addAnalysis(outputs[0]+':'+item.id,label,facts);
        list.at(-1).outputs=outputs;
      }
    }
    // Resume only a previously reserved legacy analysis. New actions always
    // use the batch above, including old notebooks that still lack K or 1/T1.
    const saved=s.pending?.id;
    if(saved && /^r:(slope|splitH|splitT|knight|linewidth|t1rate|t1t):/.test(saved) &&
       !graphByKey.has(saved.slice(2)) && !list.some(o=>o.id===saved) &&
       saved.split(':').slice(2).every(id=>r.raw.some(raw=>raw.id===+id))){
      addAnalysis(saved.slice(2),'予約した解析',[]);
    }
    addAnalysis("compare",nmr?"温度依存性を比較":"解析済みデータを比較",
      [nmr?"同じ種類の K(T) または1/T₁(T) の図を2〜5件選ぶ":"測定を2〜5件選び、同じ軸に重ねて比較図を作る"],
      comparisonAvailability(comparisonSources(s),graphByKey,nmr));
    entry("literature","文献調査",[gainText(s,"read",ranges.read),gainText(s,"analysis",ranges.readAnalysis,"（成功時）")],
      "文献調査","",1,["先行研究の測定条件や解析方法を調べる"],methodRate("read","read"));
    if(reviewingTalk(s,startWeek)){
      entry("slides","発表を振り返る",[gainText(s,"talk",slidesTalkRange(s)),gainText(s,"analysis",[1,2])],
        groupWrite,!r.graphs.length?"解析したグラフが1枚必要":"",1,["質疑を思い出しながら、図と説明を見直す"]);
    }else{
      const slide=slideProgress(s);
      const slideHint=slide.level?"スライド Lv."+slide.level+" → Lv."+slide.next:"スライド Lv."+slide.next+" を作成";
      entry("slides",r.slides?"発表資料を磨く":"発表資料を作る",
        [gainText(s,"talk",slidesTalkRange(s)),slide.gain?"スライドレベル +"+slide.gain:""],groupWrite,
        !r.graphs.length?"解析したグラフが1枚必要":r.slides>=5?"スライドは最高レベル":"",1,
        r.graphs.length && slide.gain?[slideHint]:[]);
    }
    entry("thesis","卒論を書く",[gainText(s,"read",[2,2]),gainText(s,"talk",[2,2])],
      groupWrite,r.thesis?"卒論は執筆済み":s.week<38?"12月の中間発表後から執筆可能":r.graphs.length<2?"グラフが2枚必要":"",2);
    const savedOverlap=r.paper>0 && savedPaperConflict(s);
    const paper=researchOption(startWeek,"paper",r.edits?"論文を推敲する":"論文を書く",[gainText(s,"analysis",[2,2]),gainText(s,"read",[1,1])],groupWrite,
      r.submitted?"投稿済み":r.graphs.length<3?"グラフが3枚必要":r.paperReturned && needsBetterFigure(r)?"精密測定や比較の図を加えて書き直そう":r.paper>=paperReadFloors.length && !savedOverlap?"論文は最高レベル":"",2);
    if(!paper.disabled && (!r.paper || savedOverlap))paper.disabled=firstManuscriptFigureReason(s);
    list.push(paper);
    for(const journal of journals) {
      const {facts,disabled}=submissionRequirements(s,journal.level,savedOverlap);
      entry("submit:"+journal.id,journal.name+" に投稿",[],groupWrite,disabled,1,[facts]);
    }
    return list;
  }
  // Centre the derivative at the middle of each group of three measured points.
  const slopePoints=AnalysisData.slopePoints;
  function spectrumSlopes(raw) {
    // Each sweep has its own frequency grid. Never differentiate across temperatures.
    const condition=AnalysisData.nmrCondition(raw);
    const series=AnalysisData.rawSeries(raw).map(scan=>{
      const temperatureK=scan.temperatureK ?? raw.temperatureK;
      const label=condition+(Number.isFinite(temperatureK)?"・"+temperatureK+" K":"");
      return {label,temperatureK,points:slopePoints(scan.points)};
    });
    const start=series[0].temperatureK;
    const range=Number.isFinite(start)?"・"+start+(series.length>1?"〜"+series.at(-1).temperatureK:"")+" K":"";
    return {name:"スペクトルの変化率・測定"+raw.id+"（"+condition+range+"）",spectrumSlopes:true,series};
  }
  // Only the working notebook is redrawn when the method is learned.
  // A saved edition keeps the criterion used when it was prepared.
  function syncResistanceFigures(s) {
    const r=s.research;
    const known=!!s.flags?.analysisIdea||!!globalThis.LabIdeas?.has(s,'slope');
    if(known){
      (s.flags??={}).analysisIdea=true;
      if(s.m)globalThis.MThermal?.syncResistance(s);
    }
    if(!r?.graphs?.length || r.topic==='nmr')return;
    // A legacy slope and its source are now one live panel. Keep the old
    // chart available to previously prepared talks and frozen manuscripts.
    if(known&&r.graphs.some(g=>g.key?.startsWith('slope:'))){
      const old=r.graphs;
      const singles=new Map(old.filter(g=>g.key?.startsWith('single:')).map(g=>[g.key,g]));
      r.graphs=r.graphs.filter(g=>{
        if(!g.key?.startsWith('slope:'))return true;
        const basic=singles.get(g.key.replace('slope:','single:'));
        if(!basic||basic.yLabel!=='規格化抵抗'||!(basic.series?.[0]?.points?.length>=3))return true;
        (r.archivedSlopes??={})[g.key]=g;
        if(g.level>basic.level){
          basic.level=g.level;basic.levelReason=g.levelReason;
          basic.analysisDelta=g.analysisDelta;
        }
        return false;
      });
      if(r.graphs.length!==old.length){
        const index=i=>{
          const g=old[i];
          if(!g)return i;
          return r.graphs.indexOf(r.archivedSlopes?.[g.key]?singles.get(g.key.replace('slope:','single:')):g);
        };
        const receipt=s.receipt;
        if(Number.isInteger(receipt?.figureIndex)){
          receipt.figureIndex=index(receipt.figureIndex);
          if(Array.isArray(receipt.figureIndices)){
            receipt.figureIndices=[...new Set(receipt.figureIndices.map(index))];
            receipt.figureCursor=Math.max(0,receipt.figureIndices.indexOf(receipt.figureIndex));
          }
        }
        for(const ref of [s.flags?.defenseFigure,...Object.values(s.flags?.talkFigures||{})]){
          if(!Number.isInteger(ref?.index))continue;
          ref.index=index(ref.index);
        }
      }
    }
    const archive=s.m?.projects?.[0];
    const corrections=new Map();
    for(const [index,graph] of r.graphs.entries()){
      const kind=graph.kind || graph.key?.split(':')[0];
      if(graph.yLabel!=='規格化抵抗' || !['single','pair'].includes(kind))continue;
      const criterion=known?'peak':'onset';
      const key=graph.key;
      const sources=(graph.sourceIds||key.split(':').slice(1).map(Number)).map(id=>r.raw.find(d=>d.id===id));
      function revise(target,frozen){
        if(!target)return;
        const method=frozen && target.tcCriterion ? target.tcCriterion:criterion;
        if(target.tcCriterion===method && (method==='peak'||!target.resistanceDerivative)){
          if(!frozen&&known)attachResistanceDerivative(r,target);
          return;
        }
        target.tcCriterion=method;
        if(!known || method==='onset')delete target.resistanceDerivative;
        if(!frozen){
          for(const old of [r.slideEditions?.[key],r.retakeEditions?.[key],s.flags?.defenseFigure?.key===key?s.flags.defenseNotebook:null])
            if(old&&!old.name)old.name=target.name;
          attachResistanceDerivative(r,target);
        }
        const data=target===graph?graph:{...graph,...target};
        if(kind==='pair')target.observation=comparisonObservation(data,sources,r.topic);
        else if(sources[0] && target.observation){
          // Compare with the figures available at that point in the story.
          target.observation=reread({...r,graphs:r.graphs.slice(0,index)},sources[0],data);
        }
        if(target.anomalyNote && sources[0])target.anomalyNote=anomalyNote(sources[0],'resistance',data);
        if(!frozen && archive?.origin==='b4'){
          const copy=archive.figs?.find(f=>f.key===key);
          if(copy){
            copy.observation=target.observation||'';
            if(target.anomalyNote)copy.anomaly=target.anomalyNote;
          }
        }
      }
      const legacy=!known && !graph.tcCriterion;
      const {observation,anomalyNote:note}=graph;
      revise(graph,false);
      // Old saves also copied the result into the weekly receipt and log.
      // Never rewrite those historical readings when the player learns the method.
      if(legacy){
        if(observation && graph.observation)corrections.set(observation,graph.observation);
        if(note && graph.anomalyNote)corrections.set(note,graph.anomalyNote);
        if(kind==='pair' && graph.sourceIds){
          const dialogue=comparisonDialogue(r,graph);
          for(const event of [s.pending?.choice,...(s.pending?.postQueue||[])]){
            if(!dialogue || event?.title!=='重ねて見えたこと' || event.figure?.key!==key)continue;
            corrections.set(event.text,dialogue[event.actor==='self'?1:0]);
          }
        }
      }
      for(const edition of [r.paperEdition,r.submission])revise(edition?.figures?.find(g=>g?.key===key),true);
      if(s.flags?.defenseEdition?.key===key)revise(s.flags.defenseEdition,true);
      for(const saved of [r.slideEditions?.[key],r.retakeEditions?.[key],
                         s.flags?.defenseFigure?.key===key?s.flags.defenseNotebook:null]){
        if(!saved || saved.tcCriterion)continue;
        saved.tcCriterion=criterion;
        if(criterion==='onset')saved.resistanceDerivative=false;
        if(graph.observation)saved.observation=graph.observation;
        if(graph.anomalyNote)saved.anomalyNote=graph.anomalyNote;
      }
    }
    return corrections;
  }
  function attachResistanceDerivative(r,graph) {
    if(graph.tcCriterion==="peak" && (graph.kind || graph.key?.split(':')[0])==='single' &&
       graph.yLabel==='規格化抵抗' && graph.series?.[0]?.points?.length>=3){
      graph.resistanceDerivative=true;
      if(graph.name&&!graph.name.includes('温度微分'))graph.name=/^(電気)?抵抗の温度依存性/.test(graph.name)?
        graph.name.replace(/^(電気)?抵抗の温度依存性/,'電気抵抗と温度微分'):graph.name+'・温度微分';
    }
  }
  // Mark a feature of the data actually measured. A feature alone does not establish a new phase.
  function anomalyNote(raw,mode,graph){
    if(mode==='resistance'){
      if(raw.noTransition)return '最低温度でも抵抗がゼロにならない。磁場を弱くしたときと比べてみよう。';
      const marks=AnalysisData.resistanceMarks(raw.points,graph);
      const point=marks.find(p=>p.label==='異常') || marks.find(p=>p.label==='Tc');
      if(point){
        const finding=point.label==='異常'?'抵抗に小さな変化が見える':dropDescription(graph);
        return '約'+point.x.toFixed(2)+' Kで'+finding+'。条件をそろえてもう一度確かめよう。';
      }
    }else if(mode==='spectrum'){
      const split=AnalysisData.rawSeries(raw).find(scan=>Number.isFinite(scan.temperatureK) && AnalysisData.spectrumPeaks(scan.points).length===2);
      if(split)return split.temperatureK+' Kでピークが二つに分かれてる。別の磁場でも分かれるかな？';
      return 'スペクトルの形が気になる。同じ磁場で緩和の様子も確かめてみたい。';
    }else if(mode==='t1'){
      const fits=AnalysisData.recoveryFigure(raw)?.recoveryFits || [];
      const slowest=fits.reduce((a,b)=>!a || a.rate>b.rate?b:a,null);
      if(Number.isFinite(slowest?.temperatureK))return slowest.temperatureK+' Kで磁化の回復がいちばん遅い。スペクトルも見直してみよう。';
    }
    return '気になる変化に印をつけた。測定条件を変えても残るか、確かめたい。';
  }
  function combinedSlope(raw){
    return {name:'電気抵抗と温度微分・'+raw.label,yLabel:'d(規格化抵抗)/dT (K⁻¹)',xLabel:raw.xLabel,
      resistanceDerivative:true,resistanceTrace:raw.points,resistanceLabel:shortSeries(raw).label,tcCriterion:'peak',noTransition:!!raw.noTransition,
      series:[{label:'dR/dT',points:slopePoints(raw.points)}],
      observation:raw.noTransition?'この磁場では抵抗が急に下がるところが見つからない。':
        '抵抗が急に下がるところで、上の図に山が見える。'};
  }
  function appendOutput(r,raw,kind,parent,lines){
    const key=kind+':'+raw.id;
    if(r.graphs.some(g=>g.key===key))return;
    const source=r.graphs.find(g=>g.key===(kind==='t1t'?'t1rate:':'single:')+raw.id);
    const derived=kind==='slope'?combinedSlope(raw):AnalysisData.temperatureFigure(raw,kind,source);
    if(!derived)return;
    const graph={...derived,key,kind,sourceIds:[raw.id],level:parent.level,levelReason:parent.levelReason,batchAnalysis:true};
    if(raw.nmrMode)graph.nmrMode=raw.nmrMode;
    if(parent.analysisDelta)graph.analysisDelta=parent.analysisDelta;
    if(kind==='t1t')graph.name=graph.name.replace('1/T₁T','1/(T₁T)');
    r.graphs.push(graph);
    lines.push('図'+r.graphs.length+'「'+graph.name+'」Lv.'+graph.level+' を研究ノートに追加。');
    if(kind==='t1rate'){
      const finding=reread(r,raw,graph);
      if(finding)graph.observation+=finding;
    }
  }
  function firstInsight(r,raw,graph,mode){
    if(r.noticedFeature||raw.noTransition)return;
    if(mode==='spectrum'){
      const scans=graph.series,lo=scans[0],hi=scans.at(-1);
      if(lo?.temperatureK<hi?.temperatureK&&AnalysisData.spectrumPeaks(lo.points).length===2&&AnalysisData.spectrumPeaks(hi.points).length===1)
        return 'あっ、'+hi.temperatureK+' Kで一本だったピークが、'+lo.temperatureK+' Kだと二本に分かれてる！　何度くらいから分かれ始めたんだろう。';
    }else if(mode==='t1'){
      const fits=graph.recoveryFits||[];
      const peak=fits.find((f,i)=>i>0&&i+1<fits.length&&f.rate>fits[i-1].rate&&f.rate>fits[i+1].rate);
      if(peak)return 'あれっ、'+peak.temperatureK+' Kのあたりで磁化の回復が速くなって、さらに冷やすとまた遅くなる！　1/T₁の図だと山になるはずだ。';
    }else if(mode==='resistance'){
      const marks=AnalysisData.resistanceMarks(raw.points,graph),tc=marks.find(v=>v.label==='Tc'),extra=marks.find(v=>v.label==='異常');
      if(!tc)return;
      if(extra&&extra.x>tc.x){
        const at=extra.x.toFixed(2)+' Kあたり';
        if(r.topic==='double'&&raw.sample==='A')return 'あれっ、抵抗の落ち方が二段になってる！　試料Bでも'+at+'にもう一段あるかな？';
        if(r.topic==='own-easy'&&!raw.changed)return 'あれ、'+at+'に小さな段差がある。測定レンジを固定しても、ここに出るかな？';
        if(r.topic==='own-hard')return 'ん？　抵抗が一気に落ちる手前、'+at+'にも小さな変化がある！　これも磁場で動くのかな？';
        if(raw.shoulder?.visible)return 'ほんとだ、'+at+'に小さな肩がある！　同じ条件でもう一度測っても見えるかな？';
      }
      if(r.topic==='resist')return 'おおっ、'+tc.x.toFixed(2)+' Kあたりで抵抗が急に落ちてる！　自分で測ると、こんなにはっきり見えるんだ。';
    }
  }
  function runAnalysis(s, key, args, lines, style, preview, outputs) {
    const r = s.research;
    const sourceIds=preview?preview.sourceIds:args.map(Number);
    const sources = sourceIds.map(id => r.raw.find(item => item.id === id));
    const first = sources[0];
    const mode=AnalysisData.measurementType(first);
    const single=(key==="t1rate" || key==="t1t") && r.graphs.find(g=>g.key===(key==="t1t"?"t1rate:":"single:")+first.id);
    const temperatureDependent=["knight","t1rate","linewidth","splitT","t1t"].includes(key);
    const tempGraph=key==="splitH"?splitFieldFigure(sources):
      temperatureDependent && AnalysisData.temperatureFigure(first,key,single);
    if((temperatureDependent || key==="splitH") && !tempGraph){
      lines.push("温度依存性を求められる元データがそろっていない。条件を確認して、もう一度測定しよう。");
      return;
    }
    const recovery=key==="single" && mode==="t1" && AnalysisData.recoveryFigure(first);
    if(key==="single" && mode==="t1" && !recovery){
      lines.push("磁化の回復をフィットできなかった。待ち時間ごとの磁化を改めて測定しよう。");return;
    }
    const {success,great}=attempt(s,"analysis","analysis",undefined,style);
    const baseLevel=preview?.level ?? (outputs?singleAnalysisLevel(r,first):key==='slope'?analysisLevel(r,3):
      temperatureDependent?singleAnalysisLevel(r,first):sumSingleLevels(r,sources));
    const delta=great?1:success?0:-1;
    if (baseLevel+delta<=0 || (outputs && !success)) {
      lines.push("解析条件が定まらず、図にできなかった。元のデータは残っている。");
      cost(s, 5, style);
      lines.push(gain(s, "analysis", analysisRange(s,false)[0]));
      if(!offerCoaching(s,"analysis"))assist(s, "analysis", lines);
      return;
    }
    const graph = {
      key: [key, ...args].join(":"), kind:key, sourceIds:sources.map(item => item.id),
      name: analyzeTitle(first), xLabel: first.xLabel,
      yLabel: first.yLabel, series: sources.map(shortSeries)
    };
    if(outputs)graph.batchAnalysis=true;
    if(mode!=="resistance")graph.nmrMode=mode;
    else if(key==="single" || key==="pair"){
      graph.tcCriterion=s.flags.analysisIdea?"peak":"onset";
      if(sources.every(item=>item.noTransition))graph.noTransition=true;
    }
    r.clues.fine = true;
    r.clues.field = true;
    if(tempGraph){
      Object.assign(graph,tempGraph);
      lines.push(tempGraph.observation);
      if(key==='t1t')graph.name=graph.name.replace('1/T₁T','1/(T₁T)');
    } else if(recovery){
      Object.assign(graph,recovery,{name:analyzeTitle(first)});
      lines.push(recovery.observation);
    } else if (preview) {
      Object.assign(graph,preview);
      r.clues.sample=true;
      lines.push(graph.observation);
    } else if (key === "pair") {
      const comparison = comparisonTitle(sources);
      graph.name = comparison + "（測定" + graph.sourceIds.join("・") + "）";
      r.clues.sample = true;
      if(mode==="t1")recoveryComparison(graph,sources,r);
      if(mode==="spectrum")Object.assign(graph,AnalysisData.nmrComparison(graph,sources));
      graph.observation = comparisonObservation(graph, sources, r.topic);
      if(mode==="spectrum")graph.peakAnalysisVersion=1;
      lines.push(graph.observation || "同じ軸に" + sources.length + "件の測定を重ねた。");
    } else if (key === "slope") {
      if(mode==="spectrum"){
        Object.assign(graph,spectrumSlopes(first),{yLabel:"dI/df (a.u./MHz)"});
        if(graph.series.length>1)lines.push("温度ごとに信号の変化率をグラフにした。");
      }else{
        Object.assign(graph,combinedSlope(first));
      }
      lines.push(mode==="spectrum"?"変化率の符号が変わるところを、元のスペクトルと見比べてみよう。":graph.observation);
    } else if(mode==="spectrum"){
      graph.series=AnalysisData.rawSeries(first);
      lines.push("NMRスペクトルのピークに矢印を付けた。");
    } else {
      attachResistanceDerivative(r,graph);
      if(first.shoulder)lines.push("抵抗が下がるあたりを拡大して、曲線に肩が見えるか確かめた。");
    }
    graph.level=figureLevel(baseLevel+delta);
    if(delta)graph.analysisDelta=delta;
    graph.levelReason=figureLevelReason(r,graph);
    const insight=success&&key==='single'&&firstInsight(r,first,graph,mode);
    if(insight){
      r.noticedFeature=true;
      lines.unshift('自分「'+insight+'」');
    }
    if(great && graph.noTransition){
      lines.push('解析、大成功！　測定下限まで抵抗が残ることを確認した。');
    }else if(great){
      graph.anomalyNote=anomalyNote(first,mode,graph);
      r.clues.anomaly=true;
      lines.push(insight?'解析、大成功！':'解析、大成功！　'+graph.anomalyNote);
    }else if(!success){
      lines.push('解析はうまくいかなかった。細かい部分は読み取りづらいけど、図にはできた。');
    }
    const finding=reread(r,first,graph);
    if(finding){
      graph.observation=(graph.observation || '')+finding;
      lines.push('自分「'+finding+'」');
    }else if(!insight && success && !great && key==='single' && mode==='resistance' && !first.shoulder){
      lines.push("温度ごとに抵抗の値をプロットした。曲線にすると、冷やしたときの変化がよく分かる。");
    }
    const firstPair = key === "pair" && !r.graphs.some(g => g.key?.startsWith("pair:"));
    Shoulder.attach(graph, ...sources);
    r.graphs.push(graph);
    // Preserve the first rendering before even a B4 reading session can
    // change the notebook. The measured points remain shared with the live plot.
    if(r.graphs.length===1)r.firstEditions={[graph.key]:{name:graph.name,
      resistanceDerivative:!!graph.resistanceDerivative,tcCriterion:graph.tcCriterion}};
    cost(s, 5, style);
    lines.push("図" + r.graphs.length + "「" + graph.name + "」Lv." + graph.level + " を研究ノートに追加。");
    for(const kind of outputs?.slice(1)||[])appendOutput(r,first,kind,graph,lines);
    const comparable=mode==='resistance'?'single':mode==='spectrum'?'knight':'t1rate';
    if((outputs||[key]).includes(comparable)){
      const rows=comparisonSources(s).filter(row=>row.kind===comparable);
      if(rows.length===2 && !comparisonAvailability(rows,new Map(r.graphs.map(g=>[g.key,g])),r.topic==='nmr')){
        const what=comparable==='single'?'電気抵抗のグラフ':comparable==='knight'?'ナイトシフトの温度依存性':'1/T₁の温度依存性';
        lines.push('これで'+what+'を重ねて比べられる。');
      }
    }
    if(key==='t1rate' || key==='single')updatePhaseDiagram(r,first.sample,lines);
    lines.push(gain(s,"analysis",success?G.int(s,...analysisRange(s,true)):analysisRange(s,false)[0]));
    const coached=success ? firstPair && Campus.mentorMilestone(s,"pair",lines) : offerCoaching(s,"analysis");
    if(!coached)assist(s,"analysis",lines);
  }
  function run(s, id, startWeek = s.week, paperFigures, styled = false) {
    if (id === "r:compare") return ["比較する測定を2〜5件選んでください。"];
    const command = typeof id === "string" && id.startsWith("r:measure:config:") ? measurementCommand(s,id,styled) :
      typeof id === "string" && id.startsWith("r:pair:") ? comparisonCommand(s,id,startWeek) :
      options(s,startWeek).find(o => o.id === id);
    if (!command || command.disabled) return [command?.disabled || "この行動はまだ選べません。"];
    const r = s.research, t = topic(s), lines = [];
    const [key, ...args] = id.slice(2).split(":");
    const style=styled?styleInfo(s,id):null;
    if (key === "prep") {
      const {success:ok} = attempt(s, "exp", "prep",undefined,style);
      r.prepared = ok;
      if(s.week>=51)lines.push(ok ? "装置と試料の準備を終え、手順をノートにまとめた。" : "準備を進めた。残った装置の調整箇所をノートに書き残した。");
      else lines.push(ok ? "試料も装置も準備できた。いよいよ自分の手で測れるぞ！" : "準備を進めたが、装置の調整が残った。続きは来週以降にしよう。");
      readToolCase(s,lines);
      cost(s, hasItem(s,"tweezers") ? 4 : 6, style);
      lines.push(gain(s,"exp",G.int(s,...experimentRange(s,"prep"))));
      if (!(ok ? Campus.mentorMilestone(s, "prep", lines) : offerCoaching(s,"prep"))) assist(s, "exp", lines);
    } else if (key === "measure") {
      const settings=command.settings;
      r.lastMeasurementSettings=previousSettings(t,settings);
      const pendingPlan=r.advice&&measureAdvice(s);
      const {success:ok} = attempt(s, "exp", "measure",settings,style);
      let coached=false;
      if (ok) {
        const item = collect(s,settings);
        lines.push("測定成功！　" + item.label + "のデータが取れた。");
        coached=offerCoaching(s,"plan",item);
        if (item.shoulder) {
          lines.push(Shoulder.note(item));
          if (!coached && item.shoulder.mode === "initial") Shoulder.notice(s, item, lines);
        }
        if(item.noTransition)lines.push('冷やしても抵抗が残っている。磁場を弱くしてみよう。');
        if (!item.noTransition && t.family === "double") lines.push(item.sample === "A" ? "転移付近に小さな折れ曲がりが見える。" : "今回の試料では、転移が一段に見える。");
        if (item.nmrMode==='spectrum')lines.push("温度ごとに共鳴スペクトルを記録した。"+(s.week>=51?"":"図にして、ピークの位置を確かめよう。"));
        if (item.nmrMode==='t1')lines.push("待ち時間を変えて核磁化の回復を測った。"+(s.week>=51?"":"次は回復曲線をフィットして、温度ごとにT₁を求めよう。"));
      } else lines.push("設定を確認していたら、測定時間が終わってしまった。"+(s.week>=51?"確認した設定を記録した。":"次の週に再挑戦しよう。"));
      if(pendingPlan&&r.advice&&!s.flags.mentorReminder){
        s.flags.mentorReminder=true;
        lines.push('先輩と相談した「'+pendingPlan.label+'」は、次に試せるようノートに残しておいた。');
      }
      if(settings.intent==="sample")readToolCase(s,lines);
      cost(s, settings.intent==="sample" && hasItem(s,"tweezers") ? 6 : 8, style);
      lines.push(gain(s,"exp",G.int(s,...experimentRange(s,"measure",ok))));
      if(!coached && (ok || !offerCoaching(s,"measure")))assist(s, "exp", lines);
    } else if (["single", "pair", "slope", "knight", "t1rate", "linewidth", "t1t", "splitT", "splitH"].includes(key)) {
      runAnalysis(s, key, args, lines, style, command.preview, command.outputs);
    } else if (key === "literature") {
      const priorRead=s.stats.read;
      r.figureReadingTier=readingTier(r);
      const {success:ok,great} = attempt(s, "read", "read",undefined,style);
      cost(s, 3, style);
      lines.push(gain(s,"read",G.int(s,...ranges.read)));
      if (ok) {
        r.reading++;
        lines.push(gain(s,"analysis",G.int(s,...ranges.readAnalysis)));
        if (r.reading === 1) lines.push(t.family==="nmr" ?
          "スペクトルと1/T₁の温度変化を見比べた論文を見つけた。同じ磁場で両方測ってみよう。" :
          t.id === "resist" && (!r.raw.length || r.shoulderPattern) ?
          "磁場をかけると転移温度はどう動くのか、論文で確かめた。自分の試料でも調べたいな。" :
          "試料ごとの違いを調べた論文を見つけた。磁場や温度の刻みをそろえて、試料だけ替えてみよう。");
        else if (r.reading === 2) lines.push("式とグラフを見比べていたら、どうやってこの図を描いたのか分かってきた。");
        else lines.push("考察の参考になりそうな一節を見つけた。あとで読み返せるように、ページを控えておいた。");
        applyReadingTiers(r,priorRead);
        const idea=globalThis.LabIdeas?.learn(s,great?'great':'read');
        if(idea)lines.push((great?'文献調査、大成功！　':'ひらめき！　')+idea);
        else if(great)lines.push("文献調査、大成功！　"+literatureIdea(s));
      } else {
        lines.push("この論文、難しいな……。分からなかったところに付箋を貼っておこう。");
        offerCoaching(s,"read");
      }
    } else if (key === "slides") {
      cost(s,4);
      if(reviewingTalk(s,startWeek)){
        const figure=WeekEvents.representativeFigure(s) || WeekEvents.leadingFigure(r);
        const name=figure?"図"+(figure.index+1):"グラフ";
        const notes=[
          name+"で注目してほしいところを拡大してみた。これなら、どの点を見てそう考えたか、指さしながら答えられる！",
          name+"に測定条件を書き足して、もう一度説明してみた。最初にここを伝えれば、答えがずっと短くなるな。",
          name+"の横に、測定で分かったことと、自分の解釈を分けて書いた。あのとき、ここを一緒に話しちゃったんだ。"
        ];
        lines.push(notes[(r.talkReviews||0)%notes.length],gain(s,"analysis",G.int(s,1,2)));
        r.talkReviews=(r.talkReviews||0)+1;
      }else{
        // Use the ability at the start of the action, before this week's practice.
        const slide=slideProgress(s);
        r.slides=slide.next;
        WeekEvents.prepareFigures(r);
        lines.push(slide.level?"スライドを磨いた！　Lv."+slide.level+" → Lv."+r.slides:"発表資料が完成した！　スライド Lv."+r.slides);
      }
      lines.push(gain(s,"talk",G.int(s,...slidesTalkRange(s))));
      assist(s, "talk", lines);
    } else if (key === "thesis") {
      r.thesis = true;
      cost(s, 10);
      lines.push("最後に図の番号と引用文献を確認した。卒論原稿、完成！",
        startWeek+1<WeekEvents.weeks.thesis?"卒論発表の週になったら、先生に提出しよう。":"あとは先生に提出するだけだ！",
        gain(s, "read", 2), gain(s, "talk", 2));
    } else if (key === "paper") {
      // Already committed commands in older saves have no recorded selection.
      const keys=committedPaperFigures(r,paperFigures);
      const draft=paperPreview(s,keys);
      if(draft.reason)return [draft.reason];
      cost(s,10);
      if(draft.allLow){
        r.paper=0;r.edits=0;r.paperReturned=true;
        delete r.paperFigures;delete r.paperEdition;
        return [Campus.professor.name+'「このままだと雑誌に通すのは難しいね。条件を変えたらどこに違いが出るのか、図を並べて比べてみようか。」',
          '今回の原稿はいったん白紙に戻した。'+(startWeek<=48?'結果の違いが伝わる図を用意して、もう一度書いてみよう。':'次に確かめたいことをノートに残しておこう。'),gain(s,"analysis",2),gain(s,"read",1)];
      }
      r.paperFigures=[...keys];
      r.paperReturned=false;
      r.edits++;
      r.paper=draft.level;
      capturePaper(r,startWeek+1,draft.talkBonus,draft.levelReason);
      lines.push((r.edits===1?'図を'+keys.length+'枚並べて、論文の初稿を書き上げた！':'図と文章を照らし合わせて、考察を書き直した。')+'　論文 Lv.'+r.paper);
      lines.push('論文の内訳　'+draft.levelReason);
      if(draft.seriesNote)lines.push('同じ条件で測り直した結果を使って、再現性について書き加えた。');
      // Give advice from the same post-writing abilities the player will
      // see at the journal picker, without changing the order of the receipt.
      const gains=[gain(s, "analysis", 2),gain(s, "read", 1)];
      lines.push(manuscriptFeedback(draft,s,startWeek+2),...gains);
    } else if (key === "submit") {
      const journal=journals.find(j=>j.id===args[0]);
      const figures=manuscriptFigures(r);
      if(figures.length<3 || !figures.every(Boolean))return ['掲載図を確認できませんでした。「論文を推敲する」で図を選び直してください。'];
      r.submission={week:s.week,journal:journal.name,level:r.paper,figures:JSON.parse(JSON.stringify(figures)),
        draftWeek:r.paperEdition?.week,talkBonus:r.paperEdition?.talkBonus,levelReason:r.paperEdition?.levelReason};
      delete r.paperEdition;
      if(globalThis.MPaper?.rollFirst)r.submission.report=MPaper.rollFirst(s,journal.name,r.paper);
      r.journal=journal.name;
      r.submitted = true;
      cost(s, 3);
      lines.push("先生と最終版を確認して、"+journal.name+" に投稿した。……あっ、投稿受付メールが届いた！");
    }
    if(style){
      lines.push(style.result);
      if(style.skill)lines.push(gain(s,style.skill,1));
      if(style.actor)lines.push(Campus.bond(s,style.actor,1));
    }
    return lines.filter(Boolean);
  }
  function summary(s) {
    const r = s.research || init(), t = allTopics.find(x => x.id === r.topic);
    const best = r.graphs.reduce((n, graph) => Math.max(n, graph.level), 0);
    const merit = Math.min(100, r.graphs.length * 6 + best * 10 + Math.min(3, r.raw.length) * 3 + (r.submitted ? 15 : 0));
    return { theme: t ? t.title : "", difficulty: t ? difficultyLabels[t.difficulty] : "", data: r.raw.map(rawLabel),
      graphs: r.graphs, slides: r.slides, thesis: r.thesis, paper: r.paper, submitted: r.submitted, journal:r.journal || "", merit };
  }
  globalThis.Research = { manuscriptAverage, styleDescription, nmrTemperatures, nmrSampling, continuationTrace, sampleLabel, reviewingTalk, readingTier, skillTier, talkTier, paperTalkBonus, paperLimit, talkInsight, slideGain, slideProgress, resistanceContrast, comparisonDialogue, mentorHint, init, measurementSetup, measurementCommand, measurementCount, paperReadFloors, paperConflict, manuscriptFigures, committedPaperFigures, paperPreview, previousPaperFigures, manuscriptAdvice, thesisDeadline, acceptAdvice, coachingBond, themes: () => topics.map(t => ({ ...t })), chooseTheme, professorThemeLine, options, run, summary, inspire, readingInsight, experimentRange,
    readingRange:ranges.read,readingIdeas,rememberIdea,spendIdea,plannedAdvice,matchesPlan,preparationChance,measurementChance,odds,chanceBand,thesisTooLate,fieldOf, measureAdvice, traceFeature, slopePoints, figureAnnotations:AnalysisData.figureAnnotations, rate, styleInfo, analyzedMeasurements, comparisonSources, singleFigureLevel, phaseOnsetDialogue, restoreStoryText, syncResistanceFigures, restoreFigureLevels, comparisonChanges, comparisonOption, comparisonCommand, shoulderFinding:Shoulder.finding, shoulderNote:Shoulder.note };
})();

// Probabilities before tools, advice, fatigue and technique. Great is conditional on success.
Research.workOdds=function(ability,difficulty=2){
  const progress=Math.max(0,(ability-10)/90);
  return {success:Math.min(.98,.70+.28*progress-.04*(difficulty-2)),
    great:Math.min(.40,Math.max(.05,.10+.23*Math.min(1,progress)-.02*(difficulty-2)))};
};
Research.experimentBase=function(floor,ability,target){
  return floor+(.98-floor)*Math.max(0,Math.min(1,ability/target));
};

