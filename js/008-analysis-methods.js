
// Plotting methods belong to the player. Reading tips (used once per
// experiment or analysis) still belong to the individual research notebook.
globalThis.LabIdeas=(()=>{
  'use strict';
  const methods={
    second:['bandSecondIdea','バンド分散の二階微分','弱い帯は背景に紛れるなあ。エネルギー方向に二階微分したら、ピークがもっと見やすくなるかも。'],
    slope:['analysisIdea','抵抗の温度微分','隣り合う点の傾きを取ってみよう。抵抗とその変化率 dR/dT を上下に並べたら、急に変わるところが見えそうだ。今までの図もこの形にまとめよう。'],
    chiLoss:['chiLossIdea','交流磁化率の虚部','位相がずれた信号も残ってる。実部が落ちるところで、虚部に山が出るか見てみよう。'],
    linewidth:['linewidthIdea','スペクトルの半値全幅','ピークの半分の高さで、左右の幅を測ってみよう。冷やすと線幅はどう変わるかな。'],
    t1t:['t1tIdea','緩和率を温度で割る','1/T₁が温度に比例するなら、温度で割ると水平になるはず。1/(T₁T)を描いてみよう。'],
    knightAxis:['knightAxisIdea','ナイトシフトで重ね描き','基準からのずれを基準周波数で割ってみよう。横軸をナイトシフトにしたら、違う磁場の線も重なるかな。'],
    currentWidth:['currentWidthIdea','電流と線幅','電流でピークの位置が動くとき、幅も変わるのかな。電流ごとに線幅を比べてみよう。'],
    absStrain:['absStrainIdea','一軸応力の絶対値','縮めたときと伸ばしたとき、同じだけ磁化が増えるのかな。横軸を一軸応力の絶対値にしてみよう。']
  };
  const active=s=>s.m?s.m.projects?.[s.m.active]:s.research;
  const week=s=>s.m?'m'+s.m.w:'b'+s.week;
  function has(s,key){
    if(!Object.hasOwn(methods,key))return false;
    if(s.flags?.[methods[key][0]])return true;
    // Older saves could already contain the result of a manual analysis.
    // Do not carry an NMR spectrum derivative across as dR/dT.
    const plotted=f=>(f.derived||f.kind||f.key?.split(':')[0])===key;
    if(key==='slope'){
      if(s.research?.topic!=='nmr'&&s.research?.graphs?.some(plotted))return true;
      return !!s.m?.projects?.some(p=>p.kind==='resist'&&p.figs?.some(plotted));
    }
    if(!['linewidth','t1t','chiLoss','second'].includes(key))return false;
    return !!(s.research?.graphs?.some(plotted)||s.m?.projects?.some(p=>p.figs?.some(plotted)));
  }
  function available(p){
    if(!p)return [];
    if(p.key==='synth'){
      if(!p.crystal||p.data?.at(-1)?.mode==='mag'&&!p.data.some(d=>d.mode==='resist'))return [];
      return ['slope'];
    }
    if(p.kind==='arpes')return ['second'];
    if(p.key==='splitting')return ['knightAxis'];
    if(p.key==='current')return ['currentWidth'];
    if(p.key==='piezo')return ['absStrain'];
    if(p.kind==='ac')return ['chiLoss'];
    if(p.kind==='nmr'||p.topic==='nmr'){
      const recent=p.pending?.mode||p.data?.at(-1)?.mode||p.raw?.at(-1)?.nmrMode;
      return recent==='t1'?['t1t','linewidth']:['linewidth','t1t'];
    }
    if(p.kind==='resist'||['resist','double','own-easy','own-hard'].includes(p.topic))return ['slope'];
    return [];
  }
  const next=(s,p=active(s))=>available(p).find(k=>!has(s,k))||'';
  const tier=s=>Research.skillTier(s.stats.read);
  // B4 meetings award the method on the player's acknowledgement. Reserve
  // the week first so a read-stat increase in that same meeting cannot also
  // grant a second method while the conversation is waiting in the queue.
  function reserve(s){
    const key=next(s);
    if(!key)return '';
    (s.flags??={}).methodWeek=week(s);
    return key;
  }
  function accept(s,key,p=active(s)){
    if(!key||has(s,key)||!available(p).includes(key))return '';
    const f=s.flags??={};
    f[methods[key][0]]=true;
    f.methodWeek=week(s);
    f.methodTier=Math.max(f.methodTier||0,tier(s));
    if(key==='linewidth'){
      delete f.linewidthIdeaMisses;
      delete f.linewidthIdeaWeek;
    }
    if(key==='slope')Research.syncResistanceFigures(s);
    return methods[key][2];
  }
  function learn(s,source,p=active(s)){
    const key=next(s,p);
    if(!key)return '';
    if(source==='read'&&(p.reading||0)<2&&!tier(s))return '';
    if(source==='threshold'&&(s.flags?.methodWeek===week(s)||tier(s)<=(s.flags?.methodTier||0)))return '';
    return accept(s,key,p);
  }
  // Triggered by an activity that actually improved reading, never by
  // opening a notebook, restoring an old save, or merely picking a theme.
  function threshold(s,p=active(s),previousRead){
    if(!(s.stats.read>previousRead)||s.pending?.id==='r:literature'||s.m?.action?.id==='sci:read')return '';
    return learn(s,'threshold',p);
  }
  function show(s,source,p=active(s)){
    const key=next(s,p);
    if(!key)return '';
    const line=source==='threshold'?threshold(s,p,s.m.before?.read):learn(s,source,p);
    if(!line)return '';
    MX.say(s,'me',line,'room',(source==='great'?'文献調査大成功':'ひらめき')+'　'+methods[key][1]);
    return key;
  }
  return {has,next,learn,show,threshold,reserve,accept};
})();

