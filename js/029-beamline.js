
// Each notebook is one crystal. A visit records a cut and a supplementary
// angular window at EF. All results are reconstructed from those records.
globalThis.MBeam=(()=>{
  'use strict';
  const directions=['Γ–M','Γ–X','X–M'];
  const temps=[20,77];
  const find=id=>MBands.list.find(v=>v.id===id);
  const named=p=>find(p.material44);
  // Standalone chart previews have no player calendar.
  const moreVisits=s=>!s?.m||globalThis.MEvents?.beamAhead?.(s)!==false;
  const hasSurface=p=>p.figs.some(f=>f.beam44&&f.derived==='fermi');
  // Adjust only the base training roll. Tools, preparation levels and
  // the existing high-skill adjustment are independent of this balance.
  function practiceGain(s,points){
    if(s.m.lab!=='beam'||points<4)return points;
    return points-(points>=9?2:1);
  }
  function remaining(m,except){
    const used=new Set();
    for(const p of m.projects)if(p!==except&&p.kind==='arpes'){
      used.add(p.material44||'simple');
      for(const d of p.data)if(d.material44)used.add(d.material44);
    }
    return MBands.list.filter(t=>!used.has(t.id));
  }
  // The list survives a postponed decision, changing samples and M2 → D1.
  // Ver.113 kept just the most recent suggestion in nextCrystal.
  function offered(m){
    const pool=remaining(m);
    return [...new Set([m.nextCrystal,...(m.crystalOffers||[])])].map(id=>pool.find(t=>t.id===id)).filter(Boolean);
  }
  function candidate(s,fresh=false){
    const m=s.m,old=offered(m);
    if(old.length&&!fresh){m.nextCrystal=old[0].id;return old[0];}
    const pool=remaining(m).filter(a=>!old.includes(a));
    if(!pool.length)return;
    m.crystalDraw??={seed:Math.imul(s.seed^0xad1623b5,0x9e3779b1)>>>0};
    const next=pool[MX.int(m.crystalDraw,0,pool.length-1)];
    m.crystalOffers=[next.id,...old.map(a=>a.id)];
    m.nextCrystal=next.id;
    return next;
  }
  // A completed map and a finished first draft share one invitation per
  // notebook. Ver.114–116 recorded a draft invitation only on its paper.
  function discussed(m,p){
    return !!p.topicDiscussed||m.papers.some(a=>a.first&&a.crystalOffered&&m.projects[a.project]===p);
  }
  function propose(s,p){
    const m=s.m;
    if(p?.kind!=='arpes'||!MEvents.beamAhead(s)||discussed(m,p))return;
    if(!hasSurface(p)&&!m.papers.some(a=>a.first&&a.progress===4&&m.projects[a.project]===p))return;
    const sample=candidate(s,true);
    if(sample)p.topicDiscussed=true;
    return sample;
  }
  function assign(m,p,id){
    const material=find(id)||remaining(m,p)[0]||MBands.list[0];
    p.material44=material.id;
    if(m.crystalOffers||m.nextCrystal){
      m.crystalOffers=offered(m).filter(a=>a!==material).map(a=>a.id);
      if(m.crystalOffers.length)m.nextCrystal=m.crystalOffers[0];
      else delete m.nextCrystal;
    }
    const title=material.name+'のARPES';
    p.title=title;
    return material;
  }
  function capture(p,c,w){
    // Old bookings still retain the temperature and two stages on the ticket.
    if(!temps.includes(c.temperature))return;
    if(!named(p)){
      // A legacy experiment may already have a published title. Label
      // subsequent data without renaming a submitted or presented result.
      p.material44='simple';
    }
    return MBands.capture(p,c,w);
  }
  function batch(s,p,d,i){
    const note=MBands.info(d,p,moreVisits(s)),tag='・測定'+(i+1)+'・'+d.direction+'・'+d.temperature+' K';
    const basic={beam44:true,mode:'arpes',data:i,material44:d.material44,
      direction:d.direction,temperature:d.temperature,angle:d.angle,measured:d.w};
    const peak=MBands.feature(d);
    const edc={...basic,derived:'edc',key:'edc:'+i,title:'光電子のエネルギー分布'+tag,
      xlabel:'E − EF (meV)',ylabel:'信号強度 (a.u.)',points:d.edc,
      observation:'放出角 '+d.angle+'° での信号だ。'+(peak?'いちばん強いのは '+peak.y+' meV 付近。':'')+'ほかの角度でもピークを追ってみよう。'};
    const band={...basic,key:'dispersion:'+i,title:'バンド分散'+tag,
      xlabel:d.xlabel,ylabel:d.ylabel,points:d.points,heatmap:{runs:[MBands.metadata(d)]},observation:note.band};
    const figures=[edc,band];
    if(LabIdeas.has(s,'second'))figures.push({...band,derived:'second',key:'second:'+i,
      title:'二階微分で見るバンド分散'+tag,observation:note.second});
    return figures;
  }
  function angularWindows(p,t,id){
    const selected=new Map();
    p.data.forEach((d,i)=>{
      if(!d.analyzed||d.outside||d.unknownField||!d.beam44||d.temperature!==t||d.material44!==id||!directions.includes(d.direction))return;
      const prior=selected.get(d.direction);
      if(prior==null||Number(d.fine)>Number(p.data[prior].fine)||
         !!d.fine===!!p.data[prior].fine&&d.prep>p.data[prior].prep)selected.set(d.direction,i);
    });
    return directions.filter(k=>selected.has(k)).map(k=>selected.get(k));
  }
  // Distinguish unmeasured windows from those that can be plotted now.
  // A repeat does not complete a new direction, even with improved resolution.
  function coverage(p,t,id=p.material44){
    const pending=[],missing=[];
    for(const direction of directions){
      const {done,index:i}=MBands.cut(p,id,t,direction);
      if(done)continue;
      if(i<0)missing.push(direction);
      else pending.push('測定'+(i+1)+'の'+direction);
    }
    return {t,pending,missing};
  }
  function gapAdvice(p,s){
    const {pending,missing}=coverage(p,20);
    if(!missing.length&&pending.length)
      return '手元に20 Kの3方位があるよ。'+pending.join('、')+'を解析して、ギャップの角度依存性を調べよう。';
    if(!moreVisits(s)&&missing.length){
      const prep=pending.length?'手元の20 Kの'+pending.join('、')+'を解析しよう。':'';
      const summary=p.data.some(d=>d.beam44&&d.material44===p.material44&&d.temperature===77&&d.analyzed&&!d.outside&&!d.unknownField)?'77 Kの結果と、':'';
      return prep+summary+'20 Kでまだ測っていない'+missing.join('、')+'を後輩に引き継ごう。';
    }
    return '';
  }
  const hasMap=(p,id,t,kind='fermi')=>p.figs.some(f=>f.beam44&&f.derived===kind&&f.material44===id&&f.temperature===t);
  const normalMaps=['density','weyl','heavy'];
  // Compare complete maps only. Until then distinguish recorded windows
  // from those that can no longer be acquired in the current course.
  function otherMap(p,s,t){
    const {pending,missing}=coverage(p,t);
    const ready=pending.length?'手元の'+t+' Kの'+pending.join('、')+'を解析しよう。':'';
    if(!missing.length)return ready;
    const windows=t+' Kの'+missing.join('、');
    return ready+(moreVisits(s)?'次の施設実験で'+windows+'を測ろう。':
      windows+'は未測定だ。後輩に引き継ごう。');
  }
  function surfaceNote(p,d,s){
    const id=d.material44;
    if(d.temperature===77&&hasMap(p,id,20)){
      if(id==='density')return '77 KではΓ点を囲む大きな輪が一つ。20 Kの小さなポケットと比べると、転移を挟んで輪郭が組み替わったのがわかる。';
      if(id==='weyl')return 'Γ点の両側に強度が集まっている。20 Kで見た二つの輪と、同じ縮尺で大きさを比べてみよう。';
      if(id==='heavy')return '77 KでもΓ点を囲む輪が見えた。20 Kと同じ方位の分散を並べて、傾きの違いを見てみよう。';
    }
    if(d.temperature===77&&normalMaps.includes(id)){
      const lead={density:'Γ点を囲む大きな輪が一つ見える。',weyl:'Γ点の両側に強度が集まっている。',
        heavy:'Γ点のまわりに輪が見える。'}[id];
      return lead+otherMap(p,s,20);
    }
    if(d.temperature===20&&id==='density'&&!hasMap(p,id,77))
      return '小さなポケットが見える。電荷密度波による再構成の手がかりかな。'+otherMap(p,s,77);
    if(d.temperature===77&&MBands.tc(id)){
      if(hasMap(p,id,20,'gap'))
        return id==='cuprate'?'20 Kでは弱かった部分にも強い信号が出て、大きな輪郭がつながった。':
          '20 Kのギャップを求めた正孔ポケットが、こちらでも見えている。';
      const advice=gapAdvice(p,s);
      if(advice)return (id==='cuprate'?'M点を囲む大きな輪郭がつながった。':'中央に正孔ポケット、辺の中央に電子ポケットが見えた。')+advice;
    }
    return MBands.info(d,p).fermi;
  }
  // Only the notebook follows subsequent analyses. Never edit the figure
  // itself, its exposures, past conversations or the slides that used it.
  function notebookNote(p,f,s){
    if(!f.beam44||p.material44!==f.material44)return f.observation;
    // A new measurement or the last available visit can change what is
    // possible even before another analysis updates the stored cut notes.
    if(!f.derived||f.derived==='second')return cutNote(p,f,s);
    if(f.derived!=='fermi')return f.observation;
    const id=f.material44,t=f.temperature,sc=MBands.tc(id);
    const both=hasMap(p,id,20)&&hasMap(p,id,77);
    const gap=sc&&hasMap(p,id,20,'gap');
    const lead=t+' Kで測った3つの角度マップがつながった！　';
    if(t===20&&id==='iron'&&gap)
      return lead+'Γ点を囲む正孔ポケットに沿って調べると、ギャップはどの方向でも約9 meVだった。';
    if(t===20&&id==='density')return lead+surfaceNote(p,f,s);
    if(t!==77||!sc&&!normalMaps.includes(id))return f.observation;
    if(sc&&both){
      const comparison=id==='cuprate'?
        '77 KではM点を囲む輪郭がつながり、20 KではX点の近くで強度が弱まった。':
        '77 Kと20 Kのどちらでも、Γ点を囲む正孔ポケットが見える。';
      return lead+comparison+(gap?'20 Kのギャップの角度依存性も図にまとめた。':'');
    }
    return lead+surfaceNote(p,f,s);
  }
  // Repair only active chart dialogues from pre-153 saves. Leave already
  // presented comparisons and published figures exactly as they were.
  const gapBasis='常伝導の模型から推定したフェルミ面に沿って、20 Kの各点のスペクトルを';
  const updateGap=text=>text?.replace(/^各点のスペクトルを/,gapBasis);
  function cutNote(p,f,s){
    if(!named(p)||!directions.includes(f.direction)||!temps.includes(f.temperature))return f.observation;
    const info=MBands.info(f,p,moreVisits(s));
    return f.derived==='second'?info.second:info.band;
  }
  function refreshCuts(p,s){
    if(!named(p))return;
    for(const f of p.figs){
      if(!f.beam44||f.material44!==p.material44||f.derived&&f.derived!=='second')continue;
      f.observation=cutNote(p,f,s);
    }
  }
  function restoreSurface(s){
    for(const p of s.m.projects)for(const f of p.figs||[]){
      if(f.beam44&&f.derived==='gap'&&f.observation)f.observation=updateGap(f.observation);
    }
    for(const q of s.m.queue||[]){
      if(!q.plotResult||!q.figure||!q.text)continue;
      const p=s.m.projects[q.figure.project],f=p?.figs?.[q.figure.index];
      if(f?.beam44&&f.derived==='gap')q.text=updateGap(q.text);
      // A paused result can still quote the pre-update observation. Only
      // replace its exact text, preserving custom dialogue and history.
      if(f?.beam44&&f.material44===p.material44&&f.observation&&q.text.includes(f.observation)&&
         (!f.derived||f.derived==='second'||f.derived==='fermi'&&normalMaps.includes(f.material44)))
        q.text=q.text.replace(f.observation,notebookNote(p,f,s));
      if(f?.derived!=='fermi'||f.temperature!==77||!MBands.tc(f.material44))continue;
      const old=MBands.info(f).fermi;
      if(!q.text.includes(old))continue;
      const note=surfaceNote(p,f,s);
      q.text=q.text.replace(old,note);
      if(f.observation)f.observation=f.observation.replace(old,note);
    }
    for(const p of s.m.projects)if(p.figs)refreshCuts(p,s);
  }
  function surface(p,d,s){
    const id=d.material44,t=d.temperature,key='surface:'+id+':'+t;
    // Freeze a completed map, including its three source windows. A later
    // repeat must never rewrite an already selected talk or submitted paper.
    if(p.figs.some(f=>f.key===key))return;
    const indices=angularWindows(p,t,id);
    if(indices.length!==3)return;
    const runs=indices.map(i=>p.data[i]);
    const note=surfaceNote(p,d,s);
    return {key,mode:'arpes',beam44:true,derived:'fermi',material44:id,temperature:t,
      dataIndices:indices,heatmap:{runs:runs.map(MBands.metadata)},measured:Math.max(...runs.map(r=>r.w)),
      xlabel:'kₓ (Å⁻¹)',ylabel:'kᵧ (Å⁻¹)',title:'フェルミ面マップ・'+find(id).name+'・'+t+' K',
      observation:t+' Kで測った3つの角度マップがつながった！　'+note};
  }
  function gap(p,d){
    const id=d.material44,t=d.temperature,key='gap:'+id+':'+t;
    if(!MBands.tc(id)||t!==20||p.figs.some(f=>f.key===key))return;
    // A restored notebook may already have this Fermi map. Anchor the gap
    // to its original exposures, even if a higher resolution repeat exists.
    const source=p.figs.find(f=>f.key==='surface:'+id+':'+t);
    const dataIndices=source?.dataIndices?.slice()||angularWindows(p,t,id);
    if(dataIndices.length!==3)return;
    const data=dataIndices.map(i=>p.data[i]);
    if(!data.every(r=>r?.analyzed&&r.beam44&&r.temperature===t&&r.material44===id))return;
    const runs=data.map(MBands.metadata),points=MBands.gap(runs);
    if(!points)return;
    return {key,mode:'arpes',beam44:true,derived:'gap',material44:id,temperature:t,
      dataIndices,heatmap:{runs},measured:Math.max(...data.map(r=>r.w)),points,
      xlabel:'角度 φ (°)',ylabel:'|Δ| (meV)',title:'超伝導ギャップの角度依存性マップ・'+find(id).name+'・'+t+' K',
      observation:gapBasis+'フェルミ準位で折り返して重ね、ギャップを見積もった。'+(id==='cuprate'?
        '45°、135°、225°、315°でほぼゼロだ！　対角線上にノードがありそうだ。':
        'Γ点を囲む正孔ポケットでは、どの方向でも約9 meV。ギャップが閉じるところは見当たらない。')};
  }
  function followUp(p,s){
    const id=p.material44;
    if(!named(p))return '';
    const comparison={
      weyl:[['Γ–X'],'50 Kの磁気転移に伴う交差点の変化'],
      density:[['Γ–X'],'60 Kの転移をまたいだバンドの折り返し'],
      heavy:[['Γ–X','Γ–M'],'45 K付近から見える混成の様子'],
      iron:[['Γ–X','Γ–M'],'超伝導ギャップの開き方'],
      cuprate:[['X–M'],'超伝導ギャップの開き方']
    }[id];
    if(!comparison)return '';
    const [cuts,feature]=comparison;
    // A pair on X–M does not resolve the hybridizing or folded branches.
    // Prefer a usable run already in the notebook, even after the last trip.
    const needs=cuts.map(dir=>temps.map(t=>({dir,t,...MBands.cut(p,id,t,dir)})).filter(r=>!r.done));
    const complete=needs.some(a=>!a.length);
    const options=needs.flatMap(a=>a.map(r=>({...r,count:a.length})))
      .sort((a,b)=>Number(a.index<0)-Number(b.index<0)||a.count-b.count);
    // A pending counterpart is usable in either temperature order, even
    // without a complete map. Keep explicit full-map and handover guidance.
    const pair=!complete&&options[0].count===1&&options[0].index>=0;
    if(MBands.tc(id)&&!hasMap(p,id,20,'gap')){
      const gap=gapAdvice(p,s);
      if(gap&&(!pair||options[0].t===20))return gap;
      if(!pair&&temps.some(t=>hasMap(p,id,t)))return '20 Kでも3方位をそろえたら、超伝導ギャップの角度依存性がわかるよ。';
    }
    if(complete||!pair&&!temps.some(t=>hasMap(p,id,t)))return '';
    const {dir,t,index}=options[0],label=dir+'・'+t+' K';
    const why=id==='heavy'?'急な分散が平らなバンドに近づくところで、':id==='iron'?'Γ点を囲む正孔ポケットで、':'';
    if(id==='cuprate'){
      if(index>=0)return '測定'+(index+1)+'の'+label+'を解析して、'+(t===77?20:77)+' Kの同じ位置と比べよう。';
      if(!moreVisits(s))return 'X–Mで比べたい位置と、まだ測っていない'+t+' Kの条件を後輩に伝えよう。';
      return 'X–Mを'+t+' Kでも測って、同じ位置の分散を20 Kと77 Kで比べよう。';
    }
    if(index>=0)return '測定'+(index+1)+'の'+label+'を解析して、'+why+feature+'を比べよう。';
    if(!moreVisits(s))return label+'で確かめたい'+feature+'を後輩に伝えよう。';
    return dir+'の'+t+' Kも測って、'+why+'20 Kと77 Kで'+feature+'を比べてみよう。';
  }
  function progress(p,s){
    if(!named(p))return '';
    const counts=temps.map(t=>t+' K　'+angularWindows(p,t,p.material44).length+'/3');
    const hint=followUp(p,s)||(MBands.tc(p.material44)&&!hasSurface(p)&&!hasMap(p,p.material44,20,'gap')?gapAdvice(p,s)||'20 Kの3方位で超伝導ギャップの角度依存性もわかる。':'');
    return '解析した方位　'+counts.join('　　')+(hint?'\n'+hint:'');
  }
  const introduction={
    dirac:'Γ点のあたりで、表面のバンドが直線で交わるのを見てみよう。',
    weyl:'50 Kで磁気転移するんだ。Γ–X方向にワイル点があるかもしれないよ。',
    cuprate:'65 Kで超伝導になるんだ。ギャップの小さいところはどこだろうね。',
    simple:'分散は放物線に近いんだ。フェルミ面はどんな形になると思う？',
    chain:'原子の鎖に沿って測るときと、横切るときで分散がどう変わるかな。',
    heavy:'45 Kくらいからバンドが混ざり始めるんだ。冷やして見てみようか。',
    iron:'35 Kで超伝導になるよ。正孔ポケットにどんなギャップが開くかな。',
    rashba:'ラシュバ効果でバンドが二つに分かれるところ、見てみたいね。',
    flat:'波数を変えてもエネルギーがほとんど変わらないバンドがあるんだって。',
    density:'60 Kで電荷の並び方が変わるよ。バンドの折り返しが見えるかな。'
  };
  function menu(s,p,pending,reason='surface'){
    const m=s.m,writing=reason==='draft',manual=reason==='list';
    if(!MEvents.beamAhead(s)||p.kind!=='arpes')return;
    const previous=offered(m);
    // Revisiting a declined offer never draws a new sample. An old save
    // paused on the catalogue already owns this conversation's queue slot.
    const a=manual?previous[0]:pending?candidate(s):propose(s,p);
    if(!a)return;
    if(pending)p.topicDiscussed=true;
    const lead=writing?'初稿がまとまったね。次のビームタイムでは'+a.name+'を測ってみない？':
      manual?'この前話した'+a.name+'、次の出張に持っていく？':
      'フェルミ面まで描けたね。次は'+a.name+'を測ってみない？';
    const list=offered(m);
    const text=lead+'　'+(introduction[a.id]||a.description)+(list.length>1?'　前に話した物質も選べるよ。':'');
    const samples=list.map(t=>({id:'sci:crystal:'+t.id,label:t.name+'を測ってみる',
      desc:t===a?'新しいノートで試料の準備を始める。前の試料も出張時に選んで測れる。':t.description,
      ...(writing?{config:{draftProject:m.projects.indexOf(p)}}:{})}));
    const stay={id:'sci:stay',label:writing?'今は原稿を仕上げる':'今の物質をもう少し調べる',
      desc:(!manual&&!writing?followUp(p):'')+'提案された物質は、あとで「実験」か「解析・文献」の「次の物質を相談する」から選べます。'};
    const choices=writing?[stay,...samples]:[...samples,stay];
    if(pending)Object.assign(pending,{actor:'prof',text,choices,title:'次の物質の相談'});
    else MX.ask(s,'prof',text,choices,'lab','次の物質の相談');
    return true;
  }
  function afterDraft(s,a){
    const m=s.m,p=m.projects[a.project];
    if(m.lab!=='beam'||p?.kind!=='arpes'||!a.first||a.progress!==4||a.crystalOffered)return;
    if(menu(s,p,null,'draft')){
      a.crystalOffered=true;
      m.paperFocus=a.project;
      return true;
    }
  }
  return {directions,temps,coverage,notebookNote,refreshCuts,restoreSurface,find,named,practiceGain,assign,remaining,offered,candidate,discussed,propose,afterDraft,hasSurface,capture,batch,surface,gap,progress,menu};
})();

